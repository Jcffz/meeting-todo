import { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Modal,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import {
  getApiKeys,
  saveApiKeys,
} from '../../src/services/storage';
import { DEFAULT_KEYS, UNLOCK_PASSWORD } from '../../src/config/secrets';
import { colors, radius, spacing } from '../../src/theme';

/** 带「小眼睛」明文/密文切换的密钥输入框 */
function SecretInput({
  label,
  placeholder,
  value,
  onChangeText,
  hint,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  hint?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={styles.inputFlex}
          placeholder={placeholder}
          placeholderTextColor={colors.textTertiary}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={!show}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <TouchableOpacity
          style={styles.eyeBtn}
          onPress={() => setShow((s) => !s)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name={show ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={colors.textSecondary}
          />
        </TouchableOpacity>
      </View>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

export default function SettingsScreen() {
  const [xfAppId, setXfAppId] = useState('');
  const [xfApiKey, setXfApiKey] = useState('');
  const [xfApiSecret, setXfApiSecret] = useState('');
  const [xfLfasrSecret, setXfLfasrSecret] = useState('');
  const [deepseekKey, setDeepseekKey] = useState('');
  const [saved, setSaved] = useState(false);
  // 「一键获取」口令弹窗
  const [unlockVisible, setUnlockVisible] = useState(false);
  const [pwdInput, setPwdInput] = useState('');
  const [pwdError, setPwdError] = useState(false);

  useEffect(() => {
    getApiKeys().then((keys) => {
      setXfAppId(keys.xfAppId || '');
      setXfApiKey(keys.xfApiKey || '');
      setXfApiSecret(keys.xfApiSecret || '');
      setXfLfasrSecret(keys.xfLfasrSecret || '');
      setDeepseekKey(keys.deepseekKey || '');
    });
  }, []);

  const handleSave = async () => {
    await saveApiKeys({
      xfAppId: xfAppId.trim(),
      xfApiKey: xfApiKey.trim(),
      xfApiSecret: xfApiSecret.trim(),
      xfLfasrSecret: xfLfasrSecret.trim(),
      deepseekKey: deepseekKey.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  /** 打开一键获取弹窗 */
  const openUnlock = () => {
    setPwdInput('');
    setPwdError(false);
    setUnlockVisible(true);
  };

  /** 校验口令，正确则一键填入默认密钥并保存 */
  const confirmUnlock = async () => {
    if (pwdInput.trim() !== UNLOCK_PASSWORD || !UNLOCK_PASSWORD) {
      setPwdError(true);
      return;
    }
    setXfAppId(DEFAULT_KEYS.xfAppId);
    setXfApiKey(DEFAULT_KEYS.xfApiKey);
    setXfApiSecret(DEFAULT_KEYS.xfApiSecret);
    setXfLfasrSecret(DEFAULT_KEYS.xfLfasrSecret);
    setDeepseekKey(DEFAULT_KEYS.deepseekKey);
    await saveApiKeys({ ...DEFAULT_KEYS });
    setUnlockVisible(false);
    Alert.alert('已填入', '默认密钥已自动填写并保存，可直接使用。');
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="mic" size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>讯飞语音识别</Text>
          </View>
          <Text style={styles.cardDesc}>
            在讯飞开放平台 (xfyun.cn) 创建应用，获取 AppID、APIKey 和 APISecret。
            新用户可免费领取 50 万次调用额度。
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>AppID</Text>
            <TextInput
              style={styles.input}
              placeholder="例如: 5fxxxxxx"
              placeholderTextColor={colors.textTertiary}
              value={xfAppId}
              onChangeText={setXfAppId}
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          <SecretInput
            label="APIKey"
            placeholder="32 位字符串"
            value={xfApiKey}
            onChangeText={setXfApiKey}
          />

          <SecretInput
            label="APISecret"
            placeholder="32 位字符串"
            value={xfApiSecret}
            onChangeText={setXfApiSecret}
          />

          <SecretInput
            label="语音转写 SecretKey"
            placeholder="语音转写(LFASR) 页面的 SecretKey"
            value={xfLfasrSecret}
            onChangeText={setXfLfasrSecret}
            hint="录音转写用这个。在「语音转写」服务页获取，和上面的 APISecret 不是同一个。"
          />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="sparkles" size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>DeepSeek AI 纪要</Text>
          </View>

          <SecretInput
            label="DeepSeek API Key"
            placeholder="sk-..."
            value={deepseekKey}
            onChangeText={setDeepseekKey}
            hint="用于生成会议纪要和提取待办事项"
          />

          {/* 一键获取 */}
          <TouchableOpacity style={styles.quickFillBtn} onPress={openUnlock} activeOpacity={0.7}>
            <Ionicons name="key" size={18} color={colors.onPrimary} />
            <Text style={styles.quickFillText}>一键获取默认密钥</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.saveBtn, saved && styles.saveBtnDone]}
            onPress={handleSave}
          >
            <Ionicons
              name={saved ? 'checkmark-circle' : 'save-outline'}
              size={20}
              color={colors.onPrimary}
            />
            <Text style={styles.saveText}>{saved ? '已保存' : '保存设置'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle" size={20} color={colors.primary} />
            <Text style={styles.cardTitle}>使用说明</Text>
          </View>
          <Text style={styles.helpText}>
            1. 主页按住按钮说话，松手即把语音转成待办{'\n'}
            2. 按住后上滑取消，下滑进入会议长录音{'\n'}
            3. 会议录音整体转写（区分讲话人与时间）{'\n'}
            4. 会议详情可导出 Word，并一键导入待办
          </Text>

          <View style={styles.divider} />

          <Text style={styles.helpTitle}>免费额度</Text>
          <Text style={styles.helpText}>
            · 讯飞语音听写: 新用户 50 万次 + 每日 500 次{'\n'}
            · DeepSeek: ¥1/百万输入 token
          </Text>
        </View>
      </ScrollView>

      {/* 「一键获取」口令弹窗 */}
      <Modal
        visible={unlockVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setUnlockVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Ionicons name="lock-closed" size={28} color={colors.primary} />
            <Text style={styles.modalTitle}>请输入口令</Text>
            <Text style={styles.modalDesc}>口令正确即自动填入默认密钥</Text>
            <TextInput
              style={[styles.modalInput, pwdError && styles.modalInputError]}
              placeholder="口令"
              placeholderTextColor={colors.textTertiary}
              value={pwdInput}
              onChangeText={(t) => {
                setPwdInput(t);
                setPwdError(false);
              }}
              secureTextEntry
              keyboardType="number-pad"
              autoFocus
              onSubmitEditing={confirmUnlock}
            />
            {pwdError ? <Text style={styles.modalErrText}>口令不正确</Text> : null}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalCancel]}
                onPress={() => setUnlockVisible(false)}
              >
                <Text style={styles.modalCancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.modalConfirm]}
                onPress={confirmUnlock}
              >
                <Text style={styles.modalConfirmText}>确定</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: 40 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 18,
    gap: 14,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  cardDesc: { fontSize: 13, color: colors.textSecondary, lineHeight: 20 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: colors.textBody },
  input: {
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.sm,
    padding: 12,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.fill,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.sm,
    backgroundColor: colors.fill,
  },
  inputFlex: {
    flex: 1,
    padding: 12,
    fontSize: 15,
    color: colors.text,
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  hint: { fontSize: 12, color: colors.textSecondary },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.sm,
    paddingVertical: 14,
  },
  saveBtnDone: { backgroundColor: colors.success },
  saveText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  helpText: { fontSize: 14, color: colors.textBody, lineHeight: 22 },
  helpTitle: { fontSize: 14, fontWeight: '700', color: colors.textBody },
  divider: { height: 1, backgroundColor: colors.separator },
  // 一键获取按钮
  quickFillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
  },
  quickFillText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  // 口令弹窗
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  modalCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 24,
    alignItems: 'center',
    gap: 10,
  },
  modalTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  modalDesc: { fontSize: 13, color: colors.textSecondary, textAlign: 'center' },
  modalInput: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.sm,
    padding: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.fill,
    textAlign: 'center',
    marginTop: 6,
  },
  modalInputError: { borderColor: colors.danger },
  modalErrText: { fontSize: 13, color: colors.danger },
  modalActions: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.sm, width: '100%' },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: radius.sm,
    alignItems: 'center',
  },
  modalCancel: { backgroundColor: colors.bg },
  modalCancelText: { color: colors.textBody, fontSize: 15, fontWeight: '600' },
  modalConfirm: { backgroundColor: colors.primary },
  modalConfirmText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
});

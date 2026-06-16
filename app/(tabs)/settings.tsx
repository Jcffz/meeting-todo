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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getApiKeys, saveApiKeys } from '../../src/services/storage';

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
          placeholderTextColor="#bbb"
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
            color="#999"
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

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="mic-outline" size={20} color="#4A90D9" />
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
              placeholderTextColor="#bbb"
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
            <Ionicons name="sparkles-outline" size={20} color="#4A90D9" />
            <Text style={styles.cardTitle}>DeepSeek AI 纪要</Text>
          </View>

          <SecretInput
            label="DeepSeek API Key"
            placeholder="sk-..."
            value={deepseekKey}
            onChangeText={setDeepseekKey}
            hint="用于生成会议纪要和提取待办事项"
          />

          <TouchableOpacity
            style={[styles.saveBtn, saved && styles.saveBtnDone]}
            onPress={handleSave}
          >
            <Ionicons
              name={saved ? 'checkmark-circle' : 'save-outline'}
              size={20}
              color="#fff"
            />
            <Text style={styles.saveText}>{saved ? '已保存' : '保存设置'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle-outline" size={20} color="#4A90D9" />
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    gap: 14,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  cardDesc: { fontSize: 13, color: '#888', lineHeight: 20 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600', color: '#444' },
  input: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: '#1a1a1a',
    backgroundColor: '#fafafa',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 10,
    backgroundColor: '#fafafa',
  },
  inputFlex: {
    flex: 1,
    padding: 12,
    fontSize: 15,
    color: '#1a1a1a',
  },
  eyeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  hint: { fontSize: 12, color: '#aaa' },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4A90D9',
    borderRadius: 10,
    paddingVertical: 14,
  },
  saveBtnDone: { backgroundColor: '#27AE60' },
  saveText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  helpText: { fontSize: 14, color: '#555', lineHeight: 22 },
  helpTitle: { fontSize: 14, fontWeight: '700', color: '#444' },
  divider: { height: 1, backgroundColor: '#eee' },
});

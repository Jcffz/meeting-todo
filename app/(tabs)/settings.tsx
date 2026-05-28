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
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getApiKeys, saveApiKeys } from '../../src/services/storage';

export default function SettingsScreen() {
  const [whisperKey, setWhisperKey] = useState('');
  const [deepseekKey, setDeepseekKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getApiKeys().then((keys: { whisperKey: string; deepseekKey: string }) => {
      setWhisperKey(keys.whisperKey);
      setDeepseekKey(keys.deepseekKey);
    });
  }, []);

  const handleSave = async () => {
    await saveApiKeys({ whisperKey: whisperKey.trim(), deepseekKey: deepseekKey.trim() });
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
            <Ionicons name="key-outline" size={20} color="#4A90D9" />
            <Text style={styles.cardTitle}>API 密钥配置</Text>
          </View>
          <Text style={styles.cardDesc}>
            需要配置以下 API 密钥才能使用语音转写和 AI 会议纪要功能。密钥仅存储在本地。
          </Text>

          <View style={styles.field}>
            <Text style={styles.label}>OpenAI Whisper API Key</Text>
            <TextInput
              style={styles.input}
              placeholder="sk-..."
              placeholderTextColor="#bbb"
              value={whisperKey}
              onChangeText={setWhisperKey}
              secureTextEntry
              autoCapitalize="none"
            />
            <Text style={styles.hint}>用于将会议录音转换为文字</Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>DeepSeek API Key</Text>
            <TextInput
              style={styles.input}
              placeholder="sk-..."
              placeholderTextColor="#bbb"
              value={deepseekKey}
              onChangeText={setDeepseekKey}
              secureTextEntry
              autoCapitalize="none"
            />
            <Text style={styles.hint}>用于生成会议纪要和提取待办事项</Text>
          </View>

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
            1. 点击首页「开始会议」开始录音{'\n'}
            2. 录音结束后自动调用 Whisper 转写{'\n'}
            3. DeepSeek AI 自动生成会议纪要{'\n'}
            4. AI 提取的待办事项可一键导入
          </Text>

          <View style={styles.divider} />

          <Text style={styles.helpTitle}>免费额度</Text>
          <Text style={styles.helpText}>
            · Whisper: $5 免费额度（新用户）{'\n'}
            · DeepSeek V4 Flash: ¥1/百万输入token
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

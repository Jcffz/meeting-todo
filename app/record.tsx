import { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import { Waveform } from '../src/components/Waveform';
import { useMeetingStore } from '../src/store/meetingStore';
import { useTodoStore } from '../src/store/todoStore';
import { transcribeAudio } from '../src/services/stt';
import { generateMeetingResult } from '../src/services/llm';
import { formatDuration } from '../src/utils/format';

export default function RecordScreen() {
  const router = useRouter();
  const meetingStore = useMeetingStore();
  const todoStore = useTodoStore();

  const [status, setStatus] = useState<'idle' | 'recording' | 'processing'>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [processingMsg, setProcessingMsg] = useState('');
  const recording = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('权限不足', '请在设置中允许麦克风权限');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY,
      );
      await rec.startAsync();
      recording.current = rec;
      setStatus('recording');
      setElapsed(0);

      timerRef.current = setInterval(() => {
        setElapsed((e) => e + 1);
      }, 1000);
    } catch (err: any) {
      Alert.alert('录音失败', err.message);
    }
  };

  const stopRecording = async () => {
    if (!recording.current) return;

    try {
      if (timerRef.current) clearInterval(timerRef.current);

      await recording.current.stopAndUnloadAsync();
      const uri = recording.current.getURI();
      recording.current = null;

      if (!uri) {
        Alert.alert('错误', '无法获取录音文件');
        setStatus('idle');
        return;
      }

      setStatus('processing');

      // Step 1: STT
      setProcessingMsg('正在转写语音...');
      let transcription = '';
      try {
        transcription = await transcribeAudio(uri);
      } catch (err: any) {
        // If STT fails, allow manual input
        if (err.message?.includes('API Key')) {
          throw err;
        }
        Alert.alert(
          '语音转写失败',
          `转写失败: ${err.message}\n\n将继续保存会议并允许手动输入内容`,
        );
      }

      // Step 2: LLM summary + todo extraction
      let summary = '';
      let extractedTodos: { title: string; description: string; priority: string }[] = [];

      if (transcription.trim()) {
        setProcessingMsg('正在生成会议纪要...');
        try {
          const result = await generateMeetingResult(transcription);
          summary = result.summary;
          extractedTodos = result.todos;
        } catch (err: any) {
          if (err.message?.includes('API Key')) {
            throw err;
          }
          Alert.alert('AI 处理失败', err.message);
        }
      }

      // Step 3: Save meeting
      setProcessingMsg('正在保存...');
      const meeting = await meetingStore.add({
        title: `会议 - ${new Date().toLocaleString('zh-CN', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        audioUri: uri,
        transcription,
        summary,
        extractedTodos: extractedTodos as any,
        duration: elapsed,
      });

      // Step 4: Navigate to result
      router.replace(`/meeting/${meeting.id}`);
    } catch (err: any) {
      Alert.alert('处理失败', err.message);
      setStatus('idle');
    }
  };

  const handleCancel = () => {
    if (status === 'recording' && recording.current) {
      recording.current.stopAndUnloadAsync().catch(() => {});
      recording.current = null;
    }
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleCancel} style={styles.closeBtn}>
          <Ionicons name="close" size={28} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {status === 'idle' && '新会议'}
          {status === 'recording' && '录制中'}
          {status === 'processing' && '处理中'}
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        {status === 'recording' && (
          <>
            <Text style={styles.timer}>{formatDuration(elapsed)}</Text>
            <Waveform active={true} />
            <View style={styles.recDot}>
              <View style={styles.pulsingDot} />
            </View>
          </>
        )}

        {status === 'idle' && (
          <>
            <View style={styles.idleIcon}>
              <Ionicons name="mic-outline" size={64} color="#4A90D9" />
            </View>
            <Text style={styles.idleText}>
              点击下方按钮开始会议录音{'\n'}结束后自动生成会议纪要和待办事项
            </Text>
          </>
        )}

        {status === 'processing' && (
          <>
            <ActivityIndicator size="large" color="#4A90D9" />
            <Text style={styles.processingText}>{processingMsg}</Text>
          </>
        )}
      </View>

      {/* Bottom */}
      <View style={styles.bottom}>
        {status === 'idle' && (
          <TouchableOpacity style={styles.recordBtn} onPress={startRecording} activeOpacity={0.8}>
            <Ionicons name="mic" size={32} color="#fff" />
            <Text style={styles.recordBtnText}>开始录音</Text>
          </TouchableOpacity>
        )}

        {status === 'recording' && (
          <TouchableOpacity
            style={[styles.recordBtn, styles.stopBtn]}
            onPress={stopRecording}
            activeOpacity={0.8}
          >
            <Ionicons name="stop" size={32} color="#fff" />
            <Text style={styles.recordBtnText}>结束会议</Text>
          </TouchableOpacity>
        )}

        {status === 'processing' && (
          <Text style={styles.waitText}>请稍候，正在处理音频...</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 56,
    paddingBottom: 16,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 17, fontWeight: '700' },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingHorizontal: 32,
  },
  timer: { fontSize: 64, fontWeight: '300', color: '#E74C3C', fontVariant: ['tabular-nums'] },
  recDot: { alignItems: 'center', marginTop: -8 },
  pulsingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#E74C3C',
    opacity: 0.8,
  },
  idleIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f0f4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  idleText: {
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
  },
  processingText: { fontSize: 16, color: '#555', marginTop: 8 },
  bottom: {
    paddingHorizontal: 24,
    paddingBottom: 48,
    alignItems: 'center',
  },
  recordBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#E74C3C',
    paddingVertical: 18,
    paddingHorizontal: 32,
    borderRadius: 20,
    width: '100%',
    elevation: 4,
    shadowColor: '#E74C3C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  stopBtn: { backgroundColor: '#1a1a1a' },
  recordBtnText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  waitText: { fontSize: 15, color: '#999' },
});

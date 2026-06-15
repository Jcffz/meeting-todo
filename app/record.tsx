import { useState, useRef, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { Waveform } from '../src/components/Waveform';
import { useMeetingStore } from '../src/store/meetingStore';
import { transcribeMeeting } from '../src/services/lfasr';
import { generateMeetingResult, segmentsToText } from '../src/services/llm';
import { formatDuration } from '../src/utils/format';
import { colors, radius, shadow, spacing } from '../src/theme';

const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.wav',
    outputFormat: Audio.AndroidOutputFormat.DEFAULT,
    audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  ios: {
    extension: '.wav',
    outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    audioQuality: Audio.IOSAudioQuality.MAX,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/wav', bitsPerSecond: 256000 },
};

export default function MeetingRecordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ resumeDur?: string }>();
  const meetingStore = useMeetingStore();

  const [status, setStatus] = useState<'recording' | 'processing'>('recording');
  const [elapsed, setElapsed] = useState(Number(params.resumeDur) || 0);
  const [processingMsg, setProcessingMsg] = useState('');
  const recording = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // 进入即开始录音（下滑转会议后无缝继续）
  useEffect(() => {
    startRecording();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recording.current?.stopAndUnloadAsync().catch(() => {});
    };
  }, []);

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('权限不足', '请在设置中允许麦克风权限');
        router.back();
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(RECORDING_OPTIONS);
      await rec.startAsync();
      recording.current = rec;
      timerRef.current = setInterval(() => setElapsed((e) => e + 1), 1000);
    } catch (err: any) {
      Alert.alert('录音失败', err.message);
      router.back();
    }
  };

  const stopRecording = async () => {
    if (!recording.current) return;
    if (timerRef.current) clearInterval(timerRef.current);

    try {
      await recording.current.stopAndUnloadAsync();
      const uri = recording.current.getURI();
      const totalDur = elapsed;
      recording.current = null;
      if (!uri) {
        Alert.alert('错误', '无法获取录音文件');
        router.back();
        return;
      }

      setStatus('processing');

      // 长语音整体转写（含讲话人 + 时间）
      setProcessingMsg('正在转写会议（含讲话人区分，可能需要数分钟）...');
      let segments = [] as Awaited<ReturnType<typeof transcribeMeeting>>;
      try {
        segments = await transcribeMeeting(uri, totalDur);
      } catch (err: any) {
        Alert.alert('转写失败', `${err.message}\n\n会议仍会保存，可稍后在详情页处理`);
      }

      const fullText = segments.length ? segmentsToText(segments) : '';

      // 纪要 + 待办提取
      let summary = '';
      let extractedTodos: { title: string; description: string; priority: string }[] = [];
      if (fullText.trim()) {
        setProcessingMsg('正在生成会议纪要...');
        try {
          const result = await generateMeetingResult(fullText);
          summary = result.summary;
          extractedTodos = result.todos;
        } catch (err: any) {
          Alert.alert('AI 处理失败', err.message);
        }
      }

      setProcessingMsg('正在保存...');
      const meeting = await meetingStore.add({
        title: `会议 - ${new Date().toLocaleString('zh-CN', {
          month: 'numeric',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })}`,
        audioUri: uri,
        transcription: fullText,
        segments,
        summary,
        extractedTodos: extractedTodos as any,
        duration: totalDur,
      });

      router.replace(`/meeting/${meeting.id}`);
    } catch (err: any) {
      Alert.alert('处理失败', err.message);
      router.back();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>
          {status === 'recording' ? '会议录音中' : '处理中'}
        </Text>
      </View>

      <View style={styles.content}>
        {status === 'recording' ? (
          <>
            <Text style={styles.timer}>{formatDuration(elapsed)}</Text>
            <Waveform active />
            <View style={styles.badge}>
              <Ionicons name="people" size={16} color={colors.meeting} />
              <Text style={styles.badgeText}>讲话人区分已开启</Text>
            </View>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.processingText}>{processingMsg}</Text>
          </>
        )}
      </View>

      <View style={styles.bottom}>
        {status === 'recording' ? (
          <TouchableOpacity style={styles.stopBtn} onPress={stopRecording} activeOpacity={0.85}>
            <Ionicons name="stop" size={28} color="#fff" />
            <Text style={styles.stopText}>结束会议</Text>
          </TouchableOpacity>
        ) : (
          <Text style={styles.waitText}>请稍候，正在处理音频...</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.card },
  header: { paddingTop: 56, paddingBottom: spacing.md, alignItems: 'center' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.lg, paddingHorizontal: spacing.xl },
  timer: { fontSize: 64, fontWeight: '200', color: colors.meeting, fontVariant: ['tabular-nums'] },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.meeting + '15',
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
  },
  badgeText: { fontSize: 13, color: colors.meeting, fontWeight: '600' },
  processingText: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
  bottom: { paddingHorizontal: spacing.lg, paddingBottom: 48, alignItems: 'center' },
  stopBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.cancel,
    paddingVertical: 18,
    borderRadius: radius.lg,
    width: '100%',
    ...shadow.float,
  },
  stopText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  waitText: { fontSize: 15, color: colors.textSecondary },
});

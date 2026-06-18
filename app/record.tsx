import { useRef, useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Waveform } from '../src/components/Waveform';
import { useMeetingStore } from '../src/store/meetingStore';
import { useRecordingStore } from '../src/store/recordingStore';
import { recordingService } from '../src/services/recordingService';
import { transcribeMeeting } from '../src/services/lfasr';
import { generateMeetingResult, segmentsToText } from '../src/services/llm';
import { formatDuration } from '../src/utils/format';
import { colors, radius, shadow, spacing } from '../src/theme';

export default function MeetingRecordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ resumeDur?: string }>();
  const meetingStore = useMeetingStore();
  const elapsed = useRecordingStore((s) => s.elapsed);
  const storeStartedAt = useRecordingStore((s) => s.startedAt);
  const isRecording = useRecordingStore((s) => s.isRecording);

  const [status, setStatus] = useState<'recording' | 'processing'>('recording');
  const [processingMsg, setProcessingMsg] = useState('');
  // 标记：组件卸载时是否刻意停止（结束/取消）。若为 false 则让录音在后台继续。
  const stoppingIntentionally = useRef(false);

  // 进入页面：若 service 已有活跃录音 → 重连；否则 → 新开录音
  useEffect(() => {
    const resumeDur = Number(params.resumeDur) || 0;

    if (recordingService.isActive) {
      // 重连：从其他页面回来，录音还在跑
      recordingService.syncStore();
      setStatus('recording');
      stoppingIntentionally.current = false;
    } else if (resumeDur > 0) {
      // 下滑转会议：带着短语音已录时长进入
      recordingService.start({ resumeDur }).catch((err: any) => {
        Alert.alert('录音失败', err.message);
        router.back();
      });
      setStatus('recording');
      stoppingIntentionally.current = false;
    } else {
      // 新开会录音
      recordingService.start().catch((err: any) => {
        Alert.alert('录音失败', err.message);
        router.back();
      });
      setStatus('recording');
      stoppingIntentionally.current = false;
    }

    return () => {
      // 页面卸载时：若未刻意停止，让录音在后台继续（不调用 stop）
      if (!stoppingIntentionally.current && recordingService.isActive) {
        // 不清除定时器和录音实例，后台继续跑
      }
    };
  }, []);

  const stopRecording = async () => {
    stoppingIntentionally.current = true;

    const { uri, durationSec } = await recordingService.stop();
    const totalDur = durationSec;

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
            <Text style={styles.backgroundHint}>可返回主界面操作，录音不会中断</Text>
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
            <Ionicons name="stop" size={28} color={colors.onPrimary} />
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
  backgroundHint: { fontSize: 13, color: colors.textTertiary, textAlign: 'center', marginTop: spacing.sm },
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
  stopText: { color: colors.onPrimary, fontSize: 18, fontWeight: '700' },
  waitText: { fontSize: 15, color: colors.textSecondary },
});

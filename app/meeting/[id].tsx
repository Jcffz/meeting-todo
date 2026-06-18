import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useMeetingStore } from '../../src/store/meetingStore';
import { useTodoStore } from '../../src/store/todoStore';
import { AudioPlayer } from '../../src/components/AudioPlayer';
import { exportMeetingToWord } from '../../src/services/export';
import { formatDate, formatDuration } from '../../src/utils/format';
import { colors, radius, shadow, spacing, priorityColor, priorityLabel } from '../../src/theme';

function fmtSegTime(ms: number): string {
  const total = Math.floor(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export default function MeetingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const meetings = useMeetingStore((s) => s.meetings);
  const { addMany } = useTodoStore();

  const meeting = meetings.find((m) => m.id === id);
  const [selectedTodos, setSelectedTodos] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (meeting?.extractedTodos.length) {
      setSelectedTodos(new Set(meeting.extractedTodos.map((_, i) => i)));
    }
  }, [meeting?.id]);

  if (!meeting) {
    return (
      <View style={styles.center}>
        <Text style={{ color: colors.textSecondary }}>会议不存在</Text>
      </View>
    );
  }

  const toggleTodo = (index: number) => {
    setSelectedTodos((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  const handleImport = async () => {
    setImporting(true);
    const selected = meeting.extractedTodos.filter((_, i) => selectedTodos.has(i));
    await addMany(
      selected.map((t) => ({
        title: t.title,
        description: t.description,
        priority: t.priority as 'high' | 'medium' | 'low',
        completed: false,
        source: 'meeting',
      })),
    );
    setImporting(false);
    router.back();
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportMeetingToWord(meeting);
    } catch (err: any) {
      Alert.alert('导出失败', err.message || '无法导出 Word');
    } finally {
      setExporting(false);
    }
  };

  /** 将录音保存到用户指定的本地目录 */
  const handleSaveAudio = async () => {
    if (!meeting.audioUri) {
      Alert.alert('无录音', '该会议没有原始录音文件');
      return;
    }
    setSaving(true);
    try {
      const info = await FileSystem.getInfoAsync(meeting.audioUri);
      if (!info.exists) {
        Alert.alert('文件已清理', '缓存录音已过期，无法保存');
        setSaving(false);
        return;
      }
      // 先复制到 document 目录做永久副本，再分享出去
      const name = `会议录音_${meeting.title.replace(/[\\/:*?"<>|]/g, '_')}_${Date.now()}.m4a`;
      const permUri = FileSystem.documentDirectory + name;
      await FileSystem.copyAsync({ from: meeting.audioUri, to: permUri });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(permUri, {
          mimeType: 'audio/mp4',
          dialogTitle: '选择保存位置',
          UTI: 'public.mpeg-4-audio',
        });
      } else {
        Alert.alert('已保存', `录音已保存到 App 文档目录:\n${permUri}`);
      }
    } catch (err: any) {
      Alert.alert('保存失败', err.message || '无法保存录音');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{meeting.title}</Text>
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="time" size={14} color={colors.textSecondary} />
          <Text style={styles.metaText}>{formatDuration(meeting.duration)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="calendar" size={14} color={colors.textSecondary} />
          <Text style={styles.metaText}>{formatDate(meeting.createdAt)}</Text>
        </View>
      </View>

      {/* 录音回放 */}
      {meeting.audioUri ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>原始录音</Text>
          <AudioPlayer uri={meeting.audioUri} durationHint={meeting.duration} />
        </View>
      ) : null}

      {/* 操作按钮行 */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.exportBtn} onPress={handleExport} disabled={exporting}>
          {exporting ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <>
              <Ionicons name="document-text" size={18} color={colors.primary} />
              <Text style={styles.exportText}>导出 Word</Text>
            </>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSaveAudio} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color={colors.onPrimary} />
          ) : (
            <>
              <Ionicons name="save" size={18} color={colors.onPrimary} />
              <Text style={styles.saveText}>保存录音</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* 会议纪要 */}
      {meeting.summary ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>会议纪要</Text>
          <Text style={styles.bodyText}>{meeting.summary}</Text>
        </View>
      ) : null}

      {/* 转写记录（含讲话人 + 时间） */}
      {meeting.segments?.length ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>会议记录</Text>
          {meeting.segments.map((seg, i) => (
            <View key={i} style={styles.segment}>
              <View style={styles.segHeader}>
                <Text style={styles.segSpeaker}>{seg.speaker}</Text>
                <Text style={styles.segTime}>
                  {fmtSegTime(seg.startMs)} - {fmtSegTime(seg.endMs)}
                </Text>
              </View>
              <Text style={styles.segText}>{seg.text}</Text>
            </View>
          ))}
        </View>
      ) : meeting.transcription ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>会议记录</Text>
          <Text style={styles.bodyText}>{meeting.transcription}</Text>
        </View>
      ) : null}

      {/* 提取的待办 */}
      {meeting.extractedTodos.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            提取的待办事项 ({selectedTodos.size}/{meeting.extractedTodos.length})
          </Text>
          {meeting.extractedTodos.map((todo, i) => (
            <TouchableOpacity
              key={i}
              style={[styles.todoRow, selectedTodos.has(i) && styles.todoRowSelected]}
              onPress={() => toggleTodo(i)}
            >
              <View style={[styles.checkCircle, selectedTodos.has(i) && styles.checkCircleSelected]}>
                {selectedTodos.has(i) && <Ionicons name="checkmark" size={14} color={colors.onPrimary} />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.todoTitle, !selectedTodos.has(i) && styles.todoTitleDimmed]}>
                  {todo.title}
                </Text>
                {todo.description ? <Text style={styles.todoDesc}>{todo.description}</Text> : null}
              </View>
              <View style={[styles.priorityBadge, { backgroundColor: priorityColor[todo.priority] + '20' }]}>
                <Text style={[styles.priorityText, { color: priorityColor[todo.priority] }]}>
                  {priorityLabel[todo.priority]}
                </Text>
              </View>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={[styles.importBtn, (importing || selectedTodos.size === 0) && styles.importBtnDisabled]}
            onPress={handleImport}
            disabled={importing || selectedTodos.size === 0}
          >
            {importing ? (
              <ActivityIndicator size="small" color={colors.onPrimary} />
            ) : (
              <>
                <Ionicons name="download-outline" size={20} color={colors.onPrimary} />
                <Text style={styles.importText}>导入 {selectedTodos.size} 项到待办</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {!meeting.transcription && !meeting.summary && meeting.extractedTodos.length === 0 && (
        <View style={styles.section}>
          <View style={styles.emptyResult}>
            <Ionicons name="alert-circle" size={64} color={colors.separator} />
            <Text style={styles.emptyResultText}>
              该会议尚未生成内容{'\n'}可能是转写未完成或失败
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg },
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 40, gap: spacing.lg },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  metaRow: { flexDirection: 'row', gap: spacing.md, marginTop: -spacing.sm },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: colors.textSecondary },
  // 操作按钮行
  actionRow: { flexDirection: 'row', gap: spacing.sm },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  exportText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  saveBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.success,
    borderRadius: radius.md,
    paddingVertical: 12,
  },
  saveText: { color: colors.onPrimary, fontSize: 14, fontWeight: '700' },
  // 内容区块
  section: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, ...shadow.card },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  bodyText: { fontSize: 15, color: colors.text, lineHeight: 24 },
  segment: { gap: 4 },
  segHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  segSpeaker: { fontSize: 14, fontWeight: '700', color: colors.meeting },
  segTime: { fontSize: 12, color: colors.textTertiary },
  segText: { fontSize: 15, color: colors.text, lineHeight: 22 },
  todoRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 8, paddingHorizontal: 4, borderRadius: radius.sm },
  todoRowSelected: { backgroundColor: colors.bg },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.textTertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  todoTitle: { fontSize: 15, fontWeight: '600', color: colors.text },
  todoTitleDimmed: { color: colors.textTertiary, textDecorationLine: 'line-through' },
  todoDesc: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  priorityText: { fontSize: 11, fontWeight: '700' },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 14,
    marginTop: 4,
  },
  importBtnDisabled: { opacity: 0.5 },
  importText: { color: colors.onPrimary, fontSize: 15, fontWeight: '700' },
  emptyResult: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.md },
  emptyResultText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});

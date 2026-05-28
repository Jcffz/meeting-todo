import { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMeetingStore } from '../../src/store/meetingStore';
import { useTodoStore } from '../../src/store/todoStore';
import { Meeting, ExtractedTodo } from '../../src/types';
import { formatDate, formatDuration } from '../../src/utils/format';

export default function MeetingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const meetings = useMeetingStore((s) => s.meetings);
  const meetingStore = useMeetingStore();
  const { addMany } = useTodoStore();

  const meeting = meetings.find((m) => m.id === id);
  const [selectedTodos, setSelectedTodos] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    // Select all todos by default
    if (meeting?.extractedTodos.length) {
      setSelectedTodos(new Set(meeting.extractedTodos.map((_, i) => i)));
    }
  }, [meeting?.id]);

  if (!meeting) {
    return (
      <View style={styles.center}>
        <Text style={{ color: '#999' }}>会议不存在</Text>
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
        source: meeting.id,
      })),
    );
    setImporting(false);
    router.back();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header info */}
      <Text style={styles.title}>{meeting.title}</Text>
      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={14} color="#999" />
          <Text style={styles.metaText}>{formatDuration(meeting.duration)}</Text>
        </View>
        <View style={styles.metaItem}>
          <Ionicons name="calendar-outline" size={14} color="#999" />
          <Text style={styles.metaText}>{formatDate(meeting.createdAt)}</Text>
        </View>
      </View>

      {/* Transcription */}
      {meeting.transcription ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>语音转写</Text>
          <Text style={styles.bodyText}>{meeting.transcription}</Text>
        </View>
      ) : null}

      {/* Summary */}
      {meeting.summary ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>会议纪要</Text>
          <Text style={styles.bodyText}>{meeting.summary}</Text>
        </View>
      ) : meeting.transcription ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>会议纪要</Text>
          <View style={styles.pendingBox}>
            <ActivityIndicator size="small" color="#F39C12" />
            <Text style={styles.pendingText}>会议纪要生成中...</Text>
          </View>
        </View>
      ) : null}

      {/* Extracted Todos */}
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
              <View
                style={[
                  styles.checkCircle,
                  selectedTodos.has(i) && styles.checkCircleSelected,
                ]}
              >
                {selectedTodos.has(i) && (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.todoTitle,
                    !selectedTodos.has(i) && styles.todoTitleDimmed,
                  ]}
                >
                  {todo.title}
                </Text>
                {todo.description ? (
                  <Text style={styles.todoDesc}>{todo.description}</Text>
                ) : null}
              </View>
              <View
                style={[
                  styles.priorityBadge,
                  {
                    backgroundColor:
                      todo.priority === 'high'
                        ? '#FDE8E8'
                        : todo.priority === 'medium'
                          ? '#FEF3E2'
                          : '#E8F5E9',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.priorityText,
                    {
                      color:
                        todo.priority === 'high'
                          ? '#E74C3C'
                          : todo.priority === 'medium'
                            ? '#F39C12'
                            : '#27AE60',
                    },
                  ]}
                >
                  {todo.priority === 'high' ? '高' : todo.priority === 'medium' ? '中' : '低'}
                </Text>
              </View>
            </TouchableOpacity>
          ))}

          <TouchableOpacity
            style={[styles.importBtn, importing && styles.importBtnDisabled]}
            onPress={handleImport}
            disabled={importing || selectedTodos.size === 0}
          >
            {importing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="download-outline" size={20} color="#fff" />
                <Text style={styles.importText}>
                  导入 {selectedTodos.size} 项到待办列表
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}

      {/* No results yet */}
      {!meeting.transcription && !meeting.summary && meeting.extractedTodos.length === 0 && (
        <View style={styles.section}>
          <View style={styles.emptyResult}>
            <Ionicons name="alert-circle-outline" size={48} color="#ddd" />
            <Text style={styles.emptyResultText}>
              该会议尚未生成纪要和待办事项{'\n'}可能是音频尚未处理完成
            </Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  content: { padding: 20, paddingBottom: 40, gap: 20 },
  title: { fontSize: 22, fontWeight: '700', color: '#1a1a1a' },
  metaRow: { flexDirection: 'row', gap: 16, marginTop: -12 },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 13, color: '#999' },
  section: {
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    gap: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#1a1a1a' },
  bodyText: { fontSize: 15, color: '#444', lineHeight: 24 },
  pendingBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pendingText: { fontSize: 14, color: '#F39C12' },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  todoRowSelected: { backgroundColor: '#f8fafe' },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d0d0d0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleSelected: { backgroundColor: '#4A90D9', borderColor: '#4A90D9' },
  todoTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  todoTitleDimmed: { color: '#ccc', textDecorationLine: 'line-through' },
  todoDesc: { fontSize: 13, color: '#888', marginTop: 2 },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: { fontSize: 11, fontWeight: '700' },
  importBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4A90D9',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 4,
  },
  importBtnDisabled: { backgroundColor: '#b0cef0' },
  importText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  emptyResult: { alignItems: 'center', paddingVertical: 32, gap: 12 },
  emptyResultText: { fontSize: 14, color: '#999', textAlign: 'center', lineHeight: 20 },
});

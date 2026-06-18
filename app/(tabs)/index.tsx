import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTodoStore } from '../../src/store/todoStore';
import { TodoItem } from '../../src/components/TodoItem';
import {
  PressToTalkButton,
  ReleaseAction,
} from '../../src/components/PressToTalkButton';
import { VoiceTodoSheet, Priority } from '../../src/components/VoiceTodoSheet';
import { TodoForm } from '../../src/components/TodoForm';
import { FilterTab } from '../../src/types';
import { transcribeAudio } from '../../src/services/stt';
import { voiceToTodo } from '../../src/services/llm';
import { colors, radius, spacing } from '../../src/theme';

const FILTERS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'completed', label: '已完成' },
];

interface DraftState {
  visible: boolean;
  loading: boolean;
  loadingMsg: string;
  title: string;
  description: string;
  priority: Priority;
}

const EMPTY_DRAFT: DraftState = {
  visible: false,
  loading: false,
  loadingMsg: '',
  title: '',
  description: '',
  priority: 'medium',
};

export default function TodoListScreen() {
  const router = useRouter();
  const { todos, filter, initialized, load, add, setFilter } = useTodoStore();
  const [draft, setDraft] = useState<DraftState>(EMPTY_DRAFT);
  const [formVisible, setFormVisible] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const filteredTodos = useMemo(() => {
    switch (filter) {
      case 'active':
        return todos.filter((t) => !t.completed);
      case 'completed':
        return todos.filter((t) => t.completed);
      default:
        return todos;
    }
  }, [todos, filter]);

  // 按住说话松手后的分发
  const handleResult = async (
    action: ReleaseAction,
    audioUri: string | null,
    durationSec: number,
  ) => {
    if (action === 'cancel') return;

    if (action === 'meeting') {
      // 下滑转会议：带上已录音频进入会议录音页
      router.push({
        pathname: '/record',
        params: { resumeUri: audioUri || '', resumeDur: String(durationSec) },
      });
      return;
    }

    // send：短语音 → 转写 → AI 整理 → 勾叉确认
    if (!audioUri) return;
    setDraft({ ...EMPTY_DRAFT, visible: true, loading: true, loadingMsg: '正在转写语音...' });
    try {
      const text = await transcribeAudio(audioUri, durationSec);
      if (!text.trim()) {
        setDraft((d) => ({ ...d, visible: false }));
        Alert.alert('未识别到内容', '没听清，再说一次试试');
        return;
      }
      setDraft((d) => ({ ...d, loadingMsg: '正在整理...' }));
      let title = text;
      let description = '';
      let priority: Priority = 'medium';
      try {
        const todo = await voiceToTodo(text);
        title = todo.title || text;
        description = todo.description || '';
        priority = todo.priority || 'medium';
      } catch {
        // AI 整理失败则直接用原始转写文本，仍可手动编辑确认
      }
      setDraft({ visible: true, loading: false, loadingMsg: '', title, description, priority });
    } catch (err: any) {
      setDraft((d) => ({ ...d, visible: false }));
      Alert.alert('转写失败', err.message || '语音识别出错');
    }
  };

  const confirmDraft = async (title: string, description: string, priority: Priority) => {
    await add({ title, description, priority, completed: false, source: 'voice' });
    setDraft(EMPTY_DRAFT);
  };

  if (!initialized) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* 顶部标题 + 筛选 */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.pageTitle}>待办</Text>
        </View>
        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterBtn, filter === f.key && styles.filterBtnActive]}
              onPress={() => setFilter(f.key)}
            >
              <Text style={[styles.filterText, filter === f.key && styles.filterTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={filteredTodos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <TodoItem todo={item} />}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="mic" size={80} color={colors.separator} />
            <Text style={styles.emptyText}>
              {filter === 'all'
                ? '点击下方按钮添加待办\n长按说话，说完即成待办'
                : filter === 'active'
                  ? '没有进行中的任务'
                  : '没有已完成的任务'}
            </Text>
          </View>
        }
      />

      {/* 中央偏下：按住说话 */}
      <View style={styles.talkZone} pointerEvents="box-none">
        <PressToTalkButton
          onResult={handleResult}
          onError={(msg) => Alert.alert('提示', msg)}
          onAddPress={() => setFormVisible(true)}
        />
      </View>

      <VoiceTodoSheet
        visible={draft.visible}
        loading={draft.loading}
        loadingMsg={draft.loadingMsg}
        title={draft.title}
        description={draft.description}
        priority={draft.priority}
        onCancel={() => setDraft(EMPTY_DRAFT)}
        onConfirm={confirmDraft}
      />

      <TodoForm visible={formVisible} onClose={() => setFormVisible(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg },
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    backgroundColor: colors.bg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  pageTitle: { fontSize: 32, fontWeight: '800', color: colors.text },
  filterRow: { flexDirection: 'row', gap: spacing.sm },
  filterBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  filterBtnActive: { backgroundColor: colors.primary },
  filterText: { fontSize: 14, color: colors.textSecondary },
  filterTextActive: { color: colors.onPrimary, fontWeight: '600' },
  list: { paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: 180, gap: spacing.sm },
  empty: { alignItems: 'center', paddingTop: 120, gap: spacing.md },
  emptyText: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
  talkZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 48,
    alignItems: 'center',
  },
});

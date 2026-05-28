import { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTodoStore } from '../../src/store/todoStore';
import { TodoItem } from '../../src/components/TodoItem';
import { TodoForm } from '../../src/components/TodoForm';
import { FilterTab } from '../../src/types';

const FILTERS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'active', label: '进行中' },
  { key: 'completed', label: '已完成' },
];

export default function TodoListScreen() {
  const router = useRouter();
  const { todos, filter, initialized, load, setFilter } = useTodoStore();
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

  if (!initialized) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.filterRow}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[styles.filterBtn, filter === f.key && styles.filterBtnActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text
              style={[
                styles.filterText,
                filter === f.key && styles.filterTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredTodos}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <TodoItem todo={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="checkbox-outline" size={64} color="#ddd" />
            <Text style={styles.emptyText}>
              {filter === 'all'
                ? '还没有待办事项\n点击下方按钮开始'
                : filter === 'active'
                  ? '没有进行中的任务'
                  : '没有已完成的任务'}
            </Text>
          </View>
        }
      />

      <View style={styles.fabRow}>
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push('/record')}
          activeOpacity={0.8}
        >
          <Ionicons name="mic" size={22} color="#fff" />
          <Text style={styles.fabText}>开始会议</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.fab, styles.fabSecondary]}
          onPress={() => setFormVisible(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={22} color="#4A90D9" />
          <Text style={[styles.fabText, styles.fabTextSecondary]}>手动添加</Text>
        </TouchableOpacity>
      </View>

      <TodoForm visible={formVisible} onClose={() => setFormVisible(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    gap: 8,
  },
  filterBtn: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#f0f0f0',
  },
  filterBtnActive: { backgroundColor: '#4A90D9' },
  filterText: { fontSize: 14, color: '#666' },
  filterTextActive: { color: '#fff', fontWeight: '600' },
  list: { padding: 16, paddingBottom: 120, gap: 8 },
  empty: { alignItems: 'center', paddingTop: 100 },
  emptyText: { marginTop: 16, fontSize: 16, color: '#999', textAlign: 'center', lineHeight: 24 },
  fabRow: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 12,
  },
  fab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#4A90D9',
    paddingVertical: 16,
    borderRadius: 16,
    elevation: 4,
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  fabSecondary: {
    backgroundColor: '#fff',
    borderWidth: 1.5,
    borderColor: '#4A90D9',
  },
  fabText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  fabTextSecondary: { color: '#4A90D9' },
});

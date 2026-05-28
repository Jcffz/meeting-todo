import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTodoStore } from '../../src/store/todoStore';
import { Todo } from '../../src/types';

const PRIORITY_COLORS: Record<string, string> = {
  high: '#E74C3C',
  medium: '#F39C12',
  low: '#27AE60',
};

const PRIORITY_LABELS: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export function TodoItem({ todo }: { todo: Todo }) {
  const { toggle, remove } = useTodoStore();

  return (
    <View style={[styles.card, todo.completed && styles.cardDone]}>
      <TouchableOpacity
        style={[styles.checkbox, todo.completed && styles.checkboxChecked]}
        onPress={() => toggle(todo.id)}
      >
        {todo.completed && <Ionicons name="checkmark" size={16} color="#fff" />}
      </TouchableOpacity>

      <View style={styles.content}>
        <Text
          style={[styles.title, todo.completed && styles.titleDone]}
          numberOfLines={2}
        >
          {todo.title}
        </Text>
        {todo.description ? (
          <Text style={styles.desc} numberOfLines={1}>
            {todo.description}
          </Text>
        ) : null}
        <View style={styles.meta}>
          <View
            style={[
              styles.pill,
              { backgroundColor: PRIORITY_COLORS[todo.priority] + '20' },
            ]}
          >
            <Text
              style={[styles.pillText, { color: PRIORITY_COLORS[todo.priority] }]}
            >
              {PRIORITY_LABELS[todo.priority]}
            </Text>
          </View>
          {todo.source ? (
            <View style={styles.pill}>
              <Ionicons name="mic" size={12} color="#999" />
              <Text style={styles.sourceText}>来自会议</Text>
            </View>
          ) : null}
        </View>
      </View>

      <TouchableOpacity style={styles.deleteBtn} onPress={() => remove(todo.id)}>
        <Ionicons name="trash-outline" size={18} color="#ccc" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    gap: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  cardDone: { opacity: 0.5 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#d0d0d0',
    marginTop: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#4A90D9',
    borderColor: '#4A90D9',
  },
  content: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: '#1a1a1a', lineHeight: 22 },
  titleDone: { textDecorationLine: 'line-through', color: '#aaa' },
  desc: { fontSize: 13, color: '#888', marginTop: 4 },
  meta: { flexDirection: 'row', gap: 6, marginTop: 8 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: '#f0f0f0',
  },
  pillText: { fontSize: 11, fontWeight: '600' },
  sourceText: { fontSize: 11, color: '#999' },
  deleteBtn: { padding: 4, marginTop: 2 },
});

import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTodoStore } from '../store/todoStore';
import { Todo } from '../types';

const PRIORITIES = [
  { key: 'high' as const, label: '高', color: '#E74C3C' },
  { key: 'medium' as const, label: '中', color: '#F39C12' },
  { key: 'low' as const, label: '低', color: '#27AE60' },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  editTodo?: Todo | null;
}

export function TodoForm({ visible, onClose, editTodo }: Props) {
  const { add } = useTodoStore();
  const [title, setTitle] = useState(editTodo?.title ?? '');
  const [description, setDescription] = useState(editTodo?.description ?? '');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>(
    editTodo?.priority ?? 'medium',
  );

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    await add({
      title: trimmed,
      description: description.trim() || undefined,
      priority,
      completed: false,
    });
    setTitle('');
    setDescription('');
    setPriority('medium');
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.sheetTitle}>新增待办</Text>

          <TextInput
            style={styles.input}
            placeholder="任务标题 *"
            placeholderTextColor="#bbb"
            value={title}
            onChangeText={setTitle}
            autoFocus
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="备注（选填）"
            placeholderTextColor="#bbb"
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>优先级</Text>
          <View style={styles.priorityRow}>
            {PRIORITIES.map((p) => (
              <TouchableOpacity
                key={p.key}
                style={[
                  styles.priorityBtn,
                  priority === p.key && {
                    backgroundColor: p.color + '15',
                    borderColor: p.color,
                  },
                ]}
                onPress={() => setPriority(p.key)}
              >
                <View style={[styles.dot, { backgroundColor: p.color }]} />
                <Text
                  style={[
                    styles.priorityText,
                    priority === p.key && { color: p.color, fontWeight: '700' },
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!title.trim()}
          >
            <Text style={styles.saveText}>保存</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
    gap: 16,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#ddd',
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  input: {
    borderWidth: 1,
    borderColor: '#e5e5e5',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#1a1a1a',
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  label: { fontSize: 14, fontWeight: '600', color: '#555' },
  priorityRow: { flexDirection: 'row', gap: 10 },
  priorityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#e5e5e5',
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  priorityText: { fontSize: 14, color: '#666' },
  saveBtn: {
    backgroundColor: '#4A90D9',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  saveBtnDisabled: { backgroundColor: '#b0cef0' },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

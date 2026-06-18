import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Pressable,
} from 'react-native';
import { useTodoStore } from '../store/todoStore';
import { Todo } from '../types';
import { colors, radius, spacing, shadow } from '../theme';

const PRIORITIES = [
  { key: 'high' as const, label: '高', color: colors.danger },
  { key: 'medium' as const, label: '中', color: colors.warning },
  { key: 'low' as const, label: '低', color: colors.success },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  editTodo?: Todo | null;
}

export function TodoForm({ visible, onClose, editTodo }: Props) {
  const { add, update } = useTodoStore();
  const isEdit = !!editTodo;
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');

  // 内部挂载状态：visible 关闭时先播放退场动画再卸载
  const [mounted, setMounted] = useState(visible);
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.spring(anim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 18,
        stiffness: 240,
        mass: 0.7,
      }).start();
    } else if (mounted) {
      Animated.timing(anim, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start(() => setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // 每次打开 / 切换编辑对象时同步表单内容
  useEffect(() => {
    if (visible) {
      setTitle(editTodo?.title ?? '');
      setDescription(editTodo?.description ?? '');
      setPriority(editTodo?.priority ?? 'medium');
    }
  }, [visible, editTodo?.id]);

  const handleSave = async () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    if (isEdit && editTodo) {
      await update(editTodo.id, {
        title: trimmed,
        description: description.trim() || undefined,
        priority,
      });
    } else {
      await add({
        title: trimmed,
        description: description.trim() || undefined,
        priority,
        completed: false,
      });
    }
    onClose();
  };

  if (!mounted) return null;

  const cardScale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const cardTranslate = anim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] });

  return (
    <Modal visible transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[styles.backdrop, { opacity: anim }]}>
          <Pressable style={styles.flex} onPress={onClose} />
        </Animated.View>

        <View style={styles.centerWrap} pointerEvents="box-none">
          <Animated.View
            style={[
              styles.card,
              { opacity: anim, transform: [{ scale: cardScale }, { translateY: cardTranslate }] },
            ]}
          >
            <Text style={styles.cardTitle}>{isEdit ? '编辑待办' : '新增待办'}</Text>

            <TextInput
              style={styles.input}
              placeholder="任务标题 *"
              placeholderTextColor={colors.textTertiary}
              value={title}
              onChangeText={setTitle}
              autoFocus
            />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="备注（选填）"
              placeholderTextColor={colors.textTertiary}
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

            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelText}>取消</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveBtn, !title.trim() && styles.saveBtnDisabled]}
                onPress={handleSave}
                disabled={!title.trim()}
              >
                <Text style={styles.saveText}>保存</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.35)' },
  centerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.md,
    ...shadow.float,
  },
  cardTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  input: {
    borderWidth: 1,
    borderColor: colors.separator,
    borderRadius: radius.md,
    padding: 14,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  label: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  priorityRow: { flexDirection: 'row', gap: spacing.sm },
  priorityBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.separator,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  priorityText: { fontSize: 14, color: colors.textSecondary },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  cancelBtn: {
    flex: 1,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  cancelText: { color: colors.textSecondary, fontSize: 16, fontWeight: '600' },
  saveBtn: {
    flex: 2,
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnDisabled: { backgroundColor: colors.primary + '66' },
  saveText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
});

import { useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Swipeable } from 'react-native-gesture-handler';
import { useTodoStore } from '../store/todoStore';
import { Todo } from '../types';
import { colors, radius, shadow, spacing, priorityColor } from '../theme';
import { TodoForm } from './TodoForm';

const SOURCE_LABEL: Record<string, string> = {
  voice: '语音',
  meeting: '会议',
};

export function TodoItem({ todo }: { todo: Todo }) {
  const { toggle, remove } = useTodoStore();
  const [editing, setEditing] = useState(false);
  const swipeRef = useRef<Swipeable>(null);

  const closeSwipe = () => swipeRef.current?.close();

  const openEdit = () => {
    closeSwipe();
    setEditing(true);
  };

  // 左侧（右滑露出）：编辑。按钮固定 80 小方块贴卡片边，后面垫满蓝底，跟手拖再远也不露白
  const renderLeftActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
  ) => {
    const scale = dragX.interpolate({
      inputRange: [0, 80],
      outputRange: [0.6, 1],
      extrapolate: 'clamp',
    });
    return (
      <View style={styles.leftActionWrap}>
        <TouchableOpacity
          style={styles.action}
          activeOpacity={0.8}
          onPress={openEdit}
        >
          <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
            <Text style={styles.editText} numberOfLines={1}>进入编辑</Text>
          </Animated.View>
        </TouchableOpacity>
      </View>
    );
  };

  // 右侧（左滑露出）：删除。仅露出按钮，点击才删除
  const renderRightActions = (
    _progress: Animated.AnimatedInterpolation<number>,
    dragX: Animated.AnimatedInterpolation<number>,
  ) => {
    const scale = dragX.interpolate({
      inputRange: [-80, 0],
      outputRange: [1, 0.6],
      extrapolate: 'clamp',
    });
    return (
      <TouchableOpacity
        style={[styles.action, styles.deleteAction]}
        activeOpacity={0.8}
        onPress={() => {
          closeSwipe();
          remove(todo.id);
        }}
      >
        <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
          <Ionicons name="trash" size={22} color={colors.onPrimary} />
          <Text style={styles.actionText}>删除</Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <Swipeable
        ref={swipeRef}
        renderLeftActions={renderLeftActions}
        renderRightActions={renderRightActions}
        overshootLeft={false}
        overshootRight={false}
        onSwipeableWillOpen={(direction) => {
          if (direction === 'left') openEdit();
        }}
        containerStyle={styles.swipeContainer}
      >
        <View style={[styles.card, todo.completed && styles.cardDone]}>
          <TouchableOpacity
            style={[styles.checkbox, todo.completed && styles.checkboxChecked]}
            onPress={() => toggle(todo.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            {todo.completed && <Ionicons name="checkmark" size={15} color={colors.onPrimary} />}
          </TouchableOpacity>

          <View style={styles.content}>
            <Text style={[styles.title, todo.completed && styles.titleDone]} numberOfLines={3}>
              {todo.title}
            </Text>
            {todo.description ? (
              <Text style={styles.desc} numberOfLines={2}>
                {todo.description}
              </Text>
            ) : null}
            {todo.source && SOURCE_LABEL[todo.source] ? (
              <View style={styles.pill}>
                <Ionicons
                  name={todo.source === 'meeting' ? 'people' : 'mic'}
                  size={11}
                  color={colors.textSecondary}
                />
                <Text style={styles.sourceText}>{SOURCE_LABEL[todo.source]}</Text>
              </View>
            ) : null}
          </View>

          {/* 优先级圆点 — 卡片右侧居中 */}
          <View style={[styles.priorityDot, { backgroundColor: priorityColor[todo.priority] }]} />
        </View>
      </Swipeable>

      <TodoForm visible={editing} onClose={() => setEditing(false)} editTodo={todo} />
    </>
  );
}

const styles = StyleSheet.create({
  swipeContainer: { borderRadius: radius.md },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.card,
    padding: spacing.md,
    borderRadius: radius.md,
    gap: spacing.sm,
    ...shadow.card,
  },
  cardDone: { opacity: 0.5 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.textTertiary,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: colors.primary, borderColor: colors.primary },
  content: { flex: 1 },
  title: { fontSize: 16, fontWeight: '600', color: colors.text, lineHeight: 22 },
  titleDone: { textDecorationLine: 'line-through', color: colors.textSecondary },
  desc: { fontSize: 13, color: colors.textSecondary, marginTop: 3, lineHeight: 18 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
  },
  sourceText: { fontSize: 11, color: colors.textSecondary },
  priorityDot: { width: 10, height: 10, borderRadius: 5, alignSelf: 'center' },
  action: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 96,
  },
  // 编辑：整片侧滑区垫满页面底色，文字靠屏幕左缘，一开始右滑就能看到；拖再远也是同色不露杂色
  leftActionWrap: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    marginRight: spacing.sm,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  deleteAction: {
    backgroundColor: colors.danger,
    marginLeft: spacing.sm,
    borderRadius: radius.md,
  },
  actionText: { color: colors.onPrimary, fontSize: 12, fontWeight: '600', marginTop: 4 },
  editText: { color: colors.textBody, fontSize: 12, fontWeight: '600', marginTop: 4 },
});

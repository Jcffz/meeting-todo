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

// 编辑侧滑过此距离（松手）即弹出编辑卡片。须小于按钮宽度(80)，否则 overshoot 关闭时永远到不了
// 编辑侧滑过此距离（松手）即弹出编辑卡片。开了 overshootLeft 跟手不限位，阈值可放大
const EDIT_OPEN_THRESHOLD = 130;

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
          <Ionicons name="trash-outline" size={22} color="#fff" />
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
        leftThreshold={EDIT_OPEN_THRESHOLD}
        rightThreshold={40}
        overshootLeft={true}
        overshootFriction={1}
        overshootRight={false}
        onSwipeableWillOpen={(direction) => {
          // 编辑侧滑到底（越过阈值）即直接弹出编辑卡片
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
            {todo.completed && <Ionicons name="checkmark" size={15} color="#fff" />}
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
            <View style={styles.meta}>
              <View style={[styles.priorityDot, { backgroundColor: priorityColor[todo.priority] }]} />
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
          </View>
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
    gap: spacing.md,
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
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  priorityDot: { width: 8, height: 8, borderRadius: 4 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
  },
  sourceText: { fontSize: 11, color: colors.textSecondary },
  action: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 96,
    paddingLeft: spacing.md,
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
  actionText: { color: '#fff', fontSize: 12, fontWeight: '600', marginTop: 4 },
  editText: { color: '#48484A', fontSize: 12, fontWeight: '600', marginTop: 4 },
});

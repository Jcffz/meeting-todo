import { useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import { Ionicons } from '@expo/vector-icons';
import { Meeting } from '../types';
import { formatDate, formatDuration } from '../utils/format';
import { colors, radius, shadow, spacing } from '../theme';

interface Props {
  meeting: Meeting;
  onPress: () => void;
  onDelete: () => void;
}

export function MeetingCard({ meeting, onPress, onDelete }: Props) {
  const hasResult = meeting.summary.length > 0;
  const swipeRef = useRef<Swipeable>(null);

  const closeSwipe = () => swipeRef.current?.close();

  // 左滑露出删除（与 TodoItem 删除手势一致）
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
        style={styles.deleteAction}
        activeOpacity={0.8}
        onPress={() => {
          closeSwipe();
          onDelete();
        }}
      >
        <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
          <Ionicons name="trash" size={22} color={colors.onPrimary} />
          <Text style={styles.deleteText}>删除</Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      overshootLeft={false}
      containerStyle={styles.swipeContainer}
    >
      <TouchableOpacity style={styles.card} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.iconBox}>
          <Ionicons
            name={hasResult ? 'document-text' : 'hourglass'}
            size={22}
            color={hasResult ? colors.primary : colors.warning}
          />
        </View>
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {meeting.title || '未命名会议'}
          </Text>
          <View style={styles.meta}>
            <Ionicons name="time" size={13} color={colors.textSecondary} />
            <Text style={styles.metaText}>{formatDuration(meeting.duration)}</Text>
            <Text style={styles.metaDot}> · </Text>
            <Text style={styles.metaText}>{formatDate(meeting.createdAt)}</Text>
          </View>
          {hasResult ? (
            <Text style={styles.preview} numberOfLines={2}>
              {meeting.summary}
            </Text>
          ) : (
            <Text style={styles.pendingText}>处理中...</Text>
          )}
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.separator} />
      </TouchableOpacity>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  swipeContainer: { borderRadius: radius.md },
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.card,
    padding: 14,
    borderRadius: radius.md,
    gap: spacing.sm,
    ...shadow.card,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600', color: colors.text },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 },
  metaText: { fontSize: 12, color: colors.textSecondary },
  metaDot: { fontSize: 12, color: colors.textTertiary },
  preview: { fontSize: 13, color: colors.textBody, marginTop: 6, lineHeight: 18 },
  pendingText: { fontSize: 13, color: colors.warning, marginTop: 6, fontStyle: 'italic' },
  // 左滑删除（与 TodoItem 一致）
  deleteAction: {
    backgroundColor: colors.danger,
    marginLeft: spacing.sm,
    borderRadius: radius.md,
    justifyContent: 'center',
    alignItems: 'center',
    width: 96,
  },
  deleteText: { color: colors.onPrimary, fontSize: 12, fontWeight: '600', marginTop: 4 },
});

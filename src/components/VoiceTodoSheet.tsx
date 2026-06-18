import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, shadow, spacing, priorityColor, priorityLabel } from '../theme';

export type Priority = 'high' | 'medium' | 'low';

interface Props {
  visible: boolean;
  loading: boolean; // 转写/AI 处理中
  loadingMsg?: string;
  // 转写后的初始内容
  title: string;
  description: string;
  priority: Priority;
  // 左叉取消 / 右勾确认
  onCancel: () => void;
  onConfirm: (title: string, description: string, priority: Priority) => void;
}

/**
 * 语音转文字确认条：参考微信「语音转文字」。
 * 内容可编辑，左叉取消、右勾入待办。
 */
export function VoiceTodoSheet({
  visible,
  loading,
  loadingMsg,
  title,
  description,
  priority,
  onCancel,
  onConfirm,
}: Props) {
  const [editTitle, setEditTitle] = useState(title);
  const [editDesc, setEditDesc] = useState(description);
  const [editPriority, setEditPriority] = useState<Priority>(priority);

  // 外部内容变化时同步（转写完成后回填）
  useEffect(() => setEditTitle(title), [title]);
  useEffect(() => setEditDesc(description), [description]);
  useEffect(() => setEditPriority(priority), [priority]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.kav}
        >
          <View style={styles.sheet}>
            {loading ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={styles.loadingText}>{loadingMsg || '正在识别...'}</Text>
              </View>
            ) : (
              <>
                <View style={styles.handle} />
                <Text style={styles.sheetTitle}>确认待办</Text>

                <TextInput
                  style={styles.titleInput}
                  value={editTitle}
                  onChangeText={setEditTitle}
                  placeholder="待办内容"
                  placeholderTextColor={colors.textTertiary}
                  multiline
                  autoFocus
                />
                <TextInput
                  style={styles.descInput}
                  value={editDesc}
                  onChangeText={setEditDesc}
                  placeholder="备注（可选）"
                  placeholderTextColor={colors.textTertiary}
                  multiline
                />

                {/* 优先级选择 */}
                <View style={styles.priorityRow}>
                  {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                    <TouchableOpacity
                      key={p}
                      style={[
                        styles.priorityPill,
                        editPriority === p && {
                          backgroundColor: priorityColor[p] + '20',
                          borderColor: priorityColor[p],
                        },
                      ]}
                      onPress={() => setEditPriority(p)}
                    >
                      <View style={[styles.dot, { backgroundColor: priorityColor[p] }]} />
                      <Text
                        style={[
                          styles.priorityText,
                          editPriority === p && { color: priorityColor[p], fontWeight: '700' },
                        ]}
                      >
                        {priorityLabel[p]}优先级
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* 左叉 / 右勾 */}
                <View style={styles.actions}>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.cancelBtn]}
                    onPress={onCancel}
                  >
                    <Ionicons name="close" size={28} color={colors.cancel} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.actionBtn, styles.confirmBtn]}
                    onPress={() => onConfirm(editTitle.trim(), editDesc.trim(), editPriority)}
                    disabled={!editTitle.trim()}
                  >
                    <Ionicons name="checkmark" size={28} color={colors.onPrimary} />
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'flex-end' },
  kav: { width: '100%' },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
    ...shadow.float,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.separator,
    alignSelf: 'center',
  },
  sheetTitle: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  loadingBox: { paddingVertical: spacing.xl, alignItems: 'center', gap: spacing.md },
  loadingText: { fontSize: 15, color: colors.textSecondary },
  titleInput: {
    fontSize: 18,
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 56,
  },
  descInput: {
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.bg,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 44,
  },
  priorityRow: { flexDirection: 'row', gap: spacing.sm },
  priorityPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.separator,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  priorityText: { fontSize: 13, color: colors.textSecondary },
  actions: { flexDirection: 'row', justifyContent: 'center', gap: spacing.xl, marginTop: spacing.sm },
  actionBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: { backgroundColor: colors.card, borderWidth: 2, borderColor: colors.cancel },
  confirmBtn: { backgroundColor: colors.success },
});

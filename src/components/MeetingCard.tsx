import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Meeting } from '../types';
import { formatDate, formatDuration } from '../utils/format';

interface Props {
  meeting: Meeting;
  onPress: () => void;
  onDelete: () => void;
}

export function MeetingCard({ meeting, onPress, onDelete }: Props) {
  const hasResult = meeting.summary.length > 0;

  return (
    <View style={styles.card}>
      <TouchableOpacity style={styles.main} onPress={onPress} activeOpacity={0.7}>
        <View style={styles.iconBox}>
          <Ionicons
            name={hasResult ? 'document-text' : 'hourglass'}
            size={22}
            color={hasResult ? '#4A90D9' : '#F39C12'}
          />
        </View>
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {meeting.title || '未命名会议'}
          </Text>
          <View style={styles.meta}>
            <Ionicons name="time-outline" size={13} color="#999" />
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
        <Ionicons name="chevron-forward" size={20} color="#ccc" />
      </TouchableOpacity>
      <TouchableOpacity
        style={styles.deleteHit}
        onPress={onDelete}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="trash-outline" size={16} color="#ccc" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  main: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#f0f4ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { flex: 1 },
  title: { fontSize: 15, fontWeight: '600', color: '#1a1a1a' },
  meta: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 },
  metaText: { fontSize: 12, color: '#999' },
  metaDot: { fontSize: 12, color: '#ccc' },
  preview: { fontSize: 13, color: '#666', marginTop: 6, lineHeight: 18 },
  pendingText: { fontSize: 13, color: '#F39C12', marginTop: 6, fontStyle: 'italic' },
  deleteHit: { position: 'absolute', top: 8, right: 8, padding: 6, zIndex: 1 },
});

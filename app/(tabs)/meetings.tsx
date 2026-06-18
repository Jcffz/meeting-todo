import { useEffect, useState } from 'react';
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
import { useMeetingStore } from '../../src/store/meetingStore';
import { useRecordingStore } from '../../src/store/recordingStore';
import { MeetingCard } from '../../src/components/MeetingCard';
import { formatDuration } from '../../src/utils/format';
import { colors, radius, spacing } from '../../src/theme';

function RecordingBanner() {
  const router = useRouter();
  const elapsed = useRecordingStore((s) => s.elapsed);
  const isRecording = useRecordingStore((s) => s.isRecording);
  const [dotVisible, setDotVisible] = useState(true);

  // 红点闪烁：正在录制中
  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setDotVisible((v) => !v), 800);
    return () => clearInterval(t);
  }, [isRecording]);

  if (!isRecording) return null;

  return (
    <TouchableOpacity
      style={styles.banner}
      activeOpacity={0.85}
      onPress={() => router.push('/record')}
    >
      <View style={styles.bannerLeft}>
        <View style={[styles.dot, { opacity: dotVisible ? 1 : 0.3 }]} />
        <Text style={styles.bannerTitle}>正在录音</Text>
      </View>
      <View style={styles.bannerRight}>
        <Text style={styles.bannerTime}>{formatDuration(elapsed)}</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.cancel} />
      </View>
    </TouchableOpacity>
  );
}

export default function MeetingsScreen() {
  const router = useRouter();
  const { meetings, initialized, load, remove } = useMeetingStore();

  useEffect(() => {
    load();
  }, []);

  const handleDelete = (id: string) => {
    Alert.alert('删除会议', '确定要删除这条会议记录吗？', [
      { text: '取消', style: 'cancel' },
      { text: '删除', style: 'destructive', onPress: () => remove(id) },
    ]);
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
      <RecordingBanner />
      <FlatList
        data={meetings}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <MeetingCard
            meeting={item}
            onPress={() => router.push(`/meeting/${item.id}`)}
            onDelete={() => handleDelete(item.id)}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="mic" size={80} color={colors.separator} />
            <Text style={styles.emptyText}>
              还没有会议记录{'\n'}在首页按住说话按钮下滑即可开始会议录音
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: colors.bg },
  // 正在录音横幅
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.cancel,
  },
  bannerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.cancel,
  },
  bannerTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  bannerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  bannerTime: { fontSize: 14, fontWeight: '600', color: colors.cancel, fontVariant: ['tabular-nums'] },
  // 列表
  list: { padding: spacing.md, paddingTop: spacing.lg, gap: spacing.sm, paddingBottom: 24 },
  empty: { alignItems: 'center', paddingTop: 100 },
  emptyText: { marginTop: spacing.md, fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24 },
});

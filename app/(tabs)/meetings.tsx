import { useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useMeetingStore } from '../../src/store/meetingStore';
import { MeetingCard } from '../../src/components/MeetingCard';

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
        <ActivityIndicator size="large" color="#4A90D9" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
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
            <Ionicons name="mic-outline" size={64} color="#ddd" />
            <Text style={styles.emptyText}>
              还没有会议记录{'\n'}在首页按住说话按钮下滑即可开始会议录音
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  container: { flex: 1, backgroundColor: '#f5f6fa' },
  list: { padding: 16, gap: 12, paddingBottom: 24 },
  empty: { alignItems: 'center', paddingTop: 100 },
  emptyText: { marginTop: 16, fontSize: 16, color: '#999', textAlign: 'center', lineHeight: 24 },
});

import { useEffect, useRef, useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, LayoutChangeEvent } from 'react-native';
import { Audio, AVPlaybackStatus } from 'expo-av';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';

function fmt(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface Props {
  uri: string;
  durationHint?: number;
}

export function AudioPlayer({ uri, durationHint }: Props) {
  const sound = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState((durationHint ?? 0) * 1000);
  const [loaded, setLoaded] = useState(false);
  const [barW, setBarW] = useState(0);

  const load = useCallback(async () => {
    try {
      if (sound.current) await sound.current.unloadAsync();
      const { sound: s, status } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: false },
        (stat: AVPlaybackStatus) => {
          if (!stat.isLoaded) return;
          setPosition(stat.positionMillis);
          if (stat.didJustFinish) {
            setPlaying(false);
            setPosition(stat.durationMillis ?? 0);
            s.setPositionAsync(0);
          }
        },
      );
      sound.current = s;
      if (status.isLoaded) {
        setDuration(status.durationMillis || (durationHint ?? 0) * 1000);
      }
      setLoaded(true);
    } catch {
      /* 文件不存在等 */
    }
  }, [uri, durationHint]);

  useEffect(() => {
    load();
    return () => { sound.current?.unloadAsync().catch(() => {}); };
  }, [load]);

  const toggle = async () => {
    if (!sound.current) return;
    if (playing) {
      await sound.current.pauseAsync();
      setPlaying(false);
    } else {
      if (position >= duration) {
        await sound.current.setPositionAsync(0);
        setPosition(0);
      }
      await sound.current.playAsync();
      setPlaying(true);
    }
  };

  const seek = async (x: number) => {
    if (!sound.current || !barW || duration <= 0) return;
    const ms = Math.max(0, Math.min(1, x / barW)) * duration;
    await sound.current.setPositionAsync(ms);
    setPosition(ms);
  };

  if (!loaded) return null;

  const prog = duration > 0 ? position / duration : 0;

  return (
    <View style={styles.row}>
      {/* 播放/暂停 */}
      <TouchableOpacity style={styles.btn} onPress={toggle} activeOpacity={0.6}>
        <Ionicons
          name={playing ? 'pause' : 'play'}
          size={18}
          color={colors.primary}
        />
      </TouchableOpacity>

      {/* 当前时间 */}
      <Text style={styles.time}>{fmt(position / 1000)}</Text>

      {/* 进度条 */}
      <TouchableOpacity
        style={styles.track}
        activeOpacity={0.95}
        onPress={(e) => seek(e.nativeEvent.locationX)}
        onLayout={(e: LayoutChangeEvent) => setBarW(e.nativeEvent.layout.width)}
      >
        <View style={[styles.fill, { width: `${prog * 100}%` as any }]} />
      </TouchableOpacity>

      {/* 总时长 */}
      <Text style={styles.time}>{fmt(duration / 1000)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  time: {
    fontSize: 12,
    color: colors.textTertiary,
    fontVariant: ['tabular-nums'],
    minWidth: 36,
  },
  track: {
    flex: 1,
    height: 24, // 触摸区
    justifyContent: 'center',
  },
  fill: {
    height: 3,
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
});

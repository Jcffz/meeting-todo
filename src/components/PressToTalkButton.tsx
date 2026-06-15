import { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  Animated,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { colors, radius, shadow, spacing } from '../theme';

const { width: SCREEN_W } = Dimensions.get('window');

// 手势阈值：相对按下点的位移（向上为负）
const CANCEL_THRESHOLD = -120; // 上滑超过则取消
const MEETING_THRESHOLD = 80; // 下滑超过则转会议长录音

export type ReleaseAction = 'send' | 'cancel' | 'meeting';

const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.wav',
    outputFormat: Audio.AndroidOutputFormat.DEFAULT,
    audioEncoder: Audio.AndroidAudioEncoder.DEFAULT,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  ios: {
    extension: '.wav',
    outputFormat: Audio.IOSOutputFormat.LINEARPCM,
    audioQuality: Audio.IOSAudioQuality.MAX,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: 'audio/wav', bitsPerSecond: 256000 },
};

type Hint = 'idle' | 'recording' | 'cancel' | 'meeting';

interface Props {
  // send: 短语音录完;  meeting: 用户下滑转会议(返回已录音频+时长)
  onResult: (action: ReleaseAction, audioUri: string | null, durationSec: number) => void;
  onError: (msg: string) => void;
}

export function PressToTalkButton({ onResult, onError }: Props) {
  const recording = useRef<Audio.Recording | null>(null);
  const startedAt = useRef<number>(0);
  const hintRef = useRef<Hint>('idle');
  const [hint, setHint] = useState<Hint>('idle');
  const scale = useRef(new Animated.Value(1)).current;

  const setHintState = (h: Hint) => {
    hintRef.current = h;
    setHint(h);
  };

  useEffect(() => {
    return () => {
      // 卸载时确保录音停止
      recording.current?.stopAndUnloadAsync().catch(() => {});
    };
  }, []);

  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) {
        onError('请在系统设置中允许麦克风权限');
        setHintState('idle');
        return;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      await rec.prepareToRecordAsync(RECORDING_OPTIONS);
      await rec.startAsync();
      recording.current = rec;
      startedAt.current = Date.now();
    } catch (err: any) {
      onError(err.message || '录音启动失败');
      setHintState('idle');
    }
  };

  const finishRecording = async (action: ReleaseAction) => {
    const rec = recording.current;
    recording.current = null;
    const durationSec = Math.round((Date.now() - startedAt.current) / 1000);

    if (!rec) {
      onResult(action, null, 0);
      return;
    }
    try {
      await rec.stopAndUnloadAsync();
    } catch {
      /* ignore */
    }
    const uri = rec.getURI();

    if (action === 'cancel') {
      onResult('cancel', null, 0);
      return;
    }
    onResult(action, uri, durationSec);
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderGrant: () => {
        setHintState('recording');
        Animated.spring(scale, { toValue: 1.15, useNativeDriver: true }).start();
        startRecording();
      },

      onPanResponderMove: (_evt, gesture) => {
        const dy = gesture.dy;
        if (dy < CANCEL_THRESHOLD) {
          if (hintRef.current !== 'cancel') setHintState('cancel');
        } else if (dy > MEETING_THRESHOLD) {
          if (hintRef.current !== 'meeting') setHintState('meeting');
        } else {
          if (hintRef.current !== 'recording') setHintState('recording');
        }
      },

      onPanResponderRelease: () => {
        Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
        const action: ReleaseAction =
          hintRef.current === 'cancel'
            ? 'cancel'
            : hintRef.current === 'meeting'
              ? 'meeting'
              : 'send';
        setHintState('idle');
        finishRecording(action);
      },

      onPanResponderTerminate: () => {
        Animated.spring(scale, { toValue: 1, useNativeDriver: true }).start();
        setHintState('idle');
        finishRecording('cancel');
      },
    }),
  ).current;

  const active = hint !== 'idle';

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {/* 录音时的浮层提示 */}
      {active && <FloatingHint hint={hint} />}

      <Animated.View style={[styles.btnWrap, { transform: [{ scale }] }]}>
        <View
          style={[
            styles.btn,
            hint === 'cancel' && styles.btnCancel,
            hint === 'meeting' && styles.btnMeeting,
            active && hint === 'recording' && styles.btnRecording,
          ]}
          {...panResponder.panHandlers}
        >
          <Ionicons
            name={
              hint === 'cancel'
                ? 'close'
                : hint === 'meeting'
                  ? 'people'
                  : 'mic'
            }
            size={30}
            color="#fff"
          />
        </View>
      </Animated.View>
      <Text style={styles.label}>
        {active ? '松开发送 · 上滑取消 · 下滑转会议' : '按住说话'}
      </Text>
    </View>
  );
}

function FloatingHint({ hint }: { hint: Hint }) {
  let text = '松开 添加待办';
  let bg = colors.primary;
  let icon: any = 'arrow-up';
  if (hint === 'cancel') {
    text = '松开 取消';
    bg = colors.cancel;
    icon = 'close';
  } else if (hint === 'meeting') {
    text = '松开 进入会议录音';
    bg = colors.meeting;
    icon = 'people';
  }
  return (
    <View style={styles.hintCard} pointerEvents="none">
      <View style={[styles.hintBubble, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={20} color="#fff" />
        <Text style={styles.hintText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  btnWrap: { ...shadow.float },
  btn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRecording: { backgroundColor: colors.primaryDark },
  btnCancel: { backgroundColor: colors.cancel },
  btnMeeting: { backgroundColor: colors.meeting },
  label: {
    marginTop: spacing.sm,
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  hintCard: {
    position: 'absolute',
    bottom: 110,
    width: SCREEN_W,
    alignItems: 'center',
  },
  hintBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    ...shadow.float,
  },
  hintText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});

import { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  Animated,
  Dimensions,
  Vibration,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { colors, radius, shadow, spacing } from '../theme';

const { width: SCREEN_W } = Dimensions.get('window');

// 手势阈值：相对按下点的位移（向上为负）
const CANCEL_THRESHOLD = -120; // 上滑超过则取消
const MEETING_THRESHOLD = 80; // 下滑超过则转会议长录音
const LONG_PRESS_MS = 300; // 长按超过 300ms 才进入录音；短按则视为「添加待办」。
                           // 300ms 是「点」与「按」的甜点位：足够区分误触，又几乎即时进录音。

export type ReleaseAction = 'send' | 'cancel' | 'meeting';

// 统一录 m4a/AAC：Android 上 expo-av 录不出真 WAV/PCM，而讯飞 LFASR 接受 m4a。
const RECORDING_OPTIONS: Audio.RecordingOptions = {
  android: {
    extension: '.m4a',
    outputFormat: Audio.AndroidOutputFormat.MPEG_4,
    audioEncoder: Audio.AndroidAudioEncoder.AAC,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  ios: {
    extension: '.m4a',
    outputFormat: Audio.IOSOutputFormat.MPEG4AAC,
    audioQuality: Audio.IOSAudioQuality.MAX,
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 256000,
  },
  web: { mimeType: 'audio/mp4', bitsPerSecond: 256000 },
};

type Hint = 'idle' | 'pressing' | 'recording' | 'cancel' | 'meeting';

interface Props {
  // send: 短语音录完;  meeting: 用户下滑转会议(返回已录音频+时长)
  onResult: (action: ReleaseAction, audioUri: string | null, durationSec: number) => void;
  onError: (msg: string) => void;
  // 短按（未达长按时长即松手）触发：打开手动添加待办表单
  onAddPress: () => void;
}

export function PressToTalkButton({ onResult, onError, onAddPress }: Props) {
  const recording = useRef<Audio.Recording | null>(null);
  const startedAt = useRef<number>(0);
  const hintRef = useRef<Hint>('idle');
  const [hint, setHint] = useState<Hint>('idle');
  const scale = useRef(new Animated.Value(1)).current;
  // 呼吸动画：idle 时按钮以约 5 秒周期微微起伏，像在"呼吸"，引导目光自然落上去
  const breath = useRef(new Animated.Value(1)).current;

  // 长按计时器：按下后 LONG_PRESS_MS 内未松手才真正开始录音
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 是否已进入录音态（长按已触发）。短按松手时据此区分「添加」还是「发送录音」
  const recordingArmed = useRef(false);
  // 在录音真正启动前就松手的情况，用于中止异步的 startRecording
  const releasedBeforeStart = useRef(false);

  const setHintState = (h: Hint) => {
    hintRef.current = h;
    setHint(h);
  };

  const clearLongPressTimer = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  useEffect(() => {
    // 呼吸动画：idle 时按钮以约 5s 周期微微起伏，引导目光自然落上去
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1.04, duration: 2500, useNativeDriver: true }),
        Animated.timing(breath, { toValue: 1, duration: 2500, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
      clearLongPressTimer();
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
      // 申请权限期间用户可能已松手，放弃本次录音
      if (releasedBeforeStart.current) return;
      // 清理任何残留的录音对象，避免「Only one Recording can be prepared」冲突
      if (recording.current) {
        await recording.current.stopAndUnloadAsync().catch(() => {});
        recording.current = null;
      }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });
      const rec = new Audio.Recording();
      // 创建后立刻挂到 ref：即便随后松手，也能在收尾里找到并卸载它
      recording.current = rec;
      await rec.prepareToRecordAsync(RECORDING_OPTIONS);
      if (releasedBeforeStart.current) {
        // 准备期间已松手：卸载并清空，不进入录音
        recording.current = null;
        await rec.stopAndUnloadAsync().catch(() => {});
        return;
      }
      await rec.startAsync();
      startedAt.current = Date.now();
    } catch (err: any) {
      // 准备/启动失败时清理，避免对象残留影响下一次
      const rec = recording.current;
      recording.current = null;
      await rec?.stopAndUnloadAsync().catch(() => {});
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
    let uri: string | null = null;
    try {
      uri = rec.getURI();
      await rec.stopAndUnloadAsync();
    } catch {
      /* ignore */
    }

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
        releasedBeforeStart.current = false;
        recordingArmed.current = false;
        // 先进入「按住中」提示，等待长按计时
        setHintState('pressing');
        Animated.spring(scale, { toValue: 1.15, useNativeDriver: true }).start();
        clearLongPressTimer();
        longPressTimer.current = setTimeout(() => {
          // 长按达标：进入录音态
          recordingArmed.current = true;
          Vibration.vibrate(30); // 轻震一下提示已开始录音
          setHintState('recording');
          startRecording();
        }, LONG_PRESS_MS);
      },

      onPanResponderMove: (_evt, gesture) => {
        // 录音尚未触发（仍在长按计时中）不响应滑动手势
        if (!recordingArmed.current) return;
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
        clearLongPressTimer();

        // 未达长按时长就松手 → 视为短按「添加待办」
        if (!recordingArmed.current) {
          releasedBeforeStart.current = true;
          setHintState('idle');
          onAddPress();
          return;
        }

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
        clearLongPressTimer();
        const wasArmed = recordingArmed.current;
        releasedBeforeStart.current = true;
        setHintState('idle');
        // 已开始录音才需要收尾；否则当作误触，不打开表单
        if (wasArmed) finishRecording('cancel');
      },
    }),
  ).current;

  const isRecording = hint === 'recording' || hint === 'cancel' || hint === 'meeting';

  return (
    <View style={styles.wrap} pointerEvents="box-none">
      {/* 录音时的浮层提示（按住计时阶段不显示） */}
      {isRecording && <FloatingHint hint={hint} />}

      <Animated.View style={[styles.btnWrap, { transform: [{ scale: Animated.multiply(scale, breath) }] }]}>
        <View
          style={[
            styles.btn,
            hint === 'cancel' && styles.btnCancel,
            hint === 'meeting' && styles.btnMeeting,
            hint === 'recording' && styles.btnRecording,
          ]}
          {...panResponder.panHandlers}
        >
          <Ionicons
            name={
              hint === 'cancel'
                ? 'close'
                : hint === 'meeting'
                  ? 'people'
                  : isRecording
                    ? 'mic'
                    : 'add'
            }
            size={isRecording ? 30 : 34}
            color={colors.onPrimary}
          />
        </View>
      </Animated.View>
      <Text style={styles.label}>
        {isRecording
          ? '松开发送 · 上滑取消 · 下滑转会议'
          : hint === 'pressing'
            ? '继续按住录音 · 松开添加待办'
            : '点击添加 · 长按说话'}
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
        <Ionicons name={icon} size={20} color={colors.onPrimary} />
        <Text style={styles.hintText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  btnWrap: {
    // 比普通 float 更柔的光晕：模糊半径更大、不透明度更低，制造"呼吸感"光晕
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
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
  hintText: { color: colors.onPrimary, fontSize: 15, fontWeight: '600' },
});

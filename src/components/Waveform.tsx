import { useEffect, useRef } from 'react';
import { View, StyleSheet } from 'react-native';
import { colors } from '../theme';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

const BAR_COUNT = 20;

function randomHeight() {
  return Math.random() * 0.7 + 0.3; // 0.3 ~ 1.0
}

export function Waveform({ active }: { active: boolean }) {
  const bars = useRef(Array.from({ length: BAR_COUNT }, randomHeight)).current;

  return (
    <View style={styles.container}>
      {bars.map((baseHeight, i) => (
        <WaveformBar key={i} baseHeight={baseHeight} active={active} index={i} />
      ))}
    </View>
  );
}

function WaveformBar({
  baseHeight,
  active,
  index,
}: {
  baseHeight: number;
  active: boolean;
  index: number;
}) {
  const scale = useSharedValue(active ? baseHeight : 0.2);

  useEffect(() => {
    if (active) {
      const delay = index * 80;
      const timer = setTimeout(() => {
        scale.value = withRepeat(
          withTiming(baseHeight * 1.5, {
            duration: 400 + Math.random() * 300,
            easing: Easing.inOut(Easing.ease),
          }),
          -1,
          true,
        );
      }, delay);
      return () => clearTimeout(timer);
    } else {
      scale.value = withTiming(0.2, { duration: 300 });
    }
  }, [active]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.bar,
        animatedStyle,
        { opacity: active ? 1 : 0.3 },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: 80,
  },
  bar: {
    width: 4,
    height: 40,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
});

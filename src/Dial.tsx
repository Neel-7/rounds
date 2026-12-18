import React, { useContext, useLayoutEffect, useMemo, useRef } from 'react';
import { View, Image, Pressable, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { detents, dialAngle, turnDial } from './rotary';
import { Feedback, Icon, Metrics, ink, orange, Label, row } from './ui';

const Graduations = React.memo(function Graduations({ size }: { size: number }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width={size} height={size} viewBox="0 0 360 360">
      {Array.from({ length: 61 }, (_, i) => {
        const a = ((i * 4 - 120) * Math.PI) / 180,
          r = i % 5 === 0 ? 151 : 162;
        return (
          <Line
            key={i}
            x1={180 + r * Math.sin(a)}
            y1={180 - r * Math.cos(a)}
            x2={180 + 176 * Math.sin(a)}
            y2={180 - 176 * Math.cos(a)}
            stroke={ink}
            strokeWidth={i % 5 === 0 ? 3.3 : 1.6}
          />
        );
      })}
    </Svg>
  );
});

type Props = {
  value: number;
  onChange: (value: number) => void;
  unit?: number;
  count?: boolean;
  maxSize?: number;
};
export function Dial({ value, onChange, unit = 1, count = false, maxSize = 395 }: Props) {
  const { height, width, reduce } = useContext(Metrics);
  const feedback = useContext(Feedback);
  const size = Math.min(
    width,
    Math.max(145, height * (count ? 0.442 : height < 635 ? 0.36 : 0.401)),
    maxSize,
  );
  const d = size * 0.79;
  const angle = useSharedValue(dialAngle(value, count));
  const position = useSharedValue(value);
  const sent = useSharedValue(value);
  const queued = useSharedValue(false);
  const postedAt = useSharedValue(0);
  const last = useSharedValue(0),
    rest = useSharedValue(0),
    time = useSharedValue(0);
  const change = useRef(onChange);
  useLayoutEffect(() => {
    change.current = onChange;
    return () => {
      change.current = () => {};
    };
  }, [onChange]);
  const gesture = useMemo(() => {
    const publish = (next: number) => {
      queued.value = false;
      change.current(next);
      feedback();
    };
    return Gesture.Pan()
      .minDistance(1)
      .maxPointers(1)
      .onBegin((e) => {
        cancelAnimation(angle);
        angle.value = count ? dialAngle(position.value, true) : (Math.round(angle.value / 12) % 30) * 12;
        const x = e.x - d / 2,
          y = e.y - d / 2;
        last.value = Math.atan2(y, x);
        time.value = x * x + y * y > d * d * 0.008 ? Date.now() : 0;
        rest.value = 0;
        postedAt.value = 0;
      })
      .onUpdate((e) => {
        const x = e.x - d / 2,
          y = e.y - d / 2;
        const current = Math.atan2(y, x),
          now = Date.now();
        if (!Number.isFinite(current) || x * x + y * y <= d * d * 0.008) {
          time.value = 0;
          rest.value = 0;
          return;
        }
        if (time.value > 0) {
          const diff = detents(last.value, current, rest.value, now - time.value, !count);
          rest.value = diff.remainder;
          if (diff.ticks) {
            const next = turnDial(position.value, diff.ticks, unit, count);
            if (next !== position.value) {
              position.value = next;
              angle.value = count ? dialAngle(next, true) : (angle.value + diff.ticks * 12) % 360;
            }
          }
        }
        time.value = now;
        last.value = current;
        // Animate every sample on the UI thread. Allow just one pending JS
        // preview, independent of touch sampling rate or storage speed.
        if (position.value !== sent.value && !queued.value && now - postedAt.value >= 60) {
          queued.value = true;
          postedAt.value = now;
          sent.value = position.value;
          runOnJS(publish)(position.value);
        }
      })
      .onFinalize(() => {
        if (position.value !== sent.value) {
          sent.value = position.value;
          runOnJS(publish)(position.value);
        }
      });
  }, [d, count, unit, feedback, angle, last, rest, time, position, sent, queued, postedAt]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: angle.value + 'deg' }] }));
  const counter = useAnimatedStyle(() => ({ transform: [{ rotate: -angle.value + 'deg' }] }));
  const bump = (n: number) => {
    const next = turnDial(position.value, n, unit, count);
    if (next === position.value) return;
    position.value = sent.value = next;
    const goal = count ? dialAngle(next, true) : angle.value + n * 12;
    angle.value = reduce ? goal : withTiming(goal, { duration: 80 });
    onChange(next);
    feedback();
  };
  return (
    <View
      style={{
        width,
        height: size,
        alignSelf: 'center',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size }}>
        <Graduations size={size} />
      </View>
      <Image
        source={require('../assets/shadow.png')}
        style={{
          position: 'absolute',
          width: d * 1.24,
          height: d * 1.24,
          transform: [{ translateY: d * 0.023 }],
        }}
      />
      <GestureDetector gesture={gesture}>
        <Animated.View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={count ? 'Player count' : 'Points'}
          accessibilityValue={{ now: value, min: count ? 2 : -999999, max: count ? 20 : 999999 }}
          aria-valuenow={value}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => bump(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
          style={{ height: d, width: d }}
        >
          <Image source={require('../assets/dial.png')} style={{ height: d, width: d }} />
          <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, turn]}>
            <View
              style={{
                position: 'absolute',
                width: d * 0.025,
                height: d * 0.143,
                top: d * 0.075,
                left: d * 0.4875,
                borderRadius: 3,
                backgroundColor: orange,
                boxShadow: 'inset 0 1px 2px #391404',
              }}
            />
            <Animated.Image
              source={require('../assets/rest.png')}
              style={[
                {
                  position: 'absolute',
                  width: d * 0.258,
                  height: d * 0.258,
                  top: d * 0.618,
                  left: d * 0.371,
                },
                counter,
              ]}
            />
          </Animated.View>
        </Animated.View>
      </GestureDetector>
      {([-1, 1] as const).map((n) => (
        <Pressable
          key={n}
          role="button"
          accessibilityLabel={n === 1 ? 'Increase' : 'Decrease'}
          onPress={() => bump(n)}
          style={({ pressed }) => ({
            position: 'absolute',
            bottom: size * 0.08,
            [n === 1 ? 'right' : 'left']: Math.max(0, (width - Math.max(size, 238)) / 2),
            width: 48,
            height: 48,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.4 : 1,
          })}
        >
          <Icon name={n === 1 ? 'plus' : 'minus'} size={30} />
        </Pressable>
      ))}
    </View>
  );
}
export function Keypad({
  input,
  count = false,
  maxSize = 345,
}: {
  input: (value: string) => void;
  count?: boolean;
  maxSize?: number;
}) {
  const { height, width } = useContext(Metrics);
  const feedback = useContext(Feedback);
  return (
    <View
      style={{
        alignSelf: 'center',
        width: Math.min(width, 375),
        height: Math.min(height * (count ? 0.404 : height < 635 ? 0.352 : 0.39), maxSize),
        gap: 6,
      }}
    >
      {['123', '456', '789', '±0x'].map((line) => (
        <View key={line} style={{ ...row, flex: 1, gap: 7 }}>
          {[...line].map((k) => (
            <Pressable
              key={k}
              role="button"
              accessibilityLabel={k === 'x' ? 'Backspace' : k === '±' ? 'Change sign' : k}
              disabled={count && k === '±'}
              onPress={() => {
                feedback();
                input(k);
              }}
              style={({ pressed }) => ({
                flex: 1,
                height: '100%',
                borderRadius: 8,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: pressed ? '#cac7c1' : '#eeece6',
                boxShadow: pressed ? 'inset 0 2px 3px #0003' : '0 2px 2px #0005, inset 0 1px 0 #fffd',
                opacity: k === '±' && count ? 0 : 1,
              })}
            >
              {k === 'x' ? <Icon name="erase" /> : <Label size={26}>{k}</Label>}
            </Pressable>
          ))}
        </View>
      ))}
    </View>
  );
}

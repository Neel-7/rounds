import React, { useContext, useEffect, useRef } from 'react';
import Svg, { Path } from 'react-native-svg';
import { View, Text, Image, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeInDown,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Caption, Feedback, Flaps, Icon, Label, Metrics, Tap, ink, ivory, orange, row } from './ui';
import { pad, signed } from './game';

type Props = {
  name: string;
  base: number;
  score: number;
  index: number;
  step: number;
  change: (direction: number) => void;
  select: () => void;
};

// Store the graduated scale as one path per fill level. A score change
// only swaps the foreground path, even on a twenty-player board.
const marks = Array.from({ length: 31 }, (_, i) => {
  const angle = ((-133 + (266 * i) / 30) * Math.PI) / 180;
  const dx = Math.sin(angle),
    dy = -Math.cos(angle);
  const major = i % 5 === 0;
  const point = (r: number, w: number) =>
    (50 + r * dx - w * dy).toFixed(2) + ',' + (50 + r * dy + w * dx).toFixed(2);
  const inner = major ? 39 : 44,
    w = major ? 0.95 : 0.62;
  return 'M' + point(inner, w) + 'L' + point(48, w) + 'L' + point(48, -w) + 'L' + point(inner, -w) + 'Z';
});
const scales = marks.map((_, i) => marks.slice(0, i + 1).join(''));

const Meter = React.memo(function Meter({
  score,
  step,
  size,
}: {
  score: number;
  step: number;
  size: number;
}) {
  const value = signed(score);
  const filled = Math.min(30, Math.round(Math.abs(score / step) * 3));
  const font = Math.min(59, size * 0.47, (size * 1.32) / value.length);
  const { reduce } = useContext(Metrics);
  const pulse = useSharedValue(1);
  const last = useRef(score);
  useEffect(() => {
    if (score !== last.current && !reduce) {
      pulse.value = 0.9;
      pulse.value = withSpring(1, { stiffness: 470, damping: 16, mass: 0.45 });
    }
    last.current = score;
  }, [score, pulse, reduce]);
  const pop = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Path d={scales[30]} fill="#c5bfb1" />
        {score !== 0 && <Path d={scales[filled]} fill="#ff6c24" />}
      </Svg>
      <Animated.Text
        allowFontScaling={false}
        style={[
          {
            fontFamily: 'Flap',
            fontSize: font,
            letterSpacing: -font * 0.025,
            lineHeight: Math.ceil(font * 1.18),
            includeFontPadding: false,
            color: '#fff8e9',
            marginBottom: size * 0.1,
          },
          pop,
        ]}
      >
        {value}
      </Animated.Text>
      <Text
        allowFontScaling={false}
        style={{
          position: 'absolute',
          bottom: size * 0.08,
          color: '#ff985d',
          fontFamily: 'Tech',
          fontSize: Math.min(11, size * 0.115),
          includeFontPadding: false,
        }}
      >
        {signed(step)} / TAP
      </Text>
    </View>
  );
});

function TapPad({ name, base, score, index, step, change, select }: Props) {
  const { width, height, reduce } = useContext(Metrics);
  const feedback = useContext(Feedback);
  const w = (width - 12) / 2;
  const h = Math.max(166, Math.min(266, (height - 266) / 2));
  const compact = h < 212;
  const inset = compact ? 6 : 10;
  const size = Math.min(w - 2 * inset - 8, h - (compact ? 86 : 111));
  const press = useSharedValue(0);
  const movement = useAnimatedStyle(() => ({
    transform: [{ translateY: press.value * 3 }],
  }));
  const total = base + score;
  const long = String(total).length + String(base).length > 6;
  const label = (step > 0 ? 'Increase ' : 'Decrease ') + name;
  const reverse = (step > 0 ? 'Decrease ' : 'Increase ') + name;
  return (
    <Animated.View
      entering={reduce ? undefined : FadeInDown.delay(Math.min(index, 6) * 33).duration(205)}
      style={{
        width: w,
        height: h,
        borderRadius: 16,
        backgroundColor: '#282826',
        borderWidth: 2,
        borderColor: '#625f59',
        padding: 2,
        paddingBottom: 5,
        boxShadow: '0 1px 1px #fff, 0 -1px 1px #0004, inset 0 2px 5px #100e0b',
      }}
    >
      <Animated.View style={[{ flex: 1 }, movement]}>
        <LinearGradient
          colors={['#41413f', '#323230', '#393836']}
          start={{ x: 0, y: 0 }}
          end={{ x: 0.65, y: 1 }}
          style={{
            flex: 1,
            alignItems: 'center',
            justifyContent: 'space-between',
            borderRadius: 12,
            paddingHorizontal: inset,
            paddingTop: compact ? 5 : 14,
            paddingBottom: compact ? 4 : 10,
            boxShadow: 'inset 0 1px 1px #ffffff42, 0 3px 0 #191918, 0 4px 4px #0005',
          }}
        >
          <Image
            source={require('../assets/grain.png')}
            resizeMode="cover"
            style={[
              StyleSheet.absoluteFill,
              { width: '100%', height: '100%', borderRadius: 12, opacity: 0.035 },
            ]}
          />
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.68}
            maxFontSizeMultiplier={1.1}
            style={{
              color: '#fff8e9',
              fontFamily: 'Heavy',
              fontSize: name.length > 9 ? 16 : compact ? 18 : 23,
              lineHeight: compact ? 22 : 28,
              letterSpacing: -0.9,
              includeFontPadding: false,
              maxWidth: '100%',
            }}
          >
            {name}
          </Text>
          <Meter score={score} size={size} step={step} />
          <View
            style={{
              ...row,
              width: '100%',
              height: 44,
              justifyContent: 'flex-end',
              paddingLeft: compact ? 45 : 51,
            }}
          >
            <Text
              numberOfLines={long ? 2 : 1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              allowFontScaling={false}
              style={{
                fontSize: long ? 10 : w < 150 ? 11 : 12,
                fontFamily: 'Tech',
                color: '#ece7db',
                letterSpacing: -0.3,
                textAlign: 'right',
                includeFontPadding: false,
              }}
            >
              {base}
              {long ? '\n→ ' : ' → '}
              {total}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityValue={{ text: 'Round ' + signed(score) + ', total ' + total }}
            accessibilityHint="Hold to enter points on the keypad"
            onPressIn={() => {
              if (!reduce) press.value = withTiming(1, { duration: 48 });
            }}
            onPressOut={() => {
              if (!reduce) press.value = withSpring(0, { stiffness: 470, damping: 21, mass: 0.48 });
            }}
            onPress={() => {
              feedback();
              change(1);
            }}
            onLongPress={() => {
              feedback();
              select();
            }}
            style={StyleSheet.absoluteFill}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={reverse}
            onPress={() => {
              feedback();
              change(-1);
            }}
            style={({ pressed }) => ({
              position: 'absolute',
              left: inset,
              bottom: compact ? 4 : 10,
              width: compact ? 44 : 48,
              height: 44,
              borderRadius: 8,
              boxShadow: pressed
                ? 'inset 0 1px 2px #0006'
                : '0 1px 3px #0009, 0 2px 0 #171717, inset 0 1px #ffffff3d',
              transform: [{ translateY: pressed && !reduce ? 2 : 0 }],
            })}
          >
            <LinearGradient
              colors={['#464642', '#343431']}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 8,
                borderTopWidth: 1,
                borderColor: '#ffffff30',
              }}
            >
              <Label size={16} style={{ color: '#fff9ed' }}>
                {signed(-step)}
              </Label>
            </LinearGradient>
          </Pressable>
        </LinearGradient>
      </Animated.View>
    </Animated.View>
  );
}

export function TapGrid({
  names,
  scores,
  base,
  step,
  change,
  select,
}: {
  names: string[];
  scores: number[];
  base: number[];
  step: number;
  change: (player: number, dir: number) => void;
  select: (player: number) => void;
}) {
  return (
    <>
      <Label size={14} style={{ fontFamily: 'Medium', paddingVertical: 10 }}>
        Tap for {signed(step)}. Hold for keypad. Use {signed(-step)} to undo.
      </Label>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          flexDirection: 'row',
          flexWrap: 'wrap',
          gap: 12,
          paddingVertical: 6,
          alignContent: 'center',
        }}
      >
        {names.map((name, i) => (
          <TapPad
            key={i}
            name={name}
            index={i}
            score={scores[i]!}
            base={base[i]!}
            step={step}
            change={(n) => change(i, n)}
            select={() => select(i)}
          />
        ))}
      </ScrollView>
    </>
  );
}

export function SwipeCard({ name, score, base, index, step, change, select }: Props) {
  const { width, height, reduce } = useContext(Metrics);
  const feedback = useContext(Feedback);
  const compact = height < 680;
  const dx = useSharedValue(0);
  const deal = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    deal.value = reduce ? 1 : withSpring(1, { stiffness: 230, damping: 21, mass: 0.72 });
  }, [deal, reduce]);
  const backCard = useAnimatedStyle(() => ({ transform: [{ rotate: -5 * deal.value + 'deg' }] }));
  const middleCard = useAnimatedStyle(() => ({ transform: [{ rotate: 4 * deal.value + 'deg' }] }));
  const threshold = 38;
  const slide = useAnimatedStyle(() => ({
    opacity: Math.min(1, deal.value * 2.5),
    transform: [
      { translateX: reduce ? 0 : dx.value + (1 - deal.value) * width * 0.65 },
      { translateY: reduce ? 0 : (1 - deal.value) * -45 },
      { rotate: (reduce ? 0 : dx.value * 0.068 + (1 - deal.value) * 14) + 'deg' },
      { scale: 0.94 + deal.value * 0.06 },
    ],
  }));
  const under = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.abs(dx.value) / threshold),
    transform: [{ scale: reduce ? 1 : 0.92 + 0.08 * Math.min(1, Math.abs(dx.value) / threshold) }],
  }));
  function apply(n: number) {
    feedback();
    change(n);
  }
  const pan = Gesture.Pan()
    .activeOffsetX([-9, 9])
    .failOffsetY([-20, 20])
    .maxPointers(1)
    .onUpdate((e) => {
      dx.value = Math.max(-width * 0.56, Math.min(width * 0.56, e.translationX));
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) >= threshold) runOnJS(apply)(Math.sign(e.translationX));
    })
    .onFinalize(() => {
      dx.value = reduce ? 0 : withSpring(0, { stiffness: 330, damping: 19, mass: 0.78 });
    });
  const card = { borderRadius: 22, boxShadow: '0 3px 7px #37200645' };
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: compact ? 10 : 19 }}>
      <View
        style={{
          width: width - 38,
          height: Math.min(width * 1.15, (height - (compact ? 208 : 275)) * 0.78),
          marginVertical: 10,
        }}
      >
        <Animated.View style={[StyleSheet.absoluteFill, card, { backgroundColor: ink }, backCard]} />
        <Animated.View
          style={[StyleSheet.absoluteFill, card, { backgroundColor: orange }, middleCard]}
        />
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            card,
            row,
            { paddingHorizontal: 14, backgroundColor: ink },
            under,
          ]}
        >
          <Label size={32} style={{ color: ivory }}>
            {signed(step)}
          </Label>
          <Label size={32} style={{ color: ivory }}>
            {signed(-step)}
          </Label>
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View
            testID="swipe-card"
            style={[
              StyleSheet.absoluteFill,
              card,
              {
                backgroundColor: '#fff9eb',
                padding: compact ? 12 : 19,
                justifyContent: 'space-between',
              },
              slide,
            ]}
          >
            <View style={row}>
              <Caption size={13}>Player {pad(index + 1)}</Caption>
              <View style={{ ...row, gap: 4, transform: [{ skewX: '-24deg' }] }}>
                {[ink, ink, orange].map((color, i) => (
                  <View key={i} style={{ width: 7, height: 17, backgroundColor: color }} />
                ))}
              </View>
            </View>
            <Label
              lines={1}
              size={Math.min(width * 0.12, name.length > 10 ? 23 : compact ? 30 : 42)}
              style={{ textAlign: 'center', fontFamily: 'Heavy' }}
            >
              {name}
            </Label>
            <Tap name={'Enter points for ' + name} onPress={select}>
              <Flaps
                value={score === 0 ? '00' : signed(score)}
                width={Math.min(93, (height - 302) * 0.2)}
                max={width - 91}
              />
            </Tap>
            <Label size={compact ? 16 : 20} style={{ textAlign: 'center', fontFamily: 'Medium' }}>
              Total {base} → {base + score}
            </Label>
            <View
              style={{ ...row, borderTopWidth: 1, borderColor: '#ded7cb', paddingTop: compact ? 2 : 7 }}
            >
              {[-1, 0, 1].map((n) =>
                n === 0 ? (
                  <Caption key={n} size={12}>
                    Swipe
                  </Caption>
                ) : (
                  <Tap
                    key={n}
                    name={(n * step > 0 ? 'Increase ' : 'Decrease ') + name}
                    onPress={() => change(n)}
                  >
                    <View style={{ ...row, gap: 5 }}>
                      {n < 0 && <Icon name="back" size={20} />}
                      <Label size={19}>{signed(step * n)}</Label>
                      {n > 0 && <Icon name="arrow" size={20} />}
                    </View>
                  </Tap>
                ),
              )}
            </View>
          </Animated.View>
        </GestureDetector>
      </View>
      <Label size={14} style={{ fontFamily: 'Medium' }}>
        Swipe the card or tap the arrows.
      </Label>
    </View>
  );
}

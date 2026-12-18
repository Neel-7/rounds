import React, { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BackHandler,
  Image,
  Pressable,
  Text,
  View,
  StyleSheet,
  Platform,
  type TextStyle,
  type StyleProp,
} from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { update } from './store';

export const ink = '#171715',
  orange = '#ff5b0a',
  shell = '#e2dfd8',
  ivory = '#fff9e9';
export const Feedback = createContext(() => {});
export const Metrics = createContext({
  width: 350,
  height: 750,
  safeTop: 0,
  safeBottom: 0,
  reduce: false,
});
export const row = {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
} as const;
export const mono: TextStyle = { fontFamily: 'Tech', fontSize: 14, letterSpacing: 0.7 };
export const hair = { borderColor: '#17171538', borderBottomWidth: 1 };
export const field = {
  minWidth: 0,
  backgroundColor: '#ffffff51',
  borderWidth: 1,
  borderRadius: 8,
  borderColor: '#aca9a1',
  paddingHorizontal: 12,
  paddingVertical: 10,
  fontFamily: 'Bold',
  fontSize: 18,
  color: ink,
};
type LabelProps = { children: ReactNode; size?: number; style?: StyleProp<TextStyle>; lines?: number };
export function Label({ children, size = 18, style, lines }: LabelProps) {
  return (
    <Text
      numberOfLines={lines}
      maxFontSizeMultiplier={1.35}
      style={[
        {
          color: ink,
          fontFamily: 'Bold',
          fontSize: size,
          letterSpacing: -size * 0.031,
          includeFontPadding: false,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}
export function Caption({ children, style, size = 14 }: LabelProps) {
  return <Label style={[mono, { fontSize: size, textTransform: 'uppercase' }, style]}>{children}</Label>;
}
const paths = {
  backup: 'M4 14v6h16v-6 M12 3v12m-5-5 5 5 5-5',
  trash: 'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7m4-7v7',
  history: 'M4 5v6h6 M4 11a9 9 0 1 1 1.5 6 M13 7v5l3 2',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  close: 'M5 5l14 14M5 19 19 5',
  check: 'M3 12l6 6 12-13',
  minus: 'M4 12h16',
  plus: 'M4 12h16M12 4v16',
  gear: 'M10 3l.5-1h3L14 4l2.4 1 2.1-.8 2 2.3-.8 2 1 2 1.8.6v2.7l-2 .6-1 2 1 2-2.2 2.1-2.1-.8-2 1-.7 1.9h-3l-.7-2-2.1-1-2 .8-2.1-2 .9-2.1-1-2-2-.7v-2.9l2-.7 1-2-.9-2 2.2-2.1 2.1.9L9.6 4Z M15.6 12a3.6 3.6 0 1 0-7.2 0 3.6 3.6 0 1 0 7.2 0',
  erase: 'M2 12l6-8h14v16H8z M11 9l6 6m0-6-6 6',
  undo: 'M9 4l-6 6 6 6 M4 10h10q7 0 7 9',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
};
export type SymbolName = keyof typeof paths | 'dots' | 'keys' | 'dial';
export function Icon({
  name,
  size = 26,
  color = ink,
}: {
  name: SymbolName;
  size?: number;
  color?: string;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {name === 'dots' || name === 'keys' ? (
        Array.from({ length: name === 'dots' ? 3 : 9 }, (_, i) => (
          <Circle
            key={i}
            cx={4 + 8 * (i % 3)}
            cy={name === 'dots' ? 12 : 4 + Math.floor(i / 3) * 8}
            r={name === 'dots' ? 2.3 : 2.05}
            fill={color}
          />
        ))
      ) : name === 'dial' ? (
        <>
          <Circle cx={12} cy={12} r={10} stroke={color} fill="none" strokeWidth={2} />
          <Circle cx={9} cy={16} r={2.6} fill={color} />
        </>
      ) : (
        <Path
          d={paths[name]}
          stroke={color}
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      )}
    </Svg>
  );
}
export function Brand() {
  return (
    <View style={{ ...row, gap: 8 }}>
      <Image
        source={require('../assets/badge.png')}
        style={{ width: 37, height: 37, borderRadius: 9 }}
      />
      <Label size={34} style={{ fontFamily: 'Heavy', letterSpacing: -2 }}>
        Rounds
      </Label>
    </View>
  );
}
type ActionProps = {
  onPress: () => void;
  name: string;
  disabled?: boolean;
  children: ReactNode;
  grow?: boolean;
};
export function Tap({ onPress, name, children, disabled, grow }: ActionProps) {
  const feedback = useContext(Feedback);
  return (
    <Pressable
      disabled={disabled}
      accessibilityLabel={name}
      accessibilityRole="button"
      hitSlop={3}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={({ pressed }) => ({
        flex: grow ? 1 : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 40,
        minHeight: 42,
        opacity: disabled ? 0.3 : pressed ? 0.5 : 1,
      })}
    >
      {children}
    </Pressable>
  );
}
export function Header({
  label,
  action,
  icon = 'dots',
  more,
  moreLabel = 'Scoring options',
  moreIcon = 'dots',
  onPress,
}: {
  label: string;
  action?: string;
  more?: () => void;
  moreLabel?: string;
  moreIcon?: SymbolName;
  icon?: SymbolName;
  onPress: () => void;
}) {
  return (
    <View style={{ ...row, paddingTop: 10, paddingBottom: 12 }}>
      <Brand />
      <View style={{ ...row, gap: 12 }}>
        <Tap name={label} onPress={onPress}>
          {action ? <Label size={17}>{action}</Label> : <Icon name={icon} />}
        </Tap>
        {more && (
          <Tap name={moreLabel} onPress={more}>
            <Icon name={moreIcon} />
          </Tap>
        )}
      </View>
    </View>
  );
}
export function SettingsHeader() {
  return (
    <Header icon="gear" label="Settings" onPress={() => update({ screen: 'settings', from: 'home' })} />
  );
}
export function Strip({ left, right }: { left: string; right?: string }) {
  return (
    <View
      style={{
        ...row,
        paddingTop: 2,
        paddingBottom: 12,
      }}
    >
      <Caption size={left.length > 10 ? 12 : 14}>{left}</Caption>
      {right ? <Caption size={right.length > 17 ? 11 : 14}>{right}</Caption> : null}
    </View>
  );
}
type KeyProps = {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  icon?: SymbolName;
  dark?: boolean;
  disabled?: boolean;
  small?: boolean;
  trailing?: SymbolName;
};
export function Key({
  label,
  accessibilityLabel,
  onPress,
  icon,
  dark,
  disabled,
  small,
  trailing,
}: KeyProps) {
  const feedback = useContext(Feedback);
  const { height, width } = useContext(Metrics);
  const h = small ? 46 : Math.min(72, Math.max(54, height * 0.089));
  const color = dark ? ivory : '#12110e';
  return (
    <Pressable
      role="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={{
        flex: icon ? undefined : 1,
        width: icon ? h + 8 : undefined,
        height: h,
        borderRadius: 12,
        padding: 2,
        backgroundColor: '#86847e',
        opacity: disabled ? 0.45 : 1,
        boxShadow: '0 -1px 2px #0007, 0 2px 1px #fff9',
      }}
    >
      {({ pressed }) => (
        <View style={{ flex: 1, paddingTop: pressed ? 4 : 0 }}>
          <View
            style={{
              flex: 1,
              borderRadius: 10,
              paddingBottom: pressed ? 1 : 4,
              backgroundColor: dark ? '#151516' : '#ad3601',
              boxShadow: pressed ? '0 1px 2px #0003' : '1px 3px 4px #0006',
            }}
          >
            <LinearGradient
              colors={dark ? ['#464646', '#303031'] : ['#ff6c1c', '#ff5405']}
              style={{
                flex: 1,
                borderWidth: 1,
                borderTopColor: dark ? '#676767' : '#ffae74',
                borderColor: dark ? '#3b3b3b' : '#ff782e',
                borderRadius: 9,
                ...row,
                justifyContent: 'center',
                gap: 12,
              }}
            >
              {icon ? (
                <Icon name={icon} size={h * 0.44} color={color} />
              ) : (
                <Label
                  lines={1}
                  style={{ fontFamily: 'Heavy', color }}
                  size={small ? 17 : Math.min(width * 0.066, 24)}
                >
                  {label}
                </Label>
              )}
              {trailing && <Icon name={trailing} color={color} size={22} />}
            </LinearGradient>
          </View>
        </View>
      )}
    </Pressable>
  );
}
export function Dock({ children }: { children: ReactNode }) {
  return <View style={{ ...row, gap: 14, paddingTop: 12, paddingBottom: 17 }}>{children}</View>;
}
export function Panel({
  children,
  dismiss,
  top,
}: {
  children: ReactNode;
  dismiss: () => void;
  top?: boolean;
}) {
  const { reduce, safeTop, safeBottom } = useContext(Metrics);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      dismiss();
      return true;
    });
    return () => sub.remove();
  }, [dismiss]);
  return (
    <View
      style={{
        ...StyleSheet.absoluteFillObject,
        justifyContent: top ? 'flex-start' : 'flex-end',
        backgroundColor: '#1118',
        zIndex: 5,
      }}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        accessibilityRole="button"
        accessibilityLabel="Dismiss menu"
        onPress={dismiss}
      />
      <Animated.View
        testID="panel"
        accessibilityViewIsModal
        entering={reduce ? undefined : (top ? FadeInUp : FadeInDown).duration(185)}
        style={{
          backgroundColor: shell,
          borderTopLeftRadius: top ? 0 : 22,
          borderTopRightRadius: top ? 0 : 22,
          borderBottomLeftRadius: top ? 22 : 0,
          borderBottomRightRadius: top ? 22 : 0,
          paddingHorizontal: 22,
          paddingTop: 22 + (top ? safeTop : 0),
          paddingBottom: 22 + (top ? 0 : safeBottom),
          gap: 15,
          boxShadow: top ? '0 4px 30px #0004' : '0 -4px 30px #0004',
        }}
      >
        {children}
      </Animated.View>
    </View>
  );
}
const Digit = React.memo(function Digit({
  char,
  w,
  from = char,
}: {
  char: string;
  w: number;
  from?: string;
}) {
  const { reduce } = useContext(Metrics);
  const [previous, setPrevious] = useState(from);
  const last = useRef(from);
  const changedAt = useRef(0);
  const flip = useSharedValue(from === char ? 1 : 0);
  useEffect(() => {
    if (char === last.current) return;
    const now = Date.now();
    const fast = reduce || now - changedAt.current < 165;
    changedAt.current = now;
    if (!fast) setPrevious(last.current);
    last.current = char;
    if (fast) {
      flip.value = 1;
      return;
    }
    flip.value = 0;
    flip.value = withTiming(1, { duration: 165 });
  }, [char, reduce, flip]);
  const oldTop = useAnimatedStyle(() => ({
    transform: [{ scaleY: Math.max(0, 1 - 2 * flip.value) }],
    opacity: flip.value >= 0.5 ? 0 : 1,
  }));
  const newBottom = useAnimatedStyle(() => ({
    transform: [{ scaleY: Math.max(0, 2 * flip.value - 1) }],
  }));
  const h = w * 1.4;
  function half(value: string, top: boolean) {
    return (
      <LinearGradient
        colors={top ? ['#3b3a39', '#282727'] : ['#222121', '#302f2e']}
        style={{ height: h / 2, width: w, overflow: 'hidden' }}
      >
        <Text
          allowFontScaling={false}
          style={{
            position: 'absolute',
            top: (top ? 0 : -h / 2) - h * (Platform.OS === 'web' ? 0.05 : 0.025),
            width: w,
            textAlign: 'center',
            fontFamily: 'Flap',
            fontSize: h * 1.02,
            lineHeight: h,
            color: ivory,
            includeFontPadding: false,
          }}
        >
          {value}
        </Text>
      </LinearGradient>
    );
  }
  return (
    <View
      style={{
        width: w,
        height: h,
        borderRadius: w * 0.1,
        overflow: 'hidden',
        backgroundColor: '#242424',
        boxShadow: '0 1px 1px #0009, 1px 3px 4px #130d0659, 0 -1px 1px #ffffff',
      }}
    >
      {half(char, true)}
      {half(reduce ? char : previous, false)}
      {!reduce && (
        <>
          <Animated.View style={[{ position: 'absolute', top: 0, transformOrigin: 'bottom' }, oldTop]}>
            {half(previous, true)}
          </Animated.View>
          <Animated.View
            style={[{ position: 'absolute', bottom: 0, transformOrigin: 'top' }, newBottom]}
          >
            {half(char, false)}
          </Animated.View>
        </>
      )}
      <View
        style={{
          position: 'absolute',
          top: h / 2 - 1,
          height: 1.5,
          backgroundColor: '#0f0f0f',
          width: '100%',
          boxShadow: '0 1px 0 #ffffff30',
        }}
      />
      {[0, w * 0.932].map((left) => (
        <LinearGradient
          key={left}
          colors={['#171717', '#959087', '#1d1c1a', '#121211']}
          style={{
            position: 'absolute',
            left,
            top: h * 0.424,
            width: w * 0.068,
            height: h * 0.15,
            borderRadius: 2,
          }}
        />
      ))}
    </View>
  );
});
export function Flaps({
  value,
  max,
  width,
  from,
}: {
  value: string;
  max: number;
  width: number;
  from?: string;
}) {
  const w = Math.min(width, max / (value.length * 1.048));
  return (
    <View accessible accessibilityLabel={value} style={{ ...row, gap: w * 0.048 }}>
      {[...value].map((c, i) => (
        <Digit
          key={value.length - i}
          from={from?.at(i - value.length)}
          char={c === '-' ? '−' : c}
          w={w}
        />
      ))}
    </View>
  );
}

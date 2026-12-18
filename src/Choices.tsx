import React from 'react';
import { View, Pressable } from 'react-native';
import { Label, ink, ivory, row } from './ui';
import type { InputMode } from './storage';
import type { Mode } from './game';

export const modes: [Mode, string][] = [
  ['low', 'Lowest'],
  ['high', 'Highest'],
  ['down', 'Down'],
  ['wins', 'Wins'],
];
export const inputs: [InputMode, string][] = [
  ['dial', 'Dial'],
  ['tap', 'Tap'],
  ['swipe', 'Swipe'],
  ['keypad', 'Keypad'],
];
export function Choice<T extends string | number>({
  values,
  selected,
  select,
}: {
  values: [T, string][];
  selected: T;
  select: (value: T) => void;
}) {
  return (
    <View style={{ ...row, gap: 5 }}>
      {values.map(([value, label]) => {
        const active = value === selected;
        return (
          <Pressable
            key={value}
            accessibilityRole="radio"
            accessibilityLabel={label}
            aria-checked={active}
            onPress={() => select(value)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 43,
              borderRadius: 8,
              backgroundColor: active ? ink : pressed ? '#cecac3' : '#ffffff58',
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: active ? ink : '#bdb9b2',
            })}
          >
            <Label size={15} style={{ color: active ? ivory : ink, textAlign: 'center' }}>
              {label}
            </Label>
          </Pressable>
        );
      })}
    </View>
  );
}

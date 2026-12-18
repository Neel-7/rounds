import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  Panel,
  Dock,
  Flaps,
  Header,
  Icon,
  Key,
  Label,
  Metrics,
  Strip,
  Tap,
  hair,
  orange,
  row,
} from './ui';
import { Dial, Keypad } from './Dial';
import { stepScore, pad, signed, totals } from './game';
import { update, useStore, submit, back } from './store';

import { Choice, inputs } from './Choices';
import { TapGrid, SwipeCard } from './QuickScores';
import type { InputMode } from './storage';
export function Entry() {
  const game = useStore((s) => s.game)!;
  const draft = useStore((s) => s.draft)!;
  const { width, height, reduce } = useContext(Metrics);
  const { player, index, scores } = draft;
  const edit = index < game.rounds.length;
  const base = useMemo(() => totals(game, index), [game, index]);
  const settings = useStore((s) => s.settings);
  const [method, setMethod] = useState<InputMode>(settings.input);
  const [options, setOptions] = useState(false);
  const keys = method === 'keypad';
  const grid = method === 'tap';
  const [typed, setTyped] = useState('');
  const scroll = useRef<ScrollView>(null);
  const cell = scores.length > 4 ? width / 3.55 : width / scores.length;
  const indicator = useSharedValue(cell * player);
  const line = useAnimatedStyle(() => ({ transform: [{ translateX: indicator.value }] }));
  useEffect(() => {
    indicator.value = withTiming(cell * player, { duration: reduce ? 0 : 165 });
    scroll.current?.scrollTo({ x: Math.max(0, (player - 1) * cell), animated: !reduce });
  }, [player, indicator, cell, reduce, grid]);
  function choose(i: number) {
    setTyped('');
    const current = useStore.getState().draft;
    if (current) update({ draft: { ...current, player: i } });
  }
  const direction = game.mode === 'down' ? -1 : 1;
  function adjust(amount: number, relative = false, target = player) {
    const current = useStore.getState().draft;
    if (!current || current.index !== index || current.scores[target] === undefined) return;
    const row = current.scores.slice();
    row[target] = stepScore(
      relative ? row[target]! : 0,
      amount,
      relative ? settings.step : 1,
      game.mode,
    );
    if (row[target] !== current.scores[target]) update({ draft: { ...current, scores: row } });
  }
  function input(k: string) {
    let text = typed;
    if (k === '±') {
      text = text || String(scores[player]! * direction || '');
      text = text.startsWith('-') ? text.slice(1) : '-' + text;
    } else if (k === 'x') {
      text = (text || String(scores[player]! * direction)).slice(0, -1);
    } else if (text.replace('-', '').length < 6) {
      text = text === '0' ? k : text === '-0' ? '-' + k : text + k;
    }
    setTyped(text);
    adjust(Number(text) || 0);
  }
  const score = scores[player]!;
  const label = edit ? 'Edit ' + pad(index + 1) : game.playoff ? 'Tiebreak' : 'Round ' + pad(index + 1);
  const action = edit ? 'Save changes' : 'Save round';
  const compact = height < 700;
  const openSettings = () => update({ screen: 'settings', from: 'score' });
  return (
    <>
      <Header
        label="Cancel"
        action="Cancel"
        onPress={back}
        more={game.mode === 'wins' ? openSettings : () => setOptions(true)}
        moreLabel={game.mode === 'wins' ? 'Settings' : 'Scoring options'}
        moreIcon={game.mode === 'wins' ? 'gear' : 'dots'}
      />
      <Strip
        left={label}
        right={
          game.mode === 'wins'
            ? 'Pick a winner'
            : grid
              ? 'Tap · ' + settings.step + (settings.step === 1 ? ' pt' : ' pts')
              : game.mode === 'down'
                ? 'Subtract points'
                : 'Player ' + (player + 1) + ' of ' + scores.length
        }
      />
      {game.mode === 'wins' ? (
        <>
          <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
            {game.names.map((name, i) => (
              <Pressable
                key={i}
                accessibilityRole="radio"
                accessibilityState={{ checked: scores[i] === 1 }}
                onPress={() =>
                  update({ draft: { ...draft, scores: scores.map((_, p) => (p === i ? 1 : 0)) } })
                }
                style={{ ...row, ...hair, flex: 1, minHeight: 72, gap: 8 }}
              >
                <Label style={{ flex: 1 }} size={26}>
                  {name}
                </Label>
                {scores[i] === 1 && <Icon name="check" color={orange} />}
                <Label size={28}>{base[i]! + scores[i]!}</Label>
              </Pressable>
            ))}
          </ScrollView>
          <Dock>
            <Key label={action} onPress={submit} disabled={!scores.includes(1)} />
          </Dock>
        </>
      ) : (
        <>
          {grid ? (
            <TapGrid
              names={game.names}
              scores={scores}
              base={base}
              step={settings.step * direction}
              select={(i) => {
                choose(i);
                setMethod('keypad');
              }}
              change={(i, n) => adjust(n, true, i)}
            />
          ) : (
            <>
              <View style={{ height: compact ? 54 : 72 }}>
                <ScrollView horizontal ref={scroll} showsHorizontalScrollIndicator={false}>
                  {game.names.map((name, i) => (
                    <Pressable
                      key={i}
                      accessibilityRole="tab"
                      accessibilityLabel={name}
                      accessibilityState={{ selected: i === player }}
                      onPress={() => choose(i)}
                      style={{
                        width: cell,
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: compact ? 1 : 4,
                        paddingHorizontal: 3,
                      }}
                    >
                      <Label lines={1} size={Math.min(width * 0.051, 18)}>
                        {name}
                      </Label>
                      <Label
                        size={Math.abs(scores[i]!) > 9999 ? 14 : 19}
                        style={{ fontFamily: 'Medium' }}
                      >
                        {signed(scores[i]!)}
                      </Label>
                    </Pressable>
                  ))}
                  <Animated.View
                    style={[
                      line,
                      {
                        position: 'absolute',
                        bottom: 0,
                        height: 4,
                        width: cell,
                        backgroundColor: orange,
                      },
                    ]}
                  />
                </ScrollView>
              </View>
              {method === 'swipe' ? (
                <SwipeCard
                  key={player}
                  index={player}
                  name={game.names[player]!}
                  score={score}
                  base={base[player]!}
                  step={settings.step * direction}
                  change={(n) => adjust(n, true)}
                  select={() => {
                    setTyped('');
                    setMethod('keypad');
                  }}
                />
              ) : (
                <View style={{ flex: 1, justifyContent: 'space-evenly' }}>
                  <View style={{ ...row, gap: 7 }}>
                    <View style={{ flex: 1, gap: 4 }}>
                      <Label size={Math.min(width * 0.1, 39)} lines={1} style={{ fontFamily: 'Heavy' }}>
                        {game.names[player]}
                      </Label>
                      <Label
                        size={Math.abs(base[player]!) > 999 ? 14 : 19}
                        style={{ fontFamily: 'Medium' }}
                      >
                        {base[player]} → {base[player]! + score}
                      </Label>
                    </View>
                    <Tap
                      name="Enter points"
                      onPress={() => {
                        setTyped('');
                        setMethod('keypad');
                      }}
                    >
                      <Flaps
                        width={Math.min(74, height * 0.09)}
                        max={width * 0.57}
                        value={
                          typed === '-'
                            ? direction === 1
                              ? '-0'
                              : '+0'
                            : score === 0
                              ? '00'
                              : signed(score)
                        }
                      />
                    </Tap>
                  </View>
                  {keys ? (
                    <Keypad input={input} />
                  ) : (
                    <Dial
                      key={player}
                      value={score * direction}
                      unit={settings.step}
                      onChange={(n) => adjust(n)}
                    />
                  )}
                </View>
              )}
            </>
          )}
          <Dock>
            {!grid && player < scores.length - 1 ? (
              <>
                <Key dark label={action} onPress={submit} />
                <Key label="Next" trailing="arrow" onPress={() => choose(player + 1)} />
              </>
            ) : (
              <Key label={action} onPress={submit} />
            )}
          </Dock>
          {options && (
            <Panel dismiss={() => setOptions(false)}>
              <View style={row}>
                <Label size={23}>Score input</Label>
                <Tap name="Settings" onPress={openSettings}>
                  <Icon name="gear" size={22} />
                </Tap>
              </View>
              <Choice
                values={inputs}
                selected={method}
                select={(input) => {
                  setTyped('');
                  setMethod(input);
                  update({ settings: { ...settings, input } });
                  setOptions(false);
                }}
              />
            </Panel>
          )}
        </>
      )}
    </>
  );
}

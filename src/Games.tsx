import React, { useContext, useMemo } from 'react';
import { FlatList, Image, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Svg, { Line } from 'react-native-svg';
import { Caption, Header, Icon, Label, Metrics, row, orange, ivory, shell } from './ui';
import { back, update, useStore } from './store';
import { leaders, pad, historyRule, totals, gameDate, roundCount } from './game';
import type { PastGame } from './storage';

function ScoreWindow({ value }: { value: number }) {
  const score = value < 0 ? '−' + Math.abs(value) : pad(value);
  return (
    <View style={styles.window}>
      <LinearGradient colors={['#383634', '#242321', '#302e2b']} style={styles.display}>
        <Label lines={1} size={Math.min(42, 121 / score.length)} style={styles.number}>
          {score}
        </Label>
        <View style={styles.seam} />
      </LinearGradient>
    </View>
  );
}

const Ticket = React.memo(function Ticket({
  item: { game, id },
  index,
}: {
  item: PastGame;
  index: number;
}) {
  const { width, reduce } = useContext(Metrics);
  const scores = totals(game);
  const best = leaders(game, scores);
  const score = scores[best[0]!]!;
  const title = best.map((i) => game.names[i]).join(' & ');
  const others = game.names.flatMap((name, i) => (best.includes(i) ? [] : [name + ' ' + scores[i]]));
  const status = game.finished
    ? best.length > 1
      ? 'Tie'
      : 'Winner'
    : id === 'current'
      ? 'In progress'
      : 'Ended early';
  const date = gameDate(game);
  const label =
    status + ' · ' + title + ', ' + score + ', ' + roundCount(game) + (date ? ', ' + date : '');
  return (
    <Animated.View
      entering={reduce || index > 4 ? undefined : FadeInDown.duration(210).delay(index * 42)}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint="View scores and rematch options"
        onPress={() => update({ screen: 'past', viewed: game })}
        style={({ pressed }) => [
          styles.paper,
          pressed && { transform: [{ translateY: 2 }], opacity: 0.84 },
        ]}
      >
        <Image source={require('../assets/grain.png')} style={styles.grain} />
        <View style={{ ...row, gap: 6 }}>
          <View style={{ ...row, gap: 6 }}>
            <View
              style={{
                width: 5,
                height: 13,
                backgroundColor: game.finished || id === 'current' ? orange : '#99948a',
              }}
            />
            <Caption size={11} style={{ letterSpacing: 0.6 }}>
              {status}
            </Caption>
          </View>
          <Label lines={1} size={width < 320 ? 10 : 11} style={styles.date}>
            {date}
          </Label>
          <Icon name="arrow" size={18} />
        </View>
        <View style={{ ...row, gap: 10, marginTop: 9, marginBottom: 12 }}>
          <View style={{ flex: 1, gap: 4 }}>
            <Label
              size={Math.min(width * 0.084, 30)}
              lines={1}
              style={{ fontFamily: 'Heavy', letterSpacing: -1 }}
            >
              {title}
            </Label>
            {others.length > 0 && (
              <Label size={14} lines={1} style={{ fontFamily: 'Medium', color: '#4b4740' }}>
                {others.join('  ·  ')}
              </Label>
            )}
          </View>
          <ScoreWindow value={score} />
        </View>
        <View style={{ justifyContent: 'center' }}>
          <Svg height={2} width="100%">
            <Line x1="0" x2="100%" y1="1" y2="1" stroke="#b4afa4" strokeDasharray="4 4" />
          </Svg>
          <View style={[styles.cut, { left: -21 }]} />
          <View style={[styles.cut, { right: -21 }]} />
        </View>
        <View style={{ ...row, gap: 8, marginTop: 9 }}>
          <Caption size={11} style={{ flex: 1 }}>
            {historyRule(game)}
          </Caption>
          <Caption size={11}>{roundCount(game)}</Caption>
        </View>
      </Pressable>
    </Animated.View>
  );
});

export function Games() {
  const past = useStore((s) => s.past);
  const game = useStore((s) => s.game);
  const entries = useMemo(
    () =>
      game && (game.finished || game.rounds.length > 0) ? [{ id: 'current', game }, ...past] : past,
    [game, past],
  );
  return (
    <>
      <Header label="Back" action="Back" onPress={back} />
      <View style={{ ...row, paddingTop: 5, paddingBottom: 12 }}>
        <Label size={29} style={{ fontFamily: 'Heavy', letterSpacing: -1.2 }}>
          Game history
        </Label>
        <Caption size={12}>{entries.length === 1 ? '1 game' : entries.length + ' games'}</Caption>
      </View>
      <FlatList
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: 4,
          paddingBottom: 20,
          paddingHorizontal: 3,
          gap: 15,
        }}
        style={{ marginHorizontal: -3 }}
        showsVerticalScrollIndicator={false}
        data={entries}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <Icon name="history" size={45} />
            <Label size={25}>No games yet</Label>
            <Label size={16} style={{ fontFamily: 'Medium', textAlign: 'center' }}>
              Save a round to see your game here.
            </Label>
          </View>
        }
        renderItem={({ item, index }) => <Ticket item={item} index={index} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  paper: {
    paddingTop: 13,
    paddingHorizontal: 15,
    paddingBottom: 11,
    borderRadius: 9,
    backgroundColor: '#faf6eb',
    overflow: 'hidden',
    boxShadow: '0 1px 1px #3a2e1e66, 0 3px 5px #493b2626, inset 0 1px 0 #ffffff',
  },
  grain: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%', opacity: 0.036 },
  date: {
    fontFamily: 'Tech',
    textTransform: 'uppercase',
    letterSpacing: 0,
    flex: 1,
    color: '#60594f',
    textAlign: 'right',
  },
  cut: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: shell,
    boxShadow: 'inset 0 1px 2px #453c2f50',
  },
  window: {
    padding: 2,
    borderRadius: 7,
    backgroundColor: '#b4ac9e',
    boxShadow: '0 1px 1px #fff, inset 0 1px 2px #463c30a6',
  },
  display: {
    minWidth: 58,
    maxWidth: 98,
    height: 52,
    paddingHorizontal: 7,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seam: {
    position: 'absolute',
    height: 1,
    left: 0,
    right: 0,
    top: '50%',
    backgroundColor: '#1e1b18bb',
    boxShadow: '0 1px 0 #ffffff20',
  },
  number: {
    fontFamily: 'Flap',
    fontVariant: ['tabular-nums'],
    color: ivory,
    lineHeight: 50,
    letterSpacing: 0,
  },
});

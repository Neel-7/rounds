import React from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Caption, Header, Icon, Label, Strip, hair, row, orange } from './ui';
import { back, update, useStore } from './store';
import { leaders, ruleLabel, totals } from './game';

export function Games() {
  const past = useStore((s) => s.past);
  const game = useStore((s) => s.game);
  const entries =
    game && (game.finished || game.rounds.length > 0) ? [{ id: 'current', game }, ...past] : past;
  return (
    <>
      <Header label="Back" action="Back" onPress={back} />
      <Strip left="Game history" right={entries.length === 1 ? '1 game' : entries.length + ' games'} />
      <FlatList
        contentContainerStyle={{ flexGrow: 1 }}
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
        renderItem={({ item }) => {
          const g = item.game,
            scores = totals(g),
            best = leaders(g, scores);
          const title = g.finished
            ? (best.length > 1 ? 'Tie · ' : 'Winner · ') + best.map((i) => g.names[i]).join(' & ')
            : item.id === 'current'
              ? 'In progress'
              : 'Ended early';
          const date = g.endedAt
            ? new Date(g.endedAt).toLocaleString(undefined, {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })
            : item.id === 'current'
              ? 'Current game'
              : 'Previous game';
          return (
            <Pressable
              accessibilityRole="button"
              onPress={() => update({ screen: 'past', viewed: g })}
              style={({ pressed }) => ({
                ...hair,
                paddingVertical: 18,
                gap: 9,
                opacity: pressed ? 0.55 : 1,
              })}
            >
              <View style={row}>
                <Caption size={12}>{date}</Caption>
                <View style={{ ...row, gap: 5 }}>
                  <Label size={14}>View & replay</Label>
                  <Icon name="arrow" size={18} />
                </View>
              </View>
              <View style={{ ...row, justifyContent: 'flex-start', gap: 9 }}>
                <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: orange }} />
                <Label size={22} lines={2} style={{ flex: 1 }}>
                  {title}
                </Label>
              </View>
              <Label style={{ fontFamily: 'Medium', lineHeight: 22 }} size={15} lines={2}>
                {g.names.map((n, i) => n + ' ' + scores[i]).join('  ·  ')}
              </Label>
              <View style={row}>
                <Caption size={12}>{ruleLabel(g)}</Caption>
                <Caption size={12}>
                  {g.rounds.length} {g.rounds.length === 1 ? 'round' : 'rounds'}
                </Caption>
              </View>
            </Pressable>
          );
        }}
      />
    </>
  );
}

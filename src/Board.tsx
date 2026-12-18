import React, { useContext, useState, useRef } from 'react';
import { useStart } from './Start';
import { WinnerSeal } from './WinnerSeal';
import Animated, { FadeInRight, ZoomInRotate } from 'react-native-reanimated';
import { ScrollView, View, Pressable, FlatList } from 'react-native';
import {
  Caption,
  Header,
  Flaps,
  Key,
  Dock,
  Label,
  Metrics,
  Strip,
  Tap,
  orange,
  Panel,
  hair,
  row,
} from './ui';
import { back, enter, showGame, startGame, update, useStore } from './store';
import {
  draftFor,
  totals,
  leaders,
  ruleLabel,
  pad,
  signed,
  removeRound,
  rematch,
  type Game,
} from './game';

function Points({ game, index }: { game: Game; index: number }) {
  const scroll = useRef<ScrollView>(null);
  const { reduce } = useContext(Metrics);
  const saved = useStore((s) => !!s.previous);
  return (
    <ScrollView
      ref={scroll}
      horizontal
      nestedScrollEnabled
      accessibilityLabel={game.names[index] + ' round scores'}
      style={{ flexGrow: 0, marginTop: 7, maxHeight: 28, marginRight: 2 }}
      contentContainerStyle={{ gap: 3, alignItems: 'center', paddingVertical: 1 }}
      showsHorizontalScrollIndicator={false}
      onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
    >
      {game.rounds.map((round, i) => {
        const latest = i === game.rounds.length - 1;
        return (
          <Animated.View
            key={i}
            accessible
            accessibilityLabel={'Round ' + (i + 1) + ', ' + round[index]}
            entering={
              latest && saved && !reduce
                ? ZoomInRotate.delay(Math.min(index, 5) * 42).duration(265)
                : undefined
            }
            style={{
              minWidth: 21,
              height: 24,
              paddingHorizontal: 4,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: 5,
              backgroundColor: latest ? '#272622' : '#f6f3eb',
              boxShadow: '0 1px 1px #32271145',
            }}
          >
            <Label
              size={14}
              style={{
                fontVariant: ['tabular-nums'],
                color: latest ? '#ff9d60' : round[index] === 0 ? '#69665f' : '#25231e',
              }}
            >
              {round[index]}
            </Label>
          </Animated.View>
        );
      })}
    </ScrollView>
  );
}
export function Board() {
  const game = useStore((s) => s.game)!;
  const scores = totals(game);
  const best = leaders(game, scores);
  const settings = useStore((s) => s.settings);
  const showPoints = game.showPoints ?? settings.showRounds;
  const previous = useStore((s) => s.previous);
  const [menu, setMenu] = useState(false);
  const { width, height } = useContext(Metrics);
  const space = height - 210;
  const size = Math.min(
    88,
    Math.max(27, (space / Math.min(8, game.names.length) - 14) / 1.4),
    width * 0.213,
  );
  const rowHeight = Math.max(
    showPoints && game.rounds.length ? 74 : 51,
    space / Math.min(game.names.length, 8),
  );
  const digits = Math.max(2, ...scores.map((n) => String(n).length));
  const col = Math.min(width * 0.54, digits * size * 1.048);
  const options: [string, () => void][] = [
    ['Resume game', () => setMenu(false)],
    ['Settings', () => update({ screen: 'settings', from: 'board' })],
    [
      showPoints ? 'Hide round scores' : 'Show round scores',
      () => {
        update({ game: { ...game, showPoints: !showPoints } });
        setMenu(false);
      },
    ],
    ['Game history', () => update({ screen: 'games', from: 'board' })],
    ['Home', back],
    ['Finish game', () => showGame({ ...game, finished: true, playoff: false })],
  ];
  return (
    <>
      <Header label="Game menu" onPress={() => setMenu(true)} />
      <Strip
        left={game.rounds.length ? 'Round ' + pad(game.rounds.length) : 'Ready'}
        right={ruleLabel(game)}
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
        {game.names.map((name, i) => (
          <View
            key={i}
            style={{
              ...row,
              flex: 1,
              minHeight: rowHeight,
              gap: 5,
              ...(i < game.names.length - 1 ? hair : {}),
            }}
          >
            <View style={{ flex: 1 }}>
              <View style={{ ...row, justifyContent: 'flex-start', gap: 9 }}>
                {settings.highlight && best.length < scores.length && best.includes(i) && (
                  <View
                    accessibilityLabel="Leading"
                    style={{ width: 13, height: 13, borderRadius: 9, backgroundColor: orange }}
                  />
                )}
                <Label
                  lines={2}
                  size={Math.min(
                    37,
                    width * 0.093,
                    rowHeight * 0.35,
                    name.length > 9 ? 22 : name.length > 6 ? 27 : 39,
                  )}
                  style={{ flexShrink: 1, fontFamily: 'Heavy' }}
                >
                  {name}
                </Label>
              </View>
              {showPoints && game.rounds.length > 0 && <Points game={game} index={i} />}
            </View>
            <Flaps
              from={previous && pad(previous[i]!)}
              value={scores[i]! < 0 ? String(scores[i]) : pad(scores[i]!)}
              width={size}
              max={col}
            />
          </View>
        ))}
      </ScrollView>
      <Dock>
        <Key dark icon="history" label="History" onPress={() => update({ screen: 'history' })} />
        <Key label="+ Add round" onPress={() => enter(game)} />
      </Dock>
      {menu && (
        <Panel dismiss={() => setMenu(false)}>
          <Strip left="Game menu" />
          {options.map(([text, fn]) => (
            <Tap name={text} key={text} onPress={fn}>
              <Label>{text}</Label>
            </Tap>
          ))}
        </Panel>
      )}
    </>
  );
}
export function History() {
  const launch = useStart();
  const readOnly = useStore((s) => s.screen === 'past');
  const game = useStore((s) => (readOnly ? s.viewed : s.game))!;
  const { width } = useContext(Metrics);
  const [selected, setSelected] = useState<number>();
  const scores = totals(game);
  const digits = Math.max(
    ...scores.map((n) => String(n).length),
    ...game.rounds.map((r) => Math.max(...r.map((n) => signed(n).length))),
  );
  const cell = Math.max(
    (width - 48) / game.names.length,
    game.names.length <= 4 ? 60 : 86,
    digits * 11 + 8,
  );
  const head = (items: (number | string)[], title: string) => (
    <View style={{ ...row, paddingVertical: 13, borderBottomWidth: 1.5 }}>
      <Caption style={{ width: 48 }}>{title}</Caption>
      {items.map((item, i) => (
        <Label key={i} lines={1} style={{ width: cell, textAlign: 'right' }} size={15}>
          {item}
        </Label>
      ))}
    </View>
  );
  return (
    <>
      <Header label="Back" action="Back" onPress={back} />
      <Strip
        left={readOnly ? 'Game details' : 'Round history'}
        right={pad(game.rounds.length) + ' rounds'}
      />
      {readOnly && (
        <View style={{ gap: 5, paddingBottom: 12 }}>
          <Label size={20}>{ruleLabel(game)}</Label>
          <Label size={15} style={{ fontFamily: 'Medium' }} lines={2}>
            {game.names.map((n, i) => n + ' ' + scores[i]).join('  ·  ')}
          </Label>
        </View>
      )}
      {!game.rounds.length ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <Label size={26}>No rounds yet</Label>
        </View>
      ) : (
        <ScrollView horizontal style={{ flex: 1 }}>
          <View style={{ width: cell * game.names.length + 48 }}>
            {head(game.names, 'No.')}
            <FlatList
              data={game.rounds}
              keyExtractor={(_, i) => String(i)}
              renderItem={({ item, index }) => (
                <Pressable
                  disabled={readOnly}
                  role={readOnly ? undefined : 'button'}
                  accessibilityLabel={'Round ' + (index + 1)}
                  onPress={() => setSelected(index)}
                  style={{ ...row, ...hair, paddingVertical: 16 }}
                >
                  <Caption style={{ width: 48 }}>{pad(index + 1)}</Caption>
                  {item.map((score, i) => (
                    <Label key={i} style={{ width: cell, textAlign: 'right' }} size={16}>
                      {signed(score)}
                    </Label>
                  ))}
                </Pressable>
              )}
            />
            {head(scores, 'Total')}
          </View>
        </ScrollView>
      )}
      {!readOnly && game.rounds.length > 0 && (
        <Label size={14} style={{ marginTop: 12, fontFamily: 'Medium' }}>
          Tap a round to edit or delete it.
        </Label>
      )}
      {readOnly && (
        <>
          <View style={row}>
            <Tap name="Reuse group" onPress={() => update({ screen: 'setup' })}>
              <Label size={15}>Reuse group</Label>
            </Tap>
            <Tap name="Save group" onPress={() => update({ screen: 'group' })}>
              <Label size={15}>+ Save group</Label>
            </Tap>
          </View>
          <Label size={14} style={{ fontFamily: 'Medium', textAlign: 'center' }}>
            Same players and rules. Fresh scores.
          </Label>
        </>
      )}
      <Dock>
        {!readOnly && game.rounds.length > 0 && (
          <Key
            label="Undo last round"
            icon="undo"
            dark
            onPress={() => setSelected(game.rounds.length - 1)}
          />
        )}
        {readOnly ? (
          <Key label="Start rematch" trailing="arrow" onPress={() => launch.start(rematch(game))} />
        ) : (
          <Key label="Done" onPress={back} />
        )}
      </Dock>
      {launch.confirmation}
      {selected !== undefined && (
        <Panel dismiss={() => setSelected(undefined)}>
          <Strip left={'Round ' + pad(selected + 1)} />
          <KeyRow label="Edit scores" action={() => enter(game, selected)} />
          <KeyRow
            label={selected === game.rounds.length - 1 ? 'Remove last round' : 'Delete round'}
            action={() => showGame(removeRound(game, selected), scores)}
          />
          <Tap name="Cancel" onPress={() => setSelected(undefined)}>
            <Label>Cancel</Label>
          </Tap>
        </Panel>
      )}
    </>
  );
}
function KeyRow({ label, action }: { label: string; action: () => void }) {
  return (
    <View style={row}>
      <Key small label={label} onPress={action} />
    </View>
  );
}
export function Result() {
  const game = useStore((s) => s.game)!;
  const { width, reduce } = useContext(Metrics);
  const scores = totals(game),
    best = leaders(game, scores);
  const rank = game.names
    .map((_, i) => i)
    .sort((a, b) => (scores[a]! - scores[b]!) * (['low', 'down'].includes(game.mode) ? 1 : -1));
  return (
    <>
      <Header label="Home" action="Home" onPress={back} />
      <Strip left="Final scores" right={pad(game.rounds.length) + ' rounds'} />
      <ScrollView contentContainerStyle={{ paddingVertical: 20, gap: 15 }}>
        <View style={{ ...row, gap: 10 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Caption>{best.length > 1 ? 'Shared victory' : 'Winner'}</Caption>
            <Label size={36} style={{ fontFamily: 'Heavy' }}>
              {best.map((i) => game.names[i]).join(' & ')}
            </Label>
          </View>
          <WinnerSeal />
        </View>
        <View style={{ alignItems: 'flex-start', paddingBottom: 10 }}>
          <Flaps
            width={80}
            from={'0'.repeat(String(scores[best[0]!]).length)}
            value={String(scores[best[0]!])}
            max={width}
          />
        </View>
        {rank.map((i, place) => (
          <Animated.View
            entering={reduce ? undefined : FadeInRight.duration(230).delay(65 * Math.min(place, 6))}
            key={i}
            style={{ ...row, ...hair, paddingBottom: 13, gap: 12 }}
          >
            <Caption>{pad(1 + rank.findIndex((p) => scores[p] === scores[i]))}</Caption>
            <Label style={{ flex: 1 }}>{game.names[i]}</Label>
            <Label size={24}>{scores[i]}</Label>
          </Animated.View>
        ))}
        {best.length > 1 && (
          <KeyRow
            label="Play tiebreaker"
            action={() =>
              update({ screen: 'score', game: { ...game, playoff: true }, draft: draftFor(game) })
            }
          />
        )}
        <Tap name="Game history" onPress={() => update({ screen: 'games', from: 'result' })}>
          <Label>Game history</Label>
        </Tap>
        <Tap name="New game" onPress={back}>
          <Label>New game</Label>
        </Tap>
      </ScrollView>
      <Dock>
        <Key dark icon="history" label="History" onPress={() => update({ screen: 'history' })} />
        <Key label="Rematch" onPress={() => startGame(rematch(game))} />
      </Dock>
    </>
  );
}

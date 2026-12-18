import React, { useState } from 'react';
import { View } from 'react-native';
import type { Game } from './game';
import { startGame, useStore } from './store';
import { Key, Label, Panel, row, Tap } from './ui';

export function useStart() {
  const [pending, setPending] = useState<Game>();
  function start(next: Game) {
    const { game } = useStore.getState();
    if (game?.rounds.length && !game.finished) setPending(next);
    else startGame(next);
  }
  const cancel = () => setPending(undefined);
  const confirmation = pending && (
    <Panel dismiss={cancel}>
      <Label size={26}>End the current game?</Label>
      <Label size={16} style={{ fontFamily: 'Medium' }}>
        Your scores and rounds will stay in Game history. The new game starts with fresh scores.
      </Label>
      <View style={{ ...row, gap: 16 }}>
        <Tap name="Go back" onPress={cancel}>
          <Label size={16}>Go back</Label>
        </Tap>
        <Key label="Save & start" onPress={() => startGame(pending)} />
      </View>
    </Panel>
  );
  return { start, confirmation };
}

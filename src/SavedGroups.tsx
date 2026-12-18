import React from 'react';
import { FlatList, View } from 'react-native';
import { Caption, Dock, Header, Key, Label, Strip, Tap, row, hair } from './ui';
import { back, update, useStore } from './store';
import { createGame, ruleLabel } from './game';
import { useStart } from './Start';

export function SavedGroups() {
  const groups = useStore((s) => s.groups);
  const { start, confirmation } = useStart();
  return (
    <>
      <Header label="Back" action="Back" onPress={back} />
      <Strip left="Saved groups" />
      <FlatList
        data={groups}
        keyExtractor={(group) => group.name}
        contentContainerStyle={{ flexGrow: 1 }}
        ListEmptyComponent={
          <View style={{ flex: 1, justifyContent: 'center', gap: 10 }}>
            <Label size={26}>No saved groups yet</Label>
            <Label size={16} style={{ fontFamily: 'Medium' }}>
              Create a group or save one from game history to play again with the same people and rules.
            </Label>
          </View>
        }
        renderItem={({ item: group }) => (
          <View style={{ ...hair, paddingVertical: 14, gap: 7 }}>
            <View style={{ ...row, gap: 12 }}>
              <Label size={24} style={{ flex: 1, fontFamily: 'Heavy' }}>
                {group.name}
              </Label>
              <Tap
                name={'Edit ' + group.name}
                onPress={() => update({ screen: 'group', editing: group })}
              >
                <Label size={16}>Edit</Label>
              </Tap>
            </View>
            <Label size={16} lines={2} style={{ fontFamily: 'Medium' }}>
              {group.names.map((name, i) => name || 'Player ' + (i + 1)).join(' · ')}
            </Label>
            <View style={{ ...row, gap: 10, marginTop: 4 }}>
              <Caption size={12} style={{ flex: 1 }}>
                {ruleLabel(group.rules)}
              </Caption>
              <View style={{ ...row, width: 104 }}>
                <Key
                  small
                  label="Start"
                  accessibilityLabel={'Start ' + group.name}
                  trailing="arrow"
                  onPress={() => start(createGame(group.names, group.rules))}
                />
              </View>
            </View>
          </View>
        )}
      />
      <Dock>
        <Key label="New group" trailing="plus" onPress={() => update({ screen: 'group' })} />
      </Dock>
      {confirmation}
    </>
  );
}

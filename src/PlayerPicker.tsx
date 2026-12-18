import React, { useEffect, useState } from 'react';
import { BackHandler, FlatList, Pressable, View } from 'react-native';
import { Choice } from './Choices';
import { Dock, Header, Icon, Key, Label, Strip, hair, ink, orange, row } from './ui';
import { fillPlayers, MAX_PLAYERS, nameKey, type previousPlayers } from './players';

type Props = {
  names: string[];
  recent: ReturnType<typeof previousPlayers>;
  cancel: () => void;
  apply: (names: string[]) => void;
};

export function PlayerPicker({ names, recent, cancel, apply }: Props) {
  const [tab, setTab] = useState<'players' | 'groups'>('players');
  const [selected, setSelected] = useState<string[]>([]);
  const [group, setGroup] = useState<string[]>();
  const existing = new Set(names.map(nameKey).filter(Boolean));
  const room = MAX_PLAYERS - names.filter((name) => name.trim()).length;
  const individual = tab === 'players';
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel();
      return true;
    });
    return () => sub.remove();
  }, [cancel]);

  return (
    <>
      <Header label="Cancel" action="Cancel" onPress={cancel} />
      <Strip
        left="From game history"
        right={
          individual
            ? selected.length + ' selected'
            : recent.groups.length === 1
              ? '1 group'
              : recent.groups.length + ' groups'
        }
      />
      <Choice<'players' | 'groups'>
        values={[
          ['players', 'Players'],
          ['groups', 'Groups'],
        ]}
        selected={tab}
        select={setTab}
      />
      <Label style={{ fontFamily: 'Medium', paddingVertical: 14 }} size={15}>
        {individual
          ? room === selected.length
            ? 'All 20 player spots are filled.'
            : 'Pick players in order to fill empty spots.'
          : 'Replace the names in setup with this group in its original order.'}
      </Label>
      {individual ? (
        <FlatList
          key="players"
          data={recent.players}
          keyExtractor={nameKey}
          renderItem={({ item }) => {
            const taken = existing.has(nameKey(item));
            const order = selected.indexOf(item);
            const checked = order !== -1;
            const disabled = taken || (!checked && selected.length >= room);
            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel={item}
                aria-checked={checked || taken}
                disabled={disabled}
                onPress={() =>
                  setSelected((items) =>
                    items.includes(item) ? items.filter((n) => n !== item) : [...items, item],
                  )
                }
                style={({ pressed }) => ({
                  ...row,
                  ...hair,
                  gap: 10,
                  minHeight: 59,
                  paddingVertical: 9,
                  opacity: disabled ? 0.5 : pressed ? 0.7 : 1,
                })}
              >
                <Label size={20} style={{ flex: 1 }}>
                  {item}
                </Label>
                {taken ? (
                  <Label size={14}>Already added</Label>
                ) : (
                  <View
                    style={{
                      width: 30,
                      height: 30,
                      alignItems: 'center',
                      justifyContent: 'center',
                      borderRadius: 7,
                      backgroundColor: checked ? orange : '#ffffff58',
                      borderWidth: 1,
                      borderColor: checked ? orange : '#aaa8a3',
                    }}
                  >
                    {checked ? <Label size={16}>{order + 1}</Label> : <Icon name="plus" size={18} />}
                  </View>
                )}
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          key="groups"
          data={recent.groups}
          keyExtractor={(_, i) => String(i)}
          renderItem={({ item }) => {
            const checked = group === item;
            const label = item.map((name, i) => name || 'Player ' + (i + 1)).join(', ');
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityLabel={label}
                aria-checked={checked}
                onPress={() => setGroup(item)}
                style={({ pressed }) => ({
                  ...row,
                  ...hair,
                  gap: 16,
                  paddingVertical: 14,
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <View style={{ flex: 1, gap: 6 }}>
                  <Label size={18}>{label}</Label>
                  <Label style={{ fontFamily: 'Medium' }} size={14}>
                    {item.length} players
                  </Label>
                </View>
                <View
                  style={{
                    borderRadius: 14,
                    width: 26,
                    height: 26,
                    borderWidth: checked ? 7 : 1,
                    borderColor: checked ? orange : ink,
                  }}
                />
              </Pressable>
            );
          }}
        />
      )}
      <Dock>
        {individual ? (
          <Key
            label="Add selected"
            disabled={!selected.length}
            onPress={() => apply(fillPlayers(names, selected))}
          />
        ) : (
          <Key
            label="Use group"
            disabled={!group}
            onPress={() => {
              if (group) apply(group.slice());
            }}
          />
        )}
      </Dock>
    </>
  );
}

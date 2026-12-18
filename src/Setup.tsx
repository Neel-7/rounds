import React, { useContext, useState, useRef, useMemo } from 'react';
import { View, ScrollView, TextInput, Switch, Keyboard, Platform } from 'react-native';
import {
  Caption,
  Dock,
  Flaps,
  Header,
  Icon,
  Key,
  Label,
  Metrics,
  SettingsHeader,
  Panel,
  Feedback,
  Strip,
  Tap,
  field,
  hair,
  orange,
  row,
  ivory,
} from './ui';
import { editableNames, previousPlayers, MAX_PLAYERS } from './players';
import { PlayerPicker } from './PlayerPicker';
import { useStart } from './Start';
import { groupNameError, saveGroup } from './groups';
import { Dial, Keypad } from './Dial';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { Choice, modes, inputs } from './Choices';
import { update, back, showGame, useStore } from './store';
import { bound, createGame, pad, presets, type Mode, type End } from './game';

export function Home() {
  const { count, game } = useStore();
  const { height, width } = useContext(Metrics);
  const [keys, setKeys] = useState(false);
  const [input, setInput] = useState('');
  const compact = height < 650;
  const countHeight = Math.max(38, Math.min(100, height * 0.13, (height - 245) * 0.22));
  const maxSize = Math.max(128, height - 240 - countHeight * 1.4);
  const display = input === '' ? count : Number(input);
  function start() {
    if (display >= 2 && display <= 20) update({ count: display, screen: 'setup' });
  }
  return (
    <>
      <SettingsHeader />
      <View style={row}>
        <Caption size={13}>New game</Caption>
        <Tap name="Saved groups" onPress={() => update({ screen: 'groups' })}>
          <View style={{ ...row, gap: 6 }}>
            <Label size={15}>Saved groups</Label>
            <Icon name="arrow" size={17} />
          </View>
        </Tap>
      </View>
      <View style={{ flex: 1, justifyContent: 'space-evenly' }}>
        <View style={row}>
          <Label size={Math.min(width * 0.112, 44)} style={{ fontFamily: 'Heavy', letterSpacing: -2 }}>
            Players
          </Label>
          <Tap
            name="Enter player count"
            onPress={() => {
              setKeys(true);
              setInput('');
            }}
          >
            <Flaps value={pad(display)} width={countHeight} max={width * 0.498} />
          </Tap>
        </View>
        {keys ? (
          <Keypad
            count
            maxSize={maxSize}
            input={(k) => setInput((v) => (k === 'x' ? v.slice(0, -1) : v.length >= 2 ? k : v + k))}
          />
        ) : (
          <Dial
            count
            maxSize={maxSize}
            value={count}
            step={(n) => update({ count: bound(useStore.getState().count + n, 2, MAX_PLAYERS) })}
          />
        )}
      </View>
      <View style={row}>
        <Tap grow name="Game history" onPress={() => update({ screen: 'games', from: 'home' })}>
          <View style={{ ...row, gap: 7 }}>
            <Icon name="history" size={20} />
            <Label size={compact ? 14 : 16}>Game history</Label>
          </View>
        </Tap>
        {game && (
          <Tap grow name={game.finished ? 'View results' : 'Resume game'} onPress={() => showGame(game)}>
            <Label size={compact ? 14 : 16}>{game.finished ? 'View results' : 'Resume game'} →</Label>
          </Tap>
        )}
      </View>
      <Dock>
        <Key
          dark
          icon={keys ? 'dial' : 'keys'}
          label={keys ? 'Use dial' : 'Use keypad'}
          onPress={() => {
            if (keys && display >= 2 && display <= 20) update({ count: display });
            setInput('');
            setKeys(!keys);
          }}
        />
        <Key
          label="Set up game"
          trailing="arrow"
          onPress={start}
          disabled={display < 2 || display > 20}
        />
      </Dock>
    </>
  );
}
const descriptions = {
  low: 'Lowest total wins. Add penalties each round.',
  high: 'Highest total wins. Add or deduct points.',
  down: 'Count down from a starting score. Lowest total wins.',
  wins: 'Pick one winner each round. Each win is worth one point.',
};
export function Setup() {
  const { count, game, past, viewed, settings, screen, editing, groups } = useStore();
  const groupMode = screen === 'group';
  const [naming, setNaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [savedSetup, setSavedSetup] = useState<string>();
  const [title, setTitle] = useState(editing?.name ?? '');
  const titleError = groupNameError(groups, title, editing);
  const launch = useStart();
  const [picking, setPicking] = useState(false);
  const recent = useMemo(() => previousPlayers(game, past), [game, past]);
  const preset = editing?.rules ?? (groupMode && viewed ? viewed : presets[settings.defaultMode]);
  const [names, setNames] = useState(() =>
    editing ? editing.names : viewed ? editableNames(viewed) : Array.from({ length: count }, () => ''),
  );
  const [mode, setMode] = useState<Mode>(preset.mode);
  const [end, setEnd] = useState<End>(preset.end);
  const [start, setStart] = useState(String(preset.start));
  const [limit, setLimit] = useState(String(preset.limit));

  const refs = useRef<(TextInput | null)[]>([]);

  const validStart = /^-?\d{1,6}$/.test(start);
  const validLimit =
    end === 'manual' ||
    (/^\d{1,6}$/.test(limit) &&
      (end === 'rounds' ? +limit > 0 : mode === 'down' ? +limit < +start : +limit > +start));
  function move(i: number, offset: number) {
    const items = names.slice();
    items.splice(i + offset, 0, items.splice(i, 1)[0]!);
    setNames(items);
  }
  const rules = { start: +start, limit: +limit, mode, end };
  const setupKey = JSON.stringify([names, rules]);
  function play() {
    Keyboard.dismiss();
    launch.start(createGame(names, rules));
  }
  function save() {
    Keyboard.dismiss();
    if (titleError || !validStart || !validLimit) return;
    update({ groups: saveGroup(groups, title, names, rules, editing) });
    if (groupMode) back();
    else {
      setNaming(false);
      setSavedSetup(setupKey);
      setTitle('');
    }
  }
  const titleField = (
    <>
      <Caption>Group name</Caption>
      <TextInput
        accessibilityLabel="Group name"
        placeholder="Friday night"
        placeholderTextColor="#706e69"
        maxLength={36}
        value={title}
        style={field}
        autoCorrect={false}
        autoCapitalize="words"
        onChangeText={setTitle}
        returnKeyType={groupMode ? 'next' : 'done'}
        submitBehavior={groupMode ? 'submit' : 'blurAndSubmit'}
        onSubmitEditing={() => (groupMode ? refs.current[0]?.focus() : save())}
      />
      {!!title && titleError && (
        <Label size={14} style={{ color: '#932b05' }}>
          {titleError}
        </Label>
      )}
    </>
  );
  if (picking)
    return (
      <PlayerPicker
        names={names}
        recent={recent}
        cancel={() => setPicking(false)}
        apply={(items) => {
          setNames(items);
          setPicking(false);
        }}
      />
    );
  return (
    <>
      <Header label="Back" action="Back" onPress={back} />
      <Strip
        left={groupMode ? (editing ? 'Edit group' : 'New group') : 'Game setup'}
        right={pad(names.length) + ' players'}
      />
      <KeyboardAwareScrollView
        bottomOffset={74}
        extraKeyboardSpace={60}
        keyboardDismissMode="none"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingVertical: 16, gap: 11 }}
        showsVerticalScrollIndicator={false}
      >
        {groupMode && titleField}
        <View style={{ ...row, marginTop: 5 }}>
          <Caption>Players</Caption>
          {recent.players.length > 0 ? (
            <Tap
              name="Previous players"
              onPress={() => {
                Keyboard.dismiss();
                setPicking(true);
              }}
            >
              <View style={{ ...row, gap: 7 }}>
                <Icon name="history" size={19} />
                <Label size={16}>Previous players</Label>
              </View>
            </Tap>
          ) : (
            <Caption size={12}>Names optional</Caption>
          )}
        </View>
        {names.map((name, i) => (
          <View key={i} style={{ ...row, gap: 4 }}>
            <TextInput
              ref={(el) => {
                refs.current[i] = el;
              }}
              accessibilityLabel={'Player ' + (i + 1)}
              style={[field, { flex: 1 }]}
              placeholder={'Player ' + (i + 1)}
              placeholderTextColor="#706e69"
              maxLength={30}
              value={name}
              autoCorrect={false}
              autoCapitalize="words"
              submitBehavior={i === names.length - 1 ? 'blurAndSubmit' : 'submit'}
              enterKeyHint={i === names.length - 1 ? 'done' : 'next'}
              returnKeyType={i === names.length - 1 ? 'done' : 'next'}
              onFocus={() => {
                if (Platform.OS === 'web')
                  requestAnimationFrame(() => {
                    (refs.current[i] as unknown as HTMLElement | null)?.scrollIntoView?.({
                      block: 'nearest',
                    });
                  });
              }}
              onSubmitEditing={() => refs.current[i + 1]?.focus()}
              onChangeText={(v) => setNames((list) => list.map((s, j) => (i === j ? v : s)))}
            />
            <Tap name={'Move player ' + (i + 1) + ' up'} onPress={() => move(i, -1)} disabled={!i}>
              <Icon name="up" size={21} />
            </Tap>
            <Tap
              name={'Move player ' + (i + 1) + ' down'}
              onPress={() => move(i, 1)}
              disabled={i === names.length - 1}
            >
              <Icon name="down" size={21} />
            </Tap>
            <Tap
              name={'Remove player ' + (i + 1)}
              onPress={() => setNames(names.filter((_, j) => i !== j))}
              disabled={names.length <= 2}
            >
              <Icon name="close" size={19} />
            </Tap>
          </View>
        ))}
        {names.length < MAX_PLAYERS && (
          <Tap
            name="Add player"
            onPress={() => {
              setNames([...names, '']);
              requestAnimationFrame(() => refs.current[names.length]?.focus());
            }}
          >
            <Label>+ Add player</Label>
          </Tap>
        )}
        <Caption>Scoring</Caption>
        <Choice<Mode>
          selected={mode}
          values={modes}
          select={(m) => {
            setMode(m);
            setStart(String(presets[m].start));
            setEnd('limit');
            setLimit(String(presets[m].limit));
          }}
        />
        <Label size={14} style={{ fontFamily: 'Medium' }}>
          {descriptions[mode]}
        </Label>
        <Caption>When to finish</Caption>
        <Choice<End>
          selected={end}
          values={[
            ['limit', 'At score'],
            ['rounds', 'After rounds'],
            ['manual', 'Manually'],
          ]}
          select={(value) => {
            setEnd(value);
            setLimit(value === 'rounds' ? '10' : String(presets[mode].limit));
          }}
        />
        <View style={{ ...row, gap: 10 }}>
          {mode !== 'wins' && (
            <View style={{ flex: 1, gap: 6 }}>
              <Caption size={13}>Start score</Caption>
              <TextInput
                accessibilityLabel="Start score"
                value={start}
                onChangeText={(v) => setStart(v.replace(/[^0-9-]/g, ''))}
                maxLength={7}
                keyboardType={Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric'}
                style={field}
              />
            </View>
          )}
          {end !== 'manual' && (
            <View style={{ flex: 1, gap: 6 }}>
              <Caption size={13}>{end === 'rounds' ? 'Rounds' : 'End score'}</Caption>
              <TextInput
                accessibilityLabel="End value"
                value={limit}
                onChangeText={(v) => setLimit(v.replace(/\D/g, ''))}
                maxLength={6}
                keyboardType="number-pad"
                style={field}
              />
            </View>
          )}
        </View>
        {end === 'limit' && validLimit && validStart && (
          <Label size={14} style={{ fontFamily: 'Medium' }}>
            Ends when anyone reaches {limit}
            {mode === 'down'
              ? ' or less'
              : mode === 'wins'
                ? +limit === 1
                  ? ' win'
                  : ' wins'
                : ' or more'}
            .
          </Label>
        )}
        {(!validLimit || !validStart) && (
          <Label size={14} style={{ color: '#993206' }}>
            {!validStart
              ? 'Enter a starting score.'
              : end === 'rounds'
                ? 'Enter at least one round.'
                : mode === 'down'
                  ? 'End score must be lower than the start.'
                  : 'End score must be higher than the start.'}
          </Label>
        )}
      </KeyboardAwareScrollView>
      <Dock>
        {groupMode ? (
          <>
            {editing && (
              <Tap
                name="Delete group"
                onPress={() => {
                  Keyboard.dismiss();
                  setDeleting(true);
                }}
              >
                <Label size={16} style={{ color: '#962c07' }}>
                  Delete
                </Label>
              </Tap>
            )}
            <Key
              label={editing ? 'Save changes' : 'Save group'}
              onPress={save}
              disabled={!!titleError || !validLimit || !validStart}
            />
          </>
        ) : (
          <>
            <Tap
              name="Save group"
              onPress={() => {
                Keyboard.dismiss();
                setNaming(true);
              }}
              disabled={!validLimit || !validStart}
            >
              <Label size={15}>{savedSetup === setupKey ? 'Saved ✓' : 'Save group'}</Label>
            </Tap>
            <Key label="Start game" onPress={play} disabled={!validLimit || !validStart} />
          </>
        )}
      </Dock>
      {launch.confirmation}
      {naming && (
        <Panel top dismiss={() => setNaming(false)}>
          {titleField}
          <Label size={15} style={{ fontFamily: 'Medium' }}>
            Find these players and rules in Saved groups.
          </Label>
          <View style={{ ...row, gap: 16 }}>
            <Tap name="Cancel" onPress={() => setNaming(false)}>
              <Label size={16}>Cancel</Label>
            </Tap>
            <Key small label="Save" onPress={save} disabled={!!titleError} />
          </View>
        </Panel>
      )}
      {deleting && editing && (
        <Panel dismiss={() => setDeleting(false)}>
          <Label size={24}>Delete “{editing.name}”?</Label>
          <Label size={16} style={{ fontFamily: 'Medium' }}>
            Your current game and history will stay on this device.
          </Label>
          <View style={{ ...row, gap: 16 }}>
            <Tap name="Cancel" onPress={() => setDeleting(false)}>
              <Label size={16}>Cancel</Label>
            </Tap>
            <Key
              label="Confirm delete"
              onPress={() => {
                update({ groups: groups.filter((g) => g !== editing) });
                back();
              }}
            />
          </View>
        </Panel>
      )}
    </>
  );
}
export function Settings() {
  const settings = useStore((s) => s.settings);
  const feedback = useContext(Feedback);
  function set(changes: Partial<typeof settings>) {
    const { game } = useStore.getState();
    update({
      settings: { ...settings, ...changes },
      ...(game && changes.showRounds !== undefined ? { game: { ...game, showPoints: undefined } } : {}),
    });
  }
  return (
    <>
      <Header label="Close settings" action="Done" onPress={back} />
      <Strip left="Settings" />
      <ScrollView
        contentContainerStyle={{ gap: 12, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <Caption>Default score input</Caption>
        <Choice values={inputs} selected={settings.input} select={(input) => set({ input })} />
        <Label size={14} style={{ fontFamily: 'Medium' }}>
          You can switch without losing points.
        </Label>
        <Caption style={{ marginTop: 10 }}>Points per step</Caption>
        <Choice<number>
          values={[
            [1, '1'],
            [2, '2'],
            [5, '5'],
            [10, '10'],
          ]}
          selected={settings.step}
          select={(step) => set({ step })}
        />
        <Label size={14} style={{ fontFamily: 'Medium' }}>
          Tap, swipe or turn the dial. Use the keypad for exact scores.
        </Label>
        <Caption style={{ marginTop: 10 }}>Default scoring rules</Caption>
        <Choice
          values={modes}
          selected={settings.defaultMode}
          select={(defaultMode) => set({ defaultMode })}
        />
        <Label size={14} style={{ fontFamily: 'Medium' }}>
          {descriptions[settings.defaultMode]}
        </Label>
        {(
          [
            ['showRounds', 'Round scores on board'],
            ['highlight', 'Highlight leaders'],
            ['haptics', 'Haptic feedback'],
            ['sound', 'Mechanical sounds'],
            ['reduced', 'Reduce motion'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={{ ...row, ...hair, paddingVertical: 9, gap: 10 }}>
            <Label size={17} style={{ flex: 1 }}>
              {label}
            </Label>
            <Switch
              accessibilityLabel={label}
              value={settings[key]}
              trackColor={{ true: orange, false: '#85847e' }}
              thumbColor={ivory}
              {...(Platform.OS === 'web' ? { activeThumbColor: ivory } : {})}
              onValueChange={(v) => {
                set({ [key]: v });
                if (key === 'sound' && v) feedback();
              }}
            />
          </View>
        ))}
      </ScrollView>
    </>
  );
}

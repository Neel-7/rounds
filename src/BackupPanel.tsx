import React, { useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { makeBackup, parseBackup } from './backup';
import { openFile, saveFile } from './backupFile';
import { replaceData, useStore } from './store';
import type { Snapshot } from './storage';
import { Caption, Icon, Key, Label, Panel, Tap, row } from './ui';

function summary(data: Snapshot) {
  const games = data.past.length + Number(!!data.game);
  const groups = data.groups.length;
  return (
    games +
    (games === 1 ? ' game' : ' games') +
    ' · ' +
    groups +
    (groups === 1 ? ' group' : ' groups') +
    ' · Settings'
  );
}

export function Backup({ dismiss }: { dismiss: () => void }) {
  const [preview, setPreview] = useState<ReturnType<typeof parseBackup>>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const pending = useRef(false);
  const data = useStore();

  function close() {
    if (pending.current) return;
    dismiss();
  }

  async function run(action: 'save' | 'open' | 'restore') {
    if (pending.current) return;
    pending.current = true;
    setError('');
    setNotice('');
    setBusy(action === 'restore' ? 'Restoring…' : action === 'save' ? 'Saving…' : 'Opening…');
    try {
      if (action === 'save') {
        const name = 'Rounds-' + new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-') + '.json';
        if (await saveFile(name, makeBackup(data))) {
          setNotice(Platform.OS === 'web' ? 'Backup download started.' : 'Backup saved and verified.');
        }
      } else if (action === 'open') {
        const text = await openFile();
        if (text !== null) setPreview(parseBackup(text, data.past));
      } else if (preview) {
        await replaceData(preview.snapshot);
      }
    } catch {
      setError(
        {
          save: 'Couldn’t verify the backup. Keep this app installed and try saving to another folder.',
          open: 'Can’t open this file. Choose a valid Rounds backup up to 8 MB.',
          restore: 'Restore failed. Your data is unchanged. Check free space and try again.',
        }[action],
      );
    } finally {
      pending.current = false;
      setBusy('');
    }
  }

  return (
    <Panel dismiss={close}>
      <Label size={25}>{preview ? 'Restore backup?' : 'Backup & restore'}</Label>
      {preview && <Caption size={12}>{new Date(preview.created).toLocaleString()}</Caption>}
      <Label size={17}>{summary(preview?.snapshot ?? data)}</Label>
      <Label size={15} style={{ fontFamily: 'Medium', lineHeight: 21 }}>
        {preview
          ? 'This replaces all games, groups and settings on this device.'
          : 'Save the file somewhere private. It includes player names and scores.'}
      </Label>
      {!!(notice || error || busy) && (
        <Label size={15} style={{ color: error ? '#912c05' : '#30532c' }}>
          {busy || error || notice}
        </Label>
      )}
      {preview ? (
        <View style={{ ...row, gap: 20 }}>
          <Tap name="Cancel" onPress={close} disabled={!!busy}>
            <Label size={16}>Cancel</Label>
          </Tap>
          <Key small label="Replace & restore" onPress={() => run('restore')} disabled={!!busy} />
        </View>
      ) : (
        <>
          <View style={row}>
            <Key small label="Save backup" onPress={() => run('save')} disabled={!!busy} />
          </View>
          <Tap name="Restore from file" onPress={() => run('open')} disabled={!!busy}>
            <View style={{ ...row, gap: 8 }}>
              <Icon name="history" size={21} />
              <Label size={17}>Restore from file</Label>
            </View>
          </Tap>
          <Tap name="Done" onPress={close} disabled={!!busy}>
            <Label size={16}>Done</Label>
          </Tap>
        </>
      )}
    </Panel>
  );
}

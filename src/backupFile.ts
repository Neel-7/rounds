import { requireNativeModule } from 'expo';
import { MAX_BACKUP_BYTES } from './backup';

type Documents = {
  save: (name: string, text: string) => Promise<boolean>;
  open: (limit: number) => Promise<string | null>;
};

export function saveFile(name: string, text: string) {
  return requireNativeModule<Documents>('RoundsDocuments').save(name, text);
}
export function openFile() {
  return requireNativeModule<Documents>('RoundsDocuments').open(MAX_BACKUP_BYTES);
}

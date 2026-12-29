import { Device, Storage } from '@apps-in-toss/web-framework';
import { EMPTY_PROFILE, type Profile } from './match';

export interface MyDocument {
  id: string;
  name: string;
  issued: string;
  validDays: number;
}

export interface Saved {
  profile: Profile;
  done: string[];
  documents: MyDocument[];
  picked: string[];
}

const KEY = 'janghak-kick:v1';

export const EMPTY_SAVED: Saved = { profile: EMPTY_PROFILE, done: [], documents: [], picked: [] };

async function read(): Promise<string | null> {
  try {
    return await Storage.getItem(KEY);
  } catch {
    return localStorage.getItem(KEY);
  }
}

export async function load(): Promise<Saved> {
  try {
    const raw = await read();
    if (!raw) return EMPTY_SAVED;
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return {
      profile: { ...EMPTY_PROFILE, ...parsed.profile },
      done: parsed.done ?? [],
      documents: parsed.documents ?? [],
      picked: parsed.picked ?? [],
    };
  } catch {
    return EMPTY_SAVED;
  }
}

export async function save(value: Saved): Promise<void> {
  const raw = JSON.stringify(value);
  try {
    await Storage.setItem(KEY, raw);
  } catch {
    try {
      localStorage.setItem(KEY, raw);
    } catch {
      return;
    }
  }
}

export async function openLink(url: string): Promise<void> {
  try {
    await Device.openURL(url);
  } catch {
    window.open(url, '_blank', 'noopener');
  }
}

import { BuiltinNotificationSoundId, CustomNotificationAudioMeta } from '../types';

export interface NotificationSoundPreset {
  id: BuiltinNotificationSoundId;
  labelEn: string;
  labelTa: string;
  descEn: string;
  descTa: string;
}

export const DEFAULT_SOUND_ID: BuiltinNotificationSoundId = 'kitchen-chime';

export const BUILTIN_NOTIFICATION_SOUNDS: NotificationSoundPreset[] = [
  {
    id: 'kitchen-chime',
    labelEn: 'Classic Kitchen Chime',
    labelTa: 'பாரம்பரிய சமையலறை மணி',
    descEn: 'Warm two-note chime (Default)',
    descTa: 'இரு-ஸ்வர இனிமையான மணி (இயல்புநிலை)',
  },
  {
    id: 'counter-bell',
    labelEn: 'Counter Service Bell',
    labelTa: 'கவுண்டர் சர்வீஸ் மணி',
    descEn: 'Crisp metallic desk bell ring',
    descTa: 'தெளிவான கடை கவுண்டர் மணி ஓசை',
  },
  {
    id: 'urgent-alert',
    labelEn: 'Busy Rush Triple Alert',
    labelTa: 'அவசர மூன்று ஒலி எச்சரிக்கை',
    descEn: 'Loud 3-pulse chime for noisy kitchens',
    descTa: 'கூட்ட நேரங்களில் தெளிவாகக் கேட்கும் 3-முறை ஒலி',
  },
  {
    id: 'door-chime',
    labelEn: 'Shop Ding-Dong',
    labelTa: 'கடை டிங்-டாங் மணி',
    descEn: 'Friendly E5 -> C5 entrance chime',
    descTa: 'இனிமையான டிங்-டாங் கடை ஒலி',
  },
  {
    id: 'soft-melody',
    labelEn: 'Soft Rising Melody',
    labelTa: 'மென்மையான மெல்லிசை',
    descEn: 'Gentle 3-note ascending chime',
    descTa: 'மெதுவான 3-ஸ்வர இசை அறிவிப்பு',
  },
  {
    id: 'digital-beep',
    labelEn: 'POS Register Beep',
    labelTa: 'பில்லிங் இயந்திர ஒலி',
    descEn: 'Sharp twin cashier chirp',
    descTa: 'துல்லியமான இரட்டை பில்லிங் ஒலி',
  },
];

interface StoredCustomAudioRecord extends CustomNotificationAudioMeta {
  data: ArrayBuffer;
}

interface LocalFallbackAudioRecord extends CustomNotificationAudioMeta {
  dataUrl: string;
}

const IDB_NAME = 'raakky_ops_audio_db';
const IDB_VERSION = 1;
const IDB_STORE = 'custom_sounds';
const LOCAL_FALLBACK_KEY = 'raakky_ops_custom_audio_fallback_v1';
const MAX_CUSTOM_AUDIO_BYTES = 5 * 1024 * 1024;
const ACCEPTED_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.webm', '.flac'];

export function isBuiltinSoundId(id: string): id is BuiltinNotificationSoundId {
  return BUILTIN_NOTIFICATION_SOUNDS.some((preset) => preset.id === id);
}

function openAudioDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB is unavailable'));
      return;
    }
    const req = window.indexedDB.open(IDB_NAME, IDB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio database'));
  });
}

async function requestPersistentBrowserStorage(): Promise<void> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage && typeof navigator.storage.persist === 'function') {
      const alreadyPersisted =
        typeof navigator.storage.persisted === 'function'
          ? await navigator.storage.persisted()
          : false;
      if (!alreadyPersisted) {
        await navigator.storage.persist();
      }
    }
  } catch {
    // Ignore permission/unsupported errors gracefully
  }
}

function readLocalFallbackList(): LocalFallbackAudioRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalFallbackList(items: LocalFallbackAudioRecord[]): void {
  localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(items));
}

function arrayBufferToDataUrl(buffer: ArrayBuffer, mimeType: string): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mimeType || 'audio/mpeg'};base64,${btoa(binary)}`;
}

function dataUrlToArrayBuffer(dataUrl: string): ArrayBuffer {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function toMeta({ id, name, mimeType, size, createdAt }: CustomNotificationAudioMeta): CustomNotificationAudioMeta {
  return { id, name, mimeType, size, createdAt };
}

export async function listCustomNotificationAudios(): Promise<CustomNotificationAudioMeta[]> {
  const fallbackItems = readLocalFallbackList().map(toMeta);
  const byId = new Map<string, CustomNotificationAudioMeta>(fallbackItems.map((m) => [m.id, m]));

  try {
    const db = await openAudioDatabase();
    try {
      const idbRows = await new Promise<StoredCustomAudioRecord[]>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).getAll();
        req.onsuccess = () => resolve((req.result || []) as StoredCustomAudioRecord[]);
        req.onerror = () => reject(req.error);
      });
      for (const row of idbRows) {
        byId.set(row.id, toMeta(row));
      }
    } finally {
      db.close();
    }
  } catch {
    // Fallback items are already included in byId
  }

  return Array.from(byId.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function getCustomAudioData(id: string): Promise<StoredCustomAudioRecord | null> {
  if (!id || isBuiltinSoundId(id)) return null;
  try {
    const db = await openAudioDatabase();
    try {
      const found = await new Promise<StoredCustomAudioRecord | null>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(id);
        req.onsuccess = () => resolve((req.result as StoredCustomAudioRecord) || null);
        req.onerror = () => reject(req.error);
      });
      if (found) return found;
    } finally {
      db.close();
    }
  } catch {
    // Check localStorage fallback below
  }

  const fallback = readLocalFallbackList().find((item) => item.id === id);
  if (!fallback) return null;
  return {
    ...toMeta(fallback),
    data: dataUrlToArrayBuffer(fallback.dataUrl),
  };
}

async function verifyBrowserCanPlayAudio(buffer: ArrayBuffer, mimeType: string): Promise<void> {
  // Try Web Audio decodeAudioData first, then HTMLAudioElement fallback metadata check
  const AudioCtx =
    typeof window !== 'undefined'
      ? window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      : undefined;

  if (AudioCtx) {
    const tempCtx = new AudioCtx();
    try {
      await tempCtx.decodeAudioData(buffer.slice(0));
      return;
    } catch {
      // Fall through to HTMLAudio check in case codec plays via <audio>
    } finally {
      tempCtx.close().catch(() => {});
    }
  }

  if (typeof Audio === 'undefined') return;
  const blob = new Blob([buffer], { type: mimeType || 'audio/mpeg' });
  const objectUrl = URL.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      const el = new Audio();
      el.preload = 'metadata';
      const cleanup = () => {
        el.onloadedmetadata = null;
        el.onerror = null;
      };
      el.onloadedmetadata = () => {
        cleanup();
        resolve();
      };
      el.onerror = () => {
        cleanup();
        reject(new Error('Unsupported or corrupted audio file. Please choose MP3, WAV, M4A, or OGG.'));
      };
      el.src = objectUrl;
    });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function saveCustomNotificationAudio(file: File): Promise<CustomNotificationAudioMeta> {
  const lowerName = (file.name || '').toLowerCase();
  const hasAudioMime = Boolean(file.type && file.type.startsWith('audio/'));
  const hasAudioExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasAudioMime && !hasAudioExt) {
    throw new Error('Please choose a valid audio file (MP3, WAV, M4A, OGG, or AAC).');
  }

  if (file.size <= 0) {
    throw new Error('Selected audio file is empty.');
  }

  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    throw new Error('Audio file must be 5 MB or smaller.');
  }

  const buffer = await file.arrayBuffer();
  const mimeType = file.type || 'audio/mpeg';
  await verifyBrowserCanPlayAudio(buffer, mimeType);

  const record: StoredCustomAudioRecord = {
    id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: file.name.trim() || 'Custom Notification Sound',
    mimeType,
    size: file.size,
    createdAt: new Date().toISOString(),
    data: buffer,
  };

  await requestPersistentBrowserStorage();

  try {
    const db = await openAudioDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        const req = store.put(record);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    if (file.size > 1_500_000) {
      throw new Error('Browser storage is restricted; try a smaller audio file under 1.5 MB.');
    }
    const next = [
      {
        ...toMeta(record),
        dataUrl: arrayBufferToDataUrl(buffer, mimeType),
      },
      ...readLocalFallbackList(),
    ];
    writeLocalFallbackList(next);
  }

  return toMeta(record);
}

export async function deleteCustomNotificationAudio(id: string): Promise<void> {
  try {
    const db = await openAudioDatabase();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const req = tx.objectStore(IDB_STORE).delete(id);
        req.onsuccess = () => resolve();
        req.onerror = () => reject(req.error);
      });
    } finally {
      db.close();
    }
  } catch {
    // Continue to clear fallback copy if present
  }

  const existing = readLocalFallbackList();
  const filtered = existing.filter((item) => item.id !== id);
  if (filtered.length !== existing.length) {
    writeLocalFallbackList(filtered);
  }
}

export function playBuiltinTone(
  ctx: AudioContext,
  soundId: BuiltinNotificationSoundId
): void {
  const now = ctx.currentTime;

  const scheduleTone = (
    freq: number,
    startOffset: number,
    duration: number,
    opts: { type?: OscillatorType; gain?: number; endFreq?: number } = {}
  ) => {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = opts.type ?? 'triangle';
    osc.frequency.setValueAtTime(freq, now + startOffset);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(opts.endFreq, now + startOffset + duration);
    }
    gainNode.gain.setValueAtTime(opts.gain ?? 0.25, now + startOffset);
    gainNode.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  };

  switch (soundId) {
    case 'counter-bell':
      scheduleTone(1174.66, 0, 0.55, { type: 'sine', gain: 0.28 });
      scheduleTone(2349.32, 0, 0.35, { type: 'sine', gain: 0.12 });
      scheduleTone(1174.66, 0.22, 0.55, { type: 'sine', gain: 0.2 });
      break;
    case 'urgent-alert':
      scheduleTone(880, 0, 0.14, { type: 'square', gain: 0.18 });
      scheduleTone(1174.66, 0.16, 0.16, { type: 'square', gain: 0.18 });
      scheduleTone(880, 0.38, 0.14, { type: 'square', gain: 0.18 });
      scheduleTone(1174.66, 0.54, 0.22, { type: 'square', gain: 0.2 });
      scheduleTone(1396.91, 0.78, 0.28, { type: 'triangle', gain: 0.24 });
      break;
    case 'door-chime':
      scheduleTone(659.25, 0, 0.32, { type: 'sine', gain: 0.26 });
      scheduleTone(523.25, 0.28, 0.55, { type: 'sine', gain: 0.26 });
      break;
    case 'soft-melody':
      scheduleTone(523.25, 0, 0.22, { type: 'sine', gain: 0.2 });
      scheduleTone(659.25, 0.18, 0.22, { type: 'sine', gain: 0.2 });
      scheduleTone(783.99, 0.36, 0.42, { type: 'sine', gain: 0.22 });
      break;
    case 'digital-beep':
      scheduleTone(1318.51, 0, 0.11, { type: 'square', gain: 0.15 });
      scheduleTone(1318.51, 0.14, 0.14, { type: 'square', gain: 0.17 });
      break;
    case 'kitchen-chime':
    default:
      scheduleTone(783.99, 0, 0.2, { type: 'triangle', gain: 0.25 });
      scheduleTone(1046.5, 0.16, 0.35, { type: 'triangle', gain: 0.25 });
      break;
  }
}

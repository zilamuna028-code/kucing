// Personal touches from Zeze + persistent localStorage progress
import { DEFAULT_UNLOCKED_CATS } from './cats.js';

const STORAGE_KEY = 'cat_run_zeze_v1';

export const HEART_MESSAGES = [
  'Kamu lagi main game, aku lagi kangen.',
  'Aku tahu kamu bisa, semangat!',
  'Senyum dulu, baru lanjut.',
  'Kalau jatuh jangan nangis, ada aku.',
  'Ini aku, Zeze. Jangan lupa ya.',
];

export const FOOD_MESSAGES = [
  'Eh, jangan lupa makan hari ini.',
  'Capek? Istirahat dulu, jangan dipaksain.',
  'Jangan telat makan, ya. Nanti lemes.',
  'Isi tenaga dulu sebelum lanjut lari.',
];

export const COIN_MESSAGES = [
  'Rajin banget ngumpulin koin, nabung buat ketemu aku ya?',
  'Woi, fokus! Jangan sampai ketangkep.',
  'Lumayan tuh koinnya, semangat terus!',
];

export const DODGE_MESSAGES = [
  'Wuih jago banget menghindar!',
  'Jangan cuma jago lari, kapan ketemu aku?',
  'Lincah banget sih, bikin bangga aja.',
];

export const DISTANCE_MESSAGES = [
  'Sampai sini aja? Aku yakin kamu bisa lebih jauh.',
  'Jangan lupa kabarin aku kalau sudah selesai main.',
  'Keren! Terus lari, aku selalu dukung kamu.',
  'Capek? Istirahat dulu, jangan dipaksain.',
];

export const SECRET_MESSAGES = [
  'Hadiah kecil dari aku buat kamu.',
  'Ketemu kejutan rahasia! Bonus spesial dari Zeze.',
  'Jeli banget nemu item ini! Ambil hadiahnya ya.',
];

export const SPECIAL_MILESTONE_MESSAGE =
  '250m tercapai! Kejutan spesial dari Zeze: Aku bangga & kangen sama kamu.';

export const LEVEL_CLEAR_MESSAGES = [
  'Level terlewati! Senyum dulu, baru lanjut.',
  'Makin jauh makin keren, Zeze dukung terus!',
];

export const LOVE_BURST_MESSAGES = [
  'Kamu lagi main game, aku lagi kangen.',
  'Aku tahu kamu bisa, semangat!',
  'Ini aku, Zeze. Jangan lupa ya.',
  'Senyum dulu, baru lanjut.',
];

export const GAME_OVER_LINES = [
  'Yah, ketangkep! Coba lagi, sayang.',
  'Kalau jatuh jangan nangis, ada aku. Lari lagi yuk!',
  'Jangan lupa kabarin aku kalau sudah selesai main, ya.',
];

export function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

export function loadProgress() {
  const defaults = {
    bestScore: 0,
    totalCoins: 0,
    muted: false,
    musicEnabled: true,
    showControls: true,
    showZezeNotes: true,
    selectedCat: 'oren',
    unlockedCats: [...DEFAULT_UNLOCKED_CATS],
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    const savedUnlocked = Array.isArray(parsed.unlockedCats) ? parsed.unlockedCats : [];
    const mergedUnlocked = Array.from(new Set([...DEFAULT_UNLOCKED_CATS, ...savedUnlocked]));

    return {
      bestScore: Math.max(0, Number(parsed.bestScore) || 0),
      totalCoins: Math.max(0, Number(parsed.totalCoins) || 0),
      muted: Boolean(parsed.muted),
      musicEnabled: parsed.musicEnabled !== undefined ? Boolean(parsed.musicEnabled) : true,
      showControls: parsed.showControls !== undefined ? Boolean(parsed.showControls) : true,
      showZezeNotes: parsed.showZezeNotes !== undefined ? Boolean(parsed.showZezeNotes) : true,
      selectedCat: mergedUnlocked.includes(parsed.selectedCat) ? parsed.selectedCat : 'oren',
      unlockedCats: mergedUnlocked,
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(data) {
  try {
    const unlocked = Array.isArray(data.unlockedCats)
      ? Array.from(new Set([...DEFAULT_UNLOCKED_CATS, ...data.unlockedCats]))
      : [...DEFAULT_UNLOCKED_CATS];
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        bestScore: Math.max(0, Math.floor(data.bestScore || 0)),
        totalCoins: Math.max(0, Math.floor(data.totalCoins || 0)),
        muted: Boolean(data.muted),
        musicEnabled: data.musicEnabled !== undefined ? Boolean(data.musicEnabled) : true,
        showControls: data.showControls !== undefined ? Boolean(data.showControls) : true,
        showZezeNotes: data.showZezeNotes !== undefined ? Boolean(data.showZezeNotes) : true,
        selectedCat: unlocked.includes(data.selectedCat) ? data.selectedCat : 'oren',
        unlockedCats: unlocked,
      }),
    );
  } catch {
    // ignore storage quota errors
  }
}

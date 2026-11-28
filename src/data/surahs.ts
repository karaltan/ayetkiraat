export type VerseScope = 'all' | 'amme' | 'namaz' | 'secme';

export interface SurahMeta {
  number: number;
  name: string;
  ayahCount: number;
  revelation: 'Mekke' | 'Medine';
  startGlobalAyah: number;
}

export interface AyahRef {
  surahNumber: number;
  ayahNumber: number;
}

const RAW_SURAHS: Array<[number, string, number, 'Mekke' | 'Medine']> = [
  [1, 'Fâtiha', 7, 'Mekke'],
  [2, 'Bakara', 286, 'Medine'],
  [3, 'Âl-i İmrân', 200, 'Medine'],
  [4, 'Nisâ', 176, 'Medine'],
  [5, 'Mâide', 120, 'Medine'],
  [6, 'En’âm', 165, 'Mekke'],
  [7, 'A’râf', 206, 'Mekke'],
  [8, 'Enfâl', 75, 'Medine'],
  [9, 'Tevbe', 129, 'Medine'],
  [10, 'Yûnus', 109, 'Mekke'],
  [11, 'Hûd', 123, 'Mekke'],
  [12, 'Yûsuf', 111, 'Mekke'],
  [13, 'Ra’d', 43, 'Medine'],
  [14, 'İbrâhîm', 52, 'Mekke'],
  [15, 'Hicr', 99, 'Mekke'],
  [16, 'Nahl', 128, 'Mekke'],
  [17, 'İsrâ', 111, 'Mekke'],
  [18, 'Kehf', 110, 'Mekke'],
  [19, 'Meryem', 98, 'Mekke'],
  [20, 'Tâhâ', 135, 'Mekke'],
  [21, 'Enbiyâ', 112, 'Mekke'],
  [22, 'Hac', 78, 'Medine'],
  [23, 'Mü’minûn', 118, 'Mekke'],
  [24, 'Nûr', 64, 'Medine'],
  [25, 'Furkân', 77, 'Mekke'],
  [26, 'Şuarâ', 227, 'Mekke'],
  [27, 'Neml', 93, 'Mekke'],
  [28, 'Kasas', 88, 'Mekke'],
  [29, 'Ankebût', 69, 'Mekke'],
  [30, 'Rûm', 60, 'Mekke'],
  [31, 'Lokmân', 34, 'Mekke'],
  [32, 'Secde', 30, 'Mekke'],
  [33, 'Ahzâb', 73, 'Medine'],
  [34, 'Sebe’', 54, 'Mekke'],
  [35, 'Fâtır', 45, 'Mekke'],
  [36, 'Yâsîn', 83, 'Mekke'],
  [37, 'Sâffât', 182, 'Mekke'],
  [38, 'Sâd', 88, 'Mekke'],
  [39, 'Zümer', 75, 'Mekke'],
  [40, 'Mü’min', 85, 'Mekke'],
  [41, 'Fussilet', 54, 'Mekke'],
  [42, 'Şûrâ', 53, 'Mekke'],
  [43, 'Zuhruf', 89, 'Mekke'],
  [44, 'Duhân', 59, 'Mekke'],
  [45, 'Câsiye', 37, 'Mekke'],
  [46, 'Ahkâf', 35, 'Mekke'],
  [47, 'Muhammed', 38, 'Medine'],
  [48, 'Fetih', 29, 'Medine'],
  [49, 'Hucurât', 18, 'Medine'],
  [50, 'Kâf', 45, 'Mekke'],
  [51, 'Zâriyât', 60, 'Mekke'],
  [52, 'Tûr', 49, 'Mekke'],
  [53, 'Necm', 62, 'Mekke'],
  [54, 'Kamer', 55, 'Mekke'],
  [55, 'Rahmân', 78, 'Medine'],
  [56, 'Vâkıa', 96, 'Mekke'],
  [57, 'Hadîd', 29, 'Medine'],
  [58, 'Mücâdele', 22, 'Medine'],
  [59, 'Haşr', 24, 'Medine'],
  [60, 'Mümtehine', 13, 'Medine'],
  [61, 'Saff', 14, 'Medine'],
  [62, 'Cuma', 11, 'Medine'],
  [63, 'Münâfikûn', 11, 'Medine'],
  [64, 'Teğâbün', 18, 'Medine'],
  [65, 'Talâk', 12, 'Medine'],
  [66, 'Tahrîm', 12, 'Medine'],
  [67, 'Mülk', 30, 'Mekke'],
  [68, 'Kalem', 52, 'Mekke'],
  [69, 'Hâkka', 52, 'Mekke'],
  [70, 'Meâric', 44, 'Mekke'],
  [71, 'Nûh', 28, 'Mekke'],
  [72, 'Cin', 28, 'Mekke'],
  [73, 'Müzzemmil', 20, 'Mekke'],
  [74, 'Müddessir', 56, 'Mekke'],
  [75, 'Kıyâmet', 40, 'Mekke'],
  [76, 'İnsân', 31, 'Medine'],
  [77, 'Mürselât', 50, 'Mekke'],
  [78, 'Nebe’', 40, 'Mekke'],
  [79, 'Nâziât', 46, 'Mekke'],
  [80, 'Abese', 42, 'Mekke'],
  [81, 'Tekvîr', 29, 'Mekke'],
  [82, 'İnfitâr', 19, 'Mekke'],
  [83, 'Mutaffifîn', 36, 'Mekke'],
  [84, 'İnşikâk', 25, 'Mekke'],
  [85, 'Burûc', 22, 'Mekke'],
  [86, 'Târık', 17, 'Mekke'],
  [87, 'A’lâ', 19, 'Mekke'],
  [88, 'Ğâşiye', 26, 'Mekke'],
  [89, 'Fecr', 30, 'Mekke'],
  [90, 'Beled', 20, 'Mekke'],
  [91, 'Şems', 15, 'Mekke'],
  [92, 'Leyl', 21, 'Mekke'],
  [93, 'Duhâ', 11, 'Mekke'],
  [94, 'İnşirâh', 8, 'Mekke'],
  [95, 'Tîn', 8, 'Mekke'],
  [96, 'Alak', 19, 'Mekke'],
  [97, 'Kadir', 5, 'Mekke'],
  [98, 'Beyyine', 8, 'Medine'],
  [99, 'Zilzâl', 8, 'Medine'],
  [100, 'Âdiyât', 11, 'Mekke'],
  [101, 'Kâria', 11, 'Mekke'],
  [102, 'Tekâsür', 8, 'Mekke'],
  [103, 'Asr', 3, 'Mekke'],
  [104, 'Hümeze', 9, 'Mekke'],
  [105, 'Fîl', 5, 'Mekke'],
  [106, 'Kureyş', 4, 'Mekke'],
  [107, 'Mâûn', 7, 'Mekke'],
  [108, 'Kevser', 3, 'Mekke'],
  [109, 'Kâfirûn', 6, 'Mekke'],
  [110, 'Nasr', 3, 'Medine'],
  [111, 'Tebbet', 5, 'Mekke'],
  [112, 'İhlâs', 4, 'Mekke'],
  [113, 'Felak', 5, 'Mekke'],
  [114, 'Nâs', 6, 'Mekke'],
];

let runningGlobal = 1;
export const ALL_SURAHS: SurahMeta[] = RAW_SURAHS.map(
  ([number, name, ayahCount, revelation]) => {
    const meta: SurahMeta = {
      number,
      name,
      ayahCount,
      revelation,
      startGlobalAyah: runningGlobal,
    };
    runningGlobal += ayahCount;
    return meta;
  },
);

export const TOTAL_QURAN_AYAHS = runningGlobal - 1; // 6236

export const NAMAZ_SURAH_NUMBERS = [
  1, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114,
];

export const SECME_SURAH_NUMBERS = [36, 55, 56, 67];

export const SCOPE_LABELS: Record<VerseScope, string> = {
  all: "Tüm Kur'an",
  amme: '30. Cüz (Amme)',
  namaz: 'Namaz Sureleri',
  secme: 'Yâsîn · Rahmân · Mülk',
};

export function getSurahMeta(surahNumber: number): SurahMeta {
  return ALL_SURAHS[surahNumber - 1] ?? ALL_SURAHS[0];
}

export function globalToSurahAyah(globalNumber: number): AyahRef {
  const clamped = Math.max(1, Math.min(TOTAL_QURAN_AYAHS, globalNumber));
  let low = 0;
  let high = ALL_SURAHS.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const s = ALL_SURAHS[mid];
    const end = s.startGlobalAyah + s.ayahCount - 1;
    if (clamped < s.startGlobalAyah) {
      high = mid - 1;
    } else if (clamped > end) {
      low = mid + 1;
    } else {
      return {
        surahNumber: s.number,
        ayahNumber: clamped - s.startGlobalAyah + 1,
      };
    }
  }
  return { surahNumber: 1, ayahNumber: 1 };
}

export function getSurahNumbersForScope(scope: VerseScope): number[] {
  if (scope === 'all') {
    return ALL_SURAHS.map((s) => s.number);
  }
  if (scope === 'amme') {
    return ALL_SURAHS.filter((s) => s.number >= 78).map((s) => s.number);
  }
  if (scope === 'namaz') {
    return NAMAZ_SURAH_NUMBERS;
  }
  return SECME_SURAH_NUMBERS;
}

export function getAyahCountForScope(scope: VerseScope): number {
  if (scope === 'all') return TOTAL_QURAN_AYAHS;
  const surahs = getSurahNumbersForScope(scope);
  return surahs.reduce((sum, num) => sum + getSurahMeta(num).ayahCount, 0);
}

/**
 * Uniformly picks a random AyahRef from the given list of Surah numbers,
 * weighted by ayah count so every verse in the scope has equal probability.
 */
export function pickRandomAyahFromSurahs(
  surahNumbers: number[],
  recentKeys: string[],
  currentKey?: string,
): AyahRef {
  const metas = surahNumbers.map(getSurahMeta);
  const total = metas.reduce((sum, m) => sum + m.ayahCount, 0);
  const recentSet = new Set(recentKeys);

  for (let attempt = 0; attempt < 24; attempt++) {
    let offset = Math.floor(Math.random() * total);
    for (const meta of metas) {
      if (offset < meta.ayahCount) {
        const ref = { surahNumber: meta.number, ayahNumber: offset + 1 };
        const key = `${ref.surahNumber}:${ref.ayahNumber}`;
        if (total <= 1 || (!recentSet.has(key) && key !== currentKey)) {
          return ref;
        }
        break;
      }
      offset -= meta.ayahCount;
    }
  }

  // Fallback pick avoiding only currentKey if possible
  let offset = Math.floor(Math.random() * total);
  for (const meta of metas) {
    if (offset < meta.ayahCount) {
      return { surahNumber: meta.number, ayahNumber: offset + 1 };
    }
    offset -= meta.ayahCount;
  }
  return { surahNumber: 1, ayahNumber: 2 };
}

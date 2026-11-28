import {
  AyahRef,
  NAMAZ_SURAH_NUMBERS,
  getSurahMeta,
} from '../data/surahs';
import {
  QURAN_VERSES,
  QuranVerse,
  VerseCategory,
  WordToken,
} from '../data/verses';

export interface FullQuranVerse extends QuranVerse {
  juz?: number;
}

const curatedByKey = new Map<string, QuranVerse>();
for (const v of QURAN_VERSES) {
  curatedByKey.set(`${v.surahNumber}:${v.ayahNumber}`, v);
}

const ayahCache = new Map<string, FullQuranVerse>();
const surahCache = new Map<number, FullQuranVerse[]>();
const inFlightAyah = new Map<string, Promise<FullQuranVerse>>();
const inFlightSurah = new Map<number, Promise<FullQuranVerse[]>>();

function inferCategory(surahNumber: number): VerseCategory {
  if (NAMAZ_SURAH_NUMBERS.includes(surahNumber)) return 'namaz';
  if (surahNumber >= 78) return 'kisa';
  return 'secme';
}

/**
 * Strips leading Basmala prepended by api.alquran.cloud on Ayah 1 of Surahs 2..8 and 10..114
 * so displayed Arabic matches tr.transliteration and real MP3 recitations word-for-word.
 */
function cleanArabicText(
  arabic: string,
  surahNumber: number,
  ayahNumber: number,
): string {
  const trimmed = arabic.trim();
  if (ayahNumber !== 1 || surahNumber === 1 || surahNumber === 9) {
    return trimmed;
  }

  // Matches standard Uthmani Basmala prefixes with optional diacritics/wasla variants
  const basmalaRegex =
    /^بِسْمِ\s+[ٱا]للَّهِ\s+[ٱا]لرَّحْمَٰنِ\s+[ٱا]لرَّحِيمِ\s*/u;
  const stripped = trimmed.replace(basmalaRegex, '').trim();
  return stripped.length > 0 ? stripped : trimmed;
}

/**
 * Normalizes academic Turkish transliteration (Muhammet Abay / tr.transliteration)
 * into clean, natural everyday Turkish reading while preserving long vowels (â, î, û).
 */
export function normalizeTurkishTransliteration(raw: string): string {
  const charMap: Record<string, string> = {
    ḳ: 'k',
    Ḳ: 'K',
    ḥ: 'h',
    Ḥ: 'H',
    ḫ: 'h',
    Ḫ: 'H',
    ṣ: 's',
    Ṣ: 'S',
    ŝ: 's',
    Ŝ: 'S',
    ṡ: 's',
    Ṡ: 'S',
    ḍ: 'd',
    Ḍ: 'D',
    ṭ: 't',
    Ṭ: 'T',
    ẓ: 'z',
    Ẓ: 'Z',
    ż: 'z',
    Ż: 'Z',
    ẕ: 'z',
    Ẕ: 'Z',
    ġ: 'ğ',
    Ġ: 'Ğ',
    '`': "'",
    '’': "'",
    '‘': "'",
  };

  let text = raw
    .trim()
    .replace(/[ḳḲḥḤḫḪṣṢŝŜṡṠḍḌṭṬẓẒżŻẕẔġĠ`’‘]/g, (ch) => charMap[ch] ?? ch)
    // Smooth hyphenated el- / -l / -ll connectors into natural Turkish reading
    .replace(/-l'/g, "l'")
    .replace(/-([a-zâîûğüşöçı])/gi, '$1')
    .replace(/\s+/g, ' ')
    .replace(/[.،؛]+$/g, '')
    .trim();

  if (!text) return text;

  // Turkish-aware initial capitalization
  const first = text[0];
  const upperFirst = first === 'i' ? 'İ' : first === 'ı' ? 'I' : first.toLocaleUpperCase('tr-TR');
  text = upperFirst + text.slice(1);

  return text;
}

function preserveCasing(original: string, mutated: string): string {
  if (!original || !mutated) return mutated;
  const isFirstUpper =
    original[0] === original[0].toLocaleUpperCase('tr-TR') &&
    original[0] !== original[0].toLocaleLowerCase('tr-TR');
  if (!isFirstUpper) return mutated;
  const first = mutated[0];
  const upper =
    first === 'i' ? 'İ' : first === 'ı' ? 'I' : first.toLocaleUpperCase('tr-TR');
  return upper + mutated.slice(1);
}

const VOWEL_SWAPS: Record<string, string[]> = {
  a: ['e', 'ı', 'u'],
  e: ['a', 'i', 'ü'],
  i: ['e', 'ü', 'a'],
  ı: ['a', 'i', 'u'],
  u: ['a', 'i', 'ü'],
  ü: ['i', 'e', 'u'],
  o: ['u', 'a', 'ö'],
  ö: ['ü', 'e', 'o'],
  â: ['a', 'î', 'û', 'e'],
  î: ['i', 'â', 'û', 'e'],
  û: ['u', 'î', 'â', 'ü'],
};

const CONSONANT_SWAPS: Record<string, string[]> = {
  s: ['ş', 'z'],
  ş: ['s'],
  z: ['s', 'd'],
  t: ['d'],
  d: ['t', 'z'],
  k: ['g'],
  ğ: ['g', 'h'],
  g: ['ğ', 'k'],
  v: ['f'],
  n: ['m'],
};

/**
 * Generates realistic, phonetically authentic Turkish Quran-reading alternative pronunciations
 * for any word (hareke vowel shifts, med length shifts, mahreç consonant shifts, şedde shifts).
 */
export function generatePhoneticAlts(word: string): string[] {
  const lower = word.toLocaleLowerCase('tr-TR');
  const alts = new Set<string>();

  const addCandidate = (candidateLower: string) => {
    const cased = preserveCasing(word, candidateLower);
    if (cased && cased !== word) {
      alts.add(cased);
    }
  };

  // 1. Hareke & med vowel shifts (prioritizing later/stressed vowels & long vowels)
  for (let i = lower.length - 1; i >= 0; i--) {
    const ch = lower[i];
    const replacements = VOWEL_SWAPS[ch];
    if (!replacements) continue;
    for (const rep of replacements) {
      addCandidate(lower.slice(0, i) + rep + lower.slice(i + 1));
      if (alts.size >= 8) break;
    }
    if (alts.size >= 8) break;
  }

  // 2. Şedde (double consonant reduction or addition)
  const doubleMatch = lower.match(/(ll|bb|nn|mm|rr|ss|dd|tt|kk|yy)/);
  if (doubleMatch && doubleMatch.index !== undefined) {
    const idx = doubleMatch.index;
    addCandidate(lower.slice(0, idx) + lower[idx] + lower.slice(idx + 2));
  }

  // 3. Mahreç consonant shifts for realistic subtle pronunciation variants
  for (let i = 0; i < lower.length && alts.size < 10; i++) {
    const ch = lower[i];
    const replacements = CONSONANT_SWAPS[ch];
    if (!replacements) continue;
    // Avoid creating awkward initial clusters
    for (const rep of replacements) {
      addCandidate(lower.slice(0, i) + rep + lower.slice(i + 1));
      if (alts.size >= 10) break;
    }
  }

  return Array.from(alts).slice(0, 6);
}

function buildWordTokens(normalizedReading: string): WordToken[] {
  const rawWords = normalizedReading
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  return rawWords.map((word) => ({
    text: word,
    alts: generatePhoneticAlts(word),
  }));
}

interface AlQuranAyahPayload {
  number: number;
  text: string;
  numberInSurah: number;
  juz?: number;
}

interface AlQuranSingleResponse {
  code: number;
  data: Array<{
    number: number;
    text: string;
    numberInSurah: number;
    juz?: number;
    surah: { number: number };
    edition: { identifier: string };
  }>;
}

interface AlQuranSurahResponse {
  code: number;
  data: Array<{
    number: number;
    edition: { identifier: string };
    ayahs: AlQuranAyahPayload[];
  }>;
}

function assembleVerse(
  surahNumber: number,
  ayahNumber: number,
  arabicRaw: string,
  translitRaw: string,
  mealRaw: string,
  juz?: number,
): FullQuranVerse {
  const key = `${surahNumber}:${ayahNumber}`;
  const curated = curatedByKey.get(key);
  const meta = getSurahMeta(surahNumber);

  // If we have hand-crafted curated word variants for this verse, use them while attaching Juz
  if (curated) {
    return {
      ...curated,
      juz,
    };
  }

  const arabic = cleanArabicText(arabicRaw, surahNumber, ayahNumber);
  const normalizedReading = normalizeTurkishTransliteration(translitRaw);
  const words = buildWordTokens(normalizedReading);

  return {
    id: `${surahNumber}-${ayahNumber}`,
    surahNumber,
    surahName: meta.name,
    ayahNumber,
    category: inferCategory(surahNumber),
    arabic,
    words,
    meal: mealRaw.trim(),
    juz,
  };
}

export function getCachedVerse(
  surahNumber: number,
  ayahNumber: number,
): FullQuranVerse | null {
  const key = `${surahNumber}:${ayahNumber}`;
  const cached = ayahCache.get(key);
  if (cached) return cached;
  const curated = curatedByKey.get(key);
  if (curated) return curated;
  return null;
}

/**
 * Fetches any of the 6,236 Quranic verses with Arabic Uthmani script,
 * Turkish reading (tr.transliteration), and Turkish Diyanet meal (tr.diyanet).
 */
export async function fetchVerseByRef(
  surahNumber: number,
  ayahNumber: number,
): Promise<FullQuranVerse> {
  const key = `${surahNumber}:${ayahNumber}`;

  const cached = ayahCache.get(key);
  if (cached) return cached;

  const existingPromise = inFlightAyah.get(key);
  if (existingPromise) return existingPromise;

  const request = (async () => {
    try {
      const url = `https://api.alquran.cloud/v1/ayah/${surahNumber}:${ayahNumber}/editions/quran-uthmani,tr.transliteration,tr.diyanet`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as AlQuranSingleResponse;
      if (json.code !== 200 || !Array.isArray(json.data) || json.data.length < 3) {
        throw new Error('Geçersiz API yanıtı');
      }

      const arabicEd = json.data.find(
        (d) => d.edition.identifier === 'quran-uthmani',
      );
      const translitEd = json.data.find(
        (d) => d.edition.identifier === 'tr.transliteration',
      );
      const mealEd = json.data.find((d) => d.edition.identifier === 'tr.diyanet');

      if (!arabicEd || !translitEd) {
        throw new Error('Eksik ayet verisi');
      }

      const verse = assembleVerse(
        surahNumber,
        ayahNumber,
        arabicEd.text,
        translitEd.text,
        mealEd?.text ?? '',
        arabicEd.juz,
      );

      ayahCache.set(key, verse);
      return verse;
    } catch (err) {
      const curated = curatedByKey.get(key);
      if (curated) return curated;
      throw err;
    } finally {
      inFlightAyah.delete(key);
    }
  })();

  inFlightAyah.set(key, request);
  return request;
}

/**
 * Fetches all ayahs of an entire Surah (1..114) in a single request and populates the ayah cache.
 */
export async function fetchSurahVerses(
  surahNumber: number,
): Promise<FullQuranVerse[]> {
  const cached = surahCache.get(surahNumber);
  if (cached) return cached;

  const existingPromise = inFlightSurah.get(surahNumber);
  if (existingPromise) return existingPromise;

  const request = (async () => {
    try {
      const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,tr.transliteration,tr.diyanet`;
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const json = (await response.json()) as AlQuranSurahResponse;
      if (json.code !== 200 || !Array.isArray(json.data) || json.data.length < 3) {
        throw new Error('Geçersiz sure yanıtı');
      }

      const arabicEd = json.data.find(
        (d) => d.edition.identifier === 'quran-uthmani',
      );
      const translitEd = json.data.find(
        (d) => d.edition.identifier === 'tr.transliteration',
      );
      const mealEd = json.data.find((d) => d.edition.identifier === 'tr.diyanet');

      if (!arabicEd || !translitEd) {
        throw new Error('Eksik sure verisi');
      }

      const verses: FullQuranVerse[] = arabicEd.ayahs.map((ayah, idx) => {
        const translitAyah = translitEd.ayahs[idx];
        const mealAyah = mealEd?.ayahs[idx];
        const v = assembleVerse(
          surahNumber,
          ayah.numberInSurah,
          ayah.text,
          translitAyah?.text ?? '',
          mealAyah?.text ?? '',
          ayah.juz,
        );
        ayahCache.set(`${surahNumber}:${ayah.numberInSurah}`, v);
        return v;
      });

      surahCache.set(surahNumber, verses);
      return verses;
    } finally {
      inFlightSurah.delete(surahNumber);
    }
  })();

  inFlightSurah.set(surahNumber, request);
  return request;
}

/**
 * Silently pre-warms a verse into cache so advancing to the next verse feels instant.
 */
export function prefetchVerse(ref: AyahRef): void {
  const key = `${ref.surahNumber}:${ref.ayahNumber}`;
  if (ayahCache.has(key) || inFlightAyah.has(key)) return;
  fetchVerseByRef(ref.surahNumber, ref.ayahNumber).catch(() => {
    // Background prefetch failures are silently ignored
  });
}

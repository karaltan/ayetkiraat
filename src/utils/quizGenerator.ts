import { QuranVerse } from '../data/verses';
import { FullQuranVerse } from './quranApi';

export type Difficulty = 'kolay' | 'orta' | 'zor';

export interface OptionToken {
  text: string;
  original: string;
  isAltered: boolean;
}

export interface QuizOption {
  id: string;
  label: 'A' | 'B' | 'C' | 'D';
  tokens: OptionToken[];
  fullText: string;
  isCorrect: boolean;
  alteredWords: Array<{ original: string; altered: string }>;
}

export interface QuizQuestion {
  questionKey: string;
  verse: FullQuranVerse;
  options: QuizOption[];
  difficulty: Difficulty;
}

export const DIFFICULTY_INFO: Record<
  Difficulty,
  { label: string; description: string }
> = {
  kolay: {
    label: 'Kolay',
    description: 'Yanlış şıklarda 2–3 kelimenin okunuşu değişir.',
  },
  orta: {
    label: 'Orta',
    description: 'Yanlış şıklarda 1–2 kelimenin okunuşu değişir.',
  },
  zor: {
    label: 'Zor',
    description: 'Yanlış şıklarda yalnızca 1 kelimede ince hareke farkı olur.',
  },
};

const OPTION_LABELS: Array<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getTargetModificationCount(wordCount: number, difficulty: Difficulty): number {
  if (wordCount <= 1) return 1;
  if (difficulty === 'zor') {
    return 1;
  }
  if (difficulty === 'orta') {
    if (wordCount <= 3) return 1;
    return Math.random() < 0.55 ? 2 : 1;
  }
  // kolay
  if (wordCount <= 3) return Math.min(wordCount, 2);
  return Math.min(wordCount, Math.random() < 0.5 ? 3 : 2);
}

/**
 * Generates 4 unique reading options (1 exact correct reading, 3 altered distractors)
 * by altering the pronunciation of specific words according to the selected difficulty.
 */
export function generateQuizQuestion(
  verse: FullQuranVerse,
  difficulty: Difficulty,
): QuizQuestion {
  const correctTokens: OptionToken[] = verse.words.map((w) => ({
    text: w.text,
    original: w.text,
    isAltered: false,
  }));

  const correctFullText = correctTokens.map((t) => t.text).join(' ');

  // Indices of words that have valid alternative readings
  const alterableIndices = verse.words
    .map((w, idx) => (w.alts.length > 0 ? idx : -1))
    .filter((idx) => idx !== -1);

  // Prefer altering substantial words (length >= 3) before short conjunctions like "ve"/"fî"
  const primaryIndices = alterableIndices.filter(
    (idx) => verse.words[idx].text.length >= 3,
  );
  const candidatePool =
    primaryIndices.length >= 2 ? primaryIndices : alterableIndices;

  const seenTexts = new Set<string>([correctFullText]);
  const distractors: Array<{
    tokens: OptionToken[];
    fullText: string;
    alteredWords: Array<{ original: string; altered: string }>;
  }> = [];

  // Track used single-word indices so "zor" distractors modify different words when possible
  const usedSingleWordIndices = new Set<number>();

  let attempts = 0;
  const maxAttempts = 120;

  while (distractors.length < 3 && attempts < maxAttempts) {
    attempts++;

    let targetCount = getTargetModificationCount(candidatePool.length, difficulty);
    // If many attempts failed to find unique strings, allow slight flexibility in count
    if (attempts > 40) {
      targetCount = Math.min(candidatePool.length, Math.max(1, (attempts % 3) + 1));
    }

    let chosenIndices: number[];

    if (targetCount === 1 && usedSingleWordIndices.size < candidatePool.length && attempts < 30) {
      const freshPool = candidatePool.filter((i) => !usedSingleWordIndices.has(i));
      const picked = freshPool[Math.floor(Math.random() * freshPool.length)];
      chosenIndices = [picked];
    } else {
      chosenIndices = shuffleArray(candidatePool).slice(0, targetCount);
    }

    const chosenSet = new Set(chosenIndices);
    const alteredWords: Array<{ original: string; altered: string }> = [];

    const tokens: OptionToken[] = verse.words.map((word, idx) => {
      if (chosenSet.has(idx) && word.alts.length > 0) {
        const altText = word.alts[Math.floor(Math.random() * word.alts.length)];
        alteredWords.push({ original: word.text, altered: altText });
        return {
          text: altText,
          original: word.text,
          isAltered: true,
        };
      }
      return {
        text: word.text,
        original: word.text,
        isAltered: false,
      };
    });

    const fullText = tokens.map((t) => t.text).join(' ');

    if (!seenTexts.has(fullText) && alteredWords.length > 0) {
      seenTexts.add(fullText);
      if (chosenIndices.length === 1) {
        usedSingleWordIndices.add(chosenIndices[0]);
      }
      distractors.push({ tokens, fullText, alteredWords });
    }
  }

  // Deterministic fallback if a very short verse still needs remaining distractors
  if (distractors.length < 3) {
    for (const idx of alterableIndices) {
      for (const alt of verse.words[idx].alts) {
        if (distractors.length >= 3) break;
        const tokens: OptionToken[] = verse.words.map((w, i) =>
          i === idx
            ? { text: alt, original: w.text, isAltered: true }
            : { text: w.text, original: w.text, isAltered: false },
        );
        const fullText = tokens.map((t) => t.text).join(' ');
        if (!seenTexts.has(fullText)) {
          seenTexts.add(fullText);
          distractors.push({
            tokens,
            fullText,
            alteredWords: [{ original: verse.words[idx].text, altered: alt }],
          });
        }
      }
    }
  }

  const rawOptions = shuffleArray([
    {
      tokens: correctTokens,
      fullText: correctFullText,
      isCorrect: true,
      alteredWords: [],
    },
    ...distractors.slice(0, 3).map((d) => ({
      ...d,
      isCorrect: false,
    })),
  ]);

  const options: QuizOption[] = rawOptions.map((opt, idx) => ({
    id: `${verse.id}-opt-${idx}-${OPTION_LABELS[idx]}`,
    label: OPTION_LABELS[idx],
    tokens: opt.tokens,
    fullText: opt.fullText,
    isCorrect: opt.isCorrect,
    alteredWords: opt.alteredWords,
  }));

  return {
    questionKey: `${verse.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    verse,
    options,
    difficulty,
  };
}

/**
 * Picks the next random verse from a pool while avoiding recently seen IDs.
 */
export function pickNextRandomVerse(
  pool: QuranVerse[],
  recentIds: string[],
  currentId?: string,
): QuranVerse {
  if (pool.length === 0) {
    throw new Error('Ayet havuzu boş.');
  }
  if (pool.length === 1) {
    return pool[0];
  }

  const recentSet = new Set(recentIds);
  let candidates = pool.filter((v) => !recentSet.has(v.id) && v.id !== currentId);

  if (candidates.length === 0) {
    candidates = pool.filter((v) => v.id !== currentId);
  }

  const idx = Math.floor(Math.random() * candidates.length);
  return candidates[idx];
}

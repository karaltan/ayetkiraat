import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab, Header } from './components/Header';
import { HistoryEntry, HistoryView } from './components/HistoryView';
import { QuizStage } from './components/QuizStage';
import { SessionStats, SidePanel } from './components/SidePanel';
import { SurahExplorer } from './components/SurahExplorer';
import {
  AyahRef,
  VerseScope,
  getAyahCountForScope,
  getSurahMeta,
  getSurahNumbersForScope,
  pickRandomAyahFromSurahs,
} from './data/surahs';
import { QURAN_VERSES } from './data/verses';
import {
  Difficulty,
  QuizOption,
  QuizQuestion,
  generateQuizQuestion,
  pickNextRandomVerse,
} from './utils/quizGenerator';
import {
  FullQuranVerse,
  fetchVerseByRef,
  getCachedVerse,
  prefetchVerse,
} from './utils/quranApi';
import { ReciterId } from './utils/recitationAudio';

const STORAGE_KEYS = {
  theme: 'ayet-kiraat-theme',
  fontSize: 'ayet-kiraat-arabic-size',
  difficulty: 'ayet-kiraat-difficulty',
  reciter: 'ayet-kiraat-reciter',
  scope: 'ayet-kiraat-scope',
  stats: 'ayet-kiraat-stats',
  history: 'ayet-kiraat-history',
};

const INITIAL_STATS: SessionStats = {
  correct: 0,
  wrong: 0,
  streak: 0,
  bestStreak: 0,
};

type CustomPoolFilter =
  | { type: 'surah'; surahNumber: number; label: string }
  | { type: 'mistakes'; refs: AyahRef[]; label: string }
  | null;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function ayahKey(ref: AyahRef): string {
  return `${ref.surahNumber}:${ref.ayahNumber}`;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('practice');
  const [difficulty, setDifficulty] = useState<Difficulty>(() =>
    readJsonStorage<Difficulty>(STORAGE_KEYS.difficulty, 'orta'),
  );
  const [reciterId, setReciterId] = useState<ReciterId>(() =>
    readJsonStorage<ReciterId>(STORAGE_KEYS.reciter, 'alafasy'),
  );
  const [scope, setScope] = useState<VerseScope>(() =>
    readJsonStorage<VerseScope>(STORAGE_KEYS.scope, 'all'),
  );
  const [customFilter, setCustomFilter] = useState<CustomPoolFilter>(null);

  const [arabicFontSize, setArabicFontSize] = useState<number>(() =>
    readJsonStorage<number>(STORAGE_KEYS.fontSize, 38),
  );
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEYS.theme);
      if (stored === 'dark') return true;
      if (stored === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [stats, setStats] = useState<SessionStats>(() =>
    readJsonStorage<SessionStats>(STORAGE_KEYS.stats, INITIAL_STATS),
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readJsonStorage<HistoryEntry[]>(STORAGE_KEYS.history, []),
  );

  const recentKeysRef = useRef<string[]>([]);
  const prefetchedNextRef = useRef<AyahRef | null>(null);
  const loadRequestIdRef = useRef<number>(0);

  const [question, setQuestion] = useState<QuizQuestion>(() => {
    const initialVerse = pickNextRandomVerse(QURAN_VERSES, []);
    recentKeysRef.current = [
      `${initialVerse.surahNumber}:${initialVerse.ayahNumber}`,
    ];
    return generateQuizQuestion(initialVerse, difficulty);
  });
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [questionIndex, setQuestionIndex] = useState<number>(1);
  const [isLoadingVerse, setIsLoadingVerse] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const activePoolCount = useMemo(() => {
    if (customFilter?.type === 'surah') {
      return getSurahMeta(customFilter.surahNumber).ayahCount;
    }
    if (customFilter?.type === 'mistakes') {
      return customFilter.refs.length;
    }
    return getAyahCountForScope(scope);
  }, [customFilter, scope]);

  const pickNextRefForPool = useCallback(
    (
      targetScope: VerseScope,
      targetCustomFilter: CustomPoolFilter,
      currentKey?: string,
    ): AyahRef => {
      if (targetCustomFilter?.type === 'surah') {
        return pickRandomAyahFromSurahs(
          [targetCustomFilter.surahNumber],
          recentKeysRef.current,
          currentKey,
        );
      }
      if (
        targetCustomFilter?.type === 'mistakes' &&
        targetCustomFilter.refs.length > 0
      ) {
        const recentSet = new Set(recentKeysRef.current);
        let candidates = targetCustomFilter.refs.filter(
          (r) => !recentSet.has(ayahKey(r)) && ayahKey(r) !== currentKey,
        );
        if (candidates.length === 0) {
          candidates = targetCustomFilter.refs.filter(
            (r) => ayahKey(r) !== currentKey,
          );
        }
        if (candidates.length === 0) {
          candidates = targetCustomFilter.refs;
        }
        return candidates[Math.floor(Math.random() * candidates.length)];
      }
      const surahNums = getSurahNumbersForScope(targetScope);
      return pickRandomAyahFromSurahs(
        surahNums,
        recentKeysRef.current,
        currentKey,
      );
    },
    [],
  );

  const queuePrefetch = useCallback(
    (
      targetScope: VerseScope,
      targetCustomFilter: CustomPoolFilter,
      currentKey: string,
    ) => {
      const nextRef = pickNextRefForPool(
        targetScope,
        targetCustomFilter,
        currentKey,
      );
      prefetchedNextRef.current = nextRef;
      prefetchVerse(nextRef);
    },
    [pickNextRefForPool],
  );

  // Pre-warm the next random verse from all 6,236 verses immediately after mount
  useEffect(() => {
    const currentKey = `${question.verse.surahNumber}:${question.verse.ayahNumber}`;
    queuePrefetch(scope, customFilter, currentKey);
    // Only on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  // Persist user preferences & stats
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.fontSize,
        JSON.stringify(arabicFontSize),
      );
      window.localStorage.setItem(
        STORAGE_KEYS.difficulty,
        JSON.stringify(difficulty),
      );
      window.localStorage.setItem(
        STORAGE_KEYS.reciter,
        JSON.stringify(reciterId),
      );
      window.localStorage.setItem(STORAGE_KEYS.scope, JSON.stringify(scope));
      window.localStorage.setItem(STORAGE_KEYS.stats, JSON.stringify(stats));
      window.localStorage.setItem(
        STORAGE_KEYS.history,
        JSON.stringify(history.slice(0, 120)),
      );
    } catch {
      // ignore storage errors
    }
  }, [arabicFontSize, difficulty, reciterId, scope, stats, history]);

  const loadAyahQuestion = useCallback(
    async (
      ref: AyahRef,
      diff: Difficulty,
      targetScope: VerseScope,
      targetCustomFilter: CustomPoolFilter,
      preloaded?: FullQuranVerse,
    ) => {
      const reqId = ++loadRequestIdRef.current;
      const key = ayahKey(ref);

      const applyVerse = (verse: FullQuranVerse) => {
        if (loadRequestIdRef.current !== reqId) return;
        recentKeysRef.current = [
          key,
          ...recentKeysRef.current.filter((k) => k !== key),
        ].slice(0, 30);

        setQuestion(generateQuizQuestion(verse, diff));
        setSelectedOptionId(null);
        setQuestionIndex((prev) => prev + 1);
        setIsLoadingVerse(false);
        setLoadError(null);

        queuePrefetch(targetScope, targetCustomFilter, key);
      };

      const instant = preloaded ?? getCachedVerse(ref.surahNumber, ref.ayahNumber);
      if (instant) {
        applyVerse(instant);
        return;
      }

      setIsLoadingVerse(true);
      setLoadError(null);

      try {
        const fetched = await fetchVerseByRef(ref.surahNumber, ref.ayahNumber);
        applyVerse(fetched);
      } catch {
        if (loadRequestIdRef.current !== reqId) return;
        // Fallback smoothly to a built-in curated verse so practice never stalls
        const fallback = pickNextRandomVerse(
          QURAN_VERSES,
          [],
          question.verse.id,
        );
        setQuestion(generateQuizQuestion(fallback, diff));
        setSelectedOptionId(null);
        setQuestionIndex((prev) => prev + 1);
        setIsLoadingVerse(false);
        setLoadError(
          'Çevrimiçi ayet alınamadı; yerleşik arşivden ayet gösteriliyor.',
        );
      }
    },
    [question.verse.id, queuePrefetch],
  );

  const handleNextVerse = useCallback(() => {
    const currentKey = `${question.verse.surahNumber}:${question.verse.ayahNumber}`;
    const candidate =
      prefetchedNextRef.current && ayahKey(prefetchedNextRef.current) !== currentKey
        ? prefetchedNextRef.current
        : pickNextRefForPool(scope, customFilter, currentKey);
    prefetchedNextRef.current = null;
    void loadAyahQuestion(candidate, difficulty, scope, customFilter);
  }, [
    customFilter,
    difficulty,
    loadAyahQuestion,
    pickNextRefForPool,
    question.verse.ayahNumber,
    question.verse.surahNumber,
    scope,
  ]);

  const handleRandomFromHeader = useCallback(() => {
    setActiveTab('practice');
    handleNextVerse();
  }, [handleNextVerse]);

  const handleSelectOption = useCallback(
    (option: QuizOption) => {
      if (selectedOptionId !== null || isLoadingVerse) return;
      setSelectedOptionId(option.id);

      setStats((prev) => {
        const nextStreak = option.isCorrect ? prev.streak + 1 : 0;
        return {
          correct: prev.correct + (option.isCorrect ? 1 : 0),
          wrong: prev.wrong + (option.isCorrect ? 0 : 1),
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      });

      const correctOpt = question.options.find((o) => o.isCorrect);
      const entry: HistoryEntry = {
        id: `${question.questionKey}-${Date.now()}`,
        verseId: question.verse.id,
        surahName: question.verse.surahName,
        surahNumber: question.verse.surahNumber,
        ayahNumber: question.verse.ayahNumber,
        arabic: question.verse.arabic,
        selectedReading: option.fullText,
        correctReading:
          correctOpt?.fullText ?? question.verse.words.map((w) => w.text).join(' '),
        isCorrect: option.isCorrect,
        timestamp: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 120));
    },
    [isLoadingVerse, question, selectedOptionId],
  );

  const handleDifficultyChange = useCallback(
    (nextDifficulty: Difficulty) => {
      setDifficulty(nextDifficulty);
      if (selectedOptionId === null) {
        setQuestion(generateQuizQuestion(question.verse, nextDifficulty));
      }
    },
    [question.verse, selectedOptionId],
  );

  const handleScopeChange = useCallback(
    (nextScope: VerseScope) => {
      setScope(nextScope);
      setCustomFilter(null);
      prefetchedNextRef.current = null;
      const currentKey = `${question.verse.surahNumber}:${question.verse.ayahNumber}`;
      const nextRef = pickNextRefForPool(nextScope, null, currentKey);
      void loadAyahQuestion(nextRef, difficulty, nextScope, null);
    },
    [
      difficulty,
      loadAyahQuestion,
      pickNextRefForPool,
      question.verse.ayahNumber,
      question.verse.surahNumber,
    ],
  );

  const handlePracticeSurah = useCallback(
    (surahNumber: number, surahName: string) => {
      const nextCustom: CustomPoolFilter = {
        type: 'surah',
        surahNumber,
        label: `${surahName} Suresi (${getSurahMeta(surahNumber).ayahCount} ayet)`,
      };
      setCustomFilter(nextCustom);
      prefetchedNextRef.current = null;
      setActiveTab('practice');
      const nextRef = pickNextRefForPool(scope, nextCustom);
      void loadAyahQuestion(nextRef, difficulty, scope, nextCustom);
    },
    [difficulty, loadAyahQuestion, pickNextRefForPool, scope],
  );

  const handlePracticeSingleAyah = useCallback(
    (ref: AyahRef, preloaded?: FullQuranVerse) => {
      setCustomFilter(null);
      prefetchedNextRef.current = null;
      setActiveTab('practice');
      void loadAyahQuestion(ref, difficulty, scope, null, preloaded);
    },
    [difficulty, loadAyahQuestion, scope],
  );

  const handleRetryMistakes = useCallback(
    (refs: AyahRef[]) => {
      const nextCustom: CustomPoolFilter = {
        type: 'mistakes',
        refs,
        label: `Yanlış Yapılan Ayetler (${refs.length})`,
      };
      setCustomFilter(nextCustom);
      prefetchedNextRef.current = null;
      setActiveTab('practice');
      const nextRef = pickNextRefForPool(scope, nextCustom);
      void loadAyahQuestion(nextRef, difficulty, scope, nextCustom);
    },
    [difficulty, loadAyahQuestion, pickNextRefForPool, scope],
  );

  const handleClearCustomFilter = useCallback(() => {
    setCustomFilter(null);
    prefetchedNextRef.current = null;
    const currentKey = `${question.verse.surahNumber}:${question.verse.ayahNumber}`;
    const nextRef = pickNextRefForPool(scope, null, currentKey);
    void loadAyahQuestion(nextRef, difficulty, scope, null);
  }, [
    difficulty,
    loadAyahQuestion,
    pickNextRefForPool,
    question.verse.ayahNumber,
    question.verse.surahNumber,
    scope,
  ]);

  // Keyboard shortcuts for fast practice
  useEffect(() => {
    if (activeTab !== 'practice' || isLoadingVerse) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      const key = event.key.toLowerCase();

      if (selectedOptionId === null) {
        const indexMap: Record<string, number> = {
          a: 0,
          '1': 0,
          b: 1,
          '2': 1,
          c: 2,
          '3': 2,
          d: 3,
          '4': 3,
        };
        const idx = indexMap[key];
        if (idx !== undefined && question.options[idx]) {
          event.preventDefault();
          handleSelectOption(question.options[idx]);
        }
      } else if (event.key === 'Enter') {
        event.preventDefault();
        handleNextVerse();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeTab,
    handleNextVerse,
    handleSelectOption,
    isLoadingVerse,
    question.options,
    selectedOptionId,
  ]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onRandomVerse={handleRandomFromHeader}
        historyCount={history.length}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 py-8 sm:py-10">
        {activeTab === 'practice' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-8">
              <QuizStage
                question={question}
                selectedOptionId={selectedOptionId}
                onSelectOption={handleSelectOption}
                onNextVerse={handleNextVerse}
                arabicFontSize={arabicFontSize}
                questionIndex={questionIndex}
                reciterId={reciterId}
                activeFilterLabel={customFilter?.label ?? null}
                onClearFilter={
                  customFilter ? handleClearCustomFilter : undefined
                }
                isLoadingVerse={isLoadingVerse}
                loadError={loadError}
              />
            </div>

            <div className="lg:col-span-4">
              <SidePanel
                stats={stats}
                difficulty={difficulty}
                onDifficultyChange={handleDifficultyChange}
                scope={scope}
                onScopeChange={handleScopeChange}
                reciterId={reciterId}
                onReciterChange={setReciterId}
                arabicFontSize={arabicFontSize}
                onArabicFontSizeChange={setArabicFontSize}
                isDark={isDark}
                onToggleTheme={() => setIsDark((prev) => !prev)}
                onResetStats={() => setStats(INITIAL_STATS)}
                poolCount={activePoolCount}
              />
            </div>
          </div>
        )}

        {activeTab === 'surahs' && (
          <SurahExplorer
            onPracticeSurah={handlePracticeSurah}
            onPracticeSingleAyah={handlePracticeSingleAyah}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            entries={history}
            onRetryAyah={(ref) => handlePracticeSingleAyah(ref)}
            onRetryMistakes={handleRetryMistakes}
            onClearHistory={() => setHistory([])}
          />
        )}
      </main>
    </div>
  );
}

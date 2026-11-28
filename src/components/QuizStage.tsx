import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/verses';
import { QuizOption, QuizQuestion } from '../utils/quizGenerator';
import {
  ReciterId,
  getRecitationUrls,
  getReciterById,
} from '../utils/recitationAudio';

interface QuizStageProps {
  question: QuizQuestion;
  selectedOptionId: string | null;
  onSelectOption: (option: QuizOption) => void;
  onNextVerse: () => void;
  arabicFontSize: number;
  questionIndex: number;
  reciterId: ReciterId;
  activeFilterLabel: string | null;
  onClearFilter?: () => void;
  isLoadingVerse?: boolean;
  loadError?: string | null;
}

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function QuizStage({
  question,
  selectedOptionId,
  onSelectOption,
  onNextVerse,
  arabicFontSize,
  questionIndex,
  reciterId,
  activeFilterLabel,
  onClearFilter,
  isLoadingVerse = false,
  loadError = null,
}: QuizStageProps) {
  const [showMealBeforeAnswer, setShowMealBeforeAnswer] = useState(false);
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing'>(
    'idle',
  );
  const [audioError, setAudioError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<1 | 0.75>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackIndexRef = useRef<number>(0);
  const urlsRef = useRef<string[]>([]);

  const isAnswered = selectedOptionId !== null;
  const selectedOption =
    question.options.find((o) => o.id === selectedOptionId) ?? null;
  const isCorrectSelection = selectedOption?.isCorrect ?? false;

  const { verse } = question;
  const reciter = getReciterById(reciterId);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onloadedmetadata = null;
      audio.onplaying = null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      audioRef.current = null;
    }
    setAudioState('idle');
    setCurrentTime(0);
    setDuration(0);
  }, []);

  // Reset audio whenever verse or reciter changes or on unmount
  useEffect(() => {
    stopAudio();
    setAudioError(null);
    return () => {
      stopAudio();
    };
  }, [question.questionKey, reciterId, stopAudio]);

  // Keep active playback rate synced if user toggles speed while playing
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  const playFromIndex = useCallback(
    (index: number) => {
      const urls = urlsRef.current;
      if (index >= urls.length) {
        stopAudio();
        setAudioError(
          'Ses dosyası yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.',
        );
        return;
      }

      fallbackIndexRef.current = index;
      const audio = new Audio(urls[index]);
      audio.preload = 'auto';
      audio.playbackRate = playbackRate;
      audioRef.current = audio;

      audio.onloadedmetadata = () => {
        if (audioRef.current === audio) {
          setDuration(audio.duration || 0);
        }
      };

      audio.ontimeupdate = () => {
        if (audioRef.current === audio) {
          setCurrentTime(audio.currentTime || 0);
        }
      };

      audio.onplaying = () => {
        if (audioRef.current === audio) {
          setAudioState('playing');
          setAudioError(null);
        }
      };

      audio.onended = () => {
        if (audioRef.current === audio) {
          setAudioState('idle');
          setCurrentTime(0);
        }
      };

      audio.onerror = () => {
        if (audioRef.current !== audio) return;
        const nextIdx = fallbackIndexRef.current + 1;
        if (nextIdx < urlsRef.current.length) {
          playFromIndex(nextIdx);
        } else {
          stopAudio();
          setAudioError(
            'Ses dosyası yüklenemedi. Farklı bir kârî seçebilir veya tekrar deneyebilirsiniz.',
          );
        }
      };

      audio.play().catch((err: unknown) => {
        if (audioRef.current !== audio) return;
        // AbortError occurs normally if user immediately stops or switches verse
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const nextIdx = fallbackIndexRef.current + 1;
        if (nextIdx < urlsRef.current.length) {
          playFromIndex(nextIdx);
        } else {
          stopAudio();
          setAudioError('Tarayıcı ses oynatmayı engelledi. Tekrar tıklayın.');
        }
      });
    },
    [playbackRate, stopAudio],
  );

  const handleToggleAudio = useCallback(() => {
    if (audioState === 'playing' || audioState === 'loading') {
      stopAudio();
      return;
    }

    setAudioError(null);
    setAudioState('loading');
    setCurrentTime(0);
    setDuration(0);
    urlsRef.current = getRecitationUrls(
      verse.surahNumber,
      verse.ayahNumber,
      reciterId,
    );
    playFromIndex(0);
  }, [audioState, playFromIndex, reciterId, stopAudio, verse.ayahNumber, verse.surahNumber]);

  const progressPercent =
    duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <section
      aria-label="Ayet okuma sorusu"
      className="flex flex-col gap-6"
    >
      {/* Active Surah / Retry filter notice if any */}
      {activeFilterLabel && (
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-3 text-sm text-slate-600 dark:text-slate-400">
          <span>
            Aktif çalışma:{' '}
            <strong className="font-semibold text-slate-900 dark:text-slate-100">
              {activeFilterLabel}
            </strong>
          </span>
          {onClearFilter && (
            <button
              type="button"
              onClick={onClearFilter}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Tüm ayetlere dön
            </button>
          )}
        </div>
      )}

      {/* Primary Verse Display Card (single elevation) */}
      <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
        {isLoadingVerse && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 rounded-xl bg-white/85 dark:bg-slate-900/85 backdrop-blur-[1px]"
          >
            <Loader2
              className="h-6 w-6 animate-spin text-teal-700 dark:text-teal-400"
              aria-hidden="true"
            />
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Ayet yükleniyor...
            </span>
          </div>
        )}

        {loadError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-800 dark:text-red-300"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={onNextVerse}
              className="font-semibold underline whitespace-nowrap shrink-0"
            >
              Tekrar dene
            </button>
          </div>
        )}

        {/* Unboxed metadata row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              {verse.surahName} Suresi
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {verse.surahNumber}:{verse.ayahNumber} ({verse.ayahNumber}. Ayet)
            </span>
            {verse.juz && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{verse.juz}. Cüz</span>
              </>
            )}
            {!verse.juz && (
              <>
                <span aria-hidden="true">·</span>
                <span>{CATEGORY_LABELS[verse.category]}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">Soru #{questionIndex}</span>
            {!isAnswered && (
              <button
                type="button"
                onClick={() => setShowMealBeforeAnswer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300 hover:text-teal-700 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
              >
                {showMealBeforeAnswer ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    Meali gizle
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Meali gör
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Arabic Verse Focal Anchor */}
        <div className="py-8 sm:py-10 text-center">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic-quran text-slate-950 dark:text-slate-50 leading-[2.35] tracking-normal select-text"
            style={{ fontSize: `${arabicFontSize}px` }}
          >
            {verse.arabic}
          </p>

          {/* Real Quran Recitation Audio Controls */}
          <div className="mt-6 flex flex-col items-center gap-2.5">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleToggleAudio}
                aria-pressed={audioState === 'playing'}
                aria-label={
                  audioState === 'playing'
                    ? 'Kıraati durdur'
                    : 'Ayetin gerçek kıraatini dinle'
                }
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs sm:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                  audioState === 'playing'
                    ? 'border-teal-700 dark:border-teal-500 bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-200'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-teal-600/60 dark:hover:border-teal-500/60 hover:text-teal-800 dark:hover:text-teal-300'
                }`}
              >
                {audioState === 'loading' ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin shrink-0"
                      aria-hidden="true"
                    />
                    <span>Yükleniyor...</span>
                  </>
                ) : audioState === 'playing' ? (
                  <>
                    <Square
                      className="h-3.5 w-3.5 fill-current shrink-0"
                      aria-hidden="true"
                    />
                    <span>Durdur</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Sesi Dinle</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setPlaybackRate((prev) => (prev === 1 ? 0.75 : 1))
                }
                title="Okuma hızı"
                aria-label={`Okuma hızı: ${playbackRate}x`}
                className={`rounded-lg border px-3 py-2 text-xs font-semibold tabular-nums transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  playbackRate === 0.75
                    ? 'border-teal-700/60 dark:border-teal-500/60 bg-teal-50/70 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {playbackRate === 0.75 ? '0.75x Yavaş' : '1x Normal'}
              </button>
            </div>

            {/* Quiet reciter label & playback progress */}
            <div className="flex flex-col items-center gap-1.5 w-full max-w-xs">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span>{reciter.name}</span>
                {audioState === 'playing' && duration > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {formatAudioTime(currentTime)} / {formatAudioTime(duration)}
                    </span>
                  </>
                )}
              </div>

              {audioState === 'playing' && duration > 0 && (
                <div
                  aria-hidden="true"
                  className="h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
                >
                  <div
                    className="h-full bg-teal-600 dark:bg-teal-400 transition-[width] duration-150"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              )}
            </div>

            {audioError && (
              <p
                role="alert"
                className="text-xs text-red-700 dark:text-red-400"
              >
                {audioError}
              </p>
            )}
          </div>

          {(showMealBeforeAnswer || isAnswered) && (
            <p className="mx-auto mt-5 max-w-2xl text-sm sm:text-[15px] leading-relaxed text-slate-600 dark:text-slate-400">
              “{verse.meal}”
            </p>
          )}
        </div>

        {/* Prompt Heading */}
        <div className="flex items-center justify-between gap-4 border-t border-slate-100 dark:border-slate-800/80 pt-5 pb-4">
          <h2 className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Yukarıdaki ayetin doğru okunuşunu seçin
          </h2>
          {isAnswered && (
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 text-sm font-semibold ${
                isCorrectSelection
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {isCorrectSelection ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Doğru cevap</span>
                </>
              ) : (
                <>
                  <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Yanlış cevap</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* 4 Multiple Choice Options */}
        <div className="flex flex-col gap-3" role="radiogroup" aria-label="Okunuş şıkları">
          {question.options.map((option) => {
            const isSelected = option.id === selectedOptionId;
            const showAsCorrect = isAnswered && option.isCorrect;
            const showAsWrong = isAnswered && isSelected && !option.isCorrect;
            const showAsDimmed = isAnswered && !option.isCorrect && !isSelected;

            let containerStyle =
              'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-slate-900 dark:text-slate-100 hover:border-teal-600/60 dark:hover:border-teal-500/60 hover:bg-white dark:hover:bg-slate-800/80 cursor-pointer';
            let keycapStyle =
              'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300';

            if (showAsCorrect) {
              containerStyle =
                'border-emerald-600 dark:border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-950 dark:text-emerald-50 ring-1 ring-emerald-600/30 dark:ring-emerald-500/30 cursor-default';
              keycapStyle =
                'border-emerald-600 bg-emerald-600 text-white dark:border-emerald-500 dark:bg-emerald-500 dark:text-slate-950';
            } else if (showAsWrong) {
              containerStyle =
                'border-red-600 dark:border-red-500 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-50 ring-1 ring-red-600/30 dark:ring-red-500/30 cursor-default';
              keycapStyle =
                'border-red-600 bg-red-600 text-white dark:border-red-500 dark:bg-red-500 dark:text-white';
            } else if (showAsDimmed) {
              containerStyle =
                'border-slate-200/80 dark:border-slate-800/70 bg-slate-50/40 dark:bg-slate-900/40 text-slate-500 dark:text-slate-500 cursor-default';
              keycapStyle =
                'border-slate-200 dark:border-slate-800 bg-transparent text-slate-400 dark:text-slate-600';
            }

            return (
              <button
                key={option.id}
                type="button"
                disabled={isAnswered}
                onClick={() => onSelectOption(option)}
                aria-pressed={isSelected}
                className={`group flex w-full items-start justify-between gap-4 rounded-lg border px-4 py-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${containerStyle}`}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-semibold tabular-nums transition-colors duration-150 ${keycapStyle}`}
                  >
                    {option.label}
                  </span>

                  <span className="text-[15px] sm:text-base font-medium leading-relaxed break-words">
                    {option.tokens.map((token, idx) => {
                      const highlightAltered =
                        isAnswered && !option.isCorrect && token.isAltered;
                      return (
                        <span key={`${option.id}-t-${idx}`}>
                          {idx > 0 ? ' ' : ''}
                          <span
                            className={
                              highlightAltered
                                ? showAsWrong
                                  ? 'underline decoration-red-600 dark:decoration-red-400 decoration-2 underline-offset-4 font-semibold'
                                  : 'underline decoration-slate-400 dark:decoration-slate-500 decoration-dotted underline-offset-4'
                                : undefined
                            }
                          >
                            {token.text}
                          </span>
                        </span>
                      );
                    })}
                  </span>
                </div>

                {/* Explicit dual-coded status indicator (never hue-only) */}
                {showAsCorrect && (
                  <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 whitespace-nowrap shrink-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{isSelected ? 'Doğru' : 'Doğru okunuş'}</span>
                  </span>
                )}
                {showAsWrong && (
                  <span className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 dark:text-red-300 whitespace-nowrap shrink-0">
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Yanlış</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Post-Answer Educational Breakdown & Next Action */}
        {isAnswered && (
          <div className="mt-6 flex flex-col gap-5 border-t border-slate-200 dark:border-slate-800 pt-5">
            {/* Word diff explanation when user selected a wrong option */}
            {selectedOption && !selectedOption.isCorrect && selectedOption.alteredWords.length > 0 && (
              <div className="flex flex-col gap-2 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2 font-medium text-slate-900 dark:text-slate-100">
                  <BookOpen className="h-4 w-4 text-teal-700 dark:text-teal-400 shrink-0" aria-hidden="true" />
                  <span>Seçtiğiniz şıkta değiştirilen kelimeler</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm">
                  {selectedOption.alteredWords.map((diff, i) => (
                    <span key={`${diff.original}-${i}`} className="inline-flex items-center gap-1.5">
                      <span className="text-red-700 dark:text-red-400 line-through">
                        {diff.altered}
                      </span>
                      <span aria-hidden="true" className="text-slate-400">
                        →
                      </span>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        {diff.original}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Devam etmek için <strong className="font-semibold text-slate-700 dark:text-slate-300">Enter</strong> tuşuna da basabilirsiniz.
              </p>

              <button
                type="button"
                onClick={onNextVerse}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <span>Sıradaki Ayet</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

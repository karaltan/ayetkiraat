import { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { AyahRef } from '../data/surahs';

export interface HistoryEntry {
  id: string;
  verseId: string;
  surahName: string;
  surahNumber: number;
  ayahNumber: number;
  arabic: string;
  selectedReading: string;
  correctReading: string;
  isCorrect: boolean;
  timestamp: number;
}

interface HistoryViewProps {
  entries: HistoryEntry[];
  onRetryAyah: (ref: AyahRef) => void;
  onRetryMistakes: (refs: AyahRef[]) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  entries,
  onRetryAyah,
  onRetryMistakes,
  onClearHistory,
}: HistoryViewProps) {
  const [filter, setFilter] = useState<'all' | 'correct' | 'wrong'>('all');

  const wrongAyahRefs = useMemo<AyahRef[]>(() => {
    const seen = new Set<string>();
    const refs: AyahRef[] = [];
    for (const entry of entries) {
      if (!entry.isCorrect) {
        const key = `${entry.surahNumber}:${entry.ayahNumber}`;
        if (!seen.has(key)) {
          seen.add(key);
          refs.push({
            surahNumber: entry.surahNumber,
            ayahNumber: entry.ayahNumber,
          });
        }
      }
    }
    return refs;
  }, [entries]);

  const filteredEntries = useMemo(() => {
    if (filter === 'correct') return entries.filter((e) => e.isCorrect);
    if (filter === 'wrong') return entries.filter((e) => !e.isCorrect);
    return entries;
  }, [entries, filter]);

  return (
    <section aria-label="Cevap geçmişi" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100">
            Cevap Geçmişim
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            Toplam {entries.length} soru yanıtlandı · {wrongAyahRefs.length}{' '}
            farklı ayette hata yapıldı
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {wrongAyahRefs.length > 0 && (
            <button
              type="button"
              onClick={() => onRetryMistakes(wrongAyahRefs)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Yanlışları Tekrarla ({wrongAyahRefs.length})</span>
            </button>
          )}
          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Geçmişi Temizle</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        role="group"
        aria-label="Geçmiş filtresi"
        className="flex items-center gap-2"
      >
        {(
          [
            { id: 'all', label: `Tümü (${entries.length})` },
            {
              id: 'correct',
              label: `Doğrular (${entries.filter((e) => e.isCorrect).length})`,
            },
            {
              id: 'wrong',
              label: `Yanlışlar (${entries.filter((e) => !e.isCorrect).length})`,
            },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {filteredEntries.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          {entries.length === 0
            ? 'Henüz cevaplanmış bir soru yok. Alıştırma sekmesinden başlayabilirsiniz.'
            : 'Seçili filtreye uygun kayıt bulunmuyor.'}
        </div>
      ) : (
        <div className="flex flex-col divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {filteredEntries.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-3 p-5 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="flex flex-col gap-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      entry.isCorrect
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-700 dark:text-red-400'
                    }`}
                  >
                    {entry.isCorrect ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    {entry.isCorrect ? 'Doğru' : 'Yanlış'}
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {entry.surahName} Suresi
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                    ·
                  </span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {entry.surahNumber}:{entry.ayahNumber} ({entry.ayahNumber}. Ayet)
                  </span>
                </div>

                <p
                  dir="rtl"
                  lang="ar"
                  className="font-arabic-quran text-xl sm:text-2xl leading-loose text-slate-900 dark:text-slate-100 text-right"
                >
                  {entry.arabic}
                </p>

                <div className="flex flex-col gap-1 text-sm">
                  <p className="text-emerald-800 dark:text-emerald-300">
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-2">
                      Doğru okunuş:
                    </span>
                    <span className="font-medium">{entry.correctReading}</span>
                  </p>
                  {!entry.isCorrect && (
                    <p className="text-red-700 dark:text-red-400">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-2">
                        Seçiminiz:
                      </span>
                      <span className="line-through">
                        {entry.selectedReading}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  onRetryAyah({
                    surahNumber: entry.surahNumber,
                    ayahNumber: entry.ayahNumber,
                  })
                }
                className="self-start inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-teal-600 hover:text-teal-700 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tekrar dene</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

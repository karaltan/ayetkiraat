import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Loader2,
  Search,
} from 'lucide-react';
import {
  ALL_SURAHS,
  AyahRef,
  NAMAZ_SURAH_NUMBERS,
  SurahMeta,
  TOTAL_QURAN_AYAHS,
} from '../data/surahs';
import { FullQuranVerse, fetchSurahVerses } from '../utils/quranApi';

interface SurahExplorerProps {
  onPracticeSurah: (surahNumber: number, surahName: string) => void;
  onPracticeSingleAyah: (ref: AyahRef, preloaded?: FullQuranVerse) => void;
}

type SurahFilter = 'all' | 'amme' | 'namaz' | 'mekke' | 'medine';

export function SurahExplorer({
  onPracticeSurah,
  onPracticeSingleAyah,
}: SurahExplorerProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SurahFilter>('all');
  const [expandedSurah, setExpandedSurah] = useState<number | null>(null);
  const [loadedSurahs, setLoadedSurahs] = useState<
    Record<number, FullQuranVerse[]>
  >({});
  const [loadingSurah, setLoadingSurah] = useState<number | null>(null);
  const [surahError, setSurahError] = useState<string | null>(null);

  const filteredSurahs = useMemo<SurahMeta[]>(() => {
    const normalized = query.trim().toLocaleLowerCase('tr-TR');
    return ALL_SURAHS.filter((surah) => {
      if (filter === 'amme' && surah.number < 78) return false;
      if (filter === 'namaz' && !NAMAZ_SURAH_NUMBERS.includes(surah.number)) {
        return false;
      }
      if (filter === 'mekke' && surah.revelation !== 'Mekke') return false;
      if (filter === 'medine' && surah.revelation !== 'Medine') return false;

      if (!normalized) return true;
      return (
        surah.name.toLocaleLowerCase('tr-TR').includes(normalized) ||
        String(surah.number) === normalized ||
        String(surah.number).includes(normalized)
      );
    });
  }, [filter, query]);

  const handleToggleExpand = async (surahNumber: number) => {
    if (expandedSurah === surahNumber) {
      setExpandedSurah(null);
      return;
    }

    setExpandedSurah(surahNumber);
    setSurahError(null);

    if (loadedSurahs[surahNumber]) {
      return;
    }

    setLoadingSurah(surahNumber);
    try {
      const verses = await fetchSurahVerses(surahNumber);
      setLoadedSurahs((prev) => ({ ...prev, [surahNumber]: verses }));
    } catch {
      setSurahError(
        'Sure ayetleri yüklenemedi. İnternet bağlantınızı kontrol edip tekrar deneyin.',
      );
    } finally {
      setLoadingSurah((prev) => (prev === surahNumber ? null : prev));
    }
  };

  const filterOptions: Array<{ id: SurahFilter; label: string }> = [
    { id: 'all', label: 'Tümü (114)' },
    { id: 'amme', label: '30. Cüz (37)' },
    { id: 'namaz', label: 'Namaz Sureleri (11)' },
    { id: 'mekke', label: 'Mekkî (86)' },
    { id: 'medine', label: 'Medenî (28)' },
  ];

  return (
    <section aria-label="Sure seçimi" className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 text-balance">
            Tüm Sureler ve Ayetler
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            114 sure · {TOTAL_QURAN_AYAHS.toLocaleString('tr-TR')} ayet. Dilediğiniz sureden rastgele çalışabilir veya tek bir ayet seçebilirsiniz.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Sure adı veya numarası ara..."
            aria-label="Sure ara"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div
        role="group"
        aria-label="Sure filtresi"
        className="flex flex-wrap items-center gap-2"
      >
        {filterOptions.map((item) => {
          const active = filter === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                active
                  ? 'bg-teal-700 text-white dark:bg-teal-600'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {filteredSurahs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500 dark:text-slate-400">
          Aramanızla eşleşen sure bulunamadı.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {filteredSurahs.map((surah) => {
            const isExpanded = expandedSurah === surah.number;
            const verses = loadedSurahs[surah.number];
            const isLoading = loadingSurah === surah.number;

            return (
              <div
                key={surah.number}
                className="flex flex-col gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {surah.number}. {surah.name} Suresi
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {surah.revelation} · {surah.ayahCount} ayet
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleExpand(surah.number)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Ayetler</span>
                      {isExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onPracticeSurah(surah.number, surah.name)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-700/30 dark:border-teal-500/40 bg-teal-50/70 dark:bg-teal-950/40 px-3 py-1.5 text-xs font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100/80 dark:hover:bg-teal-900/50 transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>Çalış</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Expandable On-Demand Ayah List */}
                {isExpanded && (
                  <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3">
                    {isLoading && (
                      <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-500 dark:text-slate-400">
                        <Loader2
                          className="h-4 w-4 animate-spin text-teal-700 dark:text-teal-400"
                          aria-hidden="true"
                        />
                        <span>{surah.name} Suresi ayetleri yükleniyor...</span>
                      </div>
                    )}

                    {!isLoading && surahError && !verses && (
                      <p
                        role="alert"
                        className="py-3 text-center text-xs text-red-700 dark:text-red-400"
                      >
                        {surahError}
                      </p>
                    )}

                    {!isLoading && verses && (
                      <div className="max-h-72 overflow-y-auto flex flex-col divide-y divide-slate-100 dark:divide-slate-800/80 pr-1">
                        {verses.map((verse) => (
                          <button
                            key={verse.id}
                            type="button"
                            onClick={() =>
                              onPracticeSingleAyah(
                                {
                                  surahNumber: verse.surahNumber,
                                  ayahNumber: verse.ayahNumber,
                                },
                                verse,
                              )
                            }
                            className="group flex items-center justify-between gap-4 py-2.5 text-left transition-colors hover:text-teal-700 dark:hover:text-teal-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 rounded-sm"
                          >
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 group-hover:text-teal-700 dark:group-hover:text-teal-400 tabular-nums whitespace-nowrap shrink-0">
                              {verse.ayahNumber}. Ayet
                            </span>
                            <span
                              dir="rtl"
                              lang="ar"
                              className="font-arabic-quran text-lg text-slate-800 dark:text-slate-200 truncate"
                            >
                              {verse.arabic}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

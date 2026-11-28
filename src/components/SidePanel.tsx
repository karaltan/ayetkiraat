import { Moon, RotateCcw, Sun } from 'lucide-react';
import { SCOPE_LABELS, VerseScope } from '../data/surahs';
import { DIFFICULTY_INFO, Difficulty } from '../utils/quizGenerator';
import { RECITERS, ReciterId } from '../utils/recitationAudio';

export interface SessionStats {
  correct: number;
  wrong: number;
  streak: number;
  bestStreak: number;
}

interface SidePanelProps {
  stats: SessionStats;
  difficulty: Difficulty;
  onDifficultyChange: (difficulty: Difficulty) => void;
  scope: VerseScope;
  onScopeChange: (scope: VerseScope) => void;
  reciterId: ReciterId;
  onReciterChange: (reciterId: ReciterId) => void;
  arabicFontSize: number;
  onArabicFontSizeChange: (size: number) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onResetStats: () => void;
  poolCount: number;
}

export function SidePanel({
  stats,
  difficulty,
  onDifficultyChange,
  scope,
  onScopeChange,
  reciterId,
  onReciterChange,
  arabicFontSize,
  onArabicFontSizeChange,
  isDark,
  onToggleTheme,
  onResetStats,
  poolCount,
}: SidePanelProps) {
  const totalAnswered = stats.correct + stats.wrong;
  const accuracy =
    totalAnswered > 0 ? Math.round((stats.correct / totalAnswered) * 100) : 0;

  const difficulties: Difficulty[] = ['kolay', 'orta', 'zor'];
  const scopes: VerseScope[] = ['all', 'amme', 'namaz', 'secme'];

  return (
    <aside
      aria-label="İstatistikler ve çalışma ayarları"
      className="flex flex-col gap-7 lg:pl-2"
    >
      {/* Session Statistics */}
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Oturum Özeti
          </h2>
          {totalAnswered > 0 && (
            <button
              type="button"
              onClick={onResetStats}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Sıfırla
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-slate-200 dark:border-slate-800 py-4">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Doğru</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {stats.correct}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Yanlış</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-red-700 dark:text-red-400">
              {stats.wrong}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Güncel Seri
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {stats.streak}
              {stats.bestStreak > 0 && (
                <span className="ml-1.5 text-xs font-normal text-slate-500 dark:text-slate-400">
                  (En iyi: {stats.bestStreak})
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              İsabet Oranı
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {totalAnswered > 0 ? `%${accuracy}` : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Difficulty Selector */}
      <div className="flex flex-col gap-2.5">
        <label className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Zorluk Seviyesi
        </label>
        <div
          role="group"
          aria-label="Zorluk seviyesi"
          className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 dark:bg-slate-900 p-1 border border-slate-200/80 dark:border-slate-800"
        >
          {difficulties.map((level) => {
            const active = difficulty === level;
            return (
              <button
                key={level}
                type="button"
                onClick={() => onDifficultyChange(level)}
                className={`rounded-md px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {DIFFICULTY_INFO[level].label}
              </button>
            );
          })}
        </div>
        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {DIFFICULTY_INFO[difficulty].description}
        </p>
      </div>

      {/* Reciter Selector */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="reciter-select"
          className="text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Kârî (Okuyucu)
        </label>
        <select
          id="reciter-select"
          value={reciterId}
          onChange={(e) => onReciterChange(e.target.value as ReciterId)}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
        >
          {RECITERS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} — {r.style}
            </option>
          ))}
        </select>
      </div>

      {/* Scope Filter */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between text-sm">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            Ayet Kapsamı
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {poolCount.toLocaleString('tr-TR')} ayet
          </span>
        </div>
        <div
          role="group"
          aria-label="Ayet kapsamı filtresi"
          className="grid grid-cols-2 gap-1.5"
        >
          {scopes.map((item) => {
            const active = scope === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onScopeChange(item)}
                className={`rounded-lg border px-3 py-2 text-xs font-medium text-left transition-colors whitespace-nowrap truncate focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 ${
                  active
                    ? 'border-teal-700 dark:border-teal-500 bg-teal-50/70 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200 font-semibold'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-700 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {SCOPE_LABELS[item]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Appearance & Reading Comfort */}
      <div className="flex flex-col gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="arabic-size-slider"
              className="font-medium text-slate-700 dark:text-slate-300"
            >
              Arapça Yazı Boyutu
            </label>
            <span className="tabular-nums font-medium text-slate-500 dark:text-slate-400">
              {arabicFontSize} px
            </span>
          </div>
          <input
            id="arabic-size-slider"
            type="range"
            min={26}
            max={52}
            step={2}
            value={arabicFontSize}
            onChange={(e) => onArabicFontSizeChange(Number(e.target.value))}
            className="w-full accent-teal-700 dark:accent-teal-500 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Görünüm Teması
          </span>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Açık Mod</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Koyu Mod</span>
              </>
            )}
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800/80 pt-3">
          Kısayollar: Şık seçimi için <strong className="font-semibold text-slate-700 dark:text-slate-300">A–D</strong> veya{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-300">1–4</strong>, sonraki ayet için{' '}
          <strong className="font-semibold text-slate-700 dark:text-slate-300">Enter</strong>.
        </p>
      </div>
    </aside>
  );
}

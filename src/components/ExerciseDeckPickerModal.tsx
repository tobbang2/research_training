import { useMemo, useState } from 'react';
import { Plus, Search, Tag, X } from 'lucide-react';
import type { ExerciseCard } from '../store/useWorkoutStore';
import { MUSCLE_VOLUME_LANDMARKS } from '../constants/hypertrophyRules';
import {
  RESISTANCE_TYPES,
  RESISTANCE_TYPE_META,
  UNILATERAL_MODE_META,
  formatBodyweightBadgeLabel,
  formatWeightValue,
  inferDefaultResistanceType,
  type ResistanceType,
} from '../constants/equipmentSpecs';
import { formatSeconds } from '../utils/audioAlert';

interface ExerciseDeckPickerModalProps {
  open: boolean;
  routineName: string;
  exerciseDeck: ExerciseCard[];
  userBodyWeightKg?: number;
  onClose: () => void;
  onSelectCard: (card: ExerciseCard) => void;
  onCreateNewCard: () => void;
}

export function ExerciseDeckPickerModal({
  open,
  routineName,
  exerciseDeck,
  userBodyWeightKg,
  onClose,
  onSelectCard,
  onCreateNewCard,
}: ExerciseDeckPickerModalProps) {
  const [query, setQuery] = useState('');
  const [resFilter, setResFilter] = useState<'all' | ResistanceType>('all');

  const filteredCards = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exerciseDeck.filter((card) => {
      const resType = card.resistanceType ?? inferDefaultResistanceType(card.name);
      if (resFilter !== 'all' && resType !== resFilter) return false;
      if (!q) return true;
      const muscleLabel = MUSCLE_VOLUME_LANDMARKS[card.primaryMuscle].shortKo.toLowerCase();
      return (
        card.name.toLowerCase().includes(q) ||
        (card.machineBrand ?? '').toLowerCase().includes(q) ||
        muscleLabel.includes(q)
      );
    });
  }, [exerciseDeck, query, resFilter]);

  if (!open) return null;

  return (
    <div
      data-testid="deck-picker-modal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80"
    >
      <div className="flex w-full max-w-md max-h-[88vh] flex-col rounded-t-3xl border-t border-zinc-800 bg-slate-950 p-4 safe-bottom">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-base font-bold text-zinc-50">
              종목 카드 덱에서 조립
            </h2>
            <p className="text-[11px] text-zinc-400">
              카드를 터치하면 [{routineName}] 루틴에 바로 끼워 넣습니다
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Create New Card Shortcut */}
        <button
          type="button"
          data-testid="deck-picker-create-new-btn"
          onClick={onCreateNewCard}
          className="mb-3 flex h-10 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-500/60 bg-emerald-500/10 text-xs font-bold text-emerald-300 active:scale-[0.99] transition"
        >
          <Plus className="h-4 w-4" />+ 새 종목 카드 만들기 (덱 등록 · 바로 추가)
        </button>

        {/* Search & Filter */}
        <div className="space-y-2 mb-3 shrink-0">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="종목명, 브랜드, 주동근 검색..."
              aria-label="조립할 종목 카드 검색"
              className="h-9 w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="검색어 지우기"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setResFilter('all')}
              className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                resFilter === 'all'
                  ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                  : 'border-slate-800 bg-slate-900 text-slate-400'
              }`}
            >
              전체 ({exerciseDeck.length})
            </button>
            {RESISTANCE_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setResFilter(type)}
                className={`shrink-0 rounded-lg border px-2 py-1 text-[10px] font-bold ${
                  resFilter === type
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                {RESISTANCE_TYPE_META[type].shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Deck List */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-0.5">
          {filteredCards.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-400">
              찾는 종목 카드가 없습니다. 위의 &lsquo;+ 새 종목 카드 만들기&rsquo;를 눌러 바로 등록해 보세요.
            </div>
          ) : (
            filteredCards.map((card) => {
              const resType = card.resistanceType ?? inferDefaultResistanceType(card.name);
              const isBodyweight = resType === 'bodyweight';
              const unit = card.weightUnit ?? 'kg';
              const baseWeight = card.baseWeight ?? 0;

              return (
                <button
                  key={card.id}
                  type="button"
                  data-testid={`deck-picker-item-${card.id}`}
                  onClick={() => onSelectCard(card)}
                  className={`w-full rounded-2xl border p-3 text-left transition active:scale-[0.99] ${RESISTANCE_TYPE_META[resType].cardClass}`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${RESISTANCE_TYPE_META[resType].badgeClass}`}
                    >
                      {isBodyweight
                        ? formatBodyweightBadgeLabel(userBodyWeightKg, baseWeight, unit)
                        : RESISTANCE_TYPE_META[resType].shortLabel}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {MUSCLE_VOLUME_LANDMARKS[card.primaryMuscle].shortKo} 1.0
                    </span>
                    {card.secondaryMuscles.map((sec) => (
                      <span
                        key={sec}
                        className="rounded-md bg-zinc-800/70 px-1.5 py-0.5 text-[10px] text-zinc-400"
                      >
                        {MUSCLE_VOLUME_LANDMARKS[sec].shortKo} 0.5
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-sm font-bold text-slate-50">{card.name}</span>
                      {card.machineBrand && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          <Tag className="h-2.5 w-2.5" />
                          {card.machineBrand}
                        </span>
                      )}
                      {card.isUnilateral && (
                        <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                          {UNILATERAL_MODE_META[card.unilateralMode ?? 'per_side'].shortPrefix}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 rounded-lg bg-emerald-500/20 px-2 py-1 text-[10px] font-bold text-emerald-300">
                      + 조립
                    </span>
                  </div>

                  <div className="mt-1.5 text-[11px] text-zinc-400 tabular-nums">
                    {isBodyweight && baseWeight === 0
                      ? '순수 맨몸'
                      : formatWeightValue(
                          baseWeight,
                          unit,
                          card.isUnilateral,
                          card.unilateralMode ?? 'per_side'
                        )}{' '}
                    · {card.targetSets}세트 × {card.targetRepRange}회 · 휴식{' '}
                    {formatSeconds(card.restSeconds)}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Edit3, Layers, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { useWorkoutStore, type ExerciseCard } from '../store/useWorkoutStore';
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
import { ExerciseCardFormModal, type ExerciseFormPayload } from './ExerciseCardFormModal';

export function ExerciseDeckTab() {
  const exerciseDeck = useWorkoutStore((s) => s.exerciseDeck);
  const userBodyWeightKg = useWorkoutStore((s) => s.userProfile.bodyWeightKg);
  const addExerciseCard = useWorkoutStore((s) => s.addExerciseCard);
  const updateExerciseCard = useWorkoutStore((s) => s.updateExerciseCard);
  const deleteExerciseCard = useWorkoutStore((s) => s.deleteExerciseCard);

  const [query, setQuery] = useState('');
  const [resFilter, setResFilter] = useState<'all' | ResistanceType>('all');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCard, setEditingCard] = useState<ExerciseCard | null>(null);
  const [pendingDeleteCard, setPendingDeleteCard] = useState<ExerciseCard | null>(null);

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

  const openCreateModal = () => {
    setEditingCard(null);
    setFormModalOpen(true);
  };

  const openEditModal = (card: ExerciseCard) => {
    setEditingCard(card);
    setFormModalOpen(true);
  };

  const handleFormSubmit = (payload: ExerciseFormPayload) => {
    if (editingCard) {
      updateExerciseCard(editingCard.id, payload);
    } else {
      addExerciseCard(payload);
    }
    setFormModalOpen(false);
    setEditingCard(null);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
            <Layers className="h-5 w-5 text-emerald-400" />
            종목별 설정
          </h1>
          <p className="text-xs text-slate-400">
            마스터 종목 카드를 1회 저장해 두면 [루틴 구성]에서 터치 한 번으로 조립할 수 있습니다
          </p>
        </div>
        <button
          type="button"
          data-testid="deck-create-card-btn"
          onClick={openCreateModal}
          className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950 active:scale-95 transition"
        >
          <Plus className="h-4 w-4" />
          새 카드
        </button>
      </div>

      {/* Search + Resistance Filter */}
      <div className="space-y-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="종목명, 브랜드(뉴텍·해머), 주동근 검색..."
            aria-label="종목 카드 검색"
            className="h-10 w-full rounded-xl border border-slate-800 bg-slate-900 pl-9 pr-8 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="검색어 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() => setResFilter('all')}
            className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
              resFilter === 'all'
                ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                : 'border-slate-800 bg-slate-900 text-slate-400'
            }`}
          >
            전체 ({exerciseDeck.length})
          </button>
          {RESISTANCE_TYPES.map((type) => {
            const count = exerciseDeck.filter(
              (c) => (c.resistanceType ?? inferDefaultResistanceType(c.name)) === type
            ).length;
            const active = resFilter === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setResFilter(type)}
                className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-800 bg-slate-900 text-slate-400'
                }`}
              >
                {RESISTANCE_TYPE_META[type].shortLabel} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Card Deck List */}
      <div className="space-y-2.5">
        {filteredCards.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center space-y-2">
            <p className="text-xs text-slate-400">
              {exerciseDeck.length === 0
                ? '등록된 종목 카드가 없습니다. 새 카드를 만들어 보세요.'
                : '조건에 맞는 종목 카드가 없습니다.'}
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-9 items-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />새 종목 카드 만들기
            </button>
          </div>
        ) : (
          filteredCards.map((card) => {
            const resType = card.resistanceType ?? inferDefaultResistanceType(card.name);
            const isBodyweight = resType === 'bodyweight';
            const unit = card.weightUnit ?? 'kg';
            const baseWeight = card.baseWeight ?? 0;

            return (
              <section
                key={card.id}
                data-testid={`deck-card-${card.id}`}
                className={`rounded-2xl border p-3.5 space-y-2.5 transition ${RESISTANCE_TYPE_META[resType].cardClass}`}
              >
                {/* Badges + Name + Actions */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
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

                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-sm font-bold text-slate-50 leading-snug">{card.name}</h2>
                      {card.machineBrand && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          <Tag className="h-2.5 w-2.5" />
                          {card.machineBrand}
                        </span>
                      )}
                      {unit === 'lb' && (
                        <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                          lb
                        </span>
                      )}
                      {card.isUnilateral && (
                        <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                          {UNILATERAL_MODE_META[card.unilateralMode ?? 'per_side'].shortPrefix}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(card)}
                      aria-label={`${card.name} 수정`}
                      className="flex h-8 items-center gap-1 rounded-lg bg-zinc-800 px-2.5 text-[11px] font-semibold text-zinc-200 active:bg-zinc-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      수정
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDeleteCard(card)}
                      aria-label={`${card.name} 삭제`}
                      className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-500/10 text-red-400 active:bg-red-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 4-Column Target Spec Summary */}
                <div className="grid grid-cols-4 gap-1.5">
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                    <div className="text-[9.5px] font-semibold text-zinc-400">
                      {isBodyweight ? `추가(+${unit})` : `기준(${unit})`}
                    </div>
                    <div className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-300">
                      {isBodyweight && baseWeight === 0
                        ? '맨몸'
                        : formatWeightValue(
                            baseWeight,
                            unit,
                            card.isUnilateral,
                            card.unilateralMode ?? 'per_side'
                          )}
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                    <div className="text-[9.5px] font-semibold text-zinc-400">목표 세트</div>
                    <div className="mt-0.5 text-xs font-bold tabular-nums text-zinc-100">
                      {card.targetSets}세트
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                    <div className="text-[9.5px] font-semibold text-zinc-400">목표 횟수</div>
                    <div className="mt-0.5 text-xs font-bold tabular-nums text-zinc-100">
                      {card.targetRepRange}회
                    </div>
                  </div>
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                    <div className="text-[9.5px] font-semibold text-zinc-400">휴식</div>
                    <div className="mt-0.5 text-xs font-bold tabular-nums text-zinc-100">
                      {formatSeconds(card.restSeconds)}
                    </div>
                  </div>
                </div>
              </section>
            );
          })
        )}
      </div>

      {/* Create / Edit Master Card Modal */}
      <ExerciseCardFormModal
        open={formModalOpen}
        mode={editingCard ? 'edit_card' : 'create_card'}
        initialValue={editingCard}
        userBodyWeightKg={userBodyWeightKg}
        onClose={() => {
          setFormModalOpen(false);
          setEditingCard(null);
        }}
        onSubmit={handleFormSubmit}
      />

      {/* Delete Card Confirm Modal */}
      {pendingDeleteCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-card-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
        >
          <div className="w-full max-w-xs rounded-2xl border border-zinc-800 bg-slate-950 p-4 shadow-2xl space-y-3">
            <h2 id="delete-card-dialog-title" className="text-sm font-bold text-slate-50">
              삭제하시겠습니까?
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              &ldquo;{pendingDeleteCard.name}&rdquo; 카드를 덱에서 삭제합니다. 이미 루틴에 조립된 종목은 유지됩니다.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingDeleteCard(null)}
                className="flex-1 h-10 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
              >
                취소
              </button>
              <button
                type="button"
                onClick={() => {
                  deleteExerciseCard(pendingDeleteCard.id);
                  setPendingDeleteCard(null);
                }}
                className="flex-1 h-10 rounded-xl bg-red-500 text-xs font-bold text-white"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

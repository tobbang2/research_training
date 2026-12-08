import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import {
  useWorkoutStore,
  type ExerciseTemplate,
} from '../store/useWorkoutStore';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  type ExerciseCategory,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import { formatSeconds } from '../utils/audioAlert';
import { ScienceInfoButton } from './ScienceInfoButton';

interface ExerciseFormState {
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  targetSets: number;
  targetRepRange: string;
  restSeconds: number;
  note: string;
}

const DEFAULT_FORM: ExerciseFormState = {
  name: '',
  category: 'compound',
  primaryMuscle: 'chest',
  secondaryMuscles: ['triceps'],
  targetSets: 3,
  targetRepRange: '8–12',
  restSeconds: 150,
  note: '',
};

export function RoutinesTab() {
  const routines = useWorkoutStore((s) => s.routines);
  const addExerciseToRoutine = useWorkoutStore((s) => s.addExerciseToRoutine);
  const updateExerciseInRoutine = useWorkoutStore((s) => s.updateExerciseInRoutine);
  const deleteExerciseFromRoutine = useWorkoutStore((s) => s.deleteExerciseFromRoutine);
  const moveExerciseInRoutine = useWorkoutStore((s) => s.moveExerciseInRoutine);
  const resetRoutinesToDefault = useWorkoutStore((s) => s.resetRoutinesToDefault);

  const [selectedDayId, setSelectedDayId] = useState(routines[0]?.id ?? 'upper_a');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [form, setForm] = useState<ExerciseFormState>(DEFAULT_FORM);
  const [confirmReset, setConfirmReset] = useState(false);

  const activeRoutine = routines.find((r) => r.id === selectedDayId) ?? routines[0];

  // Expected fractional sets for the selected routine day
  const plannedFractional = useMemo(() => {
    const map: Partial<Record<MuscleGroupId, number>> = {};
    if (!activeRoutine) return [];
    for (const ex of activeRoutine.exercises) {
      map[ex.primaryMuscle] =
        (map[ex.primaryMuscle] ?? 0) + ex.targetSets * FRACTIONAL_SET_WEIGHTS.PRIMARY;
      for (const sec of ex.secondaryMuscles) {
        if (sec === ex.primaryMuscle) continue;
        map[sec] = (map[sec] ?? 0) + ex.targetSets * FRACTIONAL_SET_WEIGHTS.SECONDARY;
      }
    }
    return MUSCLE_GROUP_ORDER.filter((m) => (map[m] ?? 0) > 0).map((m) => ({
      id: m,
      label: MUSCLE_VOLUME_LANDMARKS[m].shortKo,
      sets: map[m] ?? 0,
    }));
  }, [activeRoutine]);

  const openAddModal = () => {
    setEditingExerciseId(null);
    const isLower = selectedDayId.startsWith('lower');
    setForm({
      ...DEFAULT_FORM,
      primaryMuscle: isLower ? 'quads' : 'chest',
      secondaryMuscles: isLower ? ['glutes'] : ['triceps'],
    });
    setModalOpen(true);
  };

  const openEditModal = (ex: ExerciseTemplate) => {
    setEditingExerciseId(ex.id);
    setForm({
      name: ex.name,
      category: ex.category,
      primaryMuscle: ex.primaryMuscle,
      secondaryMuscles: [...ex.secondaryMuscles],
      targetSets: ex.targetSets,
      targetRepRange: ex.targetRepRange,
      restSeconds: ex.restSeconds,
      note: ex.note ?? '',
    });
    setModalOpen(true);
  };

  const handleCategoryChange = (cat: ExerciseCategory) => {
    setForm((prev) => ({
      ...prev,
      category: cat,
      restSeconds: EXERCISE_CATEGORY_RULES[cat].defaultRestSeconds,
    }));
  };

  const toggleSecondaryMuscle = (muscleId: MuscleGroupId) => {
    if (muscleId === form.primaryMuscle) return;
    setForm((prev) => ({
      ...prev,
      secondaryMuscles: prev.secondaryMuscles.includes(muscleId)
        ? prev.secondaryMuscles.filter((m) => m !== muscleId)
        : [...prev.secondaryMuscles, muscleId],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = form.name.trim();
    if (!trimmed || !activeRoutine) return;

    const payload: Omit<ExerciseTemplate, 'id'> = {
      name: trimmed,
      category: form.category,
      primaryMuscle: form.primaryMuscle,
      secondaryMuscles: form.secondaryMuscles.filter((m) => m !== form.primaryMuscle),
      targetSets: Math.max(1, Math.min(10, form.targetSets)),
      targetRepRange: form.targetRepRange.trim() || '8–12',
      restSeconds: Math.max(30, Math.min(360, form.restSeconds)),
      note: form.note.trim() || undefined,
    };

    if (editingExerciseId) {
      updateExerciseInRoutine(activeRoutine.id, editingExerciseId, payload);
    } else {
      addExerciseToRoutine(activeRoutine.id, payload);
    }
    setModalOpen(false);
  };

  if (!activeRoutine) return null;

  return (
    <div className="space-y-4 pb-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold text-zinc-50">루틴 커스텀</h1>
          <p className="text-xs text-zinc-400">종목 추가·수정·순서 변경 및 협력근 지정</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmReset((v) => !v)}
          className="flex h-9 items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-2.5 text-[11px] font-semibold text-zinc-400 active:bg-zinc-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          기본값
        </button>
      </div>

      {confirmReset && (
        <div className="rounded-2xl border border-amber-500/35 bg-zinc-900 p-3">
          <p className="text-xs text-zinc-200">
            상·하체 4분할 루틴을 리서치 기본 프리셋으로 초기화할까요? (기존 운동 기록은 유지됩니다)
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                resetRoutinesToDefault();
                setConfirmReset(false);
              }}
              className="flex-1 h-9 rounded-xl bg-amber-500 text-xs font-bold text-zinc-950"
            >
              초기화
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 rounded-xl bg-zinc-800 px-4 text-xs font-semibold text-zinc-300"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* Routine Day Tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900 p-1">
        {routines.map((day) => (
          <button
            key={day.id}
            type="button"
            onClick={() => setSelectedDayId(day.id)}
            className={`h-10 rounded-xl text-xs font-bold transition ${
              day.id === activeRoutine.id
                ? 'bg-emerald-500 text-zinc-950'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {day.name}
          </button>
        ))}
      </div>

      {/* Planned Session Fractional Volume Preview */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="text-[11px] font-semibold text-zinc-400">
            {activeRoutine.name} 예상 분수 볼륨 (총{' '}
            {activeRoutine.exercises.reduce((a, e) => a + e.targetSets, 0)}세트)
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <ScienceInfoButton guideKey="fractionalSets" label="분수" compact />
            <ScienceInfoButton guideKey="sessionVolumeCap" label="11세트 상한" compact />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {plannedFractional.map((item) => (
            <span
              key={item.id}
              className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                item.sets > 10
                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                  : 'bg-zinc-950 text-zinc-300 border border-zinc-800'
              }`}
            >
              {item.label} {Number.isInteger(item.sets) ? item.sets : item.sets.toFixed(1)}
            </span>
          ))}
        </div>
      </div>

      {/* Exercises List */}
      <div className="space-y-2.5">
        {activeRoutine.exercises.map((ex, idx) => {
          const rule = EXERCISE_CATEGORY_RULES[ex.category];
          return (
            <div
              key={ex.id}
              className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-3.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[11px] font-bold text-zinc-500 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                      {rule.shortLabelKo}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {MUSCLE_VOLUME_LANDMARKS[ex.primaryMuscle].shortKo} 1.0
                    </span>
                    {ex.secondaryMuscles.map((sec) => (
                      <span
                        key={sec}
                        className="rounded-md bg-zinc-800/70 px-1.5 py-0.5 text-[10px] text-zinc-400"
                      >
                        {MUSCLE_VOLUME_LANDMARKS[sec].shortKo} 0.5
                      </span>
                    ))}
                  </div>
                  <h3 className="text-sm font-bold text-zinc-100">{ex.name}</h3>
                  <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                    {ex.targetSets}세트 × {ex.targetRepRange}회 · 휴식 {formatSeconds(ex.restSeconds)} · 권장 {rule.recommendedRirMin}–{rule.recommendedRirMax} RIR
                  </p>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-zinc-800/80 pt-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveExerciseInRoutine(activeRoutine.id, ex.id, 'up')}
                    aria-label="위로 이동"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 disabled:opacity-30 active:bg-zinc-800"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === activeRoutine.exercises.length - 1}
                    onClick={() => moveExerciseInRoutine(activeRoutine.id, ex.id, 'down')}
                    aria-label="아래로 이동"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 disabled:opacity-30 active:bg-zinc-800"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditModal(ex)}
                    className="flex h-9 items-center gap-1 rounded-lg bg-zinc-800 px-3 text-xs font-semibold text-zinc-200 active:bg-zinc-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteExerciseFromRoutine(activeRoutine.id, ex.id)}
                    aria-label="종목 삭제"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400 active:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Exercise CTA */}
      <button
        type="button"
        onClick={openAddModal}
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 active:scale-[0.99] transition"
      >
        <Plus className="h-5 w-5" />
        {activeRoutine.name}에 종목 추가
      </button>

      {/* Bottom Sheet Modal for Add/Edit Exercise */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs">
          <div className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-zinc-950 p-4 safe-bottom">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-zinc-50">
                {editingExerciseId ? '종목 수정' : '새 종목 추가'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="닫기"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">종목명</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="예: 케이블 페이스풀"
                  className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  운동 유형 (RIR · 휴식 자동 적용)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['axial_compound', 'compound', 'isolation'] as ExerciseCategory[]).map((cat) => {
                    const rule = EXERCISE_CATEGORY_RULES[cat];
                    const active = form.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategoryChange(cat)}
                        className={`rounded-xl border p-2 text-center transition ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        <div className="text-xs font-bold">{rule.shortLabelKo}</div>
                        <div className="text-[10px] opacity-80">
                          {rule.recommendedRirMin}–{rule.recommendedRirMax} RIR
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  주동근 (직접 1.0 세트)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_GROUP_ORDER.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          primaryMuscle: m,
                          secondaryMuscles: p.secondaryMuscles.filter((s) => s !== m),
                        }))
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        form.primaryMuscle === m
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {MUSCLE_VOLUME_LANDMARKS[m].shortKo}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  협력근 (간접 0.5 세트 · 다중 선택)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_GROUP_ORDER.filter((m) => m !== form.primaryMuscle).map((m) => {
                    const selected = form.secondaryMuscles.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleSecondaryMuscle(m)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          selected
                            ? 'bg-sky-500/20 border border-sky-400 text-sky-300'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
                        }`}
                      >
                        {MUSCLE_VOLUME_LANDMARKS[m].shortKo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">목표 세트</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={form.targetSets}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, targetSets: parseInt(e.target.value, 10) || 1 }))
                    }
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-center text-sm font-bold tabular-nums text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">목표 횟수</label>
                  <input
                    type="text"
                    value={form.targetRepRange}
                    onChange={(e) => setForm((p) => ({ ...p, targetRepRange: e.target.value }))}
                    placeholder="8–12"
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-2 text-center text-sm font-bold text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">휴식 (초)</label>
                  <input
                    type="number"
                    min={30}
                    max={360}
                    step={15}
                    value={form.restSeconds}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, restSeconds: parseInt(e.target.value, 10) || 90 }))
                    }
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-2 text-center text-sm font-bold tabular-nums text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">메모 (선택)</label>
                <input
                  type="text"
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="예: 최대 신장 1초 정지"
                  className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100"
                />
              </div>

              <button
                type="submit"
                className="h-12 w-full rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 active:scale-[0.99]"
              >
                {editingExerciseId ? '변경 사항 저장' : '종목 추가하기'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

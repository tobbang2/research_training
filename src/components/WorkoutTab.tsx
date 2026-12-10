import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookMarked,
  Building2,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Dumbbell,
  Flame,
  History,
  Minus,
  Pencil,
  Play,
  Plus,
  Repeat,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import {
  getNextCyclicRoutineId,
  getPreviousExercisePerformance,
  useWorkoutStore,
  type ExerciseLog,
  type SetLog,
  type TrainingMaxMap,
} from '../store/useWorkoutStore';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_VOLUME_LANDMARKS,
  SESSION_VOLUME_CAP,
  evaluateRir,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import {
  SPLIT_MODE_META,
  getProgramPresetById,
  type SplitMode,
} from '../constants/programPresets';
import {
  RESISTANCE_TYPE_META,
  UNILATERAL_MODE_META,
  formatBodyweightBadgeLabel,
  formatWeightLabel,
  formatWeightValue,
  getWeightStepperDelta,
  inferDefaultResistanceType,
  type UnilateralMode,
  type WeightUnit,
} from '../constants/equipmentSpecs';
import { formatSeconds, unlockAudioContext } from '../utils/audioAlert';
import { ScienceInfoButton } from './ScienceInfoButton';
import { ProgramPresetModal } from './ProgramPresetModal';
import { MemoPasteButton, WorkoutMemoImportModal } from './WorkoutMemoImportModal';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function RirBadge({
  category,
  rir,
  minRir,
  maxRir,
}: {
  category: ExerciseLog['category'];
  rir: number;
  minRir?: number;
  maxRir?: number;
}) {
  const fb = evaluateRir(category, rir, minRir, maxRir);
  const styles = {
    optimal: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    too_hard: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    too_easy: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    non_effective: 'bg-zinc-800 text-zinc-400 border-zinc-700',
  }[fb.status];

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${styles}`}
      title={fb.detail}
    >
      {fb.status === 'too_hard' && <AlertTriangle className="h-2.5 w-2.5" />}
      {fb.label}
    </span>
  );
}

interface SetRowProps {
  index: number;
  setLog: SetLog;
  category: ExerciseLog['category'];
  weightUnit: WeightUnit;
  isUnilateral: boolean;
  unilateralMode: UnilateralMode;
  isBodyweight?: boolean;
  minRir?: number;
  maxRir?: number;
  tmPercentage?: number;
  canDelete: boolean;
  onUpdate: (patch: Partial<Pick<SetLog, 'weight' | 'reps' | 'rir'>>) => void;
  onToggleComplete: () => void;
  onDelete: () => void;
}

function SetRow({
  index,
  setLog,
  category,
  weightUnit,
  isUnilateral,
  unilateralMode,
  isBodyweight,
  minRir,
  maxRir,
  tmPercentage,
  canDelete,
  onUpdate,
  onToggleComplete,
  onDelete,
}: SetRowProps) {
  const stepDelta = getWeightStepperDelta(weightUnit);
  const weightLabel = formatWeightLabel(weightUnit, isUnilateral, unilateralMode, isBodyweight);

  const handleWeightDelta = (delta: number) => {
    const next = Math.max(0, Math.round((setLog.weight + delta) * 4) / 4);
    onUpdate({ weight: next });
  };

  const handleRepsDelta = (delta: number) => {
    const next = Math.max(0, setLog.reps + delta);
    onUpdate({ reps: next });
  };

  const handleRirDelta = (delta: number) => {
    const next = Math.max(0, Math.min(6, setLog.rir + delta));
    onUpdate({ rir: next });
  };

  return (
    <div
      className={`rounded-2xl border p-2.5 transition ${
        setLog.completed
          ? 'border-emerald-500/35 bg-emerald-950/20'
          : 'border-zinc-800/90 bg-zinc-900/70'
      }`}
    >
      {/* Top row: Set # + TM % + RIR Feedback + Delete + Complete */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg px-1.5 text-xs font-bold tabular-nums ${
              setLog.completed
                ? 'bg-emerald-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            {index + 1}
          </span>
          {tmPercentage && (
            <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-amber-300">
              TM {Math.round(tmPercentage * 100)}%
            </span>
          )}
          <RirBadge category={category} rir={setLog.rir} minRir={minRir} maxRir={maxRir} />
          {setLog.memo && (
            <span className="inline-flex items-center gap-0.5 truncate rounded-md border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
              <Tag className="h-2.5 w-2.5 shrink-0" />
              {setLog.memo}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {canDelete && !setLog.completed && (
            <button
              type="button"
              onClick={onDelete}
              aria-label="세트 삭제"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 hover:text-rose-400 active:bg-zinc-800"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              unlockAudioContext();
              onToggleComplete();
            }}
            aria-label={setLog.completed ? '세트 완료 취소' : '세트 완료 체크'}
            className={`flex h-10 min-w-[82px] items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold active:scale-95 transition ${
              setLog.completed
                ? 'bg-emerald-500 text-zinc-950 shadow-sm shadow-emerald-500/30'
                : 'bg-zinc-800 text-zinc-200 border border-zinc-700 hover:bg-zinc-700'
            }`}
          >
            <Check className="h-4 w-4 stroke-[2.5]" />
            {setLog.completed ? '완료됨' : '완료'}
          </button>
        </div>
      </div>

      {/* Bottom row: 3 tactile steppers for Weight / Reps / RIR */}
      <div className="grid grid-cols-3 gap-1.5">
        {/* Weight (auto kg / lb / unilateral) */}
        <div className="rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-1">
          <div className="text-[10px] font-medium text-zinc-500 text-center mb-0.5 truncate px-0.5">
            {weightLabel}
          </div>
          <div className="flex items-center justify-between gap-0.5">
            <button
              type="button"
              onClick={() => handleWeightDelta(-stepDelta)}
              aria-label={`무게 ${stepDelta}${weightUnit} 감소`}
              className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 active:bg-zinc-700"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              value={setLog.weight === 0 ? '' : setLog.weight}
              placeholder="0"
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                onUpdate({ weight: Number.isNaN(v) ? 0 : Math.max(0, v) });
              }}
              aria-label="무게 입력"
              className="w-full min-w-0 bg-transparent text-center text-sm font-bold tabular-nums text-zinc-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleWeightDelta(stepDelta)}
              aria-label={`무게 ${stepDelta}${weightUnit} 증가`}
              className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 active:bg-zinc-700"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Reps */}
        <div className="rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-1">
          <div className="text-[10px] font-medium text-zinc-500 text-center mb-0.5">횟수 (회)</div>
          <div className="flex items-center justify-between gap-0.5">
            <button
              type="button"
              onClick={() => handleRepsDelta(-1)}
              aria-label="횟수 1회 감소"
              className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 active:bg-zinc-700"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              value={setLog.reps === 0 ? '' : setLog.reps}
              placeholder="0"
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                onUpdate({ reps: Number.isNaN(v) ? 0 : Math.max(0, v) });
              }}
              aria-label="횟수 입력"
              className="w-full min-w-0 bg-transparent text-center text-sm font-bold tabular-nums text-zinc-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleRepsDelta(1)}
              aria-label="횟수 1회 증가"
              className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 active:bg-zinc-700"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* RIR */}
        <div className="rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-1">
          <div className="text-[10px] font-medium text-zinc-500 text-center mb-0.5">실제 RIR</div>
          <div className="flex items-center justify-between gap-0.5">
            <button
              type="button"
              onClick={() => handleRirDelta(-1)}
              aria-label="RIR 감소"
              className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 active:bg-zinc-700"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={6}
              value={setLog.rir}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                onUpdate({ rir: Number.isNaN(v) ? 0 : Math.max(0, Math.min(6, v)) });
              }}
              aria-label="RIR 입력"
              className="w-full min-w-0 bg-transparent text-center text-sm font-bold tabular-nums text-zinc-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleRirDelta(1)}
              aria-label="RIR 증가"
              className="flex h-11 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-zinc-300 active:bg-zinc-700"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const SPLIT_MODES: SplitMode[] = ['loop_2', 'loop_3', 'split_4', 'free'];

const TM_LABELS: Array<{ key: keyof TrainingMaxMap; label: string }> = [
  { key: 'squat', label: '스쿼트 TM' },
  { key: 'bench', label: '벤치 TM' },
  { key: 'deadlift', label: '데드 TM' },
  { key: 'ohp', label: 'OHP TM' },
];

export function WorkoutTab() {
  const routines = useWorkoutStore((s) => s.routines);
  const weeks = useWorkoutStore((s) => s.weeks);
  const currentWeekId = useWorkoutStore((s) => s.currentWeekId);
  const sessions = useWorkoutStore((s) => s.sessions);
  const activeSessionId = useWorkoutStore((s) => s.activeSessionId);
  const splitMode = useWorkoutStore((s) => s.splitMode);
  const activePresetId = useWorkoutStore((s) => s.activePresetId);
  const programCycleWeek = useWorkoutStore((s) => s.programCycleWeek);
  const trainingMaxes = useWorkoutStore((s) => s.trainingMaxes);
  const userProfile = useWorkoutStore((s) => s.userProfile);

  const startSession = useWorkoutStore((s) => s.startSession);
  const setActiveSession = useWorkoutStore((s) => s.setActiveSession);
  const toggleOtherGymMachine = useWorkoutStore((s) => s.toggleOtherGymMachine);
  const updateSet = useWorkoutStore((s) => s.updateSet);
  const toggleSetComplete = useWorkoutStore((s) => s.toggleSetComplete);
  const addSetToExercise = useWorkoutStore((s) => s.addSetToExercise);
  const removeSetFromExercise = useWorkoutStore((s) => s.removeSetFromExercise);
  const finishSession = useWorkoutStore((s) => s.finishSession);
  const reopenSession = useWorkoutStore((s) => s.reopenSession);
  const setSplitMode = useWorkoutStore((s) => s.setSplitMode);
  const renameRoutineDay = useWorkoutStore((s) => s.renameRoutineDay);
  const setProgramCycleWeek = useWorkoutStore((s) => s.setProgramCycleWeek);
  const updateTrainingMax = useWorkoutStore((s) => s.updateTrainingMax);

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [memoModalOpen, setMemoModalOpen] = useState(false);
  const [editingRoutineId, setEditingRoutineId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const currentWeek = weeks.find((w) => w.id === currentWeekId) ?? weeks[0];
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;
  const activePreset = getProgramPresetById(activePresetId);

  const weekSessions = useMemo(
    () => sessions.filter((s) => s.weekId === currentWeekId),
    [sessions, currentWeekId]
  );

  const nextCyclicId = useMemo(
    () => getNextCyclicRoutineId(routines, sessions, splitMode),
    [routines, sessions, splitMode]
  );

  // Live fractional set counter per muscle for active session (junk-volume >11 warning)
  const activeSessionMuscleSets = useMemo(() => {
    const map: Partial<Record<MuscleGroupId, number>> = {};
    if (!activeSession) return map;
    for (const ex of activeSession.exercises) {
      const count = ex.sets.filter(
        (st) => st.completed && st.rir <= FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR
      ).length;
      if (count === 0) continue;
      map[ex.primaryMuscle] = (map[ex.primaryMuscle] ?? 0) + count * FRACTIONAL_SET_WEIGHTS.PRIMARY;
      const secs = new Set(ex.secondaryMuscles.filter((m) => m !== ex.primaryMuscle));
      for (const sec of secs) {
        map[sec] = (map[sec] ?? 0) + count * FRACTIONAL_SET_WEIGHTS.SECONDARY;
      }
    }
    return map;
  }, [activeSession]);

  // Active Workout Logger View
  if (activeSession) {
    const totalSets = activeSession.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
    const completedSets = activeSession.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((st) => st.completed).length,
      0
    );

    const routineTemplate = routines.find((r) => r.id === activeSession.routineDayId);

    return (
      <div className="space-y-4 pb-6">
        {/* Session Header */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900 p-3">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setActiveSession(null)}
              aria-label="루틴 목록으로 돌아가기"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-200 active:scale-95"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold text-zinc-50">
                  {activeSession.routineDayName}
                </h2>
                <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                  {currentWeek?.label}
                </span>
              </div>
              <div className="flex items-center gap-0.5 text-xs text-zinc-400 tabular-nums">
                <span>
                  세션 세트 수: 완료 {completedSets} / {totalSets} 세트
                </span>
                <ScienceInfoButton guideKey="sessionVolumeCap" />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => finishSession(activeSession.id)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 text-xs font-bold text-zinc-950 active:scale-95 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            운동 종료
          </button>
        </div>

        {/* Contextual Science Quick Guides + Memo Paste Action for Active Workout */}
        <div className="flex flex-wrap items-center justify-between gap-1.5 px-0.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <ScienceInfoButton guideKey="proximityToFailure" label="RIR 기준 (1–3 RIR)" compact />
            <ScienceInfoButton guideKey="restIntervals" label="휴식 시간 근거" compact />
            <ScienceInfoButton guideKey="fractionalSets" label="분수 세트" compact />
          </div>
          <MemoPasteButton onClick={() => setMemoModalOpen(true)} />
        </div>

        {/* Exercise Cards */}
        <div className="space-y-4">
          {activeSession.exercises.map((exercise, exIdx) => {
            const tpl = routineTemplate?.exercises.find((t) => t.id === exercise.exerciseId);
            const rule = EXERCISE_CATEGORY_RULES[exercise.category];
            const primaryInfo = MUSCLE_VOLUME_LANDMARKS[exercise.primaryMuscle];
            const prev = getPreviousExercisePerformance(
              sessions,
              exercise.exerciseId,
              exercise.exerciseName,
              activeSession.id
            );
            const rirMin = exercise.targetRirMin ?? rule.recommendedRirMin;
            const rirMax = exercise.targetRirMax ?? rule.recommendedRirMax;
            const currentPrimarySets = activeSessionMuscleSets[exercise.primaryMuscle] ?? 0;
            const isJunkZone = currentPrimarySets > SESSION_VOLUME_CAP.HARD_CAP;

            const resistanceType =
              exercise.resistanceType ??
              tpl?.resistanceType ??
              inferDefaultResistanceType(exercise.exerciseName);
            const isBodyweight = resistanceType === 'bodyweight';
            const weightUnit = exercise.weightUnit ?? tpl?.weightUnit ?? 'kg';
            const isUnilateral = Boolean(exercise.isUnilateral ?? tpl?.isUnilateral);
            const unilateralMode =
              exercise.unilateralMode ?? tpl?.unilateralMode ?? 'per_side';
            const machineBrand = exercise.machineBrand ?? tpl?.machineBrand;
            const presetBaseWeight = tpl?.baseWeight ?? 0;
            const currentAddedWeight = exercise.sets.reduce(
              (maxW, s) => Math.max(maxW, s.weight || 0),
              0
            );

            return (
              <section
                key={exercise.exerciseId}
                data-testid={`workout-exercise-card-${exercise.exerciseId}`}
                className={`rounded-3xl border p-3.5 shadow-sm transition ${
                  RESISTANCE_TYPE_META[resistanceType].cardClass
                } ${exercise.isOtherGymMachine ? 'ring-1 ring-amber-400/50' : ''}`}
              >
                {/* Exercise Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1 mb-1">
                      <span className="text-[11px] font-bold text-zinc-500 tabular-nums">
                        #{exIdx + 1}
                      </span>
                      {exercise.tierLabel && (
                        <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          {exercise.tierLabel}
                        </span>
                      )}
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${RESISTANCE_TYPE_META[resistanceType].badgeClass}`}
                      >
                        {isBodyweight
                          ? formatBodyweightBadgeLabel(
                              userProfile.bodyWeightKg,
                              currentAddedWeight,
                              weightUnit
                            )
                          : RESISTANCE_TYPE_META[resistanceType].shortLabel}
                      </span>
                      {machineBrand && (
                        <span className="inline-flex items-center gap-0.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          <Tag className="h-2.5 w-2.5" />
                          {machineBrand}
                        </span>
                      )}
                      {isUnilateral && (
                        <span className="rounded-md bg-violet-500/15 border border-violet-500/30 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                          {UNILATERAL_MODE_META[unilateralMode].shortPrefix}
                        </span>
                      )}
                      <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                        {primaryInfo.shortKo} 1.0
                      </span>
                      {exercise.secondaryMuscles.map((sec) => (
                        <span
                          key={sec}
                          className="rounded-md bg-zinc-800/60 px-1.5 py-0.5 text-[10px] text-zinc-400"
                        >
                          {MUSCLE_VOLUME_LANDMARKS[sec].shortKo} 0.5
                        </span>
                      ))}
                    </div>
                    <h3 className="text-[15px] font-bold text-zinc-50 leading-snug">
                      {exercise.exerciseName}
                    </h3>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-300 tabular-nums">
                      <Clock className="h-3 w-3 text-emerald-400" />
                      {formatSeconds(exercise.restSeconds)}
                    </div>
                    <div className="mt-1 flex items-center justify-end gap-0.5 text-[10px] text-zinc-400">
                      <span>목표 {exercise.targetRepRange}회</span>
                      <span className="rounded bg-zinc-800/80 px-1.5 py-0.5 font-semibold text-zinc-300">
                        권장 {rirMin}–{rirMax} RIR
                      </span>
                      <ScienceInfoButton guideKey="proximityToFailure" />
                    </div>
                  </div>
                </div>

                {/* Single Clean Other-Gym Equipment Toggle Row */}
                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => toggleOtherGymMachine(activeSession.id, exercise.exerciseId)}
                    aria-pressed={Boolean(exercise.isOtherGymMachine)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition active:scale-95 ${
                      exercise.isOtherGymMachine
                        ? 'border-amber-400/50 bg-amber-500/20 text-amber-200'
                        : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <Building2 className="h-3 w-3" />
                    타 센터 기구
                    {exercise.isOtherGymMachine && <span className="text-[10px] font-bold">ON</span>}
                  </button>

                  {isJunkZone && (
                    <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[10px] font-semibold text-rose-300">
                      <AlertTriangle className="h-3 w-3 shrink-0" />
                      {primaryInfo.shortKo} 11세트 초과 · XP 미반영
                    </span>
                  )}
                </div>

                {exercise.isOtherGymMachine && (
                  <p className="mt-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200 leading-snug">
                    타 센터 기구 보호 활성: 주력 헬스장의 최고 기록·직전 비교 기록을 덮어쓰지 않고 주간 볼륨과 세션 경험치만 반영합니다.
                  </p>
                )}

                {exercise.note && (
                  <p className="mt-1.5 text-[11px] text-zinc-400">{exercise.note}</p>
                )}

                {/* Previous Session Comparison Banner */}
                <div className="mt-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/75 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
                    <History className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    {prev ? (
                      <span>주력 센터 직전 세션 ({formatShortDate(prev.sessionDate)})</span>
                    ) : isBodyweight ? (
                      <span>
                        직전 기록 없음 ·{' '}
                        <strong className="text-cyan-300 tabular-nums">
                          {formatBodyweightBadgeLabel(
                            userProfile.bodyWeightKg,
                            presetBaseWeight,
                            weightUnit
                          )}
                        </strong>{' '}
                        자동 합산 (미입력 시 기본 75kg)
                      </span>
                    ) : presetBaseWeight > 0 ? (
                      <span>
                        직전 기록 없음 · 루틴 기준 중량{' '}
                        <strong className="text-emerald-300 tabular-nums">
                          {formatWeightValue(presetBaseWeight, weightUnit, isUnilateral, unilateralMode)}
                        </strong>{' '}
                        자동 세팅
                      </span>
                    ) : (
                      <span>직전 기록 없음 · 기준 중량 설정</span>
                    )}
                  </div>
                  {prev && (
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      {prev.sets.map((ps, idx) => (
                        <span
                          key={idx}
                          className="rounded-md bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[11px] tabular-nums text-zinc-200"
                        >
                          {formatWeightValue(
                            ps.weight,
                            prev.weightUnit,
                            prev.isUnilateral,
                            prev.unilateralMode
                          )}
                          ×{ps.reps} <span className="text-zinc-500">@{ps.rir}RIR</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Set Rows */}
                <div className="mt-3 space-y-2">
                  {exercise.sets.map((setLog, sIdx) => (
                    <SetRow
                      key={setLog.id}
                      index={sIdx}
                      setLog={setLog}
                      category={exercise.category}
                      weightUnit={weightUnit}
                      isUnilateral={isUnilateral}
                      unilateralMode={unilateralMode}
                      isBodyweight={isBodyweight}
                      minRir={exercise.targetRirMin}
                      maxRir={exercise.targetRirMax}
                      tmPercentage={exercise.tmPercentages?.[sIdx]}
                      canDelete={exercise.sets.length > 1}
                      onUpdate={(patch) =>
                        updateSet(activeSession.id, exercise.exerciseId, setLog.id, patch)
                      }
                      onToggleComplete={() =>
                        toggleSetComplete(activeSession.id, exercise.exerciseId, setLog.id)
                      }
                      onDelete={() =>
                        removeSetFromExercise(activeSession.id, exercise.exerciseId, setLog.id)
                      }
                    />
                  ))}
                </div>

                {/* Add Set Button */}
                <button
                  type="button"
                  onClick={() => addSetToExercise(activeSession.id, exercise.exerciseId)}
                  className="mt-2.5 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-zinc-700 bg-zinc-950/40 text-xs font-semibold text-zinc-300 active:bg-zinc-800 transition"
                >
                  <Plus className="h-4 w-4" />
                  세트 추가
                </button>
              </section>
            );
          })}
        </div>

        {/* Bottom Complete CTA */}
        <button
          type="button"
          onClick={() => finishSession(activeSession.id)}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 active:scale-[0.99] transition"
        >
          <CheckCircle2 className="h-5 w-5" />
          세션 완료 및 경험치 반영 ({completedSets}/{totalSets} 세트)
        </button>

        <WorkoutMemoImportModal
          open={memoModalOpen}
          onClose={() => setMemoModalOpen(false)}
          activeSession={activeSession}
        />
      </div>
    );
  }

  // Routine Selection Home View
  const activeCycleWeekInfo = activePreset?.cycleWeeks?.find(
    (w) => w.week === programCycleWeek
  );

  return (
    <div className="space-y-4 pb-4">
      {/* Header Banner */}
      <div className="rounded-3xl border border-slate-800/90 bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
                <Flame className="h-3 w-3" />
                {currentWeek?.label} 진행 중
              </span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {SPLIT_MODE_META[splitMode].shortLabel}
              </span>
            </div>
            <h1 className="mt-1.5 text-lg font-bold tracking-tight text-zinc-50 leading-snug">
              {activePreset?.name ?? '상·하체 트레이닝'}
            </h1>
            <p className="mt-0.5 text-xs text-zinc-400">
              {activePreset?.rirProfileLabel ?? '다관절 1–2 RIR · 고립 0–1 RIR'} · 주간 권장{' '}
              {userProfile.prescribedWeeklySets.min}–{userProfile.prescribedWeeklySets.max}세트
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-2xl font-extrabold tabular-nums text-emerald-400">
              {weekSessions.filter((s) => s.status === 'completed').length}
              <span className="text-sm font-medium text-zinc-500">/{routines.length}</span>
            </div>
            <div className="text-[11px] text-zinc-400">이번 주 완료</div>
          </div>
        </div>

        {/* Warning Badge (GVT 10x10 / PHAT) */}
        {activePreset?.warningBadge && (
          <div className="mt-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            <div className="flex items-center gap-1.5 font-bold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              {activePreset.warningBadge}
            </div>
            {activePreset.warningDetail && (
              <p className="mt-1 text-[10px] text-amber-200/85 leading-relaxed">
                {activePreset.warningDetail}
              </p>
            )}
          </div>
        )}

        {/* Quick Actions: Science Guides + Memo Paste + Preset Picker */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <ScienceInfoButton guideKey="sessionVolumeCap" label="세션 11세트 상한" compact />
            <ScienceInfoButton guideKey="proximityToFailure" label="RIR 가이드" compact />
          </div>
          <div className="flex items-center gap-1.5">
            <MemoPasteButton onClick={() => setMemoModalOpen(true)} />
            <button
              type="button"
              onClick={() => setPresetModalOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold text-emerald-300 active:scale-95"
            >
              <BookMarked className="h-3 w-3" />
              12종 프리셋
            </button>
          </div>
        </div>
      </div>

      {/* Quick Split Mode Switcher */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-2.5">
        <div className="flex items-center justify-between px-1 mb-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-300">
            <Repeat className="h-3 w-3 text-emerald-400" />
            순환 모드
          </span>
          <span className="text-[10px] text-slate-400">
            {splitMode === 'free' ? '자유 선택' : '오늘 순서에 [NEXT] 자동 표시'}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-950 p-1 border border-slate-800">
          {SPLIT_MODES.map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setSplitMode(mode)}
              className={`h-8 rounded-lg text-[11px] font-bold transition ${
                splitMode === mode
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {SPLIT_MODE_META[mode].shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Periodization Week & Training Max Panel (5/3/1, nSuns, Candito 6-Week) */}
      {activePreset?.usesTrainingMax && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-300">
              Training Max (e1RM × 90%) 자동 중량 계산
            </span>
            {activeCycleWeekInfo && (
              <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                {activeCycleWeekInfo.label}
              </span>
            )}
          </div>

          {activePreset.cycleWeeks && (
            <div className="space-y-1.5">
              <div className="flex gap-1 overflow-x-auto pb-0.5">
                {activePreset.cycleWeeks.map((cw) => (
                  <button
                    key={cw.week}
                    type="button"
                    onClick={() => setProgramCycleWeek(cw.week)}
                    className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                      programCycleWeek === cw.week
                        ? 'bg-amber-500 text-slate-950'
                        : 'border border-slate-800 bg-slate-950 text-slate-300'
                    }`}
                  >
                    {cw.week}주차{cw.isDeload ? '(디로드)' : ''}
                  </button>
                ))}
              </div>
              {activeCycleWeekInfo && (
                <p className="text-[11px] text-amber-100/90">{activeCycleWeekInfo.summary}</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-4 gap-1.5">
            {TM_LABELS.map(({ key, label }) => (
              <div
                key={key}
                className="rounded-xl border border-slate-800 bg-slate-950 p-1.5 text-center"
              >
                <div className="text-[9px] font-semibold text-slate-400">{label}</div>
                <input
                  type="number"
                  inputMode="decimal"
                  step="2.5"
                  value={trainingMaxes[key] || ''}
                  onChange={(e) =>
                    updateTrainingMax(key, parseFloat(e.target.value) || 0)
                  }
                  aria-label={`${label} kg`}
                  className="mt-0.5 w-full bg-transparent text-center text-xs font-extrabold tabular-nums text-amber-300 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Routine Cards */}
      <div className="space-y-3">
        {routines.map((routine) => {
          const totalSets = routine.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
          const inProgressSession = weekSessions.find(
            (s) => s.routineDayId === routine.id && s.status === 'in_progress'
          );
          const completedSession = weekSessions.find(
            (s) => s.routineDayId === routine.id && s.status === 'completed'
          );
          const isNext = nextCyclicId === routine.id;
          const isEditing = editingRoutineId === routine.id;

          const primaryMuscles = Array.from(
            new Set(routine.exercises.map((e) => MUSCLE_VOLUME_LANDMARKS[e.primaryMuscle].shortKo))
          );

          return (
            <div
              key={routine.id}
              className={`rounded-3xl border p-4 transition ${
                inProgressSession
                  ? 'border-emerald-500/60 bg-emerald-950/20'
                  : isNext
                  ? 'border-emerald-500/45 bg-slate-900/90 ring-1 ring-emerald-500/20'
                  : 'border-zinc-800/90 bg-zinc-900/60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  {isEditing ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        autoFocus
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && editingName.trim()) {
                            renameRoutineDay(routine.id, editingName.trim());
                            setEditingRoutineId(null);
                          }
                          if (e.key === 'Escape') setEditingRoutineId(null);
                        }}
                        aria-label="루틴 이름 인라인 편집"
                        className="h-8 flex-1 rounded-lg border border-emerald-500 bg-slate-950 px-2 text-sm font-bold text-slate-50 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editingName.trim()) {
                            renameRoutineDay(routine.id, editingName.trim());
                          }
                          setEditingRoutineId(null);
                        }}
                        aria-label="저장"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingRoutineId(null)}
                        aria-label="취소"
                        className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-300"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="text-base font-bold text-zinc-50">{routine.name}</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRoutineId(routine.id);
                          setEditingName(routine.name);
                        }}
                        aria-label={`${routine.name} 이름 수정`}
                        className="flex h-6 w-6 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      {isNext && (
                        <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950 tracking-wide">
                          NEXT
                        </span>
                      )}
                      {inProgressSession && (
                        <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                          진행 중
                        </span>
                      )}
                      {!inProgressSession && completedSession && (
                        <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-400">
                          이번 주 완료
                        </span>
                      )}
                    </div>
                  )}
                  <p className="mt-0.5 text-xs text-zinc-400">{routine.subtitle}</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    unlockAudioContext();
                    if (inProgressSession) {
                      setActiveSession(inProgressSession.id);
                    } else {
                      startSession(routine.id);
                    }
                  }}
                  className={`flex h-11 shrink-0 items-center gap-1.5 rounded-2xl px-4 text-xs font-bold active:scale-95 transition ${
                    inProgressSession || isNext
                      ? 'bg-emerald-500 text-zinc-950'
                      : 'bg-zinc-100 text-zinc-950 hover:bg-white'
                  }`}
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  {inProgressSession ? '이어서 기록' : '시작'}
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-950 border border-zinc-800 px-2 py-1 text-[11px] font-semibold text-zinc-300 tabular-nums">
                  <Dumbbell className="h-3 w-3 text-emerald-400" />
                  {routine.exercises.length}종목 · {totalSets}세트
                </span>
                {primaryMuscles.map((m) => (
                  <span
                    key={m}
                    className="rounded-lg bg-zinc-800/70 px-2 py-1 text-[11px] text-zinc-300"
                  >
                    {m}
                  </span>
                ))}
              </div>

              {completedSession && !inProgressSession && (
                <div className="mt-2.5 flex items-center justify-between border-t border-zinc-800/80 pt-2 text-[11px] text-zinc-400">
                  <span>
                    최근 완료:{' '}
                    {formatShortDate(completedSession.completedAt || completedSession.startedAt)}
                    {typeof completedSession.earnedLevelXp === 'number' &&
                      completedSession.earnedLevelXp > 0 && (
                        <span className="ml-1.5 font-bold text-emerald-400">
                          +{completedSession.earnedLevelXp.toFixed(2)} 내공
                        </span>
                      )}
                  </span>
                  <button
                    type="button"
                    onClick={() => reopenSession(completedSession.id)}
                    className="font-semibold text-emerald-400 hover:underline"
                  >
                    기록 수정
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ProgramPresetModal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
      />

      <WorkoutMemoImportModal
        open={memoModalOpen}
        onClose={() => setMemoModalOpen(false)}
        activeSession={null}
        defaultRoutineId={nextCyclicId ?? routines[0]?.id}
      />
    </div>
  );
}

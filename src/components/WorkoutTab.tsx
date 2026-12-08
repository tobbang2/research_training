import { useMemo } from 'react';
import {
  Check,
  ChevronLeft,
  Clock,
  Dumbbell,
  Flame,
  History,
  Minus,
  Play,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import {
  useWorkoutStore,
  getPreviousExercisePerformance,
  type ExerciseLog,
  type SetLog,
} from '../store/useWorkoutStore';
import {
  EXERCISE_CATEGORY_RULES,
  MUSCLE_VOLUME_LANDMARKS,
  evaluateRir,
} from '../constants/hypertrophyRules';
import { formatSeconds, unlockAudioContext } from '../utils/audioAlert';
import { ScienceInfoButton } from './ScienceInfoButton';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

function RirBadge({ category, rir }: { category: ExerciseLog['category']; rir: number }) {
  const fb = evaluateRir(category, rir);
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
  canDelete: boolean;
  onUpdate: (patch: Partial<Pick<SetLog, 'weight' | 'reps' | 'rir'>>) => void;
  onToggleComplete: () => void;
  onDelete: () => void;
}

function SetRow({
  index,
  setLog,
  category,
  canDelete,
  onUpdate,
  onToggleComplete,
  onDelete,
}: SetRowProps) {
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
      {/* Top row: Set # + RIR Feedback + Delete + Complete */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex h-6 min-w-[24px] items-center justify-center rounded-lg px-1.5 text-xs font-bold tabular-nums ${
              setLog.completed
                ? 'bg-emerald-500 text-zinc-950'
                : 'bg-zinc-800 text-zinc-300'
            }`}
          >
            {index + 1}
          </span>
          <RirBadge category={category} rir={setLog.rir} />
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
        {/* Weight (kg) */}
        <div className="rounded-xl bg-zinc-950/80 border border-zinc-800/80 p-1">
          <div className="text-[10px] font-medium text-zinc-500 text-center mb-0.5">무게 (kg)</div>
          <div className="flex items-center justify-between gap-0.5">
            <button
              type="button"
              onClick={() => handleWeightDelta(-2.5)}
              aria-label="무게 2.5kg 감소"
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
              onClick={() => handleWeightDelta(2.5)}
              aria-label="무게 2.5kg 증가"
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

export function WorkoutTab() {
  const routines = useWorkoutStore((s) => s.routines);
  const weeks = useWorkoutStore((s) => s.weeks);
  const currentWeekId = useWorkoutStore((s) => s.currentWeekId);
  const sessions = useWorkoutStore((s) => s.sessions);
  const activeSessionId = useWorkoutStore((s) => s.activeSessionId);

  const startSession = useWorkoutStore((s) => s.startSession);
  const setActiveSession = useWorkoutStore((s) => s.setActiveSession);
  const updateSet = useWorkoutStore((s) => s.updateSet);
  const toggleSetComplete = useWorkoutStore((s) => s.toggleSetComplete);
  const addSetToExercise = useWorkoutStore((s) => s.addSetToExercise);
  const removeSetFromExercise = useWorkoutStore((s) => s.removeSetFromExercise);
  const finishSession = useWorkoutStore((s) => s.finishSession);
  const reopenSession = useWorkoutStore((s) => s.reopenSession);

  const currentWeek = weeks.find((w) => w.id === currentWeekId) ?? weeks[0];
  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null;

  const weekSessions = useMemo(
    () => sessions.filter((s) => s.weekId === currentWeekId),
    [sessions, currentWeekId]
  );

  // Active Workout Logger View
  if (activeSession) {
    const totalSets = activeSession.exercises.reduce((acc, ex) => acc + ex.sets.length, 0);
    const completedSets = activeSession.exercises.reduce(
      (acc, ex) => acc + ex.sets.filter((st) => st.completed).length,
      0
    );

    return (
      <div className="space-y-4 pb-6">
        {/* Session Sticky Header */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/90 p-3">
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
                <span>세션 세트 수: 완료 {completedSets} / {totalSets} 세트</span>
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

        {/* Contextual Science Quick Guides for Active Workout */}
        <div className="flex flex-wrap items-center gap-1.5 px-0.5">
          <ScienceInfoButton guideKey="proximityToFailure" label="RIR 기준 (1–3 RIR)" compact />
          <ScienceInfoButton guideKey="restIntervals" label="휴식 시간 근거" compact />
          <ScienceInfoButton guideKey="fractionalSets" label="분수 세트" compact />
        </div>

        {/* Exercise Cards */}
        <div className="space-y-4">
          {activeSession.exercises.map((exercise, exIdx) => {
            const rule = EXERCISE_CATEGORY_RULES[exercise.category];
            const primaryInfo = MUSCLE_VOLUME_LANDMARKS[exercise.primaryMuscle];
            const prev = getPreviousExercisePerformance(
              sessions,
              exercise.exerciseId,
              exercise.exerciseName,
              activeSession.id
            );

            return (
              <section
                key={exercise.exerciseId}
                className="rounded-3xl border border-zinc-800/90 bg-zinc-900/50 p-3.5 shadow-sm"
              >
                {/* Exercise Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[11px] font-bold text-zinc-500 tabular-nums">
                        #{exIdx + 1}
                      </span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          exercise.category === 'axial_compound'
                            ? 'bg-violet-500/15 text-violet-300'
                            : exercise.category === 'compound'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-teal-500/15 text-teal-300'
                        }`}
                      >
                        {rule.labelKo}
                      </span>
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
                        권장 {rule.recommendedRirMin}–{rule.recommendedRirMax} RIR
                      </span>
                      <ScienceInfoButton guideKey="proximityToFailure" />
                    </div>
                  </div>
                </div>

                {exercise.note && (
                  <p className="mt-1.5 text-[11px] text-zinc-400">{exercise.note}</p>
                )}

                {/* Previous Session Comparison Banner */}
                <div className="mt-2.5 rounded-xl border border-zinc-800/80 bg-zinc-950/75 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-400">
                    <History className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                    {prev ? (
                      <span>직전 세션 ({formatShortDate(prev.sessionDate)})</span>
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
                          {ps.weight}kg×{ps.reps} <span className="text-zinc-500">@{ps.rir}RIR</span>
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
          세션 완료 및 저장 ({completedSets}/{totalSets} 세트)
        </button>
      </div>
    );
  }

  // Routine Selection Home View
  return (
    <div className="space-y-4 pb-4">
      {/* Header Banner */}
      <div className="rounded-3xl border border-zinc-800/90 bg-gradient-to-br from-zinc-900 via-zinc-900 to-emerald-950/30 p-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400">
              <Flame className="h-3 w-3" />
              {currentWeek?.label} 진행 중
            </span>
            <h1 className="mt-1.5 text-xl font-bold tracking-tight text-zinc-50">
              상·하체 4분할 트레이닝
            </h1>
            <p className="mt-0.5 text-xs text-zinc-400">
              부위당 주 2회 · 세션당 11세트 이하 고효율 분배
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <ScienceInfoButton guideKey="sessionVolumeCap" label="세션 11세트 상한" compact />
              <ScienceInfoButton guideKey="proximityToFailure" label="RIR 가이드" compact />
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-extrabold tabular-nums text-emerald-400">
              {weekSessions.filter((s) => s.status === 'completed').length}
              <span className="text-sm font-medium text-zinc-500">/4</span>
            </div>
            <div className="text-[11px] text-zinc-400">이번 주 완료</div>
          </div>
        </div>
      </div>

      {/* 4-Split Routine Cards */}
      <div className="space-y-3">
        {routines.map((routine) => {
          const totalSets = routine.exercises.reduce((sum, ex) => sum + ex.targetSets, 0);
          const inProgressSession = weekSessions.find(
            (s) => s.routineDayId === routine.id && s.status === 'in_progress'
          );
          const completedSession = weekSessions.find(
            (s) => s.routineDayId === routine.id && s.status === 'completed'
          );

          const primaryMuscles = Array.from(
            new Set(routine.exercises.map((e) => MUSCLE_VOLUME_LANDMARKS[e.primaryMuscle].shortKo))
          );

          return (
            <div
              key={routine.id}
              className={`rounded-3xl border p-4 transition ${
                inProgressSession
                  ? 'border-emerald-500/50 bg-emerald-950/15'
                  : 'border-zinc-800/90 bg-zinc-900/60'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-zinc-50">{routine.name}</h2>
                    <span className="text-xs text-zinc-500">{routine.recommendedDay}</span>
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
                    inProgressSession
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
                    최근 완료: {formatShortDate(completedSession.completedAt || completedSession.startedAt)}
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
    </div>
  );
}

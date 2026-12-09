import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_GROUP_ORDER,
  SESSION_VOLUME_CAP,
  type ExerciseCategory,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import {
  EXERCISE_PR_BONUS_XP,
  OTHER_GYM_COMPLETION_XP,
  SESSION_MAX_BONUS_XP,
  calculateAssessmentLevels,
  calculateBenchLevel,
  calculateEpley1RM,
  calculateLowerLevel,
  calculatePullupLevel,
  computeCompositeLevel,
  detectBenchmarkAxis,
  getWeeklyVolumePrescription,
  round1,
  round2,
  type LowerBodyBenchmarkType,
  type OnboardingInput,
} from '../constants/levelSystem';
import {
  PROGRAM_PRESETS,
  getProgramPresetById,
  roundToBarbellPlate,
  type PresetRoutineDayDef,
  type RoutineSplitTag,
  type SplitMode,
} from '../constants/programPresets';

export interface ExerciseTemplate {
  id: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  targetSets: number;
  targetRepRange: string;
  restSeconds: number;
  targetRirMin?: number;
  targetRirMax?: number;
  defaultRir?: number;
  tierLabel?: string;
  tmLiftKey?: 'squat' | 'bench' | 'deadlift' | 'ohp';
  tmPercentages?: number[];
  autoProgressionKg?: number;
  note?: string;
}

export interface RoutineDay {
  id: string;
  name: string;
  subtitle: string;
  recommendedDay: string;
  splitTag?: RoutineSplitTag;
  exercises: ExerciseTemplate[];
}

export interface SetLog {
  id: string;
  weight: number;
  reps: number;
  rir: number;
  completed: boolean;
  completedAt?: string;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  targetRepRange: string;
  restSeconds: number;
  targetRirMin?: number;
  targetRirMax?: number;
  tierLabel?: string;
  tmLiftKey?: 'squat' | 'bench' | 'deadlift' | 'ohp';
  tmPercentages?: number[];
  autoProgressionKg?: number;
  isOtherGymMachine?: boolean;
  note?: string;
  sets: SetLog[];
}

export interface WorkoutSession {
  id: string;
  weekId: string;
  routineDayId: string;
  routineDayName: string;
  splitTag?: RoutineSplitTag;
  presetId?: string;
  startedAt: string;
  completedAt?: string;
  status: 'in_progress' | 'completed';
  earnedLevelXp?: number;
  levelAfterSession?: number;
  levelGainReasons?: string[];
  exercises: ExerciseLog[];
}

export interface TrainingWeek {
  id: string;
  weekNumber: number;
  label: string;
  startedAt: string;
  endedAt?: string;
}

export interface RestTimerState {
  active: boolean;
  endAt: number | null;
  totalSeconds: number;
  exerciseName: string;
  category: ExerciseCategory;
}

export interface MuscleVolumeSummary {
  total: number;
  direct: number;
  indirect: number;
  sessionCount: number;
  maxSessionSets: number;
}

export interface PreviousPerformance {
  sessionDate: string;
  sets: Array<{ weight: number; reps: number; rir: number }>;
  topSet: { weight: number; reps: number; rir: number };
}

export interface TrainingMaxMap {
  squat: number;
  bench: number;
  deadlift: number;
  ohp: number;
}

export interface UserLevelProfile {
  onboardingCompleted: boolean;
  bodyWeightKg: number;
  pullupMaxReps: number;
  benchWeightKg: number;
  benchReps: number;
  lowerExercise: LowerBodyBenchmarkType;
  lowerWeightKg: number;
  lowerReps: number;
  pullLevel: number;
  benchLevel: number;
  lowerLevel: number;
  bonusXp: number;
  totalLevel: number;
  peakLevel: number;
  deloadProtectionMode: boolean;
  prescribedWeeklySets: { min: number; max: number };
  lastAssessedAt?: string;
  lastLevelGain?: {
    delta: number;
    reasons: string[];
    at: string;
  } | null;
}

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function clonePresetRoutines(presetRoutines: PresetRoutineDayDef[]): RoutineDay[] {
  return presetRoutines.map((day) => ({
    ...day,
    exercises: day.exercises.map((ex) => ({
      ...ex,
      secondaryMuscles: [...ex.secondaryMuscles],
      tmPercentages: ex.tmPercentages ? [...ex.tmPercentages] : undefined,
    })),
  }));
}

export const DEFAULT_ROUTINES: RoutineDay[] = clonePresetRoutines(
  PROGRAM_PRESETS[0].routines
);

function createInitialUserProfile(): UserLevelProfile {
  const defaultInput: OnboardingInput = {
    bodyWeightKg: 75,
    pullupMaxReps: 5,
    benchWeightKg: 60,
    benchReps: 8,
    lowerExercise: 'squat',
    lowerWeightKg: 80,
    lowerReps: 8,
  };
  const breakdown = calculateAssessmentLevels(defaultInput);
  const initialTotal = computeCompositeLevel(
    breakdown.pullLevel,
    breakdown.benchLevel,
    breakdown.lowerLevel,
    0
  );
  const prescription = getWeeklyVolumePrescription(initialTotal);

  return {
    onboardingCompleted: false,
    ...defaultInput,
    pullLevel: breakdown.pullLevel,
    benchLevel: breakdown.benchLevel,
    lowerLevel: breakdown.lowerLevel,
    bonusXp: 0,
    totalLevel: initialTotal,
    peakLevel: initialTotal,
    deloadProtectionMode: false,
    prescribedWeeklySets: { min: prescription.minSets, max: prescription.maxSets },
    lastLevelGain: null,
  };
}

const DEFAULT_TRAINING_MAXES: TrainingMaxMap = {
  squat: 90,
  bench: 70,
  deadlift: 110,
  ohp: 45,
};

function parseDefaultReps(repRange: string): number {
  const match = repRange.match(/\d+/);
  return match ? Number(match[0]) : 10;
}

export function inferSplitTag(routine: { name: string; subtitle?: string; splitTag?: RoutineSplitTag }): RoutineSplitTag {
  if (routine.splitTag) return routine.splitTag;
  const text = `${routine.name} ${routine.subtitle ?? ''}`.toLowerCase();
  if (text.includes('power') || text.includes('파워') || text.includes('5/3/1') || text.includes('nsuns') || text.includes('gzclp')) {
    return 'power';
  }
  if (text.includes('hypertrophy') || text.includes('근비대')) return 'hypertrophy';
  if (text.includes('push') || text.includes('밀기')) return 'push';
  if (text.includes('pull') || text.includes('당기기')) return 'pull';
  if (text.includes('lower') || text.includes('legs') || text.includes('하체')) return 'lower';
  if (text.includes('전신') || text.includes('full') || text.includes('5×5') || text.includes('5x5')) return 'full';
  return 'upper';
}

/**
 * 순환 모드(2분할/3분할 등)에서 직전 완료 세션을 기준으로 오늘 수행할 다음 루틴 ID 반환
 */
export function getNextCyclicRoutineId(
  routines: RoutineDay[],
  sessions: WorkoutSession[],
  splitMode: SplitMode
): string | null {
  if (routines.length === 0) return null;
  if (splitMode === 'free') return null;

  const completed = [...sessions]
    .filter((s) => s.status === 'completed')
    .sort(
      (a, b) =>
        new Date(b.completedAt || b.startedAt).getTime() -
        new Date(a.completedAt || a.startedAt).getTime()
    );

  if (completed.length === 0) {
    return routines[0].id;
  }

  const lastRoutineId = completed[0].routineDayId;
  const lastIdx = routines.findIndex((r) => r.id === lastRoutineId);
  if (lastIdx === -1) {
    return routines[0].id;
  }
  return routines[(lastIdx + 1) % routines.length].id;
}

/**
 * 특정 주차(weekId)의 부위별 누적 유효 세트 수(분수 세트) 계산
 */
export function calculateWeeklyVolume(
  sessions: WorkoutSession[],
  weekId: string
): Record<MuscleGroupId, MuscleVolumeSummary> {
  const result = {} as Record<MuscleGroupId, MuscleVolumeSummary>;
  for (const m of MUSCLE_GROUP_ORDER) {
    result[m] = { total: 0, direct: 0, indirect: 0, sessionCount: 0, maxSessionSets: 0 };
  }

  const weekSessions = sessions.filter((s) => s.weekId === weekId);

  for (const session of weekSessions) {
    const sessionTotals: Partial<Record<MuscleGroupId, number>> = {};

    for (const ex of session.exercises) {
      const effectiveSetCount = ex.sets.filter(
        (set) => set.completed && set.rir <= FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR
      ).length;

      if (effectiveSetCount === 0) continue;

      const primaryAdd = effectiveSetCount * FRACTIONAL_SET_WEIGHTS.PRIMARY;
      result[ex.primaryMuscle].direct += primaryAdd;
      result[ex.primaryMuscle].total += primaryAdd;
      sessionTotals[ex.primaryMuscle] = (sessionTotals[ex.primaryMuscle] ?? 0) + primaryAdd;

      const uniqueSecondaries = new Set(
        ex.secondaryMuscles.filter((m) => m !== ex.primaryMuscle)
      );
      for (const sec of uniqueSecondaries) {
        const secAdd = effectiveSetCount * FRACTIONAL_SET_WEIGHTS.SECONDARY;
        result[sec].indirect += secAdd;
        result[sec].total += secAdd;
        sessionTotals[sec] = (sessionTotals[sec] ?? 0) + secAdd;
      }
    }

    for (const [muscleKey, sessionSum] of Object.entries(sessionTotals)) {
      const m = muscleKey as MuscleGroupId;
      if (sessionSum && sessionSum > 0) {
        result[m].sessionCount += 1;
        if (sessionSum > result[m].maxSessionSets) {
          result[m].maxSessionSets = sessionSum;
        }
      }
    }
  }

  return result;
}

/**
 * 단일 세션의 부위별 분수 세트 계산 (히스토리 캘린더 요약 및 정크 볼륨 판별용)
 */
export function calculateSessionFractionalSets(
  session: WorkoutSession
): Array<{ muscleId: MuscleGroupId; sets: number }> {
  const map: Partial<Record<MuscleGroupId, number>> = {};
  for (const ex of session.exercises) {
    const effectiveCount = ex.sets.filter(
      (st) => st.completed && st.rir <= FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR
    ).length;
    if (effectiveCount === 0) continue;

    map[ex.primaryMuscle] = (map[ex.primaryMuscle] ?? 0) + effectiveCount * FRACTIONAL_SET_WEIGHTS.PRIMARY;
    const uniqueSecs = new Set(ex.secondaryMuscles.filter((m) => m !== ex.primaryMuscle));
    for (const sec of uniqueSecs) {
      map[sec] = (map[sec] ?? 0) + effectiveCount * FRACTIONAL_SET_WEIGHTS.SECONDARY;
    }
  }

  return MUSCLE_GROUP_ORDER.filter((m) => (map[m] ?? 0) > 0).map((m) => ({
    muscleId: m,
    sets: map[m] ?? 0,
  }));
}

/**
 * 단일 세션 총 톤수(kg) 계산
 */
export function calculateSessionTonnage(session: WorkoutSession): number {
  let total = 0;
  for (const ex of session.exercises) {
    for (const st of ex.sets) {
      if (st.completed && st.weight > 0 && st.reps > 0) {
        total += st.weight * st.reps;
      }
    }
  }
  return Math.round(total);
}

/**
 * 직전 세션의 동일 종목 기록 조회 (점진적 과부하 비교용)
 * - 타 센터 기구(isOtherGymMachine === true) 기록은 주력 헬스장 기록을 덮어쓰지 않도록 제외
 */
export function getPreviousExercisePerformance(
  sessions: WorkoutSession[],
  exerciseId: string,
  exerciseName: string,
  excludeSessionId?: string
): PreviousPerformance | null {
  const sorted = [...sessions]
    .filter((s) => s.id !== excludeSessionId)
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

  for (const session of sorted) {
    const match = session.exercises.find(
      (ex) =>
        !ex.isOtherGymMachine &&
        (ex.exerciseId === exerciseId || ex.exerciseName === exerciseName)
    );
    if (!match) continue;
    const completedSets = match.sets
      .filter((s) => s.completed)
      .map((s) => ({ weight: s.weight, reps: s.reps, rir: s.rir }));

    if (completedSets.length === 0) continue;

    const topSet = completedSets.reduce((best, cur) => {
      if (cur.weight > best.weight) return cur;
      if (cur.weight === best.weight && cur.reps > best.reps) return cur;
      return best;
    }, completedSets[0]);

    return {
      sessionDate: session.completedAt || session.startedAt,
      sets: completedSets,
      topSet,
    };
  }

  return null;
}

export interface WorkoutStoreState {
  routines: RoutineDay[];
  weeks: TrainingWeek[];
  currentWeekId: string;
  selectedDashboardWeekId: string;
  sessions: WorkoutSession[];
  activeSessionId: string | null;
  restTimer: RestTimerState;
  soundEnabled: boolean;
  vibrationEnabled: boolean;

  // Stage 2: Wuxia Lv. 1~100 & Onboarding
  userProfile: UserLevelProfile;

  // Stage 3: Split Loop Mode & 12 Global Presets
  splitMode: SplitMode;
  activePresetId: string;
  programCycleWeek: number;
  trainingMaxes: TrainingMaxMap;

  // Profile & Onboarding actions
  saveOnboardingAssessment: (input: OnboardingInput) => void;
  dismissOnboarding: () => void;
  toggleDeloadProtectionMode: () => void;

  // Routine & Program Preset actions
  renameRoutineDay: (routineDayId: string, newName: string) => void;
  addRoutineDay: (name: string, splitTag?: RoutineSplitTag) => void;
  deleteRoutineDay: (routineDayId: string) => void;
  setSplitMode: (mode: SplitMode) => void;
  applyProgramPreset: (presetId: string) => void;
  setProgramCycleWeek: (week: number) => void;
  updateTrainingMax: (lift: keyof TrainingMaxMap, kg: number) => void;
  addExerciseToRoutine: (routineDayId: string, exercise: Omit<ExerciseTemplate, 'id'>) => void;
  updateExerciseInRoutine: (
    routineDayId: string,
    exerciseId: string,
    patch: Partial<Omit<ExerciseTemplate, 'id'>>
  ) => void;
  deleteExerciseFromRoutine: (routineDayId: string, exerciseId: string) => void;
  moveExerciseInRoutine: (routineDayId: string, exerciseId: string, direction: 'up' | 'down') => void;
  resetRoutinesToDefault: () => void;

  // Session & set logging
  startSession: (routineDayId: string) => string;
  setActiveSession: (sessionId: string | null) => void;
  toggleOtherGymMachine: (sessionId: string, exerciseId: string) => void;
  updateSet: (
    sessionId: string,
    exerciseId: string,
    setId: string,
    patch: Partial<Pick<SetLog, 'weight' | 'reps' | 'rir'>>
  ) => void;
  toggleSetComplete: (sessionId: string, exerciseId: string, setId: string) => void;
  addSetToExercise: (sessionId: string, exerciseId: string) => void;
  removeSetFromExercise: (sessionId: string, exerciseId: string, setId: string) => void;
  finishSession: (sessionId: string) => void;
  reopenSession: (sessionId: string) => void;
  deleteSession: (sessionId: string) => void;

  // Week management
  startNewWeek: () => void;
  setSelectedDashboardWeekId: (weekId: string) => void;

  // Rest timer
  startRestTimer: (seconds: number, exerciseName: string, category: ExerciseCategory) => void;
  adjustRestTimer: (deltaSeconds: number) => void;
  skipRestTimer: () => void;
  toggleSoundEnabled: () => void;
  toggleVibrationEnabled: () => void;

  // Data export / import
  exportStateJson: () => string;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string };
  clearAllHistory: () => void;
}

const initialWeekId = 'week_1';
const initialWeek: TrainingWeek = {
  id: initialWeekId,
  weekNumber: 1,
  label: 'Week 1',
  startedAt: new Date().toISOString(),
};

const initialRestTimer: RestTimerState = {
  active: false,
  endAt: null,
  totalSeconds: 0,
  exerciseName: '',
  category: 'compound',
};

export const useWorkoutStore = create<WorkoutStoreState>()(
  persist(
    (set, get) => ({
      routines: DEFAULT_ROUTINES,
      weeks: [initialWeek],
      currentWeekId: initialWeekId,
      selectedDashboardWeekId: initialWeekId,
      sessions: [],
      activeSessionId: null,
      restTimer: initialRestTimer,
      soundEnabled: true,
      vibrationEnabled: true,

      userProfile: createInitialUserProfile(),
      splitMode: 'split_4',
      activePresetId: 'custom_3set_ul',
      programCycleWeek: 1,
      trainingMaxes: DEFAULT_TRAINING_MAXES,

      saveOnboardingAssessment: (input) => {
        const breakdown = calculateAssessmentLevels(input);
        const exactTotal = computeCompositeLevel(
          breakdown.pullLevel,
          breakdown.benchLevel,
          breakdown.lowerLevel,
          0
        );
        const prescription = getWeeklyVolumePrescription(exactTotal);

        const benchTm = roundToBarbellPlate(breakdown.benchE1rm * 0.9);
        const squatEqE1rm =
          input.lowerExercise === 'leg_press'
            ? breakdown.lowerE1rm * 0.6
            : breakdown.lowerE1rm;
        const squatTm = roundToBarbellPlate(squatEqE1rm * 0.9);
        const deadliftTm = roundToBarbellPlate(squatEqE1rm * 1.15 * 0.9);
        const ohpTm = roundToBarbellPlate(breakdown.benchE1rm * 0.65 * 0.9);

        set((state) => ({
          userProfile: {
            ...state.userProfile,
            ...input,
            onboardingCompleted: true,
            pullLevel: breakdown.pullLevel,
            benchLevel: breakdown.benchLevel,
            lowerLevel: breakdown.lowerLevel,
            bonusXp: 0,
            totalLevel: exactTotal,
            peakLevel: exactTotal,
            prescribedWeeklySets: {
              min: prescription.minSets,
              max: prescription.maxSets,
            },
            lastAssessedAt: new Date().toISOString(),
            lastLevelGain: null,
          },
          trainingMaxes: {
            squat: squatTm > 0 ? squatTm : state.trainingMaxes.squat,
            bench: benchTm > 0 ? benchTm : state.trainingMaxes.bench,
            deadlift: deadliftTm > 0 ? deadliftTm : state.trainingMaxes.deadlift,
            ohp: ohpTm > 0 ? ohpTm : state.trainingMaxes.ohp,
          },
        }));
      },

      dismissOnboarding: () =>
        set((state) => ({
          userProfile: {
            ...state.userProfile,
            onboardingCompleted: true,
          },
        })),

      toggleDeloadProtectionMode: () =>
        set((state) => {
          const nextEnabled = !state.userProfile.deloadProtectionMode;
          return {
            userProfile: {
              ...state.userProfile,
              deloadProtectionMode: nextEnabled,
              peakLevel: Math.max(state.userProfile.peakLevel, state.userProfile.totalLevel),
            },
          };
        }),

      renameRoutineDay: (routineDayId, newName) => {
        const trimmed = newName.trim();
        if (!trimmed) return;
        set((state) => ({
          routines: state.routines.map((day) =>
            day.id === routineDayId ? { ...day, name: trimmed } : day
          ),
        }));
      },

      addRoutineDay: (name, splitTag = 'upper') => {
        const trimmed = name.trim();
        if (!trimmed) return;
        const newDay: RoutineDay = {
          id: createId('day'),
          name: trimmed,
          subtitle: '커스텀 분할 루틴',
          recommendedDay: `Day ${get().routines.length + 1}`,
          splitTag,
          exercises: [],
        };
        set((state) => ({
          routines: [...state.routines, newDay],
        }));
      },

      deleteRoutineDay: (routineDayId) =>
        set((state) => {
          if (state.routines.length <= 1) return state;
          return {
            routines: state.routines.filter((d) => d.id !== routineDayId),
          };
        }),

      setSplitMode: (mode) => set({ splitMode: mode }),

      applyProgramPreset: (presetId) => {
        const preset = getProgramPresetById(presetId);
        if (!preset) return;
        set({
          routines: clonePresetRoutines(preset.routines),
          activePresetId: preset.id,
          splitMode: preset.recommendedSplitMode,
          programCycleWeek: 1,
        });
      },

      setProgramCycleWeek: (week) =>
        set({ programCycleWeek: Math.max(1, Math.min(6, week)) }),

      updateTrainingMax: (lift, kg) =>
        set((state) => ({
          trainingMaxes: {
            ...state.trainingMaxes,
            [lift]: Math.max(0, Math.round(kg * 2) / 2),
          },
        })),

      addExerciseToRoutine: (routineDayId, exercise) =>
        set((state) => ({
          routines: state.routines.map((day) =>
            day.id === routineDayId
              ? {
                  ...day,
                  exercises: [...day.exercises, { ...exercise, id: createId('ex') }],
                }
              : day
          ),
        })),

      updateExerciseInRoutine: (routineDayId, exerciseId, patch) =>
        set((state) => ({
          routines: state.routines.map((day) =>
            day.id === routineDayId
              ? {
                  ...day,
                  exercises: day.exercises.map((ex) =>
                    ex.id === exerciseId ? { ...ex, ...patch } : ex
                  ),
                }
              : day
          ),
        })),

      deleteExerciseFromRoutine: (routineDayId, exerciseId) =>
        set((state) => ({
          routines: state.routines.map((day) =>
            day.id === routineDayId
              ? {
                  ...day,
                  exercises: day.exercises.filter((ex) => ex.id !== exerciseId),
                }
              : day
          ),
        })),

      moveExerciseInRoutine: (routineDayId, exerciseId, direction) =>
        set((state) => ({
          routines: state.routines.map((day) => {
            if (day.id !== routineDayId) return day;
            const idx = day.exercises.findIndex((e) => e.id === exerciseId);
            if (idx === -1) return day;
            const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
            if (targetIdx < 0 || targetIdx >= day.exercises.length) return day;
            const next = [...day.exercises];
            const [item] = next.splice(idx, 1);
            next.splice(targetIdx, 0, item);
            return { ...day, exercises: next };
          }),
        })),

      resetRoutinesToDefault: () =>
        set({
          routines: clonePresetRoutines(PROGRAM_PRESETS[0].routines),
          activePresetId: 'custom_3set_ul',
          splitMode: 'split_4',
          programCycleWeek: 1,
        }),

      startSession: (routineDayId) => {
        const state = get();
        const existingInProgress = state.sessions.find(
          (s) =>
            s.weekId === state.currentWeekId &&
            s.routineDayId === routineDayId &&
            s.status === 'in_progress'
        );
        if (existingInProgress) {
          set({ activeSessionId: existingInProgress.id });
          return existingInProgress.id;
        }

        const routine = state.routines.find((r) => r.id === routineDayId);
        if (!routine) return '';

        const activePreset = getProgramPresetById(state.activePresetId);
        const cycleWeekInfo = activePreset?.cycleWeeks?.find(
          (cw) => cw.week === state.programCycleWeek
        );

        const sessionId = createId('sess');
        const exercises: ExerciseLog[] = routine.exercises.map((tpl) => {
          const prev = getPreviousExercisePerformance(state.sessions, tpl.id, tpl.name);
          const defaultRir =
            tpl.defaultRir ?? EXERCISE_CATEGORY_RULES[tpl.category].defaultTargetRir;
          const defaultReps = parseDefaultReps(tpl.targetRepRange);

          // Determine percentages if TM-based (5/3/1, nSuns, Candito)
          let effectivePercentages = tpl.tmPercentages;
          let effectiveRepScheme: string[] | undefined;
          if (tpl.tmLiftKey && cycleWeekInfo?.percentages && activePreset?.id === 'wendler_531') {
            effectivePercentages = cycleWeekInfo.percentages;
            effectiveRepScheme = cycleWeekInfo.repScheme;
          } else if (
            tpl.tmLiftKey &&
            cycleWeekInfo?.percentages &&
            activePreset?.id === 'candito_6week' &&
            tpl.tierLabel?.includes('주기화')
          ) {
            effectivePercentages = cycleWeekInfo.percentages;
            effectiveRepScheme = cycleWeekInfo.repScheme;
          }

          const tmKg = tpl.tmLiftKey ? state.trainingMaxes[tpl.tmLiftKey] : 0;
          const setCount =
            effectivePercentages && effectivePercentages.length > 0 && activePreset?.id === 'wendler_531'
              ? effectivePercentages.length
              : tpl.targetSets;

          // StrongLifts 5x5 auto +2.5kg progression if previous session completed all sets & target reps
          let autoProgressedWeight: number | null = null;
          if (tpl.autoProgressionKg && prev && prev.sets.length >= tpl.targetSets) {
            const allHitTarget = prev.sets.every((ps) => ps.reps >= defaultReps && ps.weight > 0);
            if (allHitTarget) {
              autoProgressedWeight = Math.round((prev.topSet.weight + tpl.autoProgressionKg) * 4) / 4;
            }
          }

          const sets: SetLog[] = Array.from({ length: setCount }, (_, i) => {
            const prevSet = prev?.sets[i] ?? prev?.sets[prev.sets.length - 1];
            const pct = effectivePercentages?.[i];
            const tmWeight = pct && tmKg > 0 ? roundToBarbellPlate(tmKg * pct) : null;
            const schemeReps = effectiveRepScheme?.[i]
              ? parseDefaultReps(effectiveRepScheme[i])
              : null;

            return {
              id: createId('set'),
              weight:
                tmWeight !== null
                  ? tmWeight
                  : autoProgressedWeight !== null
                  ? autoProgressedWeight
                  : prevSet
                  ? prevSet.weight
                  : 0,
              reps: schemeReps ?? (prevSet ? prevSet.reps : defaultReps),
              rir: cycleWeekInfo?.isDeload ? 4 : prevSet ? prevSet.rir : defaultRir,
              completed: false,
            };
          });

          return {
            exerciseId: tpl.id,
            exerciseName: tpl.name,
            category: tpl.category,
            primaryMuscle: tpl.primaryMuscle,
            secondaryMuscles: [...tpl.secondaryMuscles],
            targetRepRange: effectiveRepScheme ? effectiveRepScheme.join('/') : tpl.targetRepRange,
            restSeconds: tpl.restSeconds,
            targetRirMin: tpl.targetRirMin,
            targetRirMax: tpl.targetRirMax,
            tierLabel: tpl.tierLabel,
            tmLiftKey: tpl.tmLiftKey,
            tmPercentages: effectivePercentages ? [...effectivePercentages] : undefined,
            autoProgressionKg: tpl.autoProgressionKg,
            isOtherGymMachine: false,
            note:
              autoProgressedWeight !== null
                ? `직전 5×5 완수! +${tpl.autoProgressionKg}kg 증량 제안(${autoProgressedWeight}kg) 자동 적용`
                : tpl.note,
            sets,
          };
        });

        const newSession: WorkoutSession = {
          id: sessionId,
          weekId: state.currentWeekId,
          routineDayId: routine.id,
          routineDayName: routine.name,
          splitTag: inferSplitTag(routine),
          presetId: state.activePresetId,
          startedAt: new Date().toISOString(),
          status: 'in_progress',
          exercises,
        };

        set((prev) => ({
          sessions: [newSession, ...prev.sessions],
          activeSessionId: sessionId,
        }));

        return sessionId;
      },

      setActiveSession: (sessionId) => set({ activeSessionId: sessionId }),

      toggleOtherGymMachine: (sessionId, exerciseId) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  exercises: s.exercises.map((ex) =>
                    ex.exerciseId !== exerciseId
                      ? ex
                      : { ...ex, isOtherGymMachine: !ex.isOtherGymMachine }
                  ),
                }
          ),
        })),

      updateSet: (sessionId, exerciseId, setId, patch) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  exercises: s.exercises.map((ex) =>
                    ex.exerciseId !== exerciseId
                      ? ex
                      : {
                          ...ex,
                          sets: ex.sets.map((st) =>
                            st.id !== setId ? st : { ...st, ...patch }
                          ),
                        }
                  ),
                }
          ),
        })),

      toggleSetComplete: (sessionId, exerciseId, setId) => {
        const state = get();
        const session = state.sessions.find((s) => s.id === sessionId);
        const exercise = session?.exercises.find((e) => e.exerciseId === exerciseId);
        const targetSet = exercise?.sets.find((st) => st.id === setId);
        if (!session || !exercise || !targetSet) return;

        const nextCompleted = !targetSet.completed;

        set((prev) => ({
          sessions: prev.sessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  exercises: s.exercises.map((ex) =>
                    ex.exerciseId !== exerciseId
                      ? ex
                      : {
                          ...ex,
                          sets: ex.sets.map((st) =>
                            st.id !== setId
                              ? st
                              : {
                                  ...st,
                                  completed: nextCompleted,
                                  completedAt: nextCompleted ? new Date().toISOString() : undefined,
                                }
                          ),
                        }
                  ),
                }
          ),
        }));

        if (nextCompleted) {
          const restSec =
            exercise.restSeconds || EXERCISE_CATEGORY_RULES[exercise.category].defaultRestSeconds;
          get().startRestTimer(restSec, exercise.exerciseName, exercise.category);
        }
      },

      addSetToExercise: (sessionId, exerciseId) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  exercises: s.exercises.map((ex) => {
                    if (ex.exerciseId !== exerciseId) return ex;
                    const last = ex.sets[ex.sets.length - 1];
                    const defaultRir =
                      ex.targetRirMin ?? EXERCISE_CATEGORY_RULES[ex.category].defaultTargetRir;
                    const newSet: SetLog = {
                      id: createId('set'),
                      weight: last ? last.weight : 0,
                      reps: last ? last.reps : parseDefaultReps(ex.targetRepRange),
                      rir: last ? last.rir : defaultRir,
                      completed: false,
                    };
                    return { ...ex, sets: [...ex.sets, newSet] };
                  }),
                }
          ),
        })),

      removeSetFromExercise: (sessionId, exerciseId, setId) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id !== sessionId
              ? s
              : {
                  ...s,
                  exercises: s.exercises.map((ex) =>
                    ex.exerciseId !== exerciseId || ex.sets.length <= 1
                      ? ex
                      : { ...ex, sets: ex.sets.filter((st) => st.id !== setId) }
                  ),
                }
          ),
        })),

      finishSession: (sessionId) => {
        const state = get();
        const session = state.sessions.find((s) => s.id === sessionId);
        if (!session) return;

        const nowIso = new Date().toISOString();
        const profile = state.userProfile;

        // Track cumulative per-muscle fractional sets in this session to filter out >11 sets junk volume
        const muscleRunningSets: Partial<Record<MuscleGroupId, number>> = {};

        let nextPullReps = profile.pullupMaxReps;
        let nextPullLevel = profile.pullLevel;
        let nextBenchWeight = profile.benchWeightKg;
        let nextBenchReps = profile.benchReps;
        let nextBenchLevel = profile.benchLevel;
        let nextLowerExercise = profile.lowerExercise;
        let nextLowerWeight = profile.lowerWeightKg;
        let nextLowerReps = profile.lowerReps;
        let nextLowerLevel = profile.lowerLevel;

        let sessionBonusXp = 0;
        const gainReasons: string[] = [];

        const currentBenchE1rm = calculateEpley1RM(profile.benchWeightKg, profile.benchReps);

        for (const ex of session.exercises) {
          const validCompletedSets: SetLog[] = [];

          for (const st of ex.sets) {
            if (!st.completed) continue;
            const isEffectiveRir = st.rir <= FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR;
            if (!isEffectiveRir) continue;

            const currentPrimarySets = muscleRunningSets[ex.primaryMuscle] ?? 0;
            const nextPrimarySets = currentPrimarySets + FRACTIONAL_SET_WEIGHTS.PRIMARY;
            muscleRunningSets[ex.primaryMuscle] = nextPrimarySets;

            // Secondary fractional tracking
            const uniqueSecs = new Set(ex.secondaryMuscles.filter((m) => m !== ex.primaryMuscle));
            for (const sec of uniqueSecs) {
              muscleRunningSets[sec] =
                (muscleRunningSets[sec] ?? 0) + FRACTIONAL_SET_WEIGHTS.SECONDARY;
            }

            // Junk volume protection: sets exceeding 11 fractional sets for primary muscle earn 0 XP
            if (nextPrimarySets <= SESSION_VOLUME_CAP.HARD_CAP) {
              validCompletedSets.push(st);
            }
          }

          if (validCompletedSets.length === 0) continue;

          // Different-gym equipment: do NOT overwrite PR or previous record, only grant small completion XP within session cap
          if (ex.isOtherGymMachine) {
            if (sessionBonusXp < SESSION_MAX_BONUS_XP) {
              const add = Math.min(OTHER_GYM_COMPLETION_XP, SESSION_MAX_BONUS_XP - sessionBonusXp);
              sessionBonusXp = round2(sessionBonusXp + add);
              if (!gainReasons.includes('타 센터 세션 완주 보너스')) {
                gainReasons.push('타 센터 세션 완주 보너스');
              }
            }
            continue;
          }

          // Check benchmark axis PR update
          const axis = detectBenchmarkAxis(ex.exerciseName);
          let axisUpgraded = false;

          if (axis === 'pull') {
            const bestReps = Math.max(...validCompletedSets.map((s) => s.reps));
            if (bestReps > nextPullReps) {
              const calc = calculatePullupLevel(profile.bodyWeightKg, bestReps);
              if (calc.level > nextPullLevel) {
                nextPullReps = bestReps;
                nextPullLevel = round1(calc.level);
                axisUpgraded = true;
                gainReasons.push(`턱걸이 기준축 갱신 (${bestReps}회)`);
              }
            }
          } else if (axis === 'bench') {
            let bestSet = validCompletedSets[0];
            let bestE1rm = calculateEpley1RM(bestSet.weight, bestSet.reps);
            for (const st of validCompletedSets) {
              const e1 = calculateEpley1RM(st.weight, st.reps);
              if (e1 > bestE1rm) {
                bestE1rm = e1;
                bestSet = st;
              }
            }
            if (bestE1rm > currentBenchE1rm) {
              const calc = calculateBenchLevel(profile.bodyWeightKg, bestE1rm);
              if (calc.level > nextBenchLevel) {
                nextBenchWeight = bestSet.weight;
                nextBenchReps = bestSet.reps;
                nextBenchLevel = round1(calc.level);
                axisUpgraded = true;
                gainReasons.push(`벤치 기준축 e1RM 갱신 (${round1(bestE1rm)}kg)`);
              }
            }
          } else if (axis === 'squat' || axis === 'leg_press') {
            let bestSet = validCompletedSets[0];
            let bestE1rm = calculateEpley1RM(bestSet.weight, bestSet.reps);
            for (const st of validCompletedSets) {
              const e1 = calculateEpley1RM(st.weight, st.reps);
              if (e1 > bestE1rm) {
                bestE1rm = e1;
                bestSet = st;
              }
            }
            const calc = calculateLowerLevel(profile.bodyWeightKg, bestE1rm, axis);
            if (calc.level > nextLowerLevel) {
              nextLowerExercise = axis;
              nextLowerWeight = bestSet.weight;
              nextLowerReps = bestSet.reps;
              nextLowerLevel = round1(calc.level);
              axisUpgraded = true;
              gainReasons.push(
                `${axis === 'squat' ? '스쿼트' : '레그프레스'} 하체 기준축 갱신 (${round1(bestE1rm)}kg)`
              );
            }
          }

          // General machine/isolation (or non-PR exercise) double progressive overload check -> up to +0.15 Lv per session
          if (!axisUpgraded && sessionBonusXp < SESSION_MAX_BONUS_XP) {
            const prev = getPreviousExercisePerformance(
              state.sessions,
              ex.exerciseId,
              ex.exerciseName,
              session.id
            );

            const beatPrevious = prev
              ? validCompletedSets.some(
                  (st) =>
                    st.weight > prev.topSet.weight ||
                    (st.weight === prev.topSet.weight && st.reps > prev.topSet.reps) ||
                    calculateEpley1RM(st.weight, st.reps) >
                      calculateEpley1RM(prev.topSet.weight, prev.topSet.reps)
                )
              : validCompletedSets.some((st) => st.reps > 0);

            if (beatPrevious) {
              const add = Math.min(EXERCISE_PR_BONUS_XP, SESSION_MAX_BONUS_XP - sessionBonusXp);
              sessionBonusXp = round2(sessionBonusXp + add);
              if (gainReasons.length < 4) {
                gainReasons.push(`${ex.exerciseName} 과부하 (+${add.toFixed(2)} Lv)`);
              }
            }
          }
        }

        const nextBonusXp = round2(profile.bonusXp + sessionBonusXp);
        const rawComposite = computeCompositeLevel(
          nextPullLevel,
          nextBenchLevel,
          nextLowerLevel,
          nextBonusXp
        );

        const nextTotalLevel = profile.deloadProtectionMode
          ? Math.max(profile.totalLevel, rawComposite)
          : rawComposite;
        const nextPeakLevel = Math.max(profile.peakLevel, nextTotalLevel);
        const earnedLevelXp = round2(Math.max(0, nextTotalLevel - profile.totalLevel));
        const prescription = getWeeklyVolumePrescription(nextTotalLevel);

        set((prev) => ({
          sessions: prev.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  status: 'completed',
                  completedAt: nowIso,
                  earnedLevelXp,
                  levelAfterSession: nextTotalLevel,
                  levelGainReasons: gainReasons,
                }
              : s
          ),
          activeSessionId: prev.activeSessionId === sessionId ? null : prev.activeSessionId,
          restTimer: initialRestTimer,
          userProfile: {
            ...prev.userProfile,
            pullupMaxReps: nextPullReps,
            pullLevel: nextPullLevel,
            benchWeightKg: nextBenchWeight,
            benchReps: nextBenchReps,
            benchLevel: nextBenchLevel,
            lowerExercise: nextLowerExercise,
            lowerWeightKg: nextLowerWeight,
            lowerReps: nextLowerReps,
            lowerLevel: nextLowerLevel,
            bonusXp: nextBonusXp,
            totalLevel: nextTotalLevel,
            peakLevel: nextPeakLevel,
            prescribedWeeklySets: { min: prescription.minSets, max: prescription.maxSets },
            lastLevelGain:
              earnedLevelXp > 0
                ? { delta: earnedLevelXp, reasons: gainReasons, at: nowIso }
                : prev.userProfile.lastLevelGain,
          },
        }));
      },

      reopenSession: (sessionId) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId ? { ...s, status: 'in_progress', completedAt: undefined } : s
          ),
          activeSessionId: sessionId,
        })),

      deleteSession: (sessionId) =>
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== sessionId),
          activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId,
        })),

      startNewWeek: () =>
        set((state) => {
          const maxNum = state.weeks.reduce((m, w) => Math.max(m, w.weekNumber), 0);
          const nextNum = maxNum + 1;
          const now = new Date().toISOString();
          const newWeek: TrainingWeek = {
            id: createId('week'),
            weekNumber: nextNum,
            label: `Week ${nextNum}`,
            startedAt: now,
          };
          const updatedWeeks = state.weeks.map((w) =>
            w.id === state.currentWeekId && !w.endedAt ? { ...w, endedAt: now } : w
          );
          const preset = getProgramPresetById(state.activePresetId);
          const maxCycleWeek = preset?.cycleWeeks?.length ?? 0;
          const nextCycleWeek =
            maxCycleWeek > 0 ? (state.programCycleWeek % maxCycleWeek) + 1 : state.programCycleWeek;

          return {
            weeks: [newWeek, ...updatedWeeks],
            currentWeekId: newWeek.id,
            selectedDashboardWeekId: newWeek.id,
            activeSessionId: null,
            programCycleWeek: nextCycleWeek,
          };
        }),

      setSelectedDashboardWeekId: (weekId) => set({ selectedDashboardWeekId: weekId }),

      startRestTimer: (seconds, exerciseName, category) =>
        set({
          restTimer: {
            active: true,
            endAt: Date.now() + seconds * 1000,
            totalSeconds: seconds,
            exerciseName,
            category,
          },
        }),

      adjustRestTimer: (deltaSeconds) =>
        set((state) => {
          if (!state.restTimer.active || !state.restTimer.endAt) return state;
          const now = Date.now();
          const nextEnd = Math.max(now + 1000, state.restTimer.endAt + deltaSeconds * 1000);
          const nextTotal = Math.max(15, state.restTimer.totalSeconds + deltaSeconds);
          return {
            restTimer: {
              ...state.restTimer,
              endAt: nextEnd,
              totalSeconds: Math.max(nextTotal, Math.ceil((nextEnd - now) / 1000)),
            },
          };
        }),

      skipRestTimer: () => set({ restTimer: initialRestTimer }),

      toggleSoundEnabled: () => set((state) => ({ soundEnabled: !state.soundEnabled })),
      toggleVibrationEnabled: () =>
        set((state) => ({ vibrationEnabled: !state.vibrationEnabled })),

      exportStateJson: () => {
        const state = get();
        const payload = {
          app: 'HyperTrack',
          version: 2,
          exportedAt: new Date().toISOString(),
          data: {
            routines: state.routines,
            weeks: state.weeks,
            currentWeekId: state.currentWeekId,
            sessions: state.sessions,
            soundEnabled: state.soundEnabled,
            vibrationEnabled: state.vibrationEnabled,
            userProfile: state.userProfile,
            splitMode: state.splitMode,
            activePresetId: state.activePresetId,
            programCycleWeek: state.programCycleWeek,
            trainingMaxes: state.trainingMaxes,
          },
        };
        return JSON.stringify(payload, null, 2);
      },

      importStateJson: (jsonText) => {
        try {
          const parsed = JSON.parse(jsonText);
          const data = parsed?.data ?? parsed;
          if (!Array.isArray(data?.routines) || !Array.isArray(data?.weeks) || !Array.isArray(data?.sessions)) {
            return { ok: false, error: '올바른 HyperTrack 백업 JSON 형식이 아닙니다.' };
          }
          const validCurrentWeekId =
            data.weeks.find((w: TrainingWeek) => w.id === data.currentWeekId)?.id ??
            data.weeks[0]?.id ??
            initialWeekId;

          const current = get();
          set({
            routines: data.routines,
            weeks: data.weeks.length > 0 ? data.weeks : [initialWeek],
            currentWeekId: validCurrentWeekId,
            selectedDashboardWeekId: validCurrentWeekId,
            sessions: data.sessions,
            activeSessionId: null,
            restTimer: initialRestTimer,
            soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : true,
            vibrationEnabled:
              typeof data.vibrationEnabled === 'boolean' ? data.vibrationEnabled : true,
            userProfile: data.userProfile
              ? { ...createInitialUserProfile(), ...data.userProfile }
              : current.userProfile,
            splitMode: data.splitMode ?? current.splitMode,
            activePresetId: data.activePresetId ?? current.activePresetId,
            programCycleWeek:
              typeof data.programCycleWeek === 'number'
                ? data.programCycleWeek
                : current.programCycleWeek,
            trainingMaxes: data.trainingMaxes
              ? { ...DEFAULT_TRAINING_MAXES, ...data.trainingMaxes }
              : current.trainingMaxes,
          });
          return { ok: true };
        } catch {
          return { ok: false, error: 'JSON 파싱에 실패했습니다. 파일을 확인해 주세요.' };
        }
      },

      clearAllHistory: () => {
        const freshWeek: TrainingWeek = {
          id: createId('week'),
          weekNumber: 1,
          label: 'Week 1',
          startedAt: new Date().toISOString(),
        };
        set({
          weeks: [freshWeek],
          currentWeekId: freshWeek.id,
          selectedDashboardWeekId: freshWeek.id,
          sessions: [],
          activeSessionId: null,
          restTimer: initialRestTimer,
        });
      },
    }),
    {
      name: 'hypertrack-workout-storage-v1',
      partialize: (state) => ({
        routines: state.routines,
        weeks: state.weeks,
        currentWeekId: state.currentWeekId,
        selectedDashboardWeekId: state.selectedDashboardWeekId,
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
        restTimer: state.restTimer,
        soundEnabled: state.soundEnabled,
        vibrationEnabled: state.vibrationEnabled,
        userProfile: state.userProfile,
        splitMode: state.splitMode,
        activePresetId: state.activePresetId,
        programCycleWeek: state.programCycleWeek,
        trainingMaxes: state.trainingMaxes,
      }),
    }
  )
);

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
  LOWER_BENCHMARK_META,
  OTHER_GYM_COMPLETION_XP,
  PUSH_BENCHMARK_META,
  SESSION_MAX_BONUS_XP,
  calculateAssessmentLevels,
  calculateBenchLevel,
  calculateEpley1RM,
  calculateLatPulldownLevel,
  calculateLowerLevel,
  calculatePullupLevel,
  computeCompositeLevel,
  detectBenchmarkAxis,
  getWeeklyVolumePrescription,
  round1,
  round2,
  type LowerBodyBenchmarkType,
  type OnboardingInput,
  type PullBenchmarkType,
  type PushBenchmarkType,
} from '../constants/levelSystem';
import {
  PROGRAM_PRESETS,
  getProgramPresetById,
  roundToBarbellPlate,
  type PresetRoutineDayDef,
  type RoutineSplitTag,
  type SplitMode,
} from '../constants/programPresets';
import {
  getEffectiveBodyWeightKg,
  inferDefaultResistanceType,
  toKg,
  type ExerciseEquipmentSpec,
  type ResistanceType,
  type UnilateralMode,
  type WeightUnit,
} from '../constants/equipmentSpecs';
import {
  DEFAULT_BOOST_MODE,
  type BoostBodyGroupId,
  type BoostModeConfig,
} from '../constants/boostFatigue';

export interface ExerciseCard extends ExerciseEquipmentSpec {
  id: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  baseWeight: number;
  targetSets: number;
  targetRepRange: string;
  restSeconds: number;
  note?: string;
}

export interface ExerciseTemplate extends ExerciseEquipmentSpec {
  id: string;
  cardId?: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  baseWeight?: number;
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
  memo?: string;
}

export interface MemoImportEntryInput {
  sessionExerciseId?: string;
  cardId?: string;
  fallbackName: string;
  addToSessionIfMissing: boolean;
  sets: Array<{
    weight: number;
    reps: number;
    rir: number;
    memo?: string;
  }>;
}

export interface ExerciseLog extends ExerciseEquipmentSpec {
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
  weightUnit: WeightUnit;
  isUnilateral: boolean;
  unilateralMode: UnilateralMode;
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
  // ① 상체 당기기 (30%)
  pullExercise: PullBenchmarkType;
  pullupMaxReps: number;
  pullAddedWeightKg: number;
  latPulldownWeightKg: number;
  latPulldownReps: number;
  // ② 상체 밀기 (35%)
  pushExercise: PushBenchmarkType;
  benchWeightKg: number;
  benchReps: number;
  // ③ 하체 (35%)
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
      baseWeight: 0,
      resistanceType: inferDefaultResistanceType(ex.name),
      weightUnit: 'kg' as WeightUnit,
      isUnilateral: false,
      unilateralMode: 'per_side' as UnilateralMode,
    })),
  }));
}

function normalizeSessions(sessions?: WorkoutSession[]): WorkoutSession[] {
  if (!Array.isArray(sessions)) return [];
  return sessions.map((s) =>
    Array.isArray(s.levelGainReasons)
      ? {
          ...s,
          levelGainReasons: s.levelGainReasons.map((r) =>
            r.replace(/Lv\.?/g, '내공').replace(/레벨/g, '내공')
          ),
        }
      : s
  );
}

function normalizeRoutines(routines?: RoutineDay[]): RoutineDay[] {
  if (!Array.isArray(routines) || routines.length === 0) return DEFAULT_ROUTINES;
  return routines.map((day) => ({
    ...day,
    exercises: Array.isArray(day.exercises)
      ? day.exercises.map((ex) => ({
          ...ex,
          baseWeight:
            typeof ex.baseWeight === 'number' && Number.isFinite(ex.baseWeight)
              ? Math.max(0, ex.baseWeight)
              : 0,
        }))
      : [],
  }));
}

function getExerciseDedupeKey(ex: {
  name: string;
  resistanceType?: ResistanceType;
  machineBrand?: string;
}): string {
  const normName = ex.name.trim().toLowerCase();
  const normRes = ex.resistanceType ?? inferDefaultResistanceType(ex.name);
  const normBrand = (ex.machineBrand ?? '').trim().toLowerCase();
  return `${normName}::${normRes}::${normBrand}`;
}

function normalizeExerciseCard(card: ExerciseCard): ExerciseCard {
  return {
    ...card,
    name: card.name.trim(),
    secondaryMuscles: Array.isArray(card.secondaryMuscles)
      ? card.secondaryMuscles.filter((m) => m !== card.primaryMuscle)
      : [],
    baseWeight:
      typeof card.baseWeight === 'number' && Number.isFinite(card.baseWeight)
        ? Math.max(0, card.baseWeight)
        : 0,
    targetSets:
      typeof card.targetSets === 'number' && Number.isFinite(card.targetSets)
        ? Math.max(1, Math.min(12, Math.round(card.targetSets)))
        : 3,
    targetRepRange: card.targetRepRange?.trim() || '10',
    restSeconds:
      typeof card.restSeconds === 'number' && Number.isFinite(card.restSeconds)
        ? Math.max(10, Math.min(600, Math.round(card.restSeconds)))
        : 90,
    resistanceType: card.resistanceType ?? inferDefaultResistanceType(card.name),
    weightUnit: card.weightUnit ?? 'kg',
    isUnilateral: Boolean(card.isUnilateral),
    unilateralMode: card.unilateralMode ?? 'per_side',
    machineBrand: card.machineBrand?.trim() || undefined,
    note: card.note?.trim() || undefined,
  };
}

function templateToCard(ex: ExerciseTemplate, idOverride?: string): ExerciseCard {
  return normalizeExerciseCard({
    id: idOverride ?? createId('card'),
    name: ex.name,
    category: ex.category,
    primaryMuscle: ex.primaryMuscle,
    secondaryMuscles: [...ex.secondaryMuscles],
    baseWeight:
      typeof ex.baseWeight === 'number' && Number.isFinite(ex.baseWeight)
        ? Math.max(0, ex.baseWeight)
        : 0,
    targetSets: ex.targetSets,
    targetRepRange: ex.targetRepRange,
    restSeconds: ex.restSeconds,
    resistanceType: ex.resistanceType ?? inferDefaultResistanceType(ex.name),
    weightUnit: ex.weightUnit ?? 'kg',
    isUnilateral: Boolean(ex.isUnilateral),
    unilateralMode: ex.unilateralMode ?? 'per_side',
    machineBrand: ex.machineBrand,
    note: ex.note,
  });
}

function migrateDeckAndLinkRoutines(
  routines: RoutineDay[],
  existingDeck?: ExerciseCard[]
): { deck: ExerciseCard[]; routines: RoutineDay[] } {
  // If user already has a migrated exerciseDeck array, normalize and preserve it as-is
  if (Array.isArray(existingDeck)) {
    const normalizedDeck = existingDeck.map(normalizeExerciseCard);
    const keyToCardId = new Map<string, string>();
    for (const c of normalizedDeck) {
      keyToCardId.set(getExerciseDedupeKey(c), c.id);
    }
    const linkedRoutines = routines.map((day) => ({
      ...day,
      exercises: day.exercises.map((ex) =>
        ex.cardId
          ? ex
          : {
              ...ex,
              cardId: keyToCardId.get(getExerciseDedupeKey(ex)),
            }
      ),
    }));
    return { deck: normalizedDeck, routines: linkedRoutines };
  }

  // First-time migration from legacy LocalStorage routines: deduplicate all exercises into cards
  const deck: ExerciseCard[] = [];
  const keyToCardId = new Map<string, string>();

  const linkedRoutines = routines.map((day) => ({
    ...day,
    exercises: day.exercises.map((ex) => {
      const key = getExerciseDedupeKey(ex);
      let cardId = keyToCardId.get(key);
      if (!cardId) {
        const newCard = templateToCard(ex, `card_${ex.id}`);
        cardId = newCard.id;
        keyToCardId.set(key, cardId);
        deck.push(newCard);
      }
      return {
        ...ex,
        cardId,
      };
    }),
  }));

  return { deck, routines: linkedRoutines };
}

function mergePresetExercisesIntoDeck(
  existingDeck: ExerciseCard[],
  presetRoutines: RoutineDay[]
): { deck: ExerciseCard[]; routines: RoutineDay[] } {
  const nextDeck = [...existingDeck];
  const keyToCardId = new Map<string, string>();
  for (const c of nextDeck) {
    keyToCardId.set(getExerciseDedupeKey(c), c.id);
  }

  const linkedRoutines = presetRoutines.map((day) => ({
    ...day,
    exercises: day.exercises.map((ex) => {
      const key = getExerciseDedupeKey(ex);
      let cardId = keyToCardId.get(key);
      if (!cardId) {
        const newCard = templateToCard(ex);
        cardId = newCard.id;
        keyToCardId.set(key, cardId);
        nextDeck.push(newCard);
      }
      return {
        ...ex,
        cardId,
      };
    }),
  }));

  return { deck: nextDeck, routines: linkedRoutines };
}

const INITIAL_MIGRATED = migrateDeckAndLinkRoutines(
  clonePresetRoutines(PROGRAM_PRESETS[0].routines)
);

export const DEFAULT_ROUTINES: RoutineDay[] = INITIAL_MIGRATED.routines;
export const DEFAULT_EXERCISE_DECK: ExerciseCard[] = INITIAL_MIGRATED.deck;

function createInitialUserProfile(): UserLevelProfile {
  const defaultInput: OnboardingInput = {
    bodyWeightKg: 75,
    pullExercise: 'pullup',
    pullupMaxReps: 5,
    pullAddedWeightKg: 0,
    latPulldownWeightKg: 55,
    latPulldownReps: 10,
    pushExercise: 'barbell_bench',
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
    bodyWeightKg: defaultInput.bodyWeightKg,
    pullExercise: defaultInput.pullExercise,
    pullupMaxReps: defaultInput.pullupMaxReps,
    pullAddedWeightKg: defaultInput.pullAddedWeightKg ?? 0,
    latPulldownWeightKg: defaultInput.latPulldownWeightKg ?? 55,
    latPulldownReps: defaultInput.latPulldownReps ?? 10,
    pushExercise: defaultInput.pushExercise,
    benchWeightKg: defaultInput.benchWeightKg,
    benchReps: defaultInput.benchReps,
    lowerExercise: defaultInput.lowerExercise,
    lowerWeightKg: defaultInput.lowerWeightKg,
    lowerReps: defaultInput.lowerReps,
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

function normalizeUserProfile(partial?: Partial<UserLevelProfile>): UserLevelProfile {
  const base = createInitialUserProfile();
  if (!partial) return base;
  return {
    ...base,
    ...partial,
    pullExercise: partial.pullExercise ?? 'pullup',
    pullAddedWeightKg: partial.pullAddedWeightKg ?? 0,
    latPulldownWeightKg: partial.latPulldownWeightKg ?? 55,
    latPulldownReps: partial.latPulldownReps ?? 10,
    pushExercise: partial.pushExercise ?? 'barbell_bench',
    lowerExercise: partial.lowerExercise ?? 'squat',
  };
}

function normalizeBoostMode(partial?: Partial<BoostModeConfig>): BoostModeConfig {
  if (!partial) return { ...DEFAULT_BOOST_MODE, groups: { ...DEFAULT_BOOST_MODE.groups } };
  return {
    globalEnabled: Boolean(partial.globalEnabled),
    groups: {
      ...DEFAULT_BOOST_MODE.groups,
      ...(partial.groups ?? {}),
    },
    targetMaxSets:
      typeof partial.targetMaxSets === 'number'
        ? Math.max(24, Math.min(34, partial.targetMaxSets))
        : DEFAULT_BOOST_MODE.targetMaxSets,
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
 * 단일 세션 총 톤수(kg) 계산 (lb 자동 kg 환산, 편측 기구는 양측 합산 ×2, 맨몸운동은 내 체중 + 추가 중량 합산)
 */
export function calculateSessionTonnage(session: WorkoutSession, bodyWeightKg?: number): number {
  let total = 0;
  const bw = getEffectiveBodyWeightKg(bodyWeightKg);
  for (const ex of session.exercises) {
    const sideMultiplier = ex.isUnilateral ? 2 : 1;
    const unit = ex.weightUnit ?? 'kg';
    const isBodyweight =
      (ex.resistanceType ?? inferDefaultResistanceType(ex.exerciseName)) === 'bodyweight';
    for (const st of ex.sets) {
      if (st.completed && st.reps > 0) {
        const addedKg = toKg(st.weight, unit);
        const effectiveKg = isBodyweight ? bw + addedKg : addedKg;
        if (effectiveKg > 0) {
          total += effectiveKg * st.reps * sideMultiplier;
        }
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
      weightUnit: match.weightUnit ?? 'kg',
      isUnilateral: Boolean(match.isUnilateral),
      unilateralMode: match.unilateralMode ?? 'per_side',
      sets: completedSets,
      topSet,
    };
  }

  return null;
}

export interface WorkoutStoreState {
  routines: RoutineDay[];
  exerciseDeck: ExerciseCard[];
  weeks: TrainingWeek[];
  currentWeekId: string;
  selectedDashboardWeekId: string;
  sessions: WorkoutSession[];
  activeSessionId: string | null;
  restTimer: RestTimerState;
  soundEnabled: boolean;
  vibrationEnabled: boolean;

  // Wuxia Lv. 1~100 & Onboarding
  userProfile: UserLevelProfile;

  // Split Loop Mode & 12 Global Presets
  splitMode: SplitMode;
  activePresetId: string;
  programCycleWeek: number;
  trainingMaxes: TrainingMaxMap;

  // Over-Volume Boost Mode & Fatigue tracking
  boostMode: BoostModeConfig;
  performanceDeclineWeeks: number;

  // Profile & Onboarding actions
  saveOnboardingAssessment: (input: OnboardingInput) => void;
  dismissOnboarding: () => void;
  toggleDeloadProtectionMode: () => void;
  setDeloadProtectionMode: (enabled: boolean) => void;

  // Boost & Fatigue actions
  toggleGlobalBoostMode: () => void;
  toggleBoostBodyGroup: (group: BoostBodyGroupId) => void;
  setBoostTargetMaxSets: (sets: number) => void;
  setPerformanceDeclineWeeks: (weeks: number) => void;

  // Exercise Card Deck actions
  addExerciseCard: (card: Omit<ExerciseCard, 'id'>) => ExerciseCard;
  updateExerciseCard: (cardId: string, patch: Partial<Omit<ExerciseCard, 'id'>>) => void;
  deleteExerciseCard: (cardId: string) => void;
  assembleCardIntoRoutine: (routineDayId: string, cardId: string) => void;

  // Routine, Equipment & Program Preset actions
  renameRoutineDay: (routineDayId: string, newName: string) => void;
  addRoutineDay: (name: string, splitTag?: RoutineSplitTag) => string;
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
  updateExerciseEquipmentSpec: (
    routineDayId: string,
    exerciseId: string,
    spec: {
      resistanceType?: ResistanceType;
      weightUnit?: WeightUnit;
      isUnilateral?: boolean;
      unilateralMode?: UnilateralMode;
      machineBrand?: string;
    }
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
    patch: Partial<Pick<SetLog, 'weight' | 'reps' | 'rir' | 'memo'>>
  ) => void;
  toggleSetComplete: (sessionId: string, exerciseId: string, setId: string) => void;
  addSetToExercise: (sessionId: string, exerciseId: string) => void;
  removeSetFromExercise: (sessionId: string, exerciseId: string, setId: string) => void;
  applyParsedMemoToSession: (sessionId: string, entries: MemoImportEntryInput[]) => number;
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
      exerciseDeck: DEFAULT_EXERCISE_DECK,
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
      boostMode: { ...DEFAULT_BOOST_MODE, groups: { ...DEFAULT_BOOST_MODE.groups } },
      performanceDeclineWeeks: 0,

      saveOnboardingAssessment: (input) => {
        const breakdown = calculateAssessmentLevels(input);
        const exactTotal = computeCompositeLevel(
          breakdown.pullLevel,
          breakdown.benchLevel,
          breakdown.lowerLevel,
          0
        );
        const prescription = getWeeklyVolumePrescription(exactTotal);

        const pushFactor = PUSH_BENCHMARK_META[input.pushExercise]?.factor ?? 1.0;
        const benchEqE1rm = breakdown.benchE1rm * pushFactor;
        const lowerFactor = LOWER_BENCHMARK_META[input.lowerExercise]?.factor ?? 1.0;
        const squatEqE1rm = breakdown.lowerE1rm * lowerFactor;

        const benchTm = roundToBarbellPlate(benchEqE1rm * 0.9);
        const squatTm = roundToBarbellPlate(squatEqE1rm * 0.9);
        const deadliftTm = roundToBarbellPlate(squatEqE1rm * 1.15 * 0.9);
        const ohpTm = roundToBarbellPlate(benchEqE1rm * 0.65 * 0.9);

        set((state) => ({
          userProfile: {
            ...state.userProfile,
            bodyWeightKg: input.bodyWeightKg,
            pullExercise: input.pullExercise,
            pullupMaxReps: input.pullupMaxReps,
            pullAddedWeightKg: input.pullAddedWeightKg ?? 0,
            latPulldownWeightKg: input.latPulldownWeightKg ?? state.userProfile.latPulldownWeightKg,
            latPulldownReps: input.latPulldownReps ?? state.userProfile.latPulldownReps,
            pushExercise: input.pushExercise,
            benchWeightKg: input.benchWeightKg,
            benchReps: input.benchReps,
            lowerExercise: input.lowerExercise,
            lowerWeightKg: input.lowerWeightKg,
            lowerReps: input.lowerReps,
            onboardingCompleted: true,
            pullLevel: breakdown.pullLevel,
            benchLevel: breakdown.benchLevel,
            lowerLevel: breakdown.lowerLevel,
            bonusXp: 0,
            totalLevel: exactTotal,
            peakLevel: Math.max(state.userProfile.peakLevel, exactTotal),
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

      setDeloadProtectionMode: (enabled) =>
        set((state) => ({
          userProfile: {
            ...state.userProfile,
            deloadProtectionMode: enabled,
            peakLevel: Math.max(state.userProfile.peakLevel, state.userProfile.totalLevel),
          },
        })),

      toggleGlobalBoostMode: () =>
        set((state) => {
          const nextGlobal = !state.boostMode.globalEnabled;
          return {
            boostMode: {
              ...state.boostMode,
              globalEnabled: nextGlobal,
              groups: nextGlobal
                ? { chest: true, back: true, shoulders: true, arms: true, lower: true }
                : { chest: false, back: false, shoulders: false, arms: false, lower: false },
            },
          };
        }),

      toggleBoostBodyGroup: (group) =>
        set((state) => {
          const nextGroups = {
            ...state.boostMode.groups,
            [group]: !state.boostMode.groups[group],
          };
          const allEnabled = Object.values(nextGroups).every(Boolean);
          return {
            boostMode: {
              ...state.boostMode,
              globalEnabled: allEnabled,
              groups: nextGroups,
            },
          };
        }),

      setBoostTargetMaxSets: (sets) =>
        set((state) => ({
          boostMode: {
            ...state.boostMode,
            targetMaxSets: Math.max(24, Math.min(34, Math.round(sets))),
          },
        })),

      setPerformanceDeclineWeeks: (weeks) =>
        set({ performanceDeclineWeeks: Math.max(0, Math.min(4, weeks)) }),

      addExerciseCard: (card) => {
        const created = normalizeExerciseCard({
          ...card,
          id: createId('card'),
        });
        set((state) => ({
          exerciseDeck: [created, ...state.exerciseDeck],
        }));
        return created;
      },

      updateExerciseCard: (cardId, patch) =>
        set((state) => ({
          exerciseDeck: state.exerciseDeck.map((c) =>
            c.id === cardId ? normalizeExerciseCard({ ...c, ...patch, id: c.id }) : c
          ),
        })),

      deleteExerciseCard: (cardId) =>
        set((state) => ({
          exerciseDeck: state.exerciseDeck.filter((c) => c.id !== cardId),
        })),

      assembleCardIntoRoutine: (routineDayId, cardId) => {
        const card = get().exerciseDeck.find((c) => c.id === cardId);
        if (!card) return;
        const assembled: ExerciseTemplate = {
          id: createId('ex'),
          cardId: card.id,
          name: card.name,
          category: card.category,
          primaryMuscle: card.primaryMuscle,
          secondaryMuscles: [...card.secondaryMuscles],
          baseWeight: card.baseWeight,
          targetSets: card.targetSets,
          targetRepRange: card.targetRepRange,
          restSeconds: card.restSeconds,
          resistanceType: card.resistanceType ?? inferDefaultResistanceType(card.name),
          weightUnit: card.weightUnit ?? 'kg',
          isUnilateral: Boolean(card.isUnilateral),
          unilateralMode: card.unilateralMode ?? 'per_side',
          machineBrand: card.machineBrand,
          note: card.note,
        };
        set((state) => ({
          routines: state.routines.map((day) =>
            day.id === routineDayId
              ? { ...day, exercises: [...day.exercises, assembled] }
              : day
          ),
        }));
      },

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
        if (!trimmed) return '';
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
        return newDay.id;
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
        const cloned = clonePresetRoutines(preset.routines);
        const merged = mergePresetExercisesIntoDeck(get().exerciseDeck, cloned);
        set({
          routines: merged.routines,
          exerciseDeck: merged.deck,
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
                  exercises: [
                    ...day.exercises,
                    {
                      baseWeight: 0,
                      resistanceType: inferDefaultResistanceType(exercise.name),
                      weightUnit: 'kg',
                      isUnilateral: false,
                      unilateralMode: 'per_side',
                      ...exercise,
                      id: createId('ex'),
                    },
                  ],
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

      updateExerciseEquipmentSpec: (routineDayId, exerciseId, spec) =>
        set((state) => ({
          routines: state.routines.map((day) =>
            day.id === routineDayId
              ? {
                  ...day,
                  exercises: day.exercises.map((ex) =>
                    ex.id === exerciseId ? { ...ex, ...spec } : ex
                  ),
                }
              : day
          ),
          // Also sync into currently in-progress session so changes take effect immediately
          sessions: state.sessions.map((s) =>
            s.status === 'in_progress' && s.routineDayId === routineDayId
              ? {
                  ...s,
                  exercises: s.exercises.map((ex) =>
                    ex.exerciseId === exerciseId ? { ...ex, ...spec } : ex
                  ),
                }
              : s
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

      resetRoutinesToDefault: () => {
        const cloned = clonePresetRoutines(PROGRAM_PRESETS[0].routines);
        const merged = mergePresetExercisesIntoDeck(get().exerciseDeck, cloned);
        set({
          routines: merged.routines,
          exerciseDeck: merged.deck,
          activePresetId: 'custom_3set_ul',
          splitMode: 'split_4',
          programCycleWeek: 1,
        });
      },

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

          let autoProgressedWeight: number | null = null;
          if (tpl.autoProgressionKg && prev && prev.sets.length >= tpl.targetSets) {
            const allHitTarget = prev.sets.every((ps) => ps.reps >= defaultReps && ps.weight > 0);
            if (allHitTarget) {
              autoProgressedWeight = Math.round((prev.topSet.weight + tpl.autoProgressionKg) * 4) / 4;
            }
          }

          const baseWeight =
            typeof tpl.baseWeight === 'number' && Number.isFinite(tpl.baseWeight) && tpl.baseWeight > 0
              ? tpl.baseWeight
              : 0;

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
                  : baseWeight,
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
            resistanceType: tpl.resistanceType ?? inferDefaultResistanceType(tpl.name),
            weightUnit: tpl.weightUnit ?? 'kg',
            isUnilateral: Boolean(tpl.isUnilateral),
            unilateralMode: tpl.unilateralMode ?? 'per_side',
            machineBrand: tpl.machineBrand,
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
                    const routineTpl = state.routines
                      .find((r) => r.id === s.routineDayId)
                      ?.exercises.find((t) => t.id === ex.exerciseId);
                    const fallbackBaseWeight =
                      typeof routineTpl?.baseWeight === 'number' &&
                      Number.isFinite(routineTpl.baseWeight) &&
                      routineTpl.baseWeight > 0
                        ? routineTpl.baseWeight
                        : 0;
                    const newSet: SetLog = {
                      id: createId('set'),
                      weight: last ? last.weight : fallbackBaseWeight,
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

      applyParsedMemoToSession: (sessionId, entries) => {
        const state = get();
        const session = state.sessions.find((s) => s.id === sessionId);
        if (!session || entries.length === 0) return 0;

        const nowIso = new Date().toISOString();
        const nextExercises = session.exercises.map((ex) => ({
          ...ex,
          sets: [...ex.sets],
        }));
        let appliedCount = 0;

        for (const entry of entries) {
          if (entry.sets.length === 0) continue;

          const builtSets: SetLog[] = entry.sets.map((st) => ({
            id: createId('set'),
            weight: Math.max(0, Number.isFinite(st.weight) ? st.weight : 0),
            reps: Math.max(1, Math.round(Number.isFinite(st.reps) ? st.reps : 1)),
            rir: Math.max(0, Math.min(6, Math.round(Number.isFinite(st.rir) ? st.rir : 2))),
            completed: true,
            completedAt: nowIso,
            memo: st.memo?.trim() || undefined,
          }));

          // 1. Match existing exercise in active session
          const existingIdx = entry.sessionExerciseId
            ? nextExercises.findIndex((ex) => ex.exerciseId === entry.sessionExerciseId)
            : -1;

          if (existingIdx >= 0) {
            nextExercises[existingIdx] = {
              ...nextExercises[existingIdx],
              sets: builtSets,
            };
            appliedCount += 1;
            continue;
          }

          // 2. If not in session, optionally add from exerciseDeck or as a new exercise
          if (!entry.addToSessionIfMissing) continue;

          const matchedCard = entry.cardId
            ? state.exerciseDeck.find((c) => c.id === entry.cardId)
            : undefined;

          if (matchedCard) {
            const rule = EXERCISE_CATEGORY_RULES[matchedCard.category];
            nextExercises.push({
              exerciseId: createId('memo_ex'),
              exerciseName: matchedCard.name,
              category: matchedCard.category,
              primaryMuscle: matchedCard.primaryMuscle,
              secondaryMuscles: [...matchedCard.secondaryMuscles],
              targetRepRange: matchedCard.targetRepRange,
              restSeconds: matchedCard.restSeconds,
              targetRirMin: rule.recommendedRirMin,
              targetRirMax: rule.recommendedRirMax,
              isOtherGymMachine: false,
              resistanceType:
                matchedCard.resistanceType ?? inferDefaultResistanceType(matchedCard.name),
              weightUnit: matchedCard.weightUnit ?? 'kg',
              isUnilateral: Boolean(matchedCard.isUnilateral),
              unilateralMode: matchedCard.unilateralMode ?? 'per_side',
              machineBrand: matchedCard.machineBrand,
              note: matchedCard.note,
              sets: builtSets,
            });
            appliedCount += 1;
          } else {
            const fallbackName = entry.fallbackName.trim() || '메모 추가 종목';
            const resType = inferDefaultResistanceType(fallbackName);
            const isIso =
              resType === 'cable' ||
              /컬|익스텐션|레이즈|플라이|카프|푸시다운|푸쉬다운/.test(fallbackName);
            const category: ExerciseCategory = isIso ? 'isolation' : 'compound';
            const rule = EXERCISE_CATEGORY_RULES[category];
            const inferredMuscle: MuscleGroupId = /삼두|푸시다운|푸쉬다운|트라이셉스|오버익스텐션/.test(
              fallbackName
            )
              ? 'triceps'
              : /이두|컬/.test(fallbackName)
              ? 'biceps'
              : /어깨|레터럴|사레레|숄더|오버헤드프레스/.test(fallbackName)
              ? 'side_delts'
              : /턱걸이|풀업|친업|로우|랫풀|등/.test(fallbackName)
              ? 'back'
              : /스쿼트|레그프레스|레그익스텐션|하체/.test(fallbackName)
              ? 'quads'
              : /데드|레그컬|햄스트링/.test(fallbackName)
              ? 'hamstrings'
              : /힙|둔근/.test(fallbackName)
              ? 'glutes'
              : /카프|종아리/.test(fallbackName)
              ? 'calves'
              : 'chest';

            nextExercises.push({
              exerciseId: createId('memo_ex'),
              exerciseName: fallbackName,
              category,
              primaryMuscle: inferredMuscle,
              secondaryMuscles: [],
              targetRepRange: '8-12',
              restSeconds: rule.defaultRestSeconds,
              targetRirMin: rule.recommendedRirMin,
              targetRirMax: rule.recommendedRirMax,
              isOtherGymMachine: false,
              resistanceType: resType,
              weightUnit: 'kg',
              isUnilateral: false,
              unilateralMode: 'per_side',
              sets: builtSets,
            });
            appliedCount += 1;
          }
        }

        if (appliedCount > 0) {
          set((prev) => ({
            sessions: prev.sessions.map((s) =>
              s.id !== sessionId ? s : { ...s, exercises: nextExercises }
            ),
          }));
        }

        return appliedCount;
      },

      finishSession: (sessionId) => {
        const state = get();
        const session = state.sessions.find((s) => s.id === sessionId);
        if (!session) return;

        const nowIso = new Date().toISOString();
        const profile = normalizeUserProfile(state.userProfile);

        // Track cumulative per-muscle fractional sets in this session to filter out >11 sets junk volume
        const muscleRunningSets: Partial<Record<MuscleGroupId, number>> = {};

        let nextPullExercise = profile.pullExercise;
        let nextPullReps = profile.pullupMaxReps;
        let nextPullAdded = profile.pullAddedWeightKg;
        let nextLatWeight = profile.latPulldownWeightKg;
        let nextLatReps = profile.latPulldownReps;
        let nextPullLevel = profile.pullLevel;

        let nextPushExercise = profile.pushExercise;
        let nextBenchWeight = profile.benchWeightKg;
        let nextBenchReps = profile.benchReps;
        let nextBenchLevel = profile.benchLevel;

        let nextLowerExercise = profile.lowerExercise;
        let nextLowerWeight = profile.lowerWeightKg;
        let nextLowerReps = profile.lowerReps;
        let nextLowerLevel = profile.lowerLevel;

        let sessionBonusXp = 0;
        const gainReasons: string[] = [];

        for (const ex of session.exercises) {
          const validCompletedSets: SetLog[] = [];
          const unit = ex.weightUnit ?? 'kg';
          const unilateralFactor = ex.isUnilateral ? 2 : 1;

          for (const st of ex.sets) {
            if (!st.completed) continue;
            const isEffectiveRir = st.rir <= FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR;
            if (!isEffectiveRir) continue;

            const currentPrimarySets = muscleRunningSets[ex.primaryMuscle] ?? 0;
            const nextPrimarySets = currentPrimarySets + FRACTIONAL_SET_WEIGHTS.PRIMARY;
            muscleRunningSets[ex.primaryMuscle] = nextPrimarySets;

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

          // Different-gym equipment: do NOT overwrite PR or previous record, only grant small completion XP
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

          // Check benchmark axis PR update (convert lb -> kg automatically)
          const axis = detectBenchmarkAxis(ex.exerciseName);
          let axisUpgraded = false;

          if (axis === 'pullup') {
            let bestSet = validCompletedSets[0];
            let bestCalc = calculatePullupLevel(
              profile.bodyWeightKg,
              bestSet.reps,
              toKg(bestSet.weight, unit)
            );
            for (const st of validCompletedSets) {
              const c = calculatePullupLevel(profile.bodyWeightKg, st.reps, toKg(st.weight, unit));
              if (c.level > bestCalc.level) {
                bestCalc = c;
                bestSet = st;
              }
            }
            if (round1(bestCalc.level) > nextPullLevel) {
              nextPullExercise = 'pullup';
              nextPullReps = bestSet.reps;
              nextPullAdded = round1(toKg(bestSet.weight, unit));
              nextPullLevel = round1(bestCalc.level);
              axisUpgraded = true;
              gainReasons.push(`턱걸이 기준축 갱신 (${bestSet.reps}회)`);
            }
          } else if (axis === 'lat_pulldown') {
            let bestSet = validCompletedSets[0];
            let bestWeightKg = toKg(bestSet.weight, unit);
            let bestCalc = calculateLatPulldownLevel(profile.bodyWeightKg, bestWeightKg, bestSet.reps);
            for (const st of validCompletedSets) {
              const wKg = toKg(st.weight, unit);
              const c = calculateLatPulldownLevel(profile.bodyWeightKg, wKg, st.reps);
              if (c.level > bestCalc.level) {
                bestCalc = c;
                bestSet = st;
                bestWeightKg = wKg;
              }
            }
            if (round1(bestCalc.level) > nextPullLevel) {
              nextPullExercise = 'lat_pulldown';
              nextLatWeight = round1(bestWeightKg);
              nextLatReps = bestSet.reps;
              nextPullLevel = round1(bestCalc.level);
              axisUpgraded = true;
              gainReasons.push(`랫풀다운 기준축 갱신 (e1RM ${round1(bestCalc.e1rm)}kg)`);
            }
          } else if (
            axis === 'barbell_bench' ||
            axis === 'dumbbell_press' ||
            axis === 'chest_press_machine'
          ) {
            let bestSet = validCompletedSets[0];
            let bestWKg = toKg(bestSet.weight, unit) * (axis === 'dumbbell_press' && ex.isUnilateral ? 2 : 1);
            let bestE1rm = calculateEpley1RM(bestWKg, bestSet.reps);
            for (const st of validCompletedSets) {
              const wKg = toKg(st.weight, unit) * (axis === 'dumbbell_press' && ex.isUnilateral ? 2 : 1);
              const e1 = calculateEpley1RM(wKg, st.reps);
              if (e1 > bestE1rm) {
                bestE1rm = e1;
                bestSet = st;
                bestWKg = wKg;
              }
            }
            const calc = calculateBenchLevel(profile.bodyWeightKg, bestE1rm, axis);
            if (round1(calc.level) > nextBenchLevel) {
              nextPushExercise = axis;
              nextBenchWeight = round1(bestWKg);
              nextBenchReps = bestSet.reps;
              nextBenchLevel = round1(calc.level);
              axisUpgraded = true;
              gainReasons.push(`상체 밀기 e1RM 갱신 (${round1(bestE1rm)}kg)`);
            }
          } else if (axis === 'squat' || axis === 'leg_press' || axis === 'leg_extension') {
            let bestSet = validCompletedSets[0];
            let bestWKg = toKg(bestSet.weight, unit) * unilateralFactor;
            let bestE1rm = calculateEpley1RM(bestWKg, bestSet.reps);
            for (const st of validCompletedSets) {
              const wKg = toKg(st.weight, unit) * unilateralFactor;
              const e1 = calculateEpley1RM(wKg, st.reps);
              if (e1 > bestE1rm) {
                bestE1rm = e1;
                bestSet = st;
                bestWKg = wKg;
              }
            }
            const calc = calculateLowerLevel(profile.bodyWeightKg, bestE1rm, axis);
            if (round1(calc.level) > nextLowerLevel) {
              nextLowerExercise = axis;
              nextLowerWeight = round1(bestWKg);
              nextLowerReps = bestSet.reps;
              nextLowerLevel = round1(calc.level);
              axisUpgraded = true;
              gainReasons.push(
                `${LOWER_BENCHMARK_META[axis].shortLabel} 하체 기준축 갱신 (${round1(bestE1rm)}kg)`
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

            const isBodyweightEx =
              (ex.resistanceType ?? inferDefaultResistanceType(ex.exerciseName)) === 'bodyweight';
            const bw = getEffectiveBodyWeightKg(profile.bodyWeightKg);

            const prevTopKg = prev
              ? (isBodyweightEx ? bw : 0) + toKg(prev.topSet.weight, prev.weightUnit)
              : 0;
            const prevTopE1 = prev ? calculateEpley1RM(prevTopKg, prev.topSet.reps) : 0;

            const beatPrevious = prev
              ? validCompletedSets.some((st) => {
                  const curKg = (isBodyweightEx ? bw : 0) + toKg(st.weight, unit);
                  return (
                    curKg > prevTopKg ||
                    (Math.abs(curKg - prevTopKg) < 0.01 && st.reps > prev.topSet.reps) ||
                    calculateEpley1RM(curKg, st.reps) > prevTopE1
                  );
                })
              : validCompletedSets.some((st) => st.reps > 0);

            if (beatPrevious) {
              const add = Math.min(EXERCISE_PR_BONUS_XP, SESSION_MAX_BONUS_XP - sessionBonusXp);
              sessionBonusXp = round2(sessionBonusXp + add);
              if (gainReasons.length < 4) {
                gainReasons.push(`${ex.exerciseName} 과부하 (+${add.toFixed(2)} 내공)`);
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
            ...normalizeUserProfile(prev.userProfile),
            pullExercise: nextPullExercise,
            pullupMaxReps: nextPullReps,
            pullAddedWeightKg: nextPullAdded,
            latPulldownWeightKg: nextLatWeight,
            latPulldownReps: nextLatReps,
            pullLevel: nextPullLevel,
            pushExercise: nextPushExercise,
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
          version: 3,
          exportedAt: new Date().toISOString(),
          data: {
            routines: state.routines,
            exerciseDeck: state.exerciseDeck,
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
            boostMode: state.boostMode,
            performanceDeclineWeeks: state.performanceDeclineWeeks,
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
          const normalizedRoutines = normalizeRoutines(data.routines);
          const migrated = migrateDeckAndLinkRoutines(normalizedRoutines, data.exerciseDeck);
          set({
            routines: migrated.routines,
            exerciseDeck: migrated.deck,
            weeks: data.weeks.length > 0 ? data.weeks : [initialWeek],
            currentWeekId: validCurrentWeekId,
            selectedDashboardWeekId: validCurrentWeekId,
            sessions: normalizeSessions(data.sessions),
            activeSessionId: null,
            restTimer: initialRestTimer,
            soundEnabled: typeof data.soundEnabled === 'boolean' ? data.soundEnabled : true,
            vibrationEnabled:
              typeof data.vibrationEnabled === 'boolean' ? data.vibrationEnabled : true,
            userProfile: data.userProfile
              ? normalizeUserProfile(data.userProfile)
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
            boostMode: data.boostMode
              ? normalizeBoostMode(data.boostMode)
              : current.boostMode,
            performanceDeclineWeeks:
              typeof data.performanceDeclineWeeks === 'number'
                ? data.performanceDeclineWeeks
                : current.performanceDeclineWeeks,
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
          performanceDeclineWeeks: 0,
        });
      },
    }),
    {
      name: 'hypertrack-workout-storage-v1',
      merge: (persistedState, currentState) => {
        const persisted = (persistedState ?? {}) as Partial<WorkoutStoreState>;
        const normalizedRoutines = normalizeRoutines(persisted.routines);
        const migrated = migrateDeckAndLinkRoutines(normalizedRoutines, persisted.exerciseDeck);
        return {
          ...currentState,
          ...persisted,
          routines: migrated.routines,
          exerciseDeck: migrated.deck,
          sessions: normalizeSessions(persisted.sessions),
          userProfile: normalizeUserProfile(persisted.userProfile),
          boostMode: normalizeBoostMode(persisted.boostMode),
          trainingMaxes: {
            ...DEFAULT_TRAINING_MAXES,
            ...(persisted.trainingMaxes ?? {}),
          },
          performanceDeclineWeeks:
            typeof persisted.performanceDeclineWeeks === 'number'
              ? persisted.performanceDeclineWeeks
              : 0,
        };
      },
      partialize: (state) => ({
        routines: state.routines,
        exerciseDeck: state.exerciseDeck,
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
        boostMode: state.boostMode,
        performanceDeclineWeeks: state.performanceDeclineWeeks,
      }),
    }
  )
);

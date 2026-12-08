import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_GROUP_ORDER,
  type ExerciseCategory,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';

export interface ExerciseTemplate {
  id: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  targetSets: number;
  targetRepRange: string;
  restSeconds: number;
  note?: string;
}

export interface RoutineDay {
  id: string;
  name: string;
  subtitle: string;
  recommendedDay: string;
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
  note?: string;
  sets: SetLog[];
}

export interface WorkoutSession {
  id: string;
  weekId: string;
  routineDayId: string;
  routineDayName: string;
  startedAt: string;
  completedAt?: string;
  status: 'in_progress' | 'completed';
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

function createId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * 리서치 보고서 기준선 템플릿: 중·상급자 주 4회 상·하체 분할 (분수 세트 회계 적용)
 */
export const DEFAULT_ROUTINES: RoutineDay[] = [
  {
    id: 'upper_a',
    name: 'Upper A',
    subtitle: '상체 A · 인클라인 프레스 & 수직 당기기',
    recommendedDay: '월요일',
    exercises: [
      {
        id: 'ua_incline_bench',
        name: '바벨 인클라인 벤치프레스',
        category: 'axial_compound',
        primaryMuscle: 'chest',
        secondaryMuscles: ['triceps', 'front_delts'],
        targetSets: 3,
        targetRepRange: '6–8',
        restSeconds: 180,
        note: '견갑 고정 · 가슴 상부 기계적 장력 집중',
      },
      {
        id: 'ua_chinup_pulldown',
        name: '중량 친업 / 랫풀다운',
        category: 'compound',
        primaryMuscle: 'back',
        secondaryMuscles: ['biceps'],
        targetSets: 3,
        targetRepRange: '6–10',
        restSeconds: 165,
        note: '수직 당기기 · 광배근 최대 신장',
      },
      {
        id: 'ua_db_flat_press',
        name: '덤벨 플랫 프레스',
        category: 'compound',
        primaryMuscle: 'chest',
        secondaryMuscles: ['triceps', 'front_delts'],
        targetSets: 3,
        targetRepRange: '8–12',
        restSeconds: 120,
      },
      {
        id: 'ua_chest_supported_row',
        name: '체스트 서포티드 머신 로우',
        category: 'compound',
        primaryMuscle: 'back',
        secondaryMuscles: ['biceps', 'rear_delts'],
        targetSets: 3,
        targetRepRange: '8–12',
        restSeconds: 120,
        note: '수평 당기기 · 요추 피로 최소화',
      },
      {
        id: 'ua_cable_lateral_raise',
        name: '케이블 레터럴 레이즈',
        category: 'isolation',
        primaryMuscle: 'side_delts',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '12–15',
        restSeconds: 90,
      },
      {
        id: 'ua_oh_triceps_ext',
        name: '오버헤드 케이블 삼두 익스텐션',
        category: 'isolation',
        primaryMuscle: 'triceps',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '10–15',
        restSeconds: 90,
        note: '이관절 삼두 장두 직접 고립 필수',
      },
      {
        id: 'ua_incline_db_curl',
        name: '인클라인 덤벨 컬',
        category: 'isolation',
        primaryMuscle: 'biceps',
        secondaryMuscles: [],
        targetSets: 2,
        targetRepRange: '10–15',
        restSeconds: 90,
        note: '삼두와 60초 교대 슈퍼세트 가능',
      },
    ],
  },
  {
    id: 'lower_a',
    name: 'Lower A',
    subtitle: '하체 A · 스쿼트 & RDL 중심',
    recommendedDay: '화요일',
    exercises: [
      {
        id: 'la_squat',
        name: '바벨 백 스쿼트 / 핵 스쿼트',
        category: 'axial_compound',
        primaryMuscle: 'quads',
        secondaryMuscles: ['glutes'],
        targetSets: 3,
        targetRepRange: '6–8',
        restSeconds: 210,
        note: '햄스트링 간접 0세트(해부학적 예외)',
      },
      {
        id: 'la_rdl',
        name: '바벨 루마니안 데드리프트',
        category: 'axial_compound',
        primaryMuscle: 'hamstrings',
        secondaryMuscles: ['glutes'],
        targetSets: 3,
        targetRepRange: '6–10',
        restSeconds: 180,
        note: '축하중 힙힌지 · 신장성 수축 통제',
      },
      {
        id: 'la_leg_press',
        name: '45° 레그프레스',
        category: 'compound',
        primaryMuscle: 'quads',
        secondaryMuscles: ['glutes'],
        targetSets: 3,
        targetRepRange: '10–12',
        restSeconds: 150,
      },
      {
        id: 'la_seated_leg_curl',
        name: '시티드 레그 컬',
        category: 'isolation',
        primaryMuscle: 'hamstrings',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '10–15',
        restSeconds: 90,
        note: '고관절 굴곡 상태 신장 강조',
      },
      {
        id: 'la_leg_ext',
        name: '레그 익스텐션',
        category: 'isolation',
        primaryMuscle: 'quads',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '12–15',
        restSeconds: 90,
        note: '이관절 대퇴직근 직접 표적',
      },
      {
        id: 'la_standing_calf',
        name: '스탠딩 카프 레이즈',
        category: 'isolation',
        primaryMuscle: 'calves',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '10–15',
        restSeconds: 90,
      },
    ],
  },
  {
    id: 'upper_b',
    name: 'Upper B',
    subtitle: '상체 B · 로우 & 인클라인 프레스/플라이',
    recommendedDay: '목요일',
    exercises: [
      {
        id: 'ub_tbar_row',
        name: '체스트 서포티드 T바 로우',
        category: 'compound',
        primaryMuscle: 'back',
        secondaryMuscles: ['biceps', 'rear_delts'],
        targetSets: 3,
        targetRepRange: '8–10',
        restSeconds: 150,
      },
      {
        id: 'ub_high_incline_db',
        name: '하이 인클라인 덤벨 프레스',
        category: 'compound',
        primaryMuscle: 'chest',
        secondaryMuscles: ['triceps', 'front_delts'],
        targetSets: 3,
        targetRepRange: '8–10',
        restSeconds: 150,
      },
      {
        id: 'ub_neutral_pulldown',
        name: '뉴트럴 그립 랫풀다운',
        category: 'compound',
        primaryMuscle: 'back',
        secondaryMuscles: ['biceps'],
        targetSets: 3,
        targetRepRange: '10–12',
        restSeconds: 120,
      },
      {
        id: 'ub_cable_fly',
        name: '케이블 체스트 플라이',
        category: 'isolation',
        primaryMuscle: 'chest',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '12–15',
        restSeconds: 90,
      },
      {
        id: 'ub_db_lateral_raise',
        name: '덤벨 레터럴 레이즈',
        category: 'isolation',
        primaryMuscle: 'side_delts',
        secondaryMuscles: [],
        targetSets: 4,
        targetRepRange: '12–20',
        restSeconds: 90,
      },
      {
        id: 'ub_triceps_pushdown',
        name: '케이블 삼두 푸시다운',
        category: 'isolation',
        primaryMuscle: 'triceps',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '10–15',
        restSeconds: 90,
      },
      {
        id: 'ub_preacher_curl',
        name: 'EZ바 프리처 컬',
        category: 'isolation',
        primaryMuscle: 'biceps',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '10–15',
        restSeconds: 90,
      },
    ],
  },
  {
    id: 'lower_b',
    name: 'Lower B',
    subtitle: '하체 B · 둔근/편측 스쿼트 & 고립',
    recommendedDay: '금요일',
    exercises: [
      {
        id: 'lb_hip_thrust',
        name: '바벨 힙 쓰러스트',
        category: 'compound',
        primaryMuscle: 'glutes',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '8–12',
        restSeconds: 150,
      },
      {
        id: 'lb_bulgarian_split',
        name: '불가리안 스플릿 스쿼트',
        category: 'compound',
        primaryMuscle: 'quads',
        secondaryMuscles: ['glutes'],
        targetSets: 3,
        targetRepRange: '8–12',
        restSeconds: 150,
      },
      {
        id: 'lb_lying_leg_curl',
        name: '라잉 레그 컬',
        category: 'isolation',
        primaryMuscle: 'hamstrings',
        secondaryMuscles: [],
        targetSets: 2,
        targetRepRange: '10–15',
        restSeconds: 90,
      },
      {
        id: 'lb_back_ext',
        name: '45° 백 익스텐션 (힙힌지)',
        category: 'compound',
        primaryMuscle: 'hamstrings',
        secondaryMuscles: ['glutes'],
        targetSets: 2,
        targetRepRange: '10–15',
        restSeconds: 90,
      },
      {
        id: 'lb_leg_ext',
        name: '레그 익스텐션',
        category: 'isolation',
        primaryMuscle: 'quads',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '12–15',
        restSeconds: 90,
      },
      {
        id: 'lb_legpress_calf',
        name: '레그프레스 카프 레이즈',
        category: 'isolation',
        primaryMuscle: 'calves',
        secondaryMuscles: [],
        targetSets: 3,
        targetRepRange: '12–15',
        restSeconds: 90,
      },
    ],
  },
];

function parseDefaultReps(repRange: string): number {
  const match = repRange.match(/\d+/);
  return match ? Number(match[0]) : 10;
}

/**
 * 특정 주차(weekId)의 부위별 누적 유효 세트 수(분수 세트) 계산
 * - 완료(completed === true)이고 RIR <= 4 인 하드 세트만 유효 세트로 합산
 * - 주동근 1.0, 협력근 0.5 가중치 적용
 * - 부위별 주간 빈도(sessionCount) 및 단일 세션 최대 볼륨(maxSessionSets) 동시 산출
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
 * 직전 세션의 동일 종목 기록 조회 (점진적 과부하 비교용)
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
      (ex) => ex.exerciseId === exerciseId || ex.exerciseName === exerciseName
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

  // Routine management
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

      resetRoutinesToDefault: () => set({ routines: DEFAULT_ROUTINES }),

      startSession: (routineDayId) => {
        const state = get();
        // 이미 진행 중인 동일 루틴 세션이 있으면 재개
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

        const sessionId = createId('sess');
        const exercises: ExerciseLog[] = routine.exercises.map((tpl) => {
          const prev = getPreviousExercisePerformance(state.sessions, tpl.id, tpl.name);
          const defaultRir = EXERCISE_CATEGORY_RULES[tpl.category].defaultTargetRir;
          const defaultReps = parseDefaultReps(tpl.targetRepRange);

          const sets: SetLog[] = Array.from({ length: tpl.targetSets }, (_, i) => {
            const prevSet = prev?.sets[i] ?? prev?.sets[prev.sets.length - 1];
            return {
              id: createId('set'),
              weight: prevSet ? prevSet.weight : 0,
              reps: prevSet ? prevSet.reps : defaultReps,
              rir: prevSet ? prevSet.rir : defaultRir,
              completed: false,
            };
          });

          return {
            exerciseId: tpl.id,
            exerciseName: tpl.name,
            category: tpl.category,
            primaryMuscle: tpl.primaryMuscle,
            secondaryMuscles: [...tpl.secondaryMuscles],
            targetRepRange: tpl.targetRepRange,
            restSeconds: tpl.restSeconds,
            note: tpl.note,
            sets,
          };
        });

        const newSession: WorkoutSession = {
          id: sessionId,
          weekId: state.currentWeekId,
          routineDayId: routine.id,
          routineDayName: routine.name,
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
                    const defaultRir = EXERCISE_CATEGORY_RULES[ex.category].defaultTargetRir;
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

      finishSession: (sessionId) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId
              ? { ...s, status: 'completed', completedAt: new Date().toISOString() }
              : s
          ),
          activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId,
          restTimer: initialRestTimer,
        })),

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
          return {
            weeks: [newWeek, ...updatedWeeks],
            currentWeekId: newWeek.id,
            selectedDashboardWeekId: newWeek.id,
            activeSessionId: null,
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
          version: 1,
          exportedAt: new Date().toISOString(),
          data: {
            routines: state.routines,
            weeks: state.weeks,
            currentWeekId: state.currentWeekId,
            sessions: state.sessions,
            soundEnabled: state.soundEnabled,
            vibrationEnabled: state.vibrationEnabled,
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
      }),
    }
  )
);

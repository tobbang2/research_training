export type PullBenchmarkType = 'pullup' | 'lat_pulldown';
export type PushBenchmarkType = 'barbell_bench' | 'dumbbell_press' | 'chest_press_machine';
export type LowerBodyBenchmarkType = 'squat' | 'leg_press' | 'leg_extension';

export interface OnboardingInput {
  bodyWeightKg: number;
  // ① 상체 당기기 (가중치 30%)
  pullExercise: PullBenchmarkType;
  pullupMaxReps: number;
  pullAddedWeightKg?: number;
  latPulldownWeightKg?: number;
  latPulldownReps?: number;
  // ② 상체 밀기 (가중치 35%)
  pushExercise: PushBenchmarkType;
  benchWeightKg: number;
  benchReps: number;
  // ③ 하체 (가중치 35%)
  lowerExercise: LowerBodyBenchmarkType;
  lowerWeightKg: number;
  lowerReps: number;
}

export interface AxisLevelBreakdown {
  pullLevel: number;
  benchLevel: number;
  lowerLevel: number;
  totalLevel: number;
  pullEffectiveReps: number;
  pullE1rm: number;
  pullRatio: number;
  benchE1rm: number;
  benchBarbellEqE1rm: number;
  benchRatio: number;
  lowerE1rm: number;
  lowerSquatEqE1rm: number;
  lowerSquatEqRatio: number;
}

export interface WuxiaRankInfo {
  minLevel: number;
  maxLevel: number;
  title: string;
  tierLabel: string;
  isColored: boolean;
  colorHex: string;
  gradientToHex?: string;
  /** Tailwind classes for badge surface & text & ring */
  badgeClass: string;
  /** Tailwind classes for level pill inside header */
  pillClass: string;
  /** CSS background for progress bar fill */
  barBackground: string;
  /** Accent text color class */
  textClass: string;
}

export interface WeeklyVolumePrescription {
  minSets: number;
  maxSets: number;
  rangeLabel: string;
  tierLabel: string;
  guidance: string;
}

export const SESSION_MAX_BONUS_XP = 0.15;
export const EXERCISE_PR_BONUS_XP = 0.05;
export const OTHER_GYM_COMPLETION_XP = 0.03;

export const PULL_BENCHMARK_META: Record<
  PullBenchmarkType,
  { label: string; shortLabel: string; factorNote: string }
> = {
  pullup: {
    label: '맨몸/중량 턱걸이',
    shortLabel: '턱걸이',
    factorNote: 'k=(BW/75)^0.35 · 기준 28회',
  },
  lat_pulldown: {
    label: '랫풀다운',
    shortLabel: '랫풀다운',
    factorNote: '체중 대비 e1RM 비율 환산',
  },
};

export const PUSH_BENCHMARK_META: Record<
  PushBenchmarkType,
  { label: string; shortLabel: string; factor: number; factorNote: string }
> = {
  barbell_bench: {
    label: '바벨 벤치프레스',
    shortLabel: '바벨 벤치',
    factor: 1.0,
    factorNote: '×1.00 (기준)',
  },
  dumbbell_press: {
    label: '덤벨 프레스 (양손 합계)',
    shortLabel: '덤벨 프레스',
    factor: 1.1,
    factorNote: '×1.10 바벨 등가 보정',
  },
  chest_press_machine: {
    label: '체스트 프레스 머신',
    shortLabel: '체스트 머신',
    factor: 1.1,
    factorNote: '×1.10 바벨 등가 보정',
  },
};

export const LOWER_BENCHMARK_META: Record<
  LowerBodyBenchmarkType,
  { label: string; shortLabel: string; factor: number; factorNote: string }
> = {
  squat: {
    label: '바벨 스쿼트',
    shortLabel: '바벨 스쿼트',
    factor: 1.0,
    factorNote: '×1.00 (기준)',
  },
  leg_press: {
    label: '45° 레그프레스',
    shortLabel: '45° 레그프레스',
    factor: 0.6,
    factorNote: '×0.60 스쿼트 등가',
  },
  leg_extension: {
    label: '레그 익스텐션',
    shortLabel: '레그 익스텐션',
    factor: 0.85,
    factorNote: '×0.85 스쿼트 등가',
  },
};

export function clamp(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

/**
 * Epley 추정 1RM: e1RM = W * (1 + R / 30)
 */
export function calculateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  return weightKg * (1 + reps / 30);
}

/**
 * ① 상체 당기기 (가중치 30%)
 * - 맨몸/중량 턱걸이:
 *   k = (BW / 75)^0.35
 *   중량 턱걸이 시 Epley 등가 맨몸 반복수 R_eq = 30 * ((BW + added)*(1 + R/30)/BW - 1) (added=0이면 R 그대로)
 *   R_eff = R_eq * k
 *   Lv_pull = clamp(100 * (R_eff / 28)^0.75, 1, 100)
 * - 랫풀다운:
 *   체중 대비 e1RM 비율 X_lat = e1RM / BW -> Lv_pull = clamp(100 * ((X_lat - 0.50) / 1.55)^0.75, 1, 100)
 */
export function calculatePullupLevel(
  bodyWeightKg: number,
  pullupMaxReps: number,
  addedWeightKg = 0
): {
  level: number;
  effectiveReps: number;
  e1rm: number;
  ratio: number;
} {
  const bw = Math.max(30, bodyWeightKg || 75);
  const reps = Math.max(0, pullupMaxReps || 0);
  const added = Math.max(0, addedWeightKg || 0);
  const k = Math.pow(bw / 75, 0.35);

  const totalLoad = bw + added;
  const e1rm = reps > 0 ? calculateEpley1RM(totalLoad, reps) : 0;
  const equivBwReps =
    reps > 0 && added > 0
      ? Math.max(reps, 30 * (e1rm / bw - 1))
      : reps;

  const effectiveReps = equivBwReps * k;
  const raw = effectiveReps > 0 ? 100 * Math.pow(effectiveReps / 28, 0.75) : 0;
  return {
    level: clamp(raw, 1, 100),
    effectiveReps,
    e1rm,
    ratio: e1rm / bw,
  };
}

export function calculateLatPulldownLevel(
  bodyWeightKg: number,
  weightKg: number,
  reps: number
): {
  level: number;
  effectiveReps: number;
  e1rm: number;
  ratio: number;
} {
  const bw = Math.max(30, bodyWeightKg || 75);
  const e1rm = calculateEpley1RM(Math.max(0, weightKg || 0), Math.max(0, reps || 0));
  const ratio = e1rm / bw;
  const base = Math.max(0, (ratio - 0.5) / 1.55);
  const raw = base > 0 ? 100 * Math.pow(base, 0.75) : 0;
  const effectiveReps = base * 28;
  return {
    level: clamp(raw, 1, 100),
    effectiveReps,
    e1rm,
    ratio,
  };
}

/**
 * ② 상체 밀기 (가중치 35%)
 * - 바벨 벤치: X_bench = e1RM / BW
 * - 덤벨 프레스 / 체스트 프레스 머신: 바벨 등가 보정계수 1.10 적용 (e1RM * 1.10 / BW)
 * - Lv_push = clamp(100 * ((X_bench - 0.30) / 1.75)^0.75, 1, 100)
 */
export function calculateBenchLevel(
  bodyWeightKg: number,
  pushE1rm: number,
  pushExercise: PushBenchmarkType = 'barbell_bench'
): {
  level: number;
  ratio: number;
  barbellEqE1rm: number;
} {
  const bw = Math.max(30, bodyWeightKg || 75);
  const factor = PUSH_BENCHMARK_META[pushExercise]?.factor ?? 1.0;
  const barbellEqE1rm = Math.max(0, pushE1rm) * factor;
  const ratio = barbellEqE1rm / bw;
  const base = Math.max(0, (ratio - 0.3) / 1.75);
  const raw = base > 0 ? 100 * Math.pow(base, 0.75) : 0;
  return {
    level: clamp(raw, 1, 100),
    ratio,
    barbellEqE1rm,
  };
}

/**
 * ③ 하체 (가중치 35%)
 * - 바벨 스쿼트: ×1.00
 * - 45도 레그프레스: ×0.60 스쿼트 등가 환산
 * - 레그 익스텐션: ×0.85 스쿼트 등가 환산
 * - Lv_lower = clamp(100 * ((X_lower - 0.50) / 2.10)^0.75, 1, 100)
 */
export function calculateLowerLevel(
  bodyWeightKg: number,
  lowerE1rm: number,
  lowerExercise: LowerBodyBenchmarkType
): {
  level: number;
  squatEqRatio: number;
  squatEqE1rm: number;
} {
  const bw = Math.max(30, bodyWeightKg || 75);
  const factor = LOWER_BENCHMARK_META[lowerExercise]?.factor ?? 1.0;
  const squatEqE1rm = Math.max(0, lowerE1rm) * factor;
  const squatEqRatio = squatEqE1rm / bw;
  const base = Math.max(0, (squatEqRatio - 0.5) / 2.1);
  const raw = base > 0 ? 100 * Math.pow(base, 0.75) : 0;
  return {
    level: clamp(raw, 1, 100),
    squatEqRatio,
    squatEqE1rm,
  };
}

/**
 * 3축 종합 레벨 계산
 * Total_Lv = (Lv_pull * 0.30) + (Lv_push * 0.35) + (Lv_lower * 0.35)
 */
export function calculateAssessmentLevels(input: OnboardingInput): AxisLevelBreakdown {
  const pullExercise = input.pullExercise ?? 'pullup';
  const pushExercise = input.pushExercise ?? 'barbell_bench';
  const lowerExercise = input.lowerExercise ?? 'squat';

  const pull =
    pullExercise === 'lat_pulldown'
      ? calculateLatPulldownLevel(
          input.bodyWeightKg,
          input.latPulldownWeightKg ?? 0,
          input.latPulldownReps ?? 0
        )
      : calculatePullupLevel(
          input.bodyWeightKg,
          input.pullupMaxReps,
          input.pullAddedWeightKg ?? 0
        );

  const benchE1rm = calculateEpley1RM(input.benchWeightKg, input.benchReps);
  const bench = calculateBenchLevel(input.bodyWeightKg, benchE1rm, pushExercise);

  const lowerE1rm = calculateEpley1RM(input.lowerWeightKg, input.lowerReps);
  const lower = calculateLowerLevel(input.bodyWeightKg, lowerE1rm, lowerExercise);

  const rawTotal = pull.level * 0.3 + bench.level * 0.35 + lower.level * 0.35;
  return {
    pullLevel: round1(pull.level),
    benchLevel: round1(bench.level),
    lowerLevel: round1(lower.level),
    totalLevel: round1(clamp(rawTotal, 1, 100)),
    pullEffectiveReps: round1(pull.effectiveReps),
    pullE1rm: round1(pull.e1rm),
    pullRatio: round2(pull.ratio),
    benchE1rm: round1(benchE1rm),
    benchBarbellEqE1rm: round1(bench.barbellEqE1rm),
    benchRatio: round2(bench.ratio),
    lowerE1rm: round1(lowerE1rm),
    lowerSquatEqE1rm: round1(lower.squatEqE1rm),
    lowerSquatEqRatio: round2(lower.squatEqRatio),
  };
}

/**
 * 3축 레벨 + 누적 보너스 경험치로부터 최종 종합 레벨 계산
 */
export function computeCompositeLevel(
  pullLevel: number,
  benchLevel: number,
  lowerLevel: number,
  bonusXp: number
): number {
  const axisTotal = pullLevel * 0.3 + benchLevel * 0.35 + lowerLevel * 0.35;
  return round2(clamp(axisTotal + Math.max(0, bonusXp), 1, 100));
}

/**
 * 초기 등급별 주간 볼륨 자동 처방
 */
export function getWeeklyVolumePrescription(level: number): WeeklyVolumePrescription {
  const lv = clamp(level, 1, 100);
  if (lv < 21) {
    return {
      minSets: 6,
      maxSets: 10,
      rangeLabel: '6–10세트',
      tierLabel: 'Lv.1–20 입문·기초',
      guidance: '신경계 적응과 자세 안정화 우선 · 부위당 주 6~10 분수 세트 권장',
    };
  }
  if (lv < 41) {
    return {
      minSets: 8,
      maxSets: 12,
      rangeLabel: '8–12세트',
      tierLabel: 'Lv.21–40 초중급',
      guidance: '이중 점진적 과부하 정착기 · 부위당 주 8~12 분수 세트 권장',
    };
  }
  if (lv < 60) {
    return {
      minSets: 10,
      maxSets: 15,
      rangeLabel: '10–15세트',
      tierLabel: 'Lv.41–59 중급 표준',
      guidance: '가장 높은 자극-피로 비율(SFR) 구간 · 부위당 주 10~15 분수 세트 권장',
    };
  }
  if (lv < 80) {
    return {
      minSets: 12,
      maxSets: 18,
      rangeLabel: '12–18세트',
      tierLabel: 'Lv.60–79 중상급',
      guidance: '회복 역량을 고려한 고효율 볼륨 운용 · 부위당 주 12~18 분수 세트 권장',
    };
  }
  return {
    minSets: 14,
    maxSets: 20,
    rangeLabel: '14–20세트',
    tierLabel: 'Lv.80+ 상급·고수',
    guidance: '주기화·특화 블록 병행 권장 · 부위당 주 14~20 분수 세트 (단일 세션 11세트 이하 준수)',
  };
}

interface RankDef {
  min: number;
  max: number;
  title: string;
}

const WUXIA_RANK_TITLES: RankDef[] = [
  // Lv. 1 ~ 49 (무색 Monochrome Slate #94A3B8)
  { min: 1, max: 4, title: '무명초출(입문)' },
  { min: 5, max: 9, title: '근골연마(축기)' },
  { min: 10, max: 14, title: '강호신참(삼류 초기)' },
  { min: 15, max: 19, title: '외공초성(삼류 후기)' },
  { min: 20, max: 24, title: '강호하수(이류 초기)' },
  { min: 25, max: 29, title: '내공축적(이류 중기)' },
  { min: 30, max: 34, title: '문파정예(이류 후기)' },
  { min: 35, max: 39, title: '강호중수(일류 초입)' },
  { min: 40, max: 44, title: '철근동골(일류 중기)' },
  { min: 45, max: 49, title: '일류고수(일류 후기)' },
  // Lv. 50 ~ 59 (에메랄드 그린 #10B981)
  { min: 50, max: 54, title: '반보절정' },
  { min: 55, max: 59, title: '절정고수' },
  // Lv. 60 ~ 69 (사파이어 블루 #3B82F6)
  { min: 60, max: 64, title: '등봉조극' },
  { min: 65, max: 69, title: '반보화경' },
  // Lv. 70 ~ 79 (로열 퍼플 #A855F7)
  { min: 70, max: 74, title: '초절정고수' },
  { min: 75, max: 79, title: '일대종사' },
  // Lv. 80 ~ 89 (블레이징 오렌지 #F97316)
  { min: 80, max: 84, title: '반박귀진' },
  { min: 85, max: 89, title: '탈태환골' },
  // Lv. 90 ~ 100 (크림슨 골드 #EF4444 -> #F59E0B)
  { min: 90, max: 94, title: '금강불괴' },
  { min: 95, max: 99, title: '천하제일인' },
  { min: 100, max: 100, title: '투신(등선)' },
];

export function getWuxiaRankInfo(level: number): WuxiaRankInfo {
  const clamped = clamp(level, 1, 100);
  const intLv = clamped >= 100 ? 100 : Math.floor(clamped);

  const def =
    WUXIA_RANK_TITLES.find((r) => intLv >= r.min && intLv <= r.max) ??
    WUXIA_RANK_TITLES[0];

  if (intLv < 50) {
    return {
      minLevel: def.min,
      maxLevel: def.max,
      title: def.title,
      tierLabel: '무색 수련기',
      isColored: false,
      colorHex: '#94A3B8',
      badgeClass: 'bg-slate-800/90 text-slate-300 border border-slate-700/90',
      pillClass: 'bg-slate-800 text-slate-200 border border-slate-600/80',
      barBackground: '#94A3B8',
      textClass: 'text-slate-300',
    };
  }

  if (intLv < 60) {
    return {
      minLevel: def.min,
      maxLevel: def.max,
      title: def.title,
      tierLabel: '에메랄드 그린',
      isColored: true,
      colorHex: '#10B981',
      badgeClass:
        'bg-emerald-500/15 text-emerald-300 border border-emerald-400/50 ring-1 ring-emerald-400/40 shadow-sm shadow-emerald-500/20',
      pillClass:
        'bg-emerald-500/20 text-emerald-200 border border-emerald-400/60 ring-1 ring-emerald-400/45',
      barBackground: '#10B981',
      textClass: 'text-emerald-400',
    };
  }

  if (intLv < 70) {
    return {
      minLevel: def.min,
      maxLevel: def.max,
      title: def.title,
      tierLabel: '사파이어 블루',
      isColored: true,
      colorHex: '#3B82F6',
      badgeClass:
        'bg-blue-500/15 text-blue-300 border border-blue-400/50 ring-1 ring-blue-400/40 shadow-sm shadow-blue-500/20',
      pillClass:
        'bg-blue-500/20 text-blue-200 border border-blue-400/60 ring-1 ring-blue-400/45',
      barBackground: '#3B82F6',
      textClass: 'text-blue-400',
    };
  }

  if (intLv < 80) {
    return {
      minLevel: def.min,
      maxLevel: def.max,
      title: def.title,
      tierLabel: '로열 퍼플',
      isColored: true,
      colorHex: '#A855F7',
      badgeClass:
        'bg-purple-500/15 text-purple-300 border border-purple-400/50 ring-1 ring-purple-400/40 shadow-sm shadow-purple-500/20',
      pillClass:
        'bg-purple-500/20 text-purple-200 border border-purple-400/60 ring-1 ring-purple-400/45',
      barBackground: '#A855F7',
      textClass: 'text-purple-400',
    };
  }

  if (intLv < 90) {
    return {
      minLevel: def.min,
      maxLevel: def.max,
      title: def.title,
      tierLabel: '블레이징 오렌지',
      isColored: true,
      colorHex: '#F97316',
      badgeClass:
        'bg-orange-500/15 text-orange-300 border border-orange-400/50 ring-1 ring-orange-400/45 shadow-sm shadow-orange-500/20',
      pillClass:
        'bg-orange-500/20 text-orange-200 border border-orange-400/60 ring-1 ring-orange-400/45',
      barBackground: '#F97316',
      textClass: 'text-orange-400',
    };
  }

  return {
    minLevel: def.min,
    maxLevel: def.max,
    title: def.title,
    tierLabel: '크림슨 골드',
    isColored: true,
    colorHex: '#EF4444',
    gradientToHex: '#F59E0B',
    badgeClass:
      'bg-gradient-to-r from-red-500/25 via-orange-500/25 to-amber-500/25 text-amber-200 border border-amber-400/60 ring-1 ring-amber-400/55 shadow-sm shadow-red-500/25',
    pillClass:
      'bg-gradient-to-r from-red-500 to-amber-500 text-slate-950 font-extrabold ring-1 ring-amber-300/80 shadow-sm shadow-amber-500/30',
    barBackground: 'linear-gradient(90deg, #EF4444 0%, #F59E0B 100%)',
    textClass: 'text-amber-400',
  };
}

/**
 * 다음 정수 레벨까지의 진행률(0~100%) 계산
 */
export function getNextLevelProgress(level: number): {
  currentInt: number;
  nextInt: number;
  percent: number;
  isMax: boolean;
} {
  const clamped = clamp(level, 1, 100);
  if (clamped >= 100) {
    return { currentInt: 100, nextInt: 100, percent: 100, isMax: true };
  }
  const currentInt = Math.floor(clamped);
  const frac = clamped - currentInt;
  return {
    currentInt,
    nextInt: currentInt + 1,
    percent: Math.round(frac * 100),
    isMax: false,
  };
}

/**
 * 종목명으로부터 3대 기준축(대체 종목 포함) 판별
 */
export type BenchmarkAxisType =
  | 'pullup'
  | 'lat_pulldown'
  | 'barbell_bench'
  | 'dumbbell_press'
  | 'chest_press_machine'
  | 'squat'
  | 'leg_press'
  | 'leg_extension'
  | null;

export function detectBenchmarkAxis(exerciseName: string): BenchmarkAxisType {
  const lower = exerciseName.toLowerCase();

  // Pull-up / Chin-up
  if (
    lower.includes('턱걸이') ||
    lower.includes('풀업') ||
    lower.includes('친업') ||
    lower.includes('pull-up') ||
    lower.includes('pullup') ||
    lower.includes('chin-up') ||
    lower.includes('chinup')
  ) {
    return 'pullup';
  }

  // Lat Pulldown
  if (
    lower.includes('랫풀다운') ||
    lower.includes('랫 풀다운') ||
    lower.includes('lat pulldown') ||
    lower.includes('pulldown')
  ) {
    return 'lat_pulldown';
  }

  // Push patterns
  const isBench =
    lower.includes('벤치프레스') || lower.includes('벤치 프레스') || lower.includes('bench press');
  const isDumbbell = lower.includes('덤벨') || lower.includes('dumbbell') || lower.includes('db');
  const isIncline = lower.includes('인클라인') || lower.includes('incline');
  const isChestPressMachine =
    lower.includes('체스트 프레스') ||
    lower.includes('체스트프레스') ||
    lower.includes('chest press');

  if (isBench && !isDumbbell && !isIncline) {
    return 'barbell_bench';
  }
  if (isChestPressMachine) {
    return 'chest_press_machine';
  }
  if (isDumbbell && (lower.includes('프레스') || lower.includes('press')) && !lower.includes('숄더') && !lower.includes('shoulder') && !lower.includes('오버헤드')) {
    return 'dumbbell_press';
  }

  // Barbell Back Squat (exclude split/bulgarian/goblet)
  const isSquat = lower.includes('스쿼트') || lower.includes('squat');
  const isExcludedSquat =
    lower.includes('불가리안') ||
    lower.includes('스플릿') ||
    lower.includes('고블릿') ||
    lower.includes('split') ||
    lower.includes('bulgarian') ||
    lower.includes('goblet');
  if (isSquat && !isExcludedSquat) {
    return 'squat';
  }

  // 45-degree Leg Press
  if (
    (lower.includes('레그프레스') || lower.includes('레그 프레스') || lower.includes('leg press')) &&
    !lower.includes('카프') &&
    !lower.includes('calf')
  ) {
    return 'leg_press';
  }

  // Leg Extension
  if (
    lower.includes('레그 익스텐션') ||
    lower.includes('레그익스텐션') ||
    lower.includes('leg extension')
  ) {
    return 'leg_extension';
  }

  return null;
}

export const WUXIA_TIER_OVERVIEW = [
  { range: 'Lv. 1–49', label: '무색 수련기', hex: '#94A3B8', examples: '무명초출 → 일류고수' },
  { range: 'Lv. 50–59', label: '에메랄드 그린', hex: '#10B981', examples: '반보절정 · 절정고수' },
  { range: 'Lv. 60–69', label: '사파이어 블루', hex: '#3B82F6', examples: '등봉조극 · 반보화경' },
  { range: 'Lv. 70–79', label: '로열 퍼플', hex: '#A855F7', examples: '초절정고수 · 일대종사' },
  { range: 'Lv. 80–89', label: '블레이징 오렌지', hex: '#F97316', examples: '반박귀진 · 탈태환골' },
  { range: 'Lv. 90–100', label: '크림슨 골드', hex: '#EF4444', examples: '금강불괴 · 천하제일인 · 투신(등선)' },
] as const;

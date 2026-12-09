import {
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  type MuscleGroupId,
  type VolumeZone,
} from './hypertrophyRules';

export type BoostBodyGroupId = 'chest' | 'back' | 'shoulders' | 'arms' | 'lower';

export interface BoostModeConfig {
  globalEnabled: boolean;
  groups: Record<BoostBodyGroupId, boolean>;
  /** Boost mode weekly upper target sets (24 ~ 32, default 28) */
  targetMaxSets: number;
}

export const DEFAULT_BOOST_MODE: BoostModeConfig = {
  globalEnabled: false,
  groups: {
    chest: false,
    back: false,
    shoulders: false,
    arms: false,
    lower: false,
  },
  targetMaxSets: 28,
};

export const BOOST_BODY_GROUPS: Array<{
  id: BoostBodyGroupId;
  labelKo: string;
  muscles: MuscleGroupId[];
}> = [
  { id: 'chest', labelKo: '가슴', muscles: ['chest'] },
  { id: 'back', labelKo: '등', muscles: ['back'] },
  { id: 'shoulders', labelKo: '어깨', muscles: ['front_delts', 'side_delts', 'rear_delts'] },
  { id: 'arms', labelKo: '팔', muscles: ['biceps', 'triceps'] },
  { id: 'lower', labelKo: '하체', muscles: ['quads', 'hamstrings', 'glutes', 'calves'] },
];

export function getBoostGroupForMuscle(muscleId: MuscleGroupId): BoostBodyGroupId {
  for (const g of BOOST_BODY_GROUPS) {
    if (g.muscles.includes(muscleId)) return g.id;
  }
  return 'chest';
}

export function isMuscleBoosted(
  muscleId: MuscleGroupId,
  boostMode?: BoostModeConfig
): boolean {
  if (!boostMode) return false;
  if (boostMode.globalEnabled) return true;
  const groupId = getBoostGroupForMuscle(muscleId);
  return Boolean(boostMode.groups?.[groupId]);
}

export function getEffectiveVolumeTarget(
  muscleId: MuscleGroupId,
  boostMode?: BoostModeConfig
): {
  mev: number;
  mavMin: number;
  mavMax: number;
  mrv: number;
  isBoosted: boolean;
} {
  const base = MUSCLE_VOLUME_LANDMARKS[muscleId];
  const boosted = isMuscleBoosted(muscleId, boostMode);
  if (!boosted) {
    return {
      mev: base.mev,
      mavMin: base.mavMin,
      mavMax: base.mavMax,
      mrv: base.mrv,
      isBoosted: false,
    };
  }

  const boostCeiling = Math.max(24, boostMode?.targetMaxSets ?? 28);
  return {
    mev: base.mev,
    mavMin: base.mavMin,
    mavMax: Math.max(base.mavMax, boostCeiling - 2),
    mrv: Math.max(base.mrv, boostCeiling),
    isBoosted: true,
  };
}

export function getEffectiveVolumeZone(
  muscleId: MuscleGroupId,
  effectiveSets: number,
  boostMode?: BoostModeConfig
): VolumeZone {
  const target = getEffectiveVolumeTarget(muscleId, boostMode);
  if (effectiveSets < target.mev) return 'below_mev';
  if (effectiveSets > target.mrv) return 'above_mrv';
  return 'mav';
}

/**
 * Pelland et al. (2026) 근비대당 피로 비용 배율:
 * - ~15세트: 1.0x (표준 고효율)
 * - 16~23세트: 1.0x -> 1.8x 점진 증가
 * - 24~29세트: 1.8x -> 2.7x 급격 증가
 * - 30세트+: 3.1x+ 급등 (수확체감 & 피로 폭증 구간)
 */
export function getPellandFatigueCostMultiplier(weeklySets: number): number {
  if (weeklySets <= 15) return 1.0;
  if (weeklySets <= 24) {
    return Math.round((1.0 + ((weeklySets - 15) / 9) * 0.8) * 10) / 10;
  }
  if (weeklySets < 30) {
    return Math.round((1.8 + ((weeklySets - 24) / 6) * 1.1) * 10) / 10;
  }
  return Math.round((3.1 + Math.min(0.9, (weeklySets - 30) * 0.1)) * 10) / 10;
}

export interface MuscleFatigueDetail {
  muscleId: MuscleGroupId;
  weeklySets: number;
  highIntensitySets: number; // 0~1 RIR fractional sets
  zeroRirSets: number; // 0 RIR fractional sets
  fatigueCostMultiplier: number;
  fatigueScore: number; // 0 ~ 100
  status: 'fresh' | 'optimal' | 'elevated' | 'overload';
  isBoosted: boolean;
  effectiveMrv: number;
}

export interface FatigueReport {
  overallScore: number; // 0 ~ 100
  level: 'fresh' | 'moderate' | 'high' | 'critical';
  levelLabel: string;
  totalEffectiveSets: number;
  totalHighIntensitySets: number;
  maxMuscleSets: number;
  maxCostMultiplier: number;
  over30Muscles: MuscleGroupId[];
  overloadedMuscles: MuscleGroupId[];
  perMuscle: Record<MuscleGroupId, MuscleFatigueDetail>;
  autoDetectedDeclineWeeks: number;
  effectiveDeclineWeeks: number;
  recommendActiveDeload: boolean;
  deloadHeadline: string;
  deloadGuidance: string;
}

interface SessionLike {
  weekId: string;
  status: 'in_progress' | 'completed';
  startedAt: string;
  completedAt?: string;
  exercises: Array<{
    primaryMuscle: MuscleGroupId;
    secondaryMuscles: MuscleGroupId[];
    weightUnit?: 'kg' | 'lb';
    isUnilateral?: boolean;
    sets: Array<{
      weight: number;
      reps: number;
      rir: number;
      completed: boolean;
    }>;
  }>;
}

interface WeekLike {
  id: string;
  weekNumber: number;
}

/**
 * 주간 0~1 RIR 고강도 세트 누적, Pelland et al. (2026) 피로 비용 곡선,
 * Coleman et al. (2024) 2주 연속 퍼포먼스 저하 기반 활성 디로드 제안 계산
 */
export function calculateFatigueReport(
  sessions: SessionLike[],
  weeks: WeekLike[],
  activeWeekId: string,
  boostMode: BoostModeConfig,
  manualDeclineWeeks = 0
): FatigueReport {
  const weekSessions = sessions.filter((s) => s.weekId === activeWeekId);

  const setsMap = {} as Record<MuscleGroupId, number>;
  const highRirMap = {} as Record<MuscleGroupId, number>;
  const zeroRirMap = {} as Record<MuscleGroupId, number>;
  const weightedLoadMap = {} as Record<MuscleGroupId, number>;

  for (const m of MUSCLE_GROUP_ORDER) {
    setsMap[m] = 0;
    highRirMap[m] = 0;
    zeroRirMap[m] = 0;
    weightedLoadMap[m] = 0;
  }

  let totalEffectiveSets = 0;
  let totalHighIntensitySets = 0;

  for (const session of weekSessions) {
    for (const ex of session.exercises) {
      const uniqueSecs = new Set(ex.secondaryMuscles.filter((m) => m !== ex.primaryMuscle));

      for (const st of ex.sets) {
        if (!st.completed) continue;
        if (st.rir > FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR) continue;

        totalEffectiveSets += 1;
        const isHighIntensity = st.rir <= 1;
        const isZeroRir = st.rir === 0;
        if (isHighIntensity) totalHighIntensitySets += 1;

        // Intensity fatigue weight: 0 RIR costs significantly more CNS/local recovery
        const rirWeight =
          st.rir === 0 ? 1.65 : st.rir === 1 ? 1.3 : st.rir === 2 ? 1.0 : 0.78;

        const p = FRACTIONAL_SET_WEIGHTS.PRIMARY;
        setsMap[ex.primaryMuscle] += p;
        weightedLoadMap[ex.primaryMuscle] += p * rirWeight;
        if (isHighIntensity) highRirMap[ex.primaryMuscle] += p;
        if (isZeroRir) zeroRirMap[ex.primaryMuscle] += p;

        const secW = FRACTIONAL_SET_WEIGHTS.SECONDARY;
        for (const sec of uniqueSecs) {
          setsMap[sec] += secW;
          weightedLoadMap[sec] += secW * rirWeight;
          if (isHighIntensity) highRirMap[sec] += secW;
          if (isZeroRir) zeroRirMap[sec] += secW;
        }
      }
    }
  }

  const perMuscle = {} as Record<MuscleGroupId, MuscleFatigueDetail>;
  const over30Muscles: MuscleGroupId[] = [];
  const overloadedMuscles: MuscleGroupId[] = [];
  let maxMuscleSets = 0;
  let maxCostMultiplier = 1.0;
  let topMuscleScore = 0;
  let scoreSum = 0;
  let trainedMuscles = 0;

  for (const m of MUSCLE_GROUP_ORDER) {
    const target = getEffectiveVolumeTarget(m, boostMode);
    const weeklySets = Math.round(setsMap[m] * 10) / 10;
    const highIntensitySets = Math.round(highRirMap[m] * 10) / 10;
    const zeroRirSets = Math.round(zeroRirMap[m] * 10) / 10;
    const mult = getPellandFatigueCostMultiplier(weeklySets);

    if (weeklySets > maxMuscleSets) maxMuscleSets = weeklySets;
    if (mult > maxCostMultiplier) maxCostMultiplier = mult;
    if (weeklySets >= 30) over30Muscles.push(m);

    // Normalize fatigue score (0-100) relative to base MRV + Pelland nonlinear cost
    const baseMrv = MUSCLE_VOLUME_LANDMARKS[m].mrv;
    const rawRatio = baseMrv > 0 ? (weightedLoadMap[m] / baseMrv) * (0.65 + mult * 0.35) : 0;
    const fatigueScore = Math.min(100, Math.round(rawRatio * 75));

    const status: MuscleFatigueDetail['status'] =
      fatigueScore >= 82 || weeklySets >= 30
        ? 'overload'
        : fatigueScore >= 58 || weeklySets > baseMrv
        ? 'elevated'
        : weeklySets >= target.mev
        ? 'optimal'
        : 'fresh';

    if (status === 'overload') overloadedMuscles.push(m);
    if (weeklySets > 0) {
      scoreSum += fatigueScore;
      trainedMuscles += 1;
    }
    if (fatigueScore > topMuscleScore) topMuscleScore = fatigueScore;

    perMuscle[m] = {
      muscleId: m,
      weeklySets,
      highIntensitySets,
      zeroRirSets,
      fatigueCostMultiplier: mult,
      fatigueScore,
      status,
      isBoosted: target.isBoosted,
      effectiveMrv: target.mrv,
    };
  }

  // Detect consecutive week performance decline from logged weeks (chronological tonnage / avg load)
  const sortedWeeks = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber);
  const weekAvgScore: number[] = [];
  for (const w of sortedWeeks) {
    const wCompleted = sessions.filter((s) => s.weekId === w.id && s.status === 'completed');
    if (wCompleted.length === 0) continue;
    let totalLoad = 0;
    let setCount = 0;
    for (const s of wCompleted) {
      for (const ex of s.exercises) {
        const unitFactor = ex.weightUnit === 'lb' ? 0.45359237 : 1;
        for (const st of ex.sets) {
          if (st.completed && st.weight > 0 && st.reps > 0) {
            totalLoad += st.weight * unitFactor * (1 + st.reps / 30);
            setCount += 1;
          }
        }
      }
    }
    if (setCount > 0) {
      weekAvgScore.push(totalLoad / setCount);
    }
  }

  let autoDetectedDeclineWeeks = 0;
  if (weekAvgScore.length >= 3) {
    const n = weekAvgScore.length;
    if (weekAvgScore[n - 1] < weekAvgScore[n - 2] * 0.985) {
      autoDetectedDeclineWeeks = 1;
      if (weekAvgScore[n - 2] < weekAvgScore[n - 3] * 0.985) {
        autoDetectedDeclineWeeks = 2;
      }
    }
  }

  const effectiveDeclineWeeks = Math.max(autoDetectedDeclineWeeks, manualDeclineWeeks);

  const avgScore = trainedMuscles > 0 ? scoreSum / trainedMuscles : 0;
  const highRirRatioBonus =
    totalEffectiveSets > 0 ? (totalHighIntensitySets / totalEffectiveSets) * 18 : 0;
  const declineBonus = effectiveDeclineWeeks >= 2 ? 22 : effectiveDeclineWeeks === 1 ? 10 : 0;
  const overallScore = Math.min(
    100,
    Math.round(topMuscleScore * 0.55 + avgScore * 0.35 + highRirRatioBonus + declineBonus)
  );

  const level: FatigueReport['level'] =
    overallScore >= 80 || over30Muscles.length > 0 || effectiveDeclineWeeks >= 2
      ? 'critical'
      : overallScore >= 58
      ? 'high'
      : overallScore >= 28
      ? 'moderate'
      : 'fresh';

  const levelLabel = {
    fresh: '회복 여유 (Fresh)',
    moderate: '최적 자극 누적 (Optimal)',
    high: '고강도 피로 누적 주의',
    critical: '과피로 경고 · 활성 디로드 권장',
  }[level];

  const recommendActiveDeload =
    effectiveDeclineWeeks >= 2 || over30Muscles.length > 0 || overallScore >= 80;

  const deloadHeadline =
    effectiveDeclineWeeks >= 2
      ? '2주 연속 퍼포먼스 저하 감지 — 1주 활성 디로드 권장 (Coleman et al., 2024)'
      : over30Muscles.length > 0
      ? '주 30세트+ 구간 도달 (피로 비용 3.1배 급등 · Pelland et al., 2026)'
      : '고강도(0–1 RIR) 누적 피로 임계 도달 — 1주 활성 디로드 권장';

  const deloadGuidance =
    '완전 휴식 대신 1주간 활성 디로드(Active Deload)를 실행하세요: 주간 세트 수를 40–50% 축소하되 사용 중량은 유지하고 3–4 RIR로 여유 있게 수행합니다. 상단 [디로드 보호 모드]를 켜면 회복 주간 중 내공 하락도 방지됩니다.';

  return {
    overallScore,
    level,
    levelLabel,
    totalEffectiveSets,
    totalHighIntensitySets,
    maxMuscleSets,
    maxCostMultiplier,
    over30Muscles,
    overloadedMuscles,
    perMuscle,
    autoDetectedDeclineWeeks,
    effectiveDeclineWeeks,
    recommendActiveDeload,
    deloadHeadline,
    deloadGuidance,
  };
}

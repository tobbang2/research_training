export type MuscleGroupId =
  | 'chest'
  | 'back'
  | 'front_delts'
  | 'side_delts'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves';

export type ExerciseCategory = 'axial_compound' | 'compound' | 'isolation';

export type VolumeZone = 'below_mev' | 'mav' | 'above_mrv';

export interface MuscleVolumeLandmark {
  id: MuscleGroupId;
  nameKo: string;
  shortKo: string;
  region: 'upper' | 'lower';
  /** 유지 볼륨 (MV) 기준값 */
  mv: number;
  /** 최소 유효 볼륨 (MEV, 2024 RP 개정 & Pelland 2026) */
  mev: number;
  /** 최대 적응 볼륨 (MAV) 하한~상한 */
  mavMin: number;
  mavMax: number;
  /** 최대 회복 가능 볼륨 (MRV) 상한선 */
  mrv: number;
  /** 리서치 표기 범위 (UI 안내용) */
  rangesLabel: {
    mev: string;
    mav: string;
    mrv: string;
  };
  note: string;
}

export interface ExerciseCategoryRule {
  id: ExerciseCategory;
  labelKo: string;
  shortLabelKo: string;
  description: string;
  recommendedRirMin: number;
  recommendedRirMax: number;
  defaultTargetRir: number;
  recommendedRpeLabel: string;
  defaultRestSeconds: number;
  restRangeLabel: string;
}

/**
 * 분수 세트(Fractional Sets) 가중치 (Pelland et al., 2026, Sports Medicine)
 * - 주동근(직접 자극): 1.0 세트
 * - 협력근(간접 자극): 0.5 세트
 * - 유효 세트(Hard Set) 인정 최대 RIR: 4 RIR 이하 (0~4 RIR)
 */
export const FRACTIONAL_SET_WEIGHTS = {
  PRIMARY: 1.0,
  SECONDARY: 0.5,
  MAX_EFFECTIVE_RIR: 4,
} as const;

/**
 * 1회 세션당 유효 세트 상한선 (Remmert & Pelland 2025; Krieger; RP 2026)
 * 단일 세션에서 동일 근육군 10~11 분수 세트 초과 시 정크 볼륨·피로 급증
 */
export const SESSION_VOLUME_CAP = {
  OPTIMAL_MAX: 8,
  SOFT_CAP: 10,
  HARD_CAP: 11,
} as const;

/**
 * 주당 권장 훈련 빈도 (Pelland et al. 2026; Currier et al. 2023)
 */
export const RECOMMENDED_FREQUENCY = {
  STANDARD_MIN: 2,
  STANDARD_MAX: 3,
  MIN_RECOVERY_HOURS: 48,
} as const;

/**
 * 운동 유형별 권장 RIR/RPE 및 세트 간 휴식 시간 상수
 * 근거: Robinson et al. (2024, 2025), Refalo et al. (2024), Schoenfeld et al. (2016), Singer et al. (2024)
 */
export const EXERCISE_CATEGORY_RULES: Record<ExerciseCategory, ExerciseCategoryRule> = {
  axial_compound: {
    id: 'axial_compound',
    labelKo: '축하중 다관절',
    shortLabelKo: '축하중',
    description: '스쿼트, RDL, 바벨 프레스·로우 등 척추/전신 피로도가 높은 고중량 복합 운동',
    recommendedRirMin: 1,
    recommendedRirMax: 3,
    defaultTargetRir: 2,
    recommendedRpeLabel: 'RPE 7–9',
    defaultRestSeconds: 180,
    restRangeLabel: '2.5–4분',
  },
  compound: {
    id: 'compound',
    labelKo: '일반 다관절',
    shortLabelKo: '다관절',
    description: '머신 프레스, 풀다운, 로우, 레그프레스, 힙 쓰러스트 등 일반 복합 운동',
    recommendedRirMin: 1,
    recommendedRirMax: 2,
    defaultTargetRir: 2,
    recommendedRpeLabel: 'RPE 8–9',
    defaultRestSeconds: 150,
    restRangeLabel: '2–3분',
  },
  isolation: {
    id: 'isolation',
    labelKo: '단관절 고립',
    shortLabelKo: '단관절',
    description: '레터럴 레이즈, 컬, 익스텐션, 플라이, 레그컬 등 국소 피로 위주 고립 운동',
    recommendedRirMin: 0,
    recommendedRirMax: 1,
    defaultTargetRir: 1,
    recommendedRpeLabel: 'RPE 9–10',
    defaultRestSeconds: 90,
    restRangeLabel: '1.5–2분',
  },
};

/**
 * 부위별 주간 유효 세트 볼륨 랜드마크 (분수 세트 기준)
 * 근거: RP Strength 2024 개정 가이드 + Pelland et al. (2026) + Baz-Valle et al. (2022) + ACSM (2026)
 */
export const MUSCLE_VOLUME_LANDMARKS: Record<MuscleGroupId, MuscleVolumeLandmark> = {
  chest: {
    id: 'chest',
    nameKo: '가슴',
    shortKo: '가슴',
    region: 'upper',
    mv: 3,
    mev: 5,
    mavMin: 6,
    mavMax: 16,
    mrv: 20,
    rangesLabel: { mev: '4–6', mav: '6–16', mrv: '16–24' },
    note: '프레스·플라이 조합; 주 12–16세트가 표준 고효율 구간',
  },
  back: {
    id: 'back',
    nameKo: '등',
    shortKo: '등',
    region: 'upper',
    mv: 4,
    mev: 7,
    mavMin: 8,
    mavMax: 20,
    mrv: 24,
    rangesLabel: { mev: '6–8', mav: '8–20', mrv: '20–26' },
    note: '수평 로우와 수직 풀다운을 균등 배분해 전 부위 자극',
  },
  front_delts: {
    id: 'front_delts',
    nameKo: '전면 어깨',
    shortKo: '전면어깨',
    region: 'upper',
    mv: 0,
    mev: 2,
    mavMin: 2,
    mavMax: 8,
    mrv: 10,
    rangesLabel: { mev: '0–2', mav: '2–8', mrv: '8–12' },
    note: '가슴·오버헤드 프레스 간접 자극(0.5)으로 대부분 충족',
  },
  side_delts: {
    id: 'side_delts',
    nameKo: '측면 어깨',
    shortKo: '측면어깨',
    region: 'upper',
    mv: 4,
    mev: 6,
    mavMin: 8,
    mavMax: 22,
    mrv: 26,
    rangesLabel: { mev: '6–8', mav: '8–22', mrv: '24–30' },
    note: '국소 회복력이 빨라 고빈도·고반복(12–20회) 운용에 적합',
  },
  rear_delts: {
    id: 'rear_delts',
    nameKo: '후면 어깨',
    shortKo: '후면어깨',
    region: 'upper',
    mv: 0,
    mev: 3,
    mavMin: 4,
    mavMax: 12,
    mrv: 16,
    rangesLabel: { mev: '0–4', mav: '4–12', mrv: '12–20' },
    note: '수평 로우 간접 자극(0.5) 반영; 필요 시 페이스풀 2–3세트 추가',
  },
  biceps: {
    id: 'biceps',
    nameKo: '이두',
    shortKo: '이두',
    region: 'upper',
    mv: 4,
    mev: 8,
    mavMin: 10,
    mavMax: 20,
    mrv: 22,
    rangesLabel: { mev: '8–10', mav: '10–20', mrv: '20–26' },
    note: '등 운동 간접 자극(0.5) 합산; 단관절 컬로 신장·수축 보완',
  },
  triceps: {
    id: 'triceps',
    nameKo: '삼두',
    shortKo: '삼두',
    region: 'upper',
    mv: 3,
    mev: 6,
    mavMin: 6,
    mavMax: 16,
    mrv: 18,
    rangesLabel: { mev: '4–6', mav: '6–16', mrv: '16–20' },
    note: '프레스 간접 자극 선반영; 이관절 장두는 오버헤드 직접 고립 필수',
  },
  quads: {
    id: 'quads',
    nameKo: '대퇴사두',
    shortKo: '대퇴사두',
    region: 'lower',
    mv: 3,
    mev: 6,
    mavMin: 6,
    mavMax: 14,
    mrv: 16,
    rangesLabel: { mev: '4–6', mav: '6–14', mrv: '14–18' },
    note: '스쿼트 비중 클수록 상한 하향; 대퇴직근은 레그 익스텐션 직접 자극 필수',
  },
  hamstrings: {
    id: 'hamstrings',
    nameKo: '햄스트링',
    shortKo: '햄스트링',
    region: 'lower',
    mv: 3,
    mev: 4,
    mavMin: 4,
    mavMax: 10,
    mrv: 12,
    rangesLabel: { mev: '2–4', mav: '4–10', mrv: '8–14' },
    note: '스쿼트는 0세트(해부학적 예외); 힙힌지+레그컬 병행 필수',
  },
  glutes: {
    id: 'glutes',
    nameKo: '둔근',
    shortKo: '둔근',
    region: 'lower',
    mv: 4,
    mev: 6,
    mavMin: 8,
    mavMax: 24,
    mrv: 24,
    rangesLabel: { mev: '6–8', mav: '8–24', mrv: '24–30' },
    note: '스쿼트·힙힌지 간접 세트(0.5) 반영 및 힙 쓰러스트 직접 자극',
  },
  calves: {
    id: 'calves',
    nameKo: '종아리',
    shortKo: '종아리',
    region: 'lower',
    mv: 3,
    mev: 6,
    mavMin: 8,
    mavMax: 16,
    mrv: 18,
    rangesLabel: { mev: '6–8', mav: '8–16', mrv: '16–20' },
    note: '최대 신장 지점 정지(Pause)와 충분한 가동범위 확보 권장',
  },
};

export const MUSCLE_GROUP_ORDER: MuscleGroupId[] = [
  'chest',
  'back',
  'front_delts',
  'side_delts',
  'rear_delts',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
];

export function getVolumeZone(muscleId: MuscleGroupId, effectiveSets: number): VolumeZone {
  const landmark = MUSCLE_VOLUME_LANDMARKS[muscleId];
  if (effectiveSets < landmark.mev) return 'below_mev';
  if (effectiveSets > landmark.mrv) return 'above_mrv';
  return 'mav';
}

export type RirFeedbackStatus = 'optimal' | 'too_hard' | 'too_easy' | 'non_effective';

export interface RirFeedback {
  status: RirFeedbackStatus;
  label: string;
  detail: string;
}

export function evaluateRir(category: ExerciseCategory, actualRir: number): RirFeedback {
  const rule = EXERCISE_CATEGORY_RULES[category];
  if (actualRir > FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR) {
    return {
      status: 'non_effective',
      label: '비유효 (>4 RIR)',
      detail: '유효 세트 기준(0–4 RIR) 미달 — 주간 볼륨 미합산',
    };
  }
  if (actualRir < rule.recommendedRirMin) {
    return {
      status: 'too_hard',
      label: '과피로 주의',
      detail: `${rule.shortLabelKo} 권장 ${rule.recommendedRirMin}–${rule.recommendedRirMax} RIR 미만`,
    };
  }
  if (actualRir > rule.recommendedRirMax) {
    return {
      status: 'too_easy',
      label: '여유 과다',
      detail: `${rule.shortLabelKo} 권장 ${rule.recommendedRirMin}–${rule.recommendedRirMax} RIR 초과`,
    };
  }
  return {
    status: 'optimal',
    label: `최적 RIR`,
    detail: `권장 ${rule.recommendedRirMin}–${rule.recommendedRirMax} RIR (${rule.recommendedRpeLabel})`,
  };
}

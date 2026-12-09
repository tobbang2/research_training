export type ResistanceType = 'free_weight' | 'plate_loaded' | 'pin_loaded' | 'cable';
export type WeightUnit = 'kg' | 'lb';
export type UnilateralMode = 'one_arm' | 'one_leg' | 'per_side';

export interface ExerciseEquipmentSpec {
  resistanceType?: ResistanceType;
  weightUnit?: WeightUnit;
  isUnilateral?: boolean;
  unilateralMode?: UnilateralMode;
  machineBrand?: string;
}

export const RESISTANCE_TYPES: ResistanceType[] = [
  'free_weight',
  'plate_loaded',
  'pin_loaded',
  'cable',
];

export const RESISTANCE_TYPE_META: Record<
  ResistanceType,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    cardClass: string;
  }
> = {
  free_weight: {
    label: '프리웨이트',
    shortLabel: '프리웨이트',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40',
    cardClass: 'border-emerald-500/45 bg-emerald-500/[0.03]',
  },
  plate_loaded: {
    label: '플레이트 로드(원판)',
    shortLabel: '원판 로드',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
    cardClass: 'border-amber-500/45 bg-amber-500/[0.03]',
  },
  pin_loaded: {
    label: '핀 로드(블록)',
    shortLabel: '핀 블록',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/40',
    cardClass: 'border-blue-500/45 bg-blue-500/[0.03]',
  },
  cable: {
    label: '케이블',
    shortLabel: '케이블',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/40',
    cardClass: 'border-purple-500/45 bg-purple-500/[0.03]',
  },
};

export const UNILATERAL_MODE_META: Record<
  UnilateralMode,
  { label: string; shortPrefix: string; example: string }
> = {
  one_arm: {
    label: '원암 (한 팔)',
    shortPrefix: '원암',
    example: '원암 40kg',
  },
  one_leg: {
    label: '원레그 (한 다리)',
    shortPrefix: '원레그',
    example: '원레그 30kg',
  },
  per_side: {
    label: '한쪽당 표기',
    shortPrefix: '한쪽당',
    example: '한쪽당 30kg',
  },
};

export const POPULAR_MACHINE_BRANDS = [
  '뉴텍',
  '인사이트',
  '해머스트랭스',
  '싸이벡스',
  '테크노짐',
  '파나타',
  '라이프피트니스',
  '프리코',
] as const;

export const LB_TO_KG = 0.45359237;

export function toKg(weight: number, unit: WeightUnit = 'kg'): number {
  if (!Number.isFinite(weight) || weight <= 0) return 0;
  return unit === 'lb' ? weight * LB_TO_KG : weight;
}

export function getWeightStepperDelta(unit: WeightUnit = 'kg'): number {
  return unit === 'lb' ? 5 : 2.5;
}

export function formatWeightLabel(
  unit: WeightUnit = 'kg',
  isUnilateral?: boolean,
  unilateralMode: UnilateralMode = 'per_side'
): string {
  if (isUnilateral) {
    const prefix = UNILATERAL_MODE_META[unilateralMode]?.shortPrefix ?? '한쪽당';
    return `${prefix} (${unit})`;
  }
  return `무게 (${unit})`;
}

export function formatWeightValue(
  weight: number,
  unit: WeightUnit = 'kg',
  isUnilateral?: boolean,
  unilateralMode: UnilateralMode = 'per_side'
): string {
  const prefix = isUnilateral
    ? `${UNILATERAL_MODE_META[unilateralMode]?.shortPrefix ?? '한쪽당'} `
    : '';
  return `${prefix}${weight}${unit}`;
}

export function inferDefaultResistanceType(exerciseName: string): ResistanceType {
  const lower = exerciseName.toLowerCase();
  if (lower.includes('케이블') || lower.includes('cable') || lower.includes('푸시다운') || lower.includes('페이스풀')) {
    return 'cable';
  }
  if (
    lower.includes('레그프레스') ||
    lower.includes('핵 스쿼트') ||
    lower.includes('t바') ||
    lower.includes('해머') ||
    lower.includes('플레이트')
  ) {
    return 'plate_loaded';
  }
  if (
    lower.includes('머신') ||
    lower.includes('랫풀다운') ||
    lower.includes('레그 컬') ||
    lower.includes('레그 익스텐션') ||
    lower.includes('익스텐션') ||
    lower.includes('카프 레이즈') ||
    lower.includes('팩덱')
  ) {
    return 'pin_loaded';
  }
  return 'free_weight';
}

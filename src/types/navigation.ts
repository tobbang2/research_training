export type MainNavTab = 'workout' | 'routines' | 'analytics' | 'profile';

export type RoutinesSubTab = 'builder' | 'programs' | 'split' | 'equipment';
export type AnalyticsSubTab = 'calendar' | 'growth' | 'fatigue';
export type ProfileSubTab = 'level' | 'volume_boost' | 'science' | 'backup';

export interface SubTabItem<T extends string> {
  id: T;
  label: string;
}

export const ROUTINES_SUB_TABS: SubTabItem<RoutinesSubTab>[] = [
  { id: 'builder', label: '루틴 구성' },
  { id: 'programs', label: '프로그램' },
  { id: 'split', label: '분할·순환' },
  { id: 'equipment', label: '기구·무게 설정' },
];

export const ANALYTICS_SUB_TABS: SubTabItem<AnalyticsSubTab>[] = [
  { id: 'calendar', label: '수행 캘린더' },
  { id: 'growth', label: '성장 그래프' },
  { id: 'fatigue', label: '부위별 피로도' },
];

export const PROFILE_SUB_TABS: SubTabItem<ProfileSubTab>[] = [
  { id: 'level', label: '레벨 측정' },
  { id: 'volume_boost', label: '볼륨·부스트' },
  { id: 'science', label: '과학 해설집' },
  { id: 'backup', label: '백업' },
];

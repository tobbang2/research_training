import { create } from 'zustand';
import type { ScienceGuideKey } from '../constants/scienceGuides';

interface ScienceGuideState {
  activeGuideKey: ScienceGuideKey | null;
  openGuide: (key: ScienceGuideKey) => void;
  closeGuide: () => void;
}

/**
 * 전역 근비대 과학 가이드 바텀시트 상태 스토어 (LocalStorage 비영속)
 */
export const useScienceGuideStore = create<ScienceGuideState>((set) => ({
  activeGuideKey: null,
  openGuide: (key) => set({ activeGuideKey: key }),
  closeGuide: () => set({ activeGuideKey: null }),
}));

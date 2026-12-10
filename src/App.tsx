import { useEffect, useState } from 'react';
import {
  Award,
  CalendarDays,
  Dumbbell,
  ListChecks,
  SlidersHorizontal,
} from 'lucide-react';
import { ProfileHeaderBar } from './components/ProfileHeaderBar';
import { RestTimerBar } from './components/RestTimerBar';
import { FloatingSubDock } from './components/FloatingSubDock';
import { LevelUpMiniToast } from './components/LevelUpMiniToast';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal';
import { WorkoutTab } from './components/WorkoutTab';
import { RoutinesTab } from './components/RoutinesTab';
import { HistoryTab } from './components/HistoryTab';
import { GrowthChartsTab } from './components/GrowthChartsTab';
import { VolumeDashboardTab } from './components/VolumeDashboardTab';
import { LevelAssessmentForm } from './components/LevelAssessmentForm';
import { VolumeBoostTab } from './components/VolumeBoostTab';
import { SettingsTab } from './components/SettingsTab';
import { ScienceBottomSheet } from './components/ScienceBottomSheet';
import { useWorkoutStore } from './store/useWorkoutStore';
import {
  ANALYTICS_SUB_TABS,
  PROFILE_SUB_TABS,
  ROUTINES_SUB_TABS,
  type AnalyticsSubTab,
  type MainNavTab,
  type ProfileSubTab,
  type RoutinesSubTab,
} from './types/navigation';

const MAIN_NAV_ITEMS: Array<{ id: MainNavTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'workout', label: '운동', icon: Dumbbell },
  { id: 'routines', label: '루틴·장비', icon: ListChecks },
  { id: 'analytics', label: '기록·분석', icon: CalendarDays },
  { id: 'profile', label: '내 정보·과학', icon: Award },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<MainNavTab>('workout');
  const [routinesSub, setRoutinesSub] = useState<RoutinesSubTab>('builder');
  const [analyticsSub, setAnalyticsSub] = useState<AnalyticsSubTab>('calendar');
  const [profileSub, setProfileSub] = useState<ProfileSubTab>('level');

  const onboardingCompleted = useWorkoutStore((s) => s.userProfile.onboardingCompleted);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // First-visit onboarding prompt
  useEffect(() => {
    if (!onboardingCompleted) {
      setProfileModalOpen(true);
    }
  }, [onboardingCompleted]);

  const hasFloatingSubDock = activeTab !== 'workout';

  return (
    <div className="min-h-dvh bg-[#090d16] text-zinc-100 flex flex-col safe-top">
      {/* Physical Opaque Top Safe-Area Shield for iOS Dynamic Island / Status Bar */}
      <div
        aria-hidden="true"
        data-testid="ios-safe-area-top-shield"
        className="safe-area-top-shield"
      />

      {/* Top Safe-Area Protected Opaque Header:
          - ONLY Tab 4 [내 정보·과학] -> [내공 측정] subtab renders the Sticky Level/Wuxia/EXP/Deload Card
          - All other tabs & subtabs stay clean and spacious */}
      {activeTab === 'profile' && profileSub === 'level' ? (
        <ProfileHeaderBar onGoToLevelTab={() => setProfileSub('level')} />
      ) : (
        <header className="sticky top-[env(safe-area-inset-top,0px)] z-40 bg-[#090d16]">
          <RestTimerBar />
        </header>
      )}

      {/* Main Mobile-First Container */}
      <main
        className={`flex-1 w-full max-w-md mx-auto px-3.5 pt-2.5 ${
          hasFloatingSubDock ? 'pb-36' : 'pb-24'
        }`}
      >
        {/* 1. 운동 (No sub-dock) */}
        {activeTab === 'workout' && <WorkoutTab />}

        {/* 2. 루틴·장비 (Sub-dock: 루틴 구성 · 분할·순환 · 종목별 설정 · 프로그램) */}
        {activeTab === 'routines' && (
          <RoutinesTab subTab={routinesSub} onChangeSubTab={setRoutinesSub} />
        )}

        {/* 3. 기록·분석 (Sub-dock: 수행 캘린더 · 성장 그래프 · 부위별 피로도) */}
        {activeTab === 'analytics' && (
          <>
            {analyticsSub === 'calendar' && <HistoryTab />}
            {analyticsSub === 'growth' && <GrowthChartsTab />}
            {analyticsSub === 'fatigue' && <VolumeDashboardTab />}
          </>
        )}

        {/* 4. 내 정보·과학 (Sub-dock: 내공 측정 · 볼륨·부스트 · 과학 해설집 · 백업) */}
        {activeTab === 'profile' && (
          <>
            {profileSub === 'level' && (
              <div className="space-y-3 pb-6">
                <div>
                  <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
                    <SlidersHorizontal className="h-5 w-5 text-emerald-400" />
                    개인화 내공 측정
                  </h1>
                  <p className="text-xs text-slate-400">
                    3대 움직임 패턴별 대표 종목(대체 종목 선택 가능)으로 언제든 재측정하세요
                  </p>
                </div>
                <LevelAssessmentForm submitLabel="내공 측정 결과 저장" />
              </div>
            )}
            {profileSub === 'volume_boost' && <VolumeBoostTab />}
            {profileSub === 'science' && <SettingsTab mode="science" />}
            {profileSub === 'backup' && <SettingsTab mode="backup" />}
          </>
        )}
      </main>

      {/* 2-Second Bottom Mini Toast for Workout Level-Up */}
      <LevelUpMiniToast hasFloatingSubDock={hasFloatingSubDock} />

      {/* Context Floating Pill Sub-Dock (Tabs 2, 3, 4 ONLY — 8px gap above bottom main bar) */}
      {activeTab === 'routines' && (
        <FloatingSubDock
          items={ROUTINES_SUB_TABS}
          activeId={routinesSub}
          onSelect={setRoutinesSub}
          ariaLabel="루틴·장비 세부 메뉴"
        />
      )}
      {activeTab === 'analytics' && (
        <FloatingSubDock
          items={ANALYTICS_SUB_TABS}
          activeId={analyticsSub}
          onSelect={setAnalyticsSub}
          ariaLabel="기록·분석 세부 메뉴"
        />
      )}
      {activeTab === 'profile' && (
        <FloatingSubDock
          items={PROFILE_SUB_TABS}
          activeId={profileSub}
          onSelect={setProfileSub}
          ariaLabel="내 정보·과학 세부 메뉴"
        />
      )}

      {/* Fixed 1st-Tier Bottom 4-Tab Navigation Bar (Opaque bg-slate-950, Safe-Area Protected) */}
      <nav
        aria-label="주요 메뉴"
        data-testid="main-bottom-nav"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-800/90 bg-slate-950 safe-bottom"
      >
        <div className="max-w-md mx-auto grid grid-cols-4 h-16 px-1.5">
          {MAIN_NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`nav-tab-${id}`}
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-95 ${
                  active ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-bold leading-none">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Initial Personalization Onboarding Modal */}
      <ProfileOnboardingModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />

      {/* Global Science Guide Bottom Sheet (5 Info Guides) */}
      <ScienceBottomSheet />
    </div>
  );
}

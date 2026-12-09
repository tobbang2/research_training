import { useEffect, useState } from 'react';
import { BarChart3, CalendarDays, Dumbbell, ListChecks, Settings } from 'lucide-react';
import { ProfileHeaderBar } from './components/ProfileHeaderBar';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal';
import { WorkoutTab } from './components/WorkoutTab';
import { HistoryTab } from './components/HistoryTab';
import { VolumeDashboardTab } from './components/VolumeDashboardTab';
import { RoutinesTab } from './components/RoutinesTab';
import { SettingsTab } from './components/SettingsTab';
import { ScienceBottomSheet } from './components/ScienceBottomSheet';
import { useWorkoutStore } from './store/useWorkoutStore';

type NavTab = 'workout' | 'history' | 'dashboard' | 'routines' | 'settings';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'workout', label: '운동', icon: Dumbbell },
  { id: 'history', label: '기록', icon: CalendarDays },
  { id: 'dashboard', label: '볼륨', icon: BarChart3 },
  { id: 'routines', label: '루틴', icon: ListChecks },
  { id: 'settings', label: '설정', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('workout');
  const onboardingCompleted = useWorkoutStore((s) => s.userProfile.onboardingCompleted);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // First-visit 30-second onboarding prompt
  useEffect(() => {
    if (!onboardingCompleted) {
      setProfileModalOpen(true);
    }
  }, [onboardingCompleted]);

  return (
    <div className="min-h-dvh bg-slate-950 text-zinc-100 flex flex-col">
      {/* Opaque Sticky Top Profile & Rest Timer Header (Safe-Area Protected, No Blur) */}
      <ProfileHeaderBar onOpenProfileModal={() => setProfileModalOpen(true)} />

      {/* Main Mobile-First Container */}
      <main className="flex-1 w-full max-w-md mx-auto px-3.5 pt-3.5 pb-24">
        {activeTab === 'workout' && <WorkoutTab />}
        {activeTab === 'history' && <HistoryTab />}
        {activeTab === 'dashboard' && <VolumeDashboardTab />}
        {activeTab === 'routines' && <RoutinesTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </main>

      {/* Bottom One-Handed Navigation Bar */}
      <nav
        aria-label="주요 메뉴"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-slate-800/90 bg-slate-950 safe-bottom"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 px-1.5 py-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition active:scale-95 ${
                  active ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-semibold">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 30-Second Initial Onboarding & Wuxia Profile Modal */}
      <ProfileOnboardingModal
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />

      {/* Global Science Guide Bottom Sheet */}
      <ScienceBottomSheet />
    </div>
  );
}

import { useState } from 'react';
import { BarChart3, Dumbbell, ListChecks, Settings } from 'lucide-react';
import { RestTimerBar } from './components/RestTimerBar';
import { WorkoutTab } from './components/WorkoutTab';
import { VolumeDashboardTab } from './components/VolumeDashboardTab';
import { RoutinesTab } from './components/RoutinesTab';
import { SettingsTab } from './components/SettingsTab';
import { ScienceBottomSheet } from './components/ScienceBottomSheet';

type NavTab = 'workout' | 'dashboard' | 'routines' | 'settings';

const NAV_ITEMS: Array<{ id: NavTab; label: string; icon: typeof Dumbbell }> = [
  { id: 'workout', label: '운동 기록', icon: Dumbbell },
  { id: 'dashboard', label: '주간 볼륨', icon: BarChart3 },
  { id: 'routines', label: '루틴 편집', icon: ListChecks },
  { id: 'settings', label: '설정', icon: Settings },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('workout');

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Floating Rest Timer Bar */}
      <RestTimerBar />

      {/* Main Mobile-First Container */}
      <main className="flex-1 w-full max-w-md mx-auto px-3.5 pt-4 pb-24 safe-top">
        {activeTab === 'workout' && <WorkoutTab />}
        {activeTab === 'dashboard' && <VolumeDashboardTab />}
        {activeTab === 'routines' && <RoutinesTab />}
        {activeTab === 'settings' && <SettingsTab />}
      </main>

      {/* Bottom One-Handed Navigation Bar */}
      <nav
        aria-label="주요 메뉴"
        className="fixed bottom-0 inset-x-0 z-40 border-t border-zinc-800/90 bg-zinc-950/95 backdrop-blur-md safe-bottom"
      >
        <div className="max-w-md mx-auto grid grid-cols-4 px-2 py-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition active:scale-95 ${
                  active ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-semibold">{label}</span>
              </button>
            );
          })}
          {/* Global Science Guide Bottom Sheet */}
      <ScienceBottomSheet />
    </div>
      </nav>
      {/* Global Science Guide Bottom Sheet */}
      <ScienceBottomSheet />
    </div>
  );
}

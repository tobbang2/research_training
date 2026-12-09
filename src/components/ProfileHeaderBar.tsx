import { ChevronRight, Shield, SlidersHorizontal } from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import {
  getNextLevelProgress,
  getWeeklyVolumePrescription,
  getWuxiaRankInfo,
} from '../constants/levelSystem';
import { RestTimerBar } from './RestTimerBar';

interface ProfileHeaderBarProps {
  onOpenProfileModal: () => void;
}

export function ProfileHeaderBar({ onOpenProfileModal }: ProfileHeaderBarProps) {
  const userProfile = useWorkoutStore((s) => s.userProfile);

  const rank = getWuxiaRankInfo(userProfile.totalLevel);
  const progress = getNextLevelProgress(userProfile.totalLevel);
  const prescription = getWeeklyVolumePrescription(userProfile.totalLevel);

  return (
    <header className="sticky top-0 z-40 bg-slate-950 border-b border-slate-800/90 pt-[max(12px,env(safe-area-inset-top))]">
      <div className="max-w-md mx-auto px-3.5 pb-2.5">
        <button
          type="button"
          onClick={onOpenProfileModal}
          aria-label="내 무협 등급 및 30초 진단 설정 열기"
          className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2 text-left transition active:scale-[0.99] hover:border-slate-700"
        >
          {/* Top line: Level Badge + Wuxia Title + Deload/Volume indicator */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`inline-flex shrink-0 items-center rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${rank.pillClass}`}
              >
                Lv.{userProfile.totalLevel.toFixed(1)}
              </span>

              <span
                className={`inline-flex items-center truncate rounded-lg px-2 py-0.5 text-xs font-bold ${rank.badgeClass}`}
              >
                {rank.title}
              </span>

              {userProfile.deloadProtectionMode && (
                <span
                  title="디로드 보호 모드 활성 (레벨 하락 방지)"
                  className="inline-flex shrink-0 items-center gap-0.5 rounded-md border border-sky-500/40 bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300"
                >
                  <Shield className="h-2.5 w-2.5" />
                  보호
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0 text-[10px] font-semibold text-slate-400">
              <span className="hidden min-[360px]:inline rounded-md bg-slate-950 border border-slate-800 px-1.5 py-0.5 tabular-nums text-slate-300">
                권장 {prescription.rangeLabel}
              </span>
              {!userProfile.onboardingCompleted ? (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  <SlidersHorizontal className="h-2.5 w-2.5" />
                  30초 진단
                </span>
              ) : (
                <ChevronRight className="h-4 w-4 text-slate-500" />
              )}
            </div>
          </div>

          {/* Bottom line: Next Level Progress Gauge */}
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-950 border border-slate-800/80">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, progress.percent)}%`,
                  background: rank.barBackground,
                }}
              />
            </div>
            <span className="shrink-0 text-[10px] font-semibold tabular-nums text-slate-400">
              {progress.isMax
                ? 'MAX Lv.100 등선'
                : `Lv.${progress.nextInt}까지 ${progress.percent}%`}
            </span>
          </div>
        </button>
      </div>

      {/* Stacked Opaque Rest Timer Bar when active */}
      <RestTimerBar />
    </header>
  );
}

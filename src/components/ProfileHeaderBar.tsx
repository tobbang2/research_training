import { Shield, SlidersHorizontal } from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import {
  getNextLevelProgress,
  getWeeklyVolumePrescription,
  getWuxiaRankInfo,
} from '../constants/levelSystem';
import { RestTimerBar } from './RestTimerBar';

interface ProfileHeaderBarProps {
  onGoToLevelTab: () => void;
}

/**
 * 4번 메인 탭 [내 정보·과학] 전용 상단 고정 레벨·무협 등급·경험치 카드
 * - 반투명 블러(backdrop-blur) 제거, 불투명 bg-slate-950 + 노치/카메라홀 안전영역 패딩 적용
 * - 현재 레벨 배지 · 5레벨 단위 무협 호칭 · 다음 레벨 EXP 게이지 바 · 디로드 보호 모드 토글 포함
 */
export function ProfileHeaderBar({ onGoToLevelTab }: ProfileHeaderBarProps) {
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const toggleDeloadProtectionMode = useWorkoutStore((s) => s.toggleDeloadProtectionMode);

  const rank = getWuxiaRankInfo(userProfile.totalLevel);
  const progress = getNextLevelProgress(userProfile.totalLevel);
  const prescription = getWeeklyVolumePrescription(userProfile.totalLevel);

  return (
    <header
      data-testid="profile-sticky-level-header"
      className="sticky top-0 z-40 bg-slate-950 border-b border-slate-800/90 pt-[max(12px,env(safe-area-inset-top))]"
    >
      <div className="max-w-md mx-auto px-3.5 pb-2.5">
        <div className="rounded-2xl border border-slate-800 bg-slate-900 px-3 py-2.5">
          {/* Top Row: Level Badge + Wuxia Rank Title + Deload Protection Mode Toggle */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onGoToLevelTab}
              aria-label="레벨 측정 화면으로 이동"
              className="flex items-center gap-1.5 min-w-0 text-left active:opacity-80"
            >
              <span
                data-testid="profile-level-badge"
                className={`inline-flex shrink-0 items-center rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${rank.pillClass}`}
              >
                Lv.{userProfile.totalLevel.toFixed(1)}
              </span>

              <span
                data-testid="profile-rank-title"
                className={`inline-flex items-center truncate rounded-lg px-2 py-0.5 text-xs font-bold ${rank.badgeClass}`}
              >
                {rank.title}
              </span>
            </button>

            {/* Direct Deload Protection Mode Toggle inside Sticky Card */}
            <button
              type="button"
              role="switch"
              aria-checked={userProfile.deloadProtectionMode}
              aria-label="디로드 보호 모드 토글"
              onClick={toggleDeloadProtectionMode}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] font-bold transition active:scale-95 ${
                userProfile.deloadProtectionMode
                  ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                  : 'border-slate-700 bg-slate-950 text-slate-400'
              }`}
            >
              <Shield className="h-3 w-3 shrink-0" />
              <span>디로드 보호</span>
              <span
                className={`inline-flex h-3.5 w-6 items-center rounded-full p-0.5 transition ${
                  userProfile.deloadProtectionMode ? 'bg-sky-400 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-slate-950" />
              </span>
            </button>
          </div>

          {/* Bottom Row: Next Level EXP Gauge Bar + Recommended Weekly Sets */}
          <div className="mt-2 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-950 border border-slate-800/90">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, progress.percent)}%`,
                  background: rank.barBackground,
                }}
              />
            </div>
            <span className="shrink-0 text-[10px] font-bold tabular-nums text-slate-300">
              {progress.isMax
                ? 'MAX Lv.100 등선'
                : `Lv.${progress.nextInt} · ${progress.percent}%`}
            </span>
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] text-slate-400">
            <span className="tabular-nums">
              {rank.tierLabel} · 권장 주간 {prescription.rangeLabel}
            </span>
            <button
              type="button"
              onClick={onGoToLevelTab}
              className="inline-flex items-center gap-0.5 font-semibold text-emerald-400 hover:text-emerald-300"
            >
              <SlidersHorizontal className="h-2.5 w-2.5" />
              재측정
            </button>
          </div>
        </div>
      </div>

      {/* Stacked Opaque Rest Timer Bar when active */}
      <RestTimerBar />
    </header>
  );
}

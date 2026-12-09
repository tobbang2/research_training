import { Shield, SlidersHorizontal } from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import {
  getAxisTemperatureStyle,
  getNextLevelProgress,
  getTriAuraCardStyle,
  getWeeklyVolumePrescription,
  getWuxiaRankInfo,
} from '../constants/levelSystem';
import { RestTimerBar } from './RestTimerBar';

interface ProfileHeaderBarProps {
  onGoToLevelTab: () => void;
}

/**
 * 4번 메인 탭 [내 정보·과학] 전용 상단 고정 내공·무협 등급·삼원색 오라(Tri-Aura) 카드
 * - B(1단위 소수점 온도 시프트) + C(당기기·밀기·하체 3대 축 삼원색 오라 합성 + 10단위 진행도 외곽 발광)
 * - 불투명 bg-slate-950 + 노치/카메라홀 안전영역 패딩 적용
 */
export function ProfileHeaderBar({ onGoToLevelTab }: ProfileHeaderBarProps) {
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const toggleDeloadProtectionMode = useWorkoutStore((s) => s.toggleDeloadProtectionMode);

  const rank = getWuxiaRankInfo(userProfile.totalLevel);
  const progress = getNextLevelProgress(userProfile.totalLevel);
  const prescription = getWeeklyVolumePrescription(userProfile.totalLevel);
  const totalTemp = getAxisTemperatureStyle(userProfile.totalLevel);
  const triAura = getTriAuraCardStyle(
    userProfile.totalLevel,
    userProfile.pullLevel,
    userProfile.benchLevel,
    userProfile.lowerLevel
  );

  const axes = [
    { id: 'pull', label: '당기기', value: userProfile.pullLevel },
    { id: 'push', label: '밀기', value: userProfile.benchLevel },
    { id: 'lower', label: '하체', value: userProfile.lowerLevel },
  ] as const;

  return (
    <header
      data-testid="profile-sticky-level-header"
      className="sticky top-0 z-40 bg-slate-950 border-b border-slate-800/90 pt-[max(12px,env(safe-area-inset-top))]"
    >
      <div className="max-w-md mx-auto px-3.5 pb-2.5">
        <div
          data-testid="tri-aura-naegong-card"
          className="rounded-2xl border px-3 py-2.5 transition-all duration-300"
          style={{
            backgroundImage: triAura.backgroundImage,
            borderColor: triAura.borderColor,
            boxShadow: triAura.boxShadow,
          }}
        >
          {/* Top Row: Naegong Badge + Wuxia Rank Title + Deload Protection Mode Toggle */}
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onGoToLevelTab}
              aria-label="내공 측정 화면으로 이동"
              className="flex items-center gap-1.5 min-w-0 text-left active:opacity-80"
            >
              <span
                data-testid="profile-level-badge"
                className={`inline-flex shrink-0 items-center rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${rank.pillClass}`}
              >
                내공 {userProfile.totalLevel.toFixed(1)}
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
                  : 'border-slate-700/90 bg-slate-950/85 text-slate-400'
              }`}
            >
              <Shield className="h-3 w-3 shrink-0" />
              <span>디로드 보호</span>
              <span
                className={`inline-flex h-3.5 w-6 items-center rounded-full p-0.5 transition ${
                  userProfile.deloadProtectionMode
                    ? 'bg-sky-400 justify-end'
                    : 'bg-slate-700 justify-start'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-slate-950" />
              </span>
            </button>
          </div>

          {/* Middle Row: Next Naegong Temperature Gauge Bar */}
          <div className="mt-2 flex items-center gap-2">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-950/90 border border-slate-800/90">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.max(4, progress.percent)}%`,
                  background: totalTemp.barBackground,
                  boxShadow: totalTemp.glowShadow,
                }}
              />
            </div>
            <span className="shrink-0 text-[10px] font-bold tabular-nums text-slate-200">
              {progress.isMax
                ? 'MAX 내공 100 등선'
                : `내공 ${progress.nextInt} · ${progress.percent}%`}
            </span>
          </div>

          {/* 3-Axis Individual Naegong + B-Style Temperature Shift Mini Bars */}
          <div
            data-testid="tri-axis-mini-gauges"
            className="mt-2 grid grid-cols-3 gap-1.5"
          >
            {axes.map((axis) => {
              const axisStyle = getAxisTemperatureStyle(axis.value);
              return (
                <div
                  key={axis.id}
                  className="rounded-xl border border-slate-800/80 bg-slate-950/70 px-2 py-1.5"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] leading-none">
                    <span className="font-semibold text-slate-400">{axis.label}</span>
                    <span
                      className="font-extrabold tabular-nums"
                      style={{ color: axisStyle.textColor }}
                    >
                      {axis.value.toFixed(1)}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, axisStyle.percent)}%`,
                        background: axisStyle.barBackground,
                        boxShadow: axisStyle.glowShadow,
                      }}
                    />
                  </div>
                </div>
              );
            })}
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

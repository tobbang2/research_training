import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import { getWuxiaRankInfo } from '../constants/levelSystem';

interface LevelUpMiniToastProps {
  hasFloatingSubDock: boolean;
}

/**
 * 운동 중/완료 시 레벨업이 발생했을 때 상단 고정 바 대신
 * 하단에 2초간 표시 후 자동으로 사라지는 작고 깔끔한 미니 토스트
 */
export function LevelUpMiniToast({ hasFloatingSubDock }: LevelUpMiniToastProps) {
  const lastLevelGain = useWorkoutStore((s) => s.userProfile.lastLevelGain);
  const totalLevel = useWorkoutStore((s) => s.userProfile.totalLevel);

  const initialAtRef = useRef<string | null>(lastLevelGain?.at ?? null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!lastLevelGain || lastLevelGain.delta <= 0) return;
    // Ignore already-persisted old level gain on initial page mount
    if (lastLevelGain.at === initialAtRef.current) return;

    initialAtRef.current = lastLevelGain.at;
    setVisible(true);

    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [lastLevelGain]);

  if (!visible || !lastLevelGain) return null;

  const rank = getWuxiaRankInfo(totalLevel);

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="levelup-mini-toast"
      className={`pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4 ${
        hasFloatingSubDock
          ? 'bottom-[calc(64px+env(safe-area-inset-bottom,0px)+60px)]'
          : 'bottom-[calc(64px+env(safe-area-inset-bottom,0px)+12px)]'
      }`}
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/50 bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-50 shadow-xl shadow-black/70">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
        <span className="text-emerald-300">내공 상승!</span>
        <span className="tabular-nums text-emerald-300">
          +{lastLevelGain.delta.toFixed(2)} 내공
        </span>
        <span className="text-slate-300">·</span>
        <span className="tabular-nums">내공 {totalLevel.toFixed(1)}</span>
        <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${rank.badgeClass}`}>
          {rank.title}
        </span>
      </div>
    </div>
  );
}

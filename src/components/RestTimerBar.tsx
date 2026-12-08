import { useEffect, useRef, useState } from 'react';
import { Timer, SkipForward, Minus, Plus, Bell } from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import { EXERCISE_CATEGORY_RULES } from '../constants/hypertrophyRules';
import {
  formatSeconds,
  playRestCompleteBeep,
  triggerRestVibration,
} from '../utils/audioAlert';
import { ScienceInfoButton } from './ScienceInfoModal';

export function RestTimerBar() {
  const restTimer = useWorkoutStore((s) => s.restTimer);
  const soundEnabled = useWorkoutStore((s) => s.soundEnabled);
  const vibrationEnabled = useWorkoutStore((s) => s.vibrationEnabled);
  const adjustRestTimer = useWorkoutStore((s) => s.adjustRestTimer);
  const skipRestTimer = useWorkoutStore((s) => s.skipRestTimer);

  const [remaining, setRemaining] = useState(0);
  const [finishedBanner, setFinishedBanner] = useState(false);
  const alertedEndAtRef = useRef<number | null>(null);

  useEffect(() => {
    if (!restTimer.active || !restTimer.endAt) {
      setRemaining(0);
      return;
    }

    setFinishedBanner(false);

    const tick = () => {
      if (!restTimer.endAt) return;
      const diff = Math.ceil((restTimer.endAt - Date.now()) / 1000);
      if (diff <= 0) {
        setRemaining(0);
        if (alertedEndAtRef.current !== restTimer.endAt) {
          alertedEndAtRef.current = restTimer.endAt;
          if (soundEnabled) playRestCompleteBeep();
          if (vibrationEnabled) triggerRestVibration();
          setFinishedBanner(true);
          window.setTimeout(() => {
            skipRestTimer();
            setFinishedBanner(false);
          }, 2600);
        }
      } else {
        setRemaining(diff);
      }
    };

    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [restTimer.active, restTimer.endAt, soundEnabled, vibrationEnabled, skipRestTimer]);

  if (!restTimer.active && !finishedBanner) return null;

  const progress =
    restTimer.totalSeconds > 0
      ? Math.max(0, Math.min(100, (remaining / restTimer.totalSeconds) * 100))
      : 0;
  const catRule = EXERCISE_CATEGORY_RULES[restTimer.category];

  return (
    <div className="sticky top-0 z-40 safe-top bg-zinc-950/95 backdrop-blur-md border-b border-emerald-500/30 shadow-lg shadow-black/50">
      <div className="max-w-md mx-auto px-3.5 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 flex items-center gap-2">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                finishedBanner
                  ? 'bg-emerald-500 text-zinc-950 animate-pulse'
                  : 'bg-emerald-500/15 text-emerald-400'
              }`}
            >
              {finishedBanner ? <Bell className="h-5 w-5" /> : <Timer className="h-5 w-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-emerald-400">
                  {finishedBanner ? '휴식 완료! 다음 세트 시작' : `휴식 · ${catRule.shortLabelKo} (${catRule.restRangeLabel})`}
                </span>
                <ScienceInfoButton guideKey="restIntervals" compact />
              </div>
              <p className="truncate text-xs text-zinc-400">{restTimer.exerciseName}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`tabular-nums text-2xl font-bold tracking-tight ${
                finishedBanner
                  ? 'text-emerald-400'
                  : remaining <= 10
                  ? 'text-amber-400'
                  : 'text-zinc-50'
              }`}
            >
              {formatSeconds(remaining)}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              finishedBanner
                ? 'bg-emerald-400 w-full'
                : remaining <= 10
                ? 'bg-amber-400'
                : 'bg-emerald-500'
            }`}
            style={{ width: finishedBanner ? '100%' : `${progress}%` }}
          />
        </div>

        {/* One-handed Quick Controls */}
        <div className="mt-2 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => adjustRestTimer(-15)}
            className="flex h-10 items-center justify-center gap-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 active:scale-95 active:bg-zinc-800 transition"
          >
            <Minus className="h-3.5 w-3.5" />
            15초
          </button>
          <button
            type="button"
            onClick={() => adjustRestTimer(15)}
            className="flex h-10 items-center justify-center gap-1 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-semibold text-zinc-200 active:scale-95 active:bg-zinc-800 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            15초
          </button>
          <button
            type="button"
            onClick={() => {
              setFinishedBanner(false);
              skipRestTimer();
            }}
            className="flex h-10 items-center justify-center gap-1 rounded-xl bg-zinc-800 text-xs font-semibold text-zinc-100 active:scale-95 active:bg-zinc-700 transition"
          >
            <SkipForward className="h-3.5 w-3.5" />
            건너뛰기
          </button>
        </div>
      </div>
    </div>
  );
}

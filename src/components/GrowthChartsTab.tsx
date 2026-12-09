import { useMemo, useState } from 'react';
import { Award, BarChart3, Dumbbell, LineChart, TrendingUp } from 'lucide-react';
import {
  calculateSessionTonnage,
  useWorkoutStore,
} from '../store/useWorkoutStore';
import {
  calculateEpley1RM,
  getWuxiaRankInfo,
  round1,
} from '../constants/levelSystem';
import { toKg } from '../constants/equipmentSpecs';

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function GrowthChartsTab() {
  const sessions = useWorkoutStore((s) => s.sessions);
  const weeks = useWorkoutStore((s) => s.weeks);
  const userProfile = useWorkoutStore((s) => s.userProfile);

  const completedSessions = useMemo(
    () =>
      [...sessions]
        .filter((s) => s.status === 'completed')
        .sort(
          (a, b) =>
            new Date(a.completedAt || a.startedAt).getTime() -
            new Date(b.completedAt || b.startedAt).getTime()
        ),
    [sessions]
  );

  // Weekly tonnage bars (chronological)
  const weeklyTonnage = useMemo(() => {
    const sorted = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber).slice(-8);
    return sorted.map((w) => {
      const wSessions = completedSessions.filter((s) => s.weekId === w.id);
      const tonnage = wSessions.reduce(
        (acc, s) => acc + calculateSessionTonnage(s, userProfile.bodyWeightKg),
        0
      );
      return {
        weekId: w.id,
        label: `W${w.weekNumber}`,
        sessions: wSessions.length,
        tonnage,
      };
    });
  }, [weeks, completedSessions]);

  // Distinct exercises with logged e1RM series (excluding other-gym machines)
  const exerciseSeriesMap = useMemo(() => {
    const map = new Map<
      string,
      Array<{ dateLabel: string; e1rm: number; bestSetLabel: string }>
    >();

    for (const s of completedSessions) {
      const dateLabel = formatShortDate(s.completedAt || s.startedAt);
      for (const ex of s.exercises) {
        if (ex.isOtherGymMachine) continue;
        const done = ex.sets.filter((st) => st.completed && st.weight > 0 && st.reps > 0);
        if (done.length === 0) continue;
        const unit = ex.weightUnit ?? 'kg';
        let bestE1 = 0;
        let bestLabel = '';
        for (const st of done) {
          const wKg = toKg(st.weight, unit);
          const e1 = calculateEpley1RM(wKg, st.reps);
          if (e1 > bestE1) {
            bestE1 = e1;
            bestLabel = `${st.weight}${unit}×${st.reps}`;
          }
        }
        if (bestE1 <= 0) continue;
        const list = map.get(ex.exerciseName) ?? [];
        list.push({ dateLabel, e1rm: round1(bestE1), bestSetLabel: bestLabel });
        map.set(ex.exerciseName, list);
      }
    }

    return map;
  }, [completedSessions]);

  const exerciseNames = useMemo(
    () => Array.from(exerciseSeriesMap.keys()),
    [exerciseSeriesMap]
  );
  const [selectedExercise, setSelectedExercise] = useState<string>(exerciseNames[0] ?? '');
  const activeExerciseName = exerciseNames.includes(selectedExercise)
    ? selectedExercise
    : exerciseNames[0] ?? '';
  const activeSeries = activeExerciseName ? exerciseSeriesMap.get(activeExerciseName) ?? [] : [];

  // Level trajectory across completed sessions
  const levelPoints = useMemo(() => {
    return completedSessions
      .filter((s) => typeof s.levelAfterSession === 'number')
      .slice(-12)
      .map((s) => ({
        dateLabel: formatShortDate(s.completedAt || s.startedAt),
        level: round1(s.levelAfterSession ?? userProfile.totalLevel),
      }));
  }, [completedSessions, userProfile.totalLevel]);

  const totalTonnageAllTime = useMemo(
    () =>
      completedSessions.reduce(
        (acc, s) => acc + calculateSessionTonnage(s, userProfile.bodyWeightKg),
        0
      ),
    [completedSessions, userProfile.bodyWeightKg]
  );

  const rank = getWuxiaRankInfo(userProfile.totalLevel);
  const maxWeekTonnage = Math.max(1, ...weeklyTonnage.map((w) => w.tonnage));

  // Build SVG polyline for e1RM chart
  const e1rmChart = useMemo(() => {
    if (activeSeries.length === 0) return null;
    const width = 320;
    const height = 110;
    const padX = 16;
    const padY = 16;
    const vals = activeSeries.map((p) => p.e1rm);
    const minVal = Math.min(...vals);
    const maxVal = Math.max(...vals);
    const span = Math.max(5, maxVal - minVal);
    const points = activeSeries.map((p, idx) => {
      const x =
        activeSeries.length === 1
          ? width / 2
          : padX + (idx / (activeSeries.length - 1)) * (width - padX * 2);
      const y = height - padY - ((p.e1rm - minVal) / span) * (height - padY * 2);
      return { ...p, x, y };
    });
    const polyline = points.map((pt) => `${pt.x},${pt.y}`).join(' ');
    const pr = Math.max(...vals);
    const delta = activeSeries.length >= 2 ? round1(vals[vals.length - 1] - vals[0]) : 0;
    return { width, height, points, polyline, pr, delta };
  }, [activeSeries]);

  return (
    <div className="space-y-4 pb-6">
      <div>
        <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
          <LineChart className="h-5 w-5 text-emerald-400" />
          성장 그래프 & 3축 밸런스
        </h1>
        <p className="text-xs text-slate-400">
          주간 볼륨 로드(톤수) · 종목별 추정 1RM 추이 · 3대 기준축 밸런스
        </p>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-center">
          <div className="text-[10px] text-slate-400">누적 세션</div>
          <div className="mt-0.5 text-lg font-extrabold tabular-nums text-slate-50">
            {completedSessions.length}회
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-center">
          <div className="text-[10px] text-slate-400">누적 톤수</div>
          <div className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-400">
            {totalTonnageAllTime >= 1000
              ? `${(totalTonnageAllTime / 1000).toFixed(1)}t`
              : `${totalTonnageAllTime}kg`}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/80 p-3 text-center">
          <div className="text-[10px] text-slate-400">현재 내공</div>
          <div className={`mt-0.5 text-sm font-extrabold tabular-nums ${rank.textClass}`}>
            내공 {userProfile.totalLevel.toFixed(1)}
          </div>
        </div>
      </div>

      {/* 3-Axis Strength Balance Card */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Award className="h-4 w-4 text-emerald-400" />
            3대 기준축 내공 밸런스
          </h2>
          <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${rank.badgeClass}`}>
            {rank.title}
          </span>
        </div>

        <div className="space-y-2.5">
          {[
            { label: '① 상체 당기기 (30%)', level: userProfile.pullLevel, color: 'bg-sky-400' },
            { label: '② 상체 밀기 (35%)', level: userProfile.benchLevel, color: 'bg-emerald-400' },
            { label: '③ 하체 (35%)', level: userProfile.lowerLevel, color: 'bg-violet-400' },
          ].map((axis) => (
            <div key={axis.label}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-slate-300">{axis.label}</span>
                <span className="font-extrabold tabular-nums text-slate-100">
                  내공 {axis.level.toFixed(1)}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${axis.color}`}
                  style={{ width: `${Math.max(3, Math.min(100, axis.level))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Exercise e1RM Growth Chart */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            종목별 추정 1RM (e1RM) 성장
          </h2>
          {e1rmChart && (
            <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-extrabold tabular-nums text-emerald-300">
              PR {e1rmChart.pr}kg
              {e1rmChart.delta !== 0 &&
                ` (${e1rmChart.delta > 0 ? '+' : ''}${e1rmChart.delta}kg)`}
            </span>
          )}
        </div>

        {exerciseNames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/50 p-5 text-center text-xs text-slate-500">
            완료된 운동 기록이 쌓이면 종목별 추정 1RM 성장 곡선이 자동으로 그려집니다.
          </div>
        ) : (
          <>
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {exerciseNames.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSelectedExercise(name)}
                  className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold transition ${
                    activeExerciseName === name
                      ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                      : 'border-slate-800 bg-slate-950 text-slate-300'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>

            {e1rmChart && (
              <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3">
                <svg
                  viewBox={`0 0 ${e1rmChart.width} ${e1rmChart.height}`}
                  className="w-full h-32 overflow-visible"
                  role="img"
                  aria-label={`${activeExerciseName} 추정 1RM 그래프`}
                >
                  {e1rmChart.points.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={e1rmChart.polyline}
                    />
                  )}
                  {e1rmChart.points.map((pt, i) => (
                    <g key={i}>
                      <circle cx={pt.x} cy={pt.y} r="4" fill="#10B981" stroke="#090d16" strokeWidth="1.5" />
                      <text
                        x={pt.x}
                        y={pt.y - 8}
                        textAnchor="middle"
                        fill="#a7f3d0"
                        fontSize="9"
                        fontWeight="700"
                      >
                        {pt.e1rm}
                      </text>
                      <text
                        x={pt.x}
                        y={e1rmChart.height - 2}
                        textAnchor="middle"
                        fill="#64748b"
                        fontSize="8.5"
                      >
                        {pt.dateLabel}
                      </text>
                    </g>
                  ))}
                </svg>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeSeries.slice(-4).map((item, idx) => (
                    <span
                      key={idx}
                      className="rounded-lg bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] tabular-nums text-slate-300"
                    >
                      {item.dateLabel}: {item.bestSetLabel} (e1RM {item.e1rm}kg)
                    </span>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {/* Weekly Tonnage Bar Chart */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <BarChart3 className="h-4 w-4 text-sky-400" />
            주차별 총 볼륨 로드 (톤수, kg)
          </h2>
          <span className="text-[10px] text-slate-400">최근 {weeklyTonnage.length}주</span>
        </div>

        <div className="grid grid-cols-4 gap-2 items-end rounded-2xl border border-slate-800 bg-slate-950 p-3 min-h-[120px]">
          {weeklyTonnage.map((w) => {
            const pct = w.tonnage > 0 ? Math.max(12, Math.round((w.tonnage / maxWeekTonnage) * 100)) : 4;
            return (
              <div key={w.weekId} className="flex flex-col items-center gap-1">
                <span className="text-[9px] font-bold tabular-nums text-slate-300">
                  {w.tonnage > 0 ? `${w.tonnage.toLocaleString()}` : '0'}
                </span>
                <div className="h-16 w-full flex items-end justify-center">
                  <div
                    className={`w-7 rounded-t-lg transition-all ${
                      w.tonnage > 0 ? 'bg-sky-500/80' : 'bg-slate-800'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-bold text-slate-400">{w.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Session Level Progression */}
      {levelPoints.length > 0 && (
        <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-4 space-y-2.5">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-200">
            <Dumbbell className="h-4 w-4 text-emerald-400" />
            세션별 내공 누적 기록
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {levelPoints.map((pt, i) => (
              <span
                key={i}
                className="rounded-xl border border-slate-800 bg-slate-950 px-2.5 py-1 text-[11px] font-bold tabular-nums text-slate-200"
              >
                {pt.dateLabel}{' '}
                <span className="text-emerald-400">내공 {pt.level.toFixed(1)}</span>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

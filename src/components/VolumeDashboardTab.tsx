import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  Flame,
  History,
  Shield,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  useWorkoutStore,
  calculateWeeklyVolume,
} from '../store/useWorkoutStore';
import {
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  SESSION_VOLUME_CAP,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import {
  calculateFatigueReport,
  getEffectiveVolumeTarget,
  getEffectiveVolumeZone,
} from '../constants/boostFatigue';
import { formatWeightValue } from '../constants/equipmentSpecs';
import { ScienceInfoButton } from './ScienceInfoButton';
import { AutoregulationGateCard } from './AutoregulationGateCard';

function formatDateKr(iso: string): string {
  const d = new Date(iso);
  return `${d.getMonth() + 1}월 ${d.getDate()}일`;
}

function formatSets(val: number): string {
  return Number.isInteger(val) ? `${val}` : val.toFixed(1);
}

export function VolumeDashboardTab() {
  const weeks = useWorkoutStore((s) => s.weeks);
  const currentWeekId = useWorkoutStore((s) => s.currentWeekId);
  const selectedDashboardWeekId = useWorkoutStore((s) => s.selectedDashboardWeekId);
  const sessions = useWorkoutStore((s) => s.sessions);
  const boostMode = useWorkoutStore((s) => s.boostMode);
  const performanceDeclineWeeks = useWorkoutStore((s) => s.performanceDeclineWeeks);
  const deloadProtectionMode = useWorkoutStore((s) => s.userProfile.deloadProtectionMode);

  const startNewWeek = useWorkoutStore((s) => s.startNewWeek);
  const setSelectedDashboardWeekId = useWorkoutStore((s) => s.setSelectedDashboardWeekId);
  const deleteSession = useWorkoutStore((s) => s.deleteSession);
  const setDeloadProtectionMode = useWorkoutStore((s) => s.setDeloadProtectionMode);

  const [regionFilter, setRegionFilter] = useState<'all' | 'upper' | 'lower'>('all');
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [confirmNewWeek, setConfirmNewWeek] = useState(false);

  const activeWeekId =
    weeks.find((w) => w.id === selectedDashboardWeekId)?.id ?? currentWeekId;
  const selectedWeek = weeks.find((w) => w.id === activeWeekId) ?? weeks[0];

  const volumeMap = useMemo(
    () => calculateWeeklyVolume(sessions, activeWeekId),
    [sessions, activeWeekId]
  );

  const fatigueReport = useMemo(
    () =>
      calculateFatigueReport(
        sessions,
        weeks,
        activeWeekId,
        boostMode,
        performanceDeclineWeeks
      ),
    [sessions, weeks, activeWeekId, boostMode, performanceDeclineWeeks]
  );

  const weekSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.weekId === activeWeekId)
        .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
    [sessions, activeWeekId]
  );

  const stats = useMemo(() => {
    let totalDirectSets = 0;
    let mavCount = 0;
    let overMrvCount = 0;
    const sessionCapExceededMuscles: string[] = [];
    for (const m of MUSCLE_GROUP_ORDER) {
      totalDirectSets += volumeMap[m].direct;
      const zone = getEffectiveVolumeZone(m, volumeMap[m].total, boostMode);
      if (zone === 'mav') mavCount += 1;
      if (zone === 'above_mrv') overMrvCount += 1;
      if (volumeMap[m].maxSessionSets > SESSION_VOLUME_CAP.SOFT_CAP) {
        sessionCapExceededMuscles.push(MUSCLE_VOLUME_LANDMARKS[m].shortKo);
      }
    }
    return {
      completedSessions: weekSessions.filter((s) => s.status === 'completed').length,
      totalDirectSets,
      mavCount,
      overMrvCount,
      sessionCapExceededMuscles,
    };
  }, [volumeMap, weekSessions, boostMode]);

  const filteredMuscles = useMemo(
    () =>
      MUSCLE_GROUP_ORDER.filter((m) =>
        regionFilter === 'all' ? true : MUSCLE_VOLUME_LANDMARKS[m].region === regionFilter
      ),
    [regionFilter]
  );

  const fatigueColor = {
    fresh: { text: 'text-sky-300', bar: 'bg-sky-400', border: 'border-sky-500/30 bg-sky-950/15' },
    moderate: {
      text: 'text-emerald-300',
      bar: 'bg-emerald-500',
      border: 'border-emerald-500/30 bg-emerald-950/15',
    },
    high: {
      text: 'text-amber-300',
      bar: 'bg-amber-400',
      border: 'border-amber-500/35 bg-amber-950/15',
    },
    critical: {
      text: 'text-rose-300',
      bar: 'bg-rose-500',
      border: 'border-rose-500/40 bg-rose-950/20',
    },
  }[fatigueReport.level];

  const renderMuscleCard = (muscleId: MuscleGroupId) => {
    const landmark = MUSCLE_VOLUME_LANDMARKS[muscleId];
    const target = getEffectiveVolumeTarget(muscleId, boostMode);
    const vol = volumeMap[muscleId];
    const zone = getEffectiveVolumeZone(muscleId, vol.total, boostMode);
    const fatigue = fatigueReport.perMuscle[muscleId];

    const scaleMax = Math.max(target.mrv * 1.2, 12);
    const fillPct = Math.min(100, (vol.total / scaleMax) * 100);
    const mevPct = Math.min(100, (target.mev / scaleMax) * 100);
    const mrvPct = Math.min(100, (target.mrv / scaleMax) * 100);

    const zoneMeta = {
      below_mev: {
        badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        bar: 'bg-sky-400',
        label: 'MEV 미만',
      },
      mav: {
        badge: target.isBoosted
          ? 'bg-orange-500/15 text-orange-300 border-orange-500/35'
          : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        bar: target.isBoosted ? 'bg-orange-500' : 'bg-emerald-500',
        label: target.isBoosted ? '부스트 구간' : '최적 구간 MAV',
      },
      above_mrv: {
        badge: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
        bar: 'bg-rose-500',
        label: 'MRV 초과 주의',
      },
    }[zone];

    const sessionCapWarning = vol.maxSessionSets > SESSION_VOLUME_CAP.SOFT_CAP;

    return (
      <div
        key={muscleId}
        className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 p-3.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-sm font-bold text-zinc-100">{landmark.nameKo}</h3>
              <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${zoneMeta.badge}`}>
                {zoneMeta.label}
              </span>
              {target.isBoosted && (
                <span className="inline-flex items-center gap-0.5 rounded-md border border-orange-400/40 bg-orange-500/15 px-1.5 py-0.5 text-[9px] font-extrabold text-orange-300">
                  <Zap className="h-2.5 w-2.5" />
                  BOOST ~{target.mrv}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
              직접 {formatSets(vol.direct)} + 간접 {formatSets(vol.indirect)} · 주 {vol.sessionCount}회
              {fatigue.highIntensitySets > 0 && (
                <span className="ml-1.5 text-amber-300">
                  · 고강도(0–1 RIR) {formatSets(fatigue.highIntensitySets)}세트
                </span>
              )}
            </p>
          </div>

          <div className="text-right shrink-0">
            <span className="text-lg font-extrabold tabular-nums text-zinc-50">
              {formatSets(vol.total)}
            </span>
            <span className="ml-0.5 text-[11px] text-zinc-400">세트</span>
            <div className="text-[10px] font-bold tabular-nums text-slate-400">
              피로 {fatigue.fatigueScore}% · ×{fatigue.fatigueCostMultiplier.toFixed(1)}
            </div>
          </div>
        </div>

        {/* Gauge Bar with MEV & MRV Markers */}
        <div className="mt-3 relative">
          <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-950 border border-zinc-800/90">
            <div
              className={`h-full rounded-full transition-all duration-300 ${zoneMeta.bar}`}
              style={{ width: `${fillPct}%` }}
            />
          </div>
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-zinc-400/75"
            style={{ left: `${mevPct}%` }}
          />
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-400/80"
            style={{ left: `${mrvPct}%` }}
          />
        </div>

        <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-500 tabular-nums">
          <span>MEV {target.mev}</span>
          <span>
            목표 {target.mavMin}–{target.mavMax}
          </span>
          <span className="text-rose-400/80">
            {target.isBoosted ? `부스트 상한 ${target.mrv}` : `MRV ${target.mrv}`}
          </span>
        </div>

        {vol.total >= 30 && (
          <div className="mt-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
            Pelland et al. (2026): 주 30세트+ 구간에서 성장당 피로 비용이{' '}
            <span className="font-extrabold text-rose-300">3.1배 급등</span>합니다.
          </div>
        )}

        {sessionCapWarning && (
          <div className="mt-2 flex items-center justify-between gap-2 rounded-lg bg-amber-500/10 border border-amber-500/30 px-2.5 py-1.5 text-[11px] text-amber-300">
            <div className="flex items-center gap-1.5 min-w-0">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              <span>
                단일 세션 최대 {formatSets(vol.maxSessionSets)}세트 — 10–11세트 초과 시 빈도 분할 권장
              </span>
            </div>
            <ScienceInfoButton guideKey="sessionVolumeCap" compact className="shrink-0" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Week Switcher & Start New Week */}
      <div className="rounded-3xl border border-zinc-800/90 bg-zinc-900/70 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1">
              <h1 className="text-lg font-bold text-zinc-50 flex items-center gap-1.5">
                <Activity className="h-5 w-5 text-emerald-400" />
                부위별 볼륨 & 피로도
              </h1>
              <ScienceInfoButton guideKey="volumeLandmarks" />
            </div>
            <div className="mt-0.5 flex items-center gap-0.5 text-[11px] text-zinc-400">
              <span>0–4 RIR 분수 합산 · 0–1 RIR 고강도 피로 추적</span>
              <ScienceInfoButton guideKey="fractionalSets" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmNewWeek((v) => !v)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 px-3 text-xs font-bold text-emerald-300 active:scale-95 transition"
          >
            <CalendarPlus className="h-4 w-4" />
            새 주 시작
          </button>
        </div>

        {confirmNewWeek && (
          <div className="mt-3 rounded-2xl border border-emerald-500/35 bg-zinc-950 p-3">
            <p className="text-xs text-zinc-200">
              현재 주차를 마감하고 <span className="font-bold text-emerald-400">Week {weeks.length + 1}</span>을 시작할까요?
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  startNewWeek();
                  setConfirmNewWeek(false);
                }}
                className="flex-1 h-10 rounded-xl bg-emerald-500 text-xs font-bold text-zinc-950 active:scale-95"
              >
                새 주 시작하기
              </button>
              <button
                type="button"
                onClick={() => setConfirmNewWeek(false)}
                className="h-10 rounded-xl bg-zinc-800 px-4 text-xs font-semibold text-zinc-300"
              >
                취소
              </button>
            </div>
          </div>
        )}

        {/* Week Selector Pills */}
        <div className="mt-3 flex gap-1.5 overflow-x-auto pb-1">
          {weeks.map((week) => {
            const isSelected = week.id === activeWeekId;
            const isCurrent = week.id === currentWeekId;
            return (
              <button
                key={week.id}
                type="button"
                onClick={() => setSelectedDashboardWeekId(week.id)}
                className={`shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? 'bg-zinc-100 text-zinc-950'
                    : 'bg-zinc-950 text-zinc-400 border border-zinc-800'
                }`}
              >
                {week.label}
                {isCurrent ? ' (현재)' : ''}
              </button>
            );
          })}
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 p-2.5 text-center">
            <div className="text-[10px] text-zinc-400">완료 세션</div>
            <div className="mt-0.5 text-lg font-extrabold tabular-nums text-zinc-100">
              {stats.completedSessions}회
            </div>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 p-2.5 text-center">
            <div className="text-[10px] text-zinc-400">고강도(0–1 RIR)</div>
            <div className="mt-0.5 text-lg font-extrabold tabular-nums text-amber-400">
              {fatigueReport.totalHighIntensitySets}세트
            </div>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 p-2.5 text-center">
            <div className="text-[10px] text-zinc-400">MAV 도달</div>
            <div className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-400">
              {stats.mavCount}
              <span className="text-xs font-medium text-zinc-500">/{MUSCLE_GROUP_ORDER.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Live Systemic Fatigue Meter Card */}
      <section className={`rounded-3xl border p-4 space-y-2.5 ${fatigueColor.border}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Flame className={`h-4 w-4 ${fatigueColor.text}`} />
            <h2 className="text-sm font-bold text-slate-50">근피로 누적 게이지 (Fatigue Meter)</h2>
          </div>
          <span className={`text-sm font-extrabold tabular-nums ${fatigueColor.text}`}>
            {fatigueReport.overallScore}%
          </span>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${fatigueColor.bar}`}
            style={{ width: `${Math.max(4, fatigueReport.overallScore)}%` }}
          />
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-300">
          <span className="font-semibold">{fatigueReport.levelLabel}</span>
          <span className="tabular-nums text-slate-400">
            최대 피로 비용 ×{fatigueReport.maxCostMultiplier.toFixed(1)}
          </span>
        </div>

        {fatigueReport.recommendActiveDeload && (
          <div className="rounded-2xl border border-rose-500/35 bg-slate-950/85 p-3 space-y-2">
            <div className="text-xs font-bold text-rose-300">{fatigueReport.deloadHeadline}</div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {fatigueReport.deloadGuidance}
            </p>
            {!deloadProtectionMode && (
              <button
                type="button"
                onClick={() => setDeloadProtectionMode(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-sky-500/20 border border-sky-400/50 px-3 text-[11px] font-bold text-sky-200 active:scale-95"
              >
                <Shield className="h-3.5 w-3.5" />
                디로드 보호 모드 바로 켜기
              </button>
            )}
          </div>
        )}
      </section>

      {/* 5-Step Autoregulation Evaluation Gate */}
      <AutoregulationGateCard
        weekNumber={selectedWeek?.weekNumber ?? 1}
        overMrvCount={stats.overMrvCount}
        sessionCapExceededMuscles={stats.sessionCapExceededMuscles}
      />

      {/* Region Filter */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-900 p-1 border border-zinc-800">
        {(
          [
            { id: 'all', label: '전체 부위' },
            { id: 'upper', label: '상체 (7)' },
            { id: 'lower', label: '하체 (4)' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setRegionFilter(tab.id)}
            className={`h-9 rounded-xl text-xs font-bold transition ${
              regionFilter === tab.id
                ? 'bg-zinc-800 text-zinc-50 shadow-sm'
                : 'text-zinc-400'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Muscle Volume & Fatigue Gauges */}
      <div className="space-y-2.5">{filteredMuscles.map(renderMuscleCard)}</div>

      {/* Weekly Session History */}
      <div className="pt-2">
        <h2 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-zinc-200">
          <History className="h-4 w-4 text-emerald-400" />
          {selectedWeek?.label} 운동 기록 ({weekSessions.length})
        </h2>

        {weekSessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-500">
            이 주차에 기록된 세션이 없습니다.
          </div>
        ) : (
          <div className="space-y-2">
            {weekSessions.map((session) => {
              const isOpen = expandedSessionId === session.id;
              const doneSets = session.exercises.reduce(
                (acc, ex) => acc + ex.sets.filter((st) => st.completed).length,
                0
              );
              return (
                <div
                  key={session.id}
                  className="rounded-2xl border border-zinc-800/90 bg-zinc-900/60 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedSessionId(isOpen ? null : session.id)}
                    className="flex w-full items-center justify-between p-3.5 text-left active:bg-zinc-800/60"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-zinc-100">
                          {session.routineDayName}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                            session.status === 'completed'
                              ? 'bg-emerald-500/15 text-emerald-300'
                              : 'bg-amber-500/15 text-amber-300'
                          }`}
                        >
                          {session.status === 'completed' ? '완료' : '진행 중'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                        {formatDateKr(session.completedAt || session.startedAt)} · 완료 {doneSets}세트
                      </p>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 text-zinc-400" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-zinc-400" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="border-t border-zinc-800/80 bg-zinc-950/60 p-3.5 space-y-2.5">
                      {session.exercises.map((ex) => {
                        const completed = ex.sets.filter((s) => s.completed);
                        if (completed.length === 0) return null;
                        const unit = ex.weightUnit ?? 'kg';
                        return (
                          <div key={ex.exerciseId} className="text-xs">
                            <div className="font-semibold text-zinc-200">{ex.exerciseName}</div>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {completed.map((st, idx) => (
                                <span
                                  key={st.id}
                                  className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] tabular-nums text-zinc-300"
                                >
                                  #{idx + 1}{' '}
                                  {formatWeightValue(
                                    st.weight,
                                    unit,
                                    ex.isUnilateral,
                                    ex.unilateralMode
                                  )}
                                  ×{st.reps} (@{st.rir})
                                </span>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                      <div className="pt-2 border-t border-zinc-800/70 flex justify-end">
                        <button
                          type="button"
                          onClick={() => deleteSession(session.id)}
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold text-rose-400 hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          세션 삭제
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  ChevronDown,
  ChevronUp,
  History,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import {
  useWorkoutStore,
  calculateWeeklyVolume,
} from '../store/useWorkoutStore';
import {
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  SESSION_VOLUME_CAP,
  getVolumeZone,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import { ScienceInfoButton } from './ScienceInfoButton';
import { AutoregulationGateCard } from './AutoregulationGateCard';
import { getWeeklyVolumePrescription, getWuxiaRankInfo } from '../constants/levelSystem';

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
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const startNewWeek = useWorkoutStore((s) => s.startNewWeek);
  const setSelectedDashboardWeekId = useWorkoutStore((s) => s.setSelectedDashboardWeekId);
  const deleteSession = useWorkoutStore((s) => s.deleteSession);

  const prescription = getWeeklyVolumePrescription(userProfile.totalLevel);
  const rank = getWuxiaRankInfo(userProfile.totalLevel);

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
      const zone = getVolumeZone(m, volumeMap[m].total);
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
  }, [volumeMap, weekSessions]);

  const filteredMuscles = useMemo(
    () =>
      MUSCLE_GROUP_ORDER.filter((m) =>
        regionFilter === 'all' ? true : MUSCLE_VOLUME_LANDMARKS[m].region === regionFilter
      ),
    [regionFilter]
  );

  const renderMuscleCard = (muscleId: MuscleGroupId) => {
    const landmark = MUSCLE_VOLUME_LANDMARKS[muscleId];
    const vol = volumeMap[muscleId];
    const zone = getVolumeZone(muscleId, vol.total);

    // Scale progress bar to mrv * 1.25 so over-MRV overflow is clearly visible
    const scaleMax = Math.max(landmark.mrv * 1.25, 12);
    const fillPct = Math.min(100, (vol.total / scaleMax) * 100);
    const mevPct = Math.min(100, (landmark.mev / scaleMax) * 100);
    const mrvPct = Math.min(100, (landmark.mrv / scaleMax) * 100);

    const zoneMeta = {
      below_mev: {
        badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
        bar: 'bg-sky-400',
        label: 'MEV 미만',
      },
      mav: {
        badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        bar: 'bg-emerald-500',
        label: '최적 구간 MAV',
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
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-zinc-100">{landmark.nameKo}</h3>
              <span className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${zoneMeta.badge}`}>
                {zoneMeta.label}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
              직접 {formatSets(vol.direct)} + 간접 {formatSets(vol.indirect)} · 주 {vol.sessionCount}회
            </p>
          </div>

          <div className="text-right shrink-0">
            <span className="text-lg font-extrabold tabular-nums text-zinc-50">
              {formatSets(vol.total)}
            </span>
            <span className="ml-0.5 text-[11px] text-zinc-400">세트</span>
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
          {/* MEV vertical marker */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-zinc-400/75"
            style={{ left: `${mevPct}%` }}
          />
          {/* MRV vertical marker */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-rose-400/80"
            style={{ left: `${mrvPct}%` }}
          />
        </div>

        {/* Landmark Scale Labels */}
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-zinc-500 tabular-nums">
          <span>MEV {landmark.mev} ({landmark.rangesLabel.mev})</span>
          <span>MAV {landmark.rangesLabel.mav}</span>
          <span className="text-rose-400/80">MRV {landmark.mrv}</span>
        </div>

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
                <TrendingUp className="h-5 w-5 text-emerald-400" />
                주간 유효 세트 대시보드
              </h1>
              <span className="ml-1 inline-flex items-center gap-0.5 rounded-md bg-zinc-800/80 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300">
                MEV / MAV / MRV
              </span>
              <ScienceInfoButton guideKey="volumeLandmarks" />
            </div>
            <div className="mt-0.5 flex items-center gap-0.5 text-[11px] text-zinc-400">
              <span>0–4 RIR 하드 세트 · 주동근 1.0 · 협력근 0.5 분수 합산</span>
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
              현재 주차를 마감하고 <span className="font-bold text-emerald-400">Week {weeks.length + 1}</span>을 시작할까요? 지난주 기록은 히스토리에 보존됩니다.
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
            <div className="text-[10px] text-zinc-400">총 하드 세트</div>
            <div className="mt-0.5 text-lg font-extrabold tabular-nums text-emerald-400">
              {formatSets(stats.totalDirectSets)}
            </div>
          </div>
          <div className="rounded-2xl bg-zinc-950/80 border border-zinc-800/80 p-2.5 text-center">
            <div className="text-[10px] text-zinc-400">MAV 도달</div>
            <div className="mt-0.5 text-lg font-extrabold tabular-nums text-zinc-100">
              {stats.mavCount}
              <span className="text-xs font-medium text-zinc-500">/{MUSCLE_GROUP_ORDER.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Personalized Level-Based Weekly Volume Prescription Banner */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${rank.pillClass}`}>
              Lv.{userProfile.totalLevel.toFixed(1)}
            </span>
            <span className="text-xs font-bold text-slate-100">{rank.title} 맞춤 주간 볼륨</span>
          </div>
          <p className="mt-1 text-[11px] text-slate-400 leading-snug">{prescription.guidance}</p>
        </div>
        <div className="shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1.5 text-center">
          <div className="text-[9px] font-semibold text-emerald-300">부위별 목표</div>
          <div className="text-xs font-extrabold tabular-nums text-emerald-200">
            {prescription.rangeLabel}
          </div>
        </div>
      </div>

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

      {/* Muscle Volume Gauges */}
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
                        return (
                          <div key={ex.exerciseId} className="text-xs">
                            <div className="font-semibold text-zinc-200">{ex.exerciseName}</div>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              {completed.map((st, idx) => (
                                <span
                                  key={st.id}
                                  className="rounded-md bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[11px] tabular-nums text-zinc-300"
                                >
                                  #{idx + 1} {st.weight}kg×{st.reps} (@{st.rir})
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

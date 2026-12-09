import { useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  History,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import {
  calculateSessionFractionalSets,
  calculateSessionTonnage,
  inferSplitTag,
  useWorkoutStore,
  type WorkoutSession,
} from '../store/useWorkoutStore';
import { MUSCLE_VOLUME_LANDMARKS } from '../constants/hypertrophyRules';
import { calculateEpley1RM, round1 } from '../constants/levelSystem';
import {
  formatBodyweightBadgeLabel,
  formatWeightValue,
  getEffectiveBodyWeightKg,
  inferDefaultResistanceType,
  toKg,
} from '../constants/equipmentSpecs';
import type { RoutineSplitTag } from '../constants/programPresets';

const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];

type CalendarCategory = 'upper' | 'lower' | 'power' | 'hypertrophy';

const SPLIT_DOT_META: Record<
  CalendarCategory,
  { label: string; dotClass: string; badgeClass: string }
> = {
  upper: {
    label: '상체',
    dotClass: 'bg-sky-400',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
  },
  lower: {
    label: '하체',
    dotClass: 'bg-purple-400',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  },
  power: {
    label: '파워·스트렝스',
    dotClass: 'bg-orange-400',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/35',
  },
  hypertrophy: {
    label: '근비대',
    dotClass: 'bg-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  },
};

function mapSplitTagToCategory(tag: RoutineSplitTag): CalendarCategory {
  if (tag === 'lower' || tag === 'legs') return 'lower';
  if (tag === 'power' || tag === 'full') return 'power';
  if (tag === 'hypertrophy') return 'hypertrophy';
  return 'upper';
}

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isoToLocalDateKey(iso: string): string {
  return toLocalDateKey(new Date(iso));
}

function formatDateHeading(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const wd = WEEKDAYS_KO[dt.getDay()];
  return `${m}월 ${d}일 (${wd})`;
}

function formatSets(val: number): string {
  return Number.isInteger(val) ? `${val}` : val.toFixed(1);
}

function formatXpBadge(xp: number): string {
  if (xp <= 0) return '';
  const rounded = Math.round(xp * 100) / 100;
  return `+${Number(rounded.toFixed(2))}`;
}

export function HistoryTab() {
  const sessions = useWorkoutStore((s) => s.sessions);
  const bodyWeightKg = useWorkoutStore((s) => s.userProfile.bodyWeightKg);
  const deleteSession = useWorkoutStore((s) => s.deleteSession);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(today), [today]);

  const completedSessions = useMemo(
    () =>
      sessions
        .filter((s) => s.status === 'completed')
        .sort(
          (a, b) =>
            new Date(b.completedAt || b.startedAt).getTime() -
            new Date(a.completedAt || a.startedAt).getTime()
        ),
    [sessions]
  );

  const initialDateKey = useMemo(() => {
    if (completedSessions.length > 0) {
      return isoToLocalDateKey(completedSessions[0].completedAt || completedSessions[0].startedAt);
    }
    return todayKey;
  }, [completedSessions, todayKey]);

  const [viewYear, setViewYear] = useState(() => Number(initialDateKey.slice(0, 4)));
  const [viewMonth, setViewMonth] = useState(() => Number(initialDateKey.slice(5, 7)) - 1);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialDateKey);

  // Group completed sessions by YYYY-MM-DD
  const sessionsByDate = useMemo(() => {
    const map = new Map<string, WorkoutSession[]>();
    for (const s of completedSessions) {
      const key = isoToLocalDateKey(s.completedAt || s.startedAt);
      const list = map.get(key) ?? [];
      list.push(s);
      map.set(key, list);
    }
    return map;
  }, [completedSessions]);

  // Build calendar cells for viewYear / viewMonth
  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    const cells: Array<{ dateKey: string; dayNum: number } | null> = [];
    for (let i = 0; i < startWeekday; i++) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const mStr = String(viewMonth + 1).padStart(2, '0');
      const dStr = String(d).padStart(2, '0');
      cells.push({ dateKey: `${viewYear}-${mStr}-${dStr}`, dayNum: d });
    }
    return cells;
  }, [viewYear, viewMonth]);

  // Monthly aggregate metrics
  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
  const monthStats = useMemo(() => {
    let count = 0;
    let totalXp = 0;
    let totalTonnage = 0;
    for (const [key, list] of sessionsByDate.entries()) {
      if (!key.startsWith(monthPrefix)) continue;
      for (const s of list) {
        count += 1;
        totalXp += s.earnedLevelXp ?? 0;
        totalTonnage += calculateSessionTonnage(s, bodyWeightKg);
      }
    }
    return {
      count,
      totalXp: Math.round(totalXp * 100) / 100,
      totalTonnage,
    };
  }, [sessionsByDate, monthPrefix, bodyWeightKg]);

  const selectedDaySessions = sessionsByDate.get(selectedDateKey) ?? [];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedDateKey(todayKey);
  };

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
            <CalendarDays className="h-5 w-5 text-emerald-400" />
            수행 캘린더 & 기록
          </h1>
          <p className="text-xs text-slate-400">
            분할별 수행 점 · 일일 획득 내공 XP · 종목별 최고 세트 요약
          </p>
        </div>
        <button
          type="button"
          onClick={goToday}
          className="h-8 rounded-xl border border-slate-800 bg-slate-900 px-3 text-xs font-bold text-slate-300 active:bg-slate-800"
        >
          오늘
        </button>
      </div>

      {/* Monthly Workout Calendar Card */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-3.5">
        {/* Month Nav */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <button
            type="button"
            onClick={goPrevMonth}
            aria-label="이전 달"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-slate-300 active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-sm font-extrabold tabular-nums text-slate-100">
            {viewYear}년 {viewMonth + 1}월
          </div>
          <button
            type="button"
            onClick={goNextMonth}
            aria-label="다음 달"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-800 bg-slate-950 text-slate-300 active:scale-95"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* Monthly Mini KPIs */}
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          <div className="rounded-xl border border-slate-800/90 bg-slate-950 p-2 text-center">
            <div className="text-[10px] text-slate-400">이달 완료</div>
            <div className="text-sm font-extrabold tabular-nums text-slate-100">
              {monthStats.count}회
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-950 p-2 text-center">
            <div className="text-[10px] text-slate-400">획득 내공</div>
            <div className="text-sm font-extrabold tabular-nums text-emerald-400">
              +{monthStats.totalXp.toFixed(2)} 내공
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-950 p-2 text-center">
            <div className="text-[10px] text-slate-400">총 톤수</div>
            <div className="text-sm font-extrabold tabular-nums text-slate-100">
              {monthStats.totalTonnage.toLocaleString()}kg
            </div>
          </div>
        </div>

        {/* Split Dot Legend */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-2.5 text-[10px] font-semibold text-slate-400">
          {(['upper', 'lower', 'power', 'hypertrophy'] as CalendarCategory[]).map((cat) => (
            <span key={cat} className="inline-flex items-center gap-1">
              <span className={`h-2 w-2 rounded-full ${SPLIT_DOT_META[cat].dotClass}`} />
              {SPLIT_DOT_META[cat].label}
            </span>
          ))}
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 mb-1 text-center text-[10px] font-bold text-slate-500">
          {WEEKDAYS_KO.map((wd, idx) => (
            <div
              key={wd}
              className={idx === 0 ? 'text-rose-400/80' : idx === 6 ? 'text-sky-400/80' : ''}
            >
              {wd}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell) {
              return <div key={`empty_${idx}`} className="h-14" />;
            }

            const daySessions = sessionsByDate.get(cell.dateKey) ?? [];
            const hasWorkout = daySessions.length > 0;
            const isSelected = cell.dateKey === selectedDateKey;
            const isToday = cell.dateKey === todayKey;

            const categories = Array.from(
              new Set(
                daySessions.map((s) =>
                  mapSplitTagToCategory(
                    s.splitTag ?? inferSplitTag({ name: s.routineDayName })
                  )
                )
              )
            );
            const dayXp = daySessions.reduce((acc, s) => acc + (s.earnedLevelXp ?? 0), 0);
            const xpLabel = formatXpBadge(dayXp);

            return (
              <button
                key={cell.dateKey}
                type="button"
                onClick={() => setSelectedDateKey(cell.dateKey)}
                aria-label={`${cell.dateKey} 기록 보기`}
                aria-pressed={isSelected}
                className={`flex h-14 flex-col items-center justify-between rounded-xl border p-1 transition active:scale-95 ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-500/15 ring-1 ring-emerald-400/40'
                    : hasWorkout
                    ? 'border-slate-700/90 bg-slate-950/90'
                    : 'border-slate-800/50 bg-slate-950/40'
                }`}
              >
                <span
                  className={`text-[11px] font-bold tabular-nums leading-none ${
                    isSelected
                      ? 'text-emerald-300'
                      : isToday
                      ? 'text-amber-300 underline decoration-amber-400/70'
                      : hasWorkout
                      ? 'text-slate-100'
                      : 'text-slate-500'
                  }`}
                >
                  {cell.dayNum}
                </span>

                {/* Split Dots */}
                <div className="flex items-center justify-center gap-0.5 min-h-[6px]">
                  {categories.map((cat) => (
                    <span
                      key={cat}
                      className={`h-1.5 w-1.5 rounded-full ${SPLIT_DOT_META[cat].dotClass}`}
                    />
                  ))}
                </div>

                {/* Daily XP Badge */}
                <div className="min-h-[14px] flex items-center justify-center">
                  {xpLabel ? (
                    <span className="rounded bg-emerald-500/20 px-1 py-0.2 text-[8.5px] font-extrabold tabular-nums text-emerald-300 leading-tight">
                      {xpLabel}
                    </span>
                  ) : hasWorkout ? (
                    <span className="rounded bg-slate-800 px-1 text-[8.5px] font-bold text-slate-400 leading-tight">
                      완료
                    </span>
                  ) : null}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Date Detail Summary Card */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-100">
            <Flame className="h-4 w-4 text-emerald-400" />
            {formatDateHeading(selectedDateKey)} 수행 요약
          </h2>
          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
            {selectedDaySessions.length}세션
          </span>
        </div>

        {selectedDaySessions.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-500">
            선택한 날짜에 완료된 운동 기록이 없습니다. 달력에서 점이 표시된 날짜를 터치해 보세요.
          </div>
        ) : (
          selectedDaySessions.map((session) => {
            const cat = mapSplitTagToCategory(
              session.splitTag ?? inferSplitTag({ name: session.routineDayName })
            );
            const catMeta = SPLIT_DOT_META[cat];
            const tonnage = calculateSessionTonnage(session, bodyWeightKg);
            const fractionalSets = calculateSessionFractionalSets(session);
            const totalDoneSets = session.exercises.reduce(
              (acc, ex) => acc + ex.sets.filter((st) => st.completed).length,
              0
            );

            return (
              <article
                key={session.id}
                className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 space-y-3"
              >
                {/* Routine Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-base font-bold text-slate-50">
                        {session.routineDayName}
                      </h3>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${catMeta.badgeClass}`}
                      >
                        {catMeta.label}
                      </span>
                      {typeof session.earnedLevelXp === 'number' && session.earnedLevelXp > 0 && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums text-emerald-300">
                          <Sparkles className="h-2.5 w-2.5" />
                          +{session.earnedLevelXp.toFixed(2)} 내공
                        </span>
                      )}
                    </div>
                    {session.levelGainReasons && session.levelGainReasons.length > 0 && (
                      <p className="mt-0.5 text-[10px] text-emerald-300/80">
                        {session.levelGainReasons
                          .map((r) => r.replace(/Lv\.?/g, '내공').replace(/레벨/g, '내공'))
                          .join(' · ')}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteSession(session.id)}
                    aria-label="세션 기록 삭제"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {/* Tonnage + Completed Sets Strip */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2.5">
                    <div className="text-[10px] text-slate-400">총 톤수 (볼륨 로드)</div>
                    <div className="mt-0.5 text-base font-extrabold tabular-nums text-slate-100">
                      {tonnage.toLocaleString()} <span className="text-xs font-semibold text-slate-400">kg</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2.5">
                    <div className="text-[10px] text-slate-400">완료 세트 수</div>
                    <div className="mt-0.5 text-base font-extrabold tabular-nums text-emerald-400">
                      {totalDoneSets} <span className="text-xs font-semibold text-slate-400">세트</span>
                    </div>
                  </div>
                </div>

                {/* Fractional Sets Summary */}
                {fractionalSets.length > 0 && (
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 mb-1.5">
                      부위별 분수 세트 요약 (0–4 RIR)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {fractionalSets.map(({ muscleId, sets }) => (
                        <span
                          key={muscleId}
                          className="rounded-lg border border-slate-800 bg-slate-950 px-2 py-1 text-[11px] font-semibold tabular-nums text-slate-200"
                        >
                          {MUSCLE_VOLUME_LANDMARKS[muscleId].shortKo}{' '}
                          <span className="text-emerald-400">{formatSets(sets)}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Top Set Per Exercise */}
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-bold text-slate-400 mb-1.5">
                    <Trophy className="h-3.5 w-3.5 text-amber-400" />
                    수행 종목별 최고 세트 (Top Set)
                  </div>
                  <div className="space-y-1.5">
                    {session.exercises.map((ex) => {
                      const done = ex.sets.filter((st) => st.completed);
                      if (done.length === 0) return null;
                      const unit = ex.weightUnit ?? 'kg';
                      const isBodyweight =
                        (ex.resistanceType ?? inferDefaultResistanceType(ex.exerciseName)) ===
                        'bodyweight';
                      const effectiveBw = getEffectiveBodyWeightKg(bodyWeightKg);
                      const best = done.reduce((top, cur) => {
                        const topLoad = (isBodyweight ? effectiveBw : 0) + toKg(top.weight, unit);
                        const curLoad = (isBodyweight ? effectiveBw : 0) + toKg(cur.weight, unit);
                        const topScore = calculateEpley1RM(topLoad, top.reps);
                        const curScore = calculateEpley1RM(curLoad, cur.reps);
                        if (curScore > topScore) return cur;
                        if (curScore === topScore && cur.reps > top.reps) return cur;
                        return top;
                      }, done[0]);
                      const bestLoad = (isBodyweight ? effectiveBw : 0) + toKg(best.weight, unit);
                      const est1rm = round1(calculateEpley1RM(bestLoad, best.reps));

                      return (
                        <div
                          key={ex.exerciseId}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-950/90 px-3 py-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-bold text-slate-100">
                                {ex.exerciseName}
                              </span>
                              {ex.machineBrand && (
                                <span className="shrink-0 rounded bg-slate-800 px-1 py-0.5 text-[9px] font-bold text-emerald-300">
                                  {ex.machineBrand}
                                </span>
                              )}
                              {ex.isOtherGymMachine && (
                                <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-amber-500/15 px-1 py-0.5 text-[9px] font-bold text-amber-300">
                                  <Building2 className="h-2.5 w-2.5" />
                                  타 센터
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-500 tabular-nums">
                              완료 {done.length}세트{est1rm > 0 ? ` · e1RM ${est1rm}kg` : ''}
                            </div>
                          </div>
                          <div className="shrink-0 rounded-lg bg-slate-900 border border-slate-800 px-2 py-1 text-xs font-extrabold tabular-nums text-emerald-300">
                            {isBodyweight
                              ? formatBodyweightBadgeLabel(bodyWeightKg, best.weight, unit)
                              : formatWeightValue(
                                  best.weight,
                                  unit,
                                  ex.isUnilateral,
                                  ex.unilateralMode
                                )}{' '}
                            × {best.reps}
                            <span className="ml-1 text-[10px] font-normal text-slate-400">
                              @{best.rir}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Recent Completed Sessions Quick List */}
      {completedSessions.length > 0 && (
        <section className="pt-1 space-y-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <History className="h-3.5 w-3.5 text-emerald-400" />
            최근 완료 세션 ({completedSessions.length})
          </h2>
          <div className="space-y-1.5">
            {completedSessions.slice(0, 10).map((s) => {
              const key = isoToLocalDateKey(s.completedAt || s.startedAt);
              const cat = mapSplitTagToCategory(
                s.splitTag ?? inferSplitTag({ name: s.routineDayName })
              );
              const tonnage = calculateSessionTonnage(s, bodyWeightKg);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setViewYear(Number(key.slice(0, 4)));
                    setViewMonth(Number(key.slice(5, 7)) - 1);
                    setSelectedDateKey(key);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 text-left transition ${
                    selectedDateKey === key
                      ? 'border-emerald-500/45 bg-emerald-950/20'
                      : 'border-slate-800 bg-slate-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${SPLIT_DOT_META[cat].dotClass}`} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-100">
                        {s.routineDayName}
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        {formatDateHeading(key)} · {tonnage.toLocaleString()}kg
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {typeof s.earnedLevelXp === 'number' && s.earnedLevelXp > 0 && (
                      <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-300">
                        +{s.earnedLevelXp.toFixed(2)} 내공
                      </span>
                    )}
                    <Dumbbell className="h-3.5 w-3.5 text-slate-500" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

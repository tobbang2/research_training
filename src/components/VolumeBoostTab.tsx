import { useMemo } from 'react';
import {
  AlertTriangle,
  Flame,
  Shield,
  Sparkles,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  calculateWeeklyVolume,
  useWorkoutStore,
} from '../store/useWorkoutStore';
import {
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  SESSION_VOLUME_CAP,
} from '../constants/hypertrophyRules';
import {
  BOOST_BODY_GROUPS,
  calculateFatigueReport,
  getEffectiveVolumeZone,
} from '../constants/boostFatigue';
import { getWeeklyVolumePrescription, getWuxiaRankInfo } from '../constants/levelSystem';
import { ScienceInfoButton } from './ScienceInfoButton';
import { AutoregulationGateCard } from './AutoregulationGateCard';

const BOOST_CEILING_OPTIONS = [24, 26, 28, 30, 32] as const;

export function VolumeBoostTab() {
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const boostMode = useWorkoutStore((s) => s.boostMode);
  const sessions = useWorkoutStore((s) => s.sessions);
  const weeks = useWorkoutStore((s) => s.weeks);
  const currentWeekId = useWorkoutStore((s) => s.currentWeekId);
  const performanceDeclineWeeks = useWorkoutStore((s) => s.performanceDeclineWeeks);

  const toggleGlobalBoostMode = useWorkoutStore((s) => s.toggleGlobalBoostMode);
  const toggleBoostBodyGroup = useWorkoutStore((s) => s.toggleBoostBodyGroup);
  const setBoostTargetMaxSets = useWorkoutStore((s) => s.setBoostTargetMaxSets);
  const setPerformanceDeclineWeeks = useWorkoutStore((s) => s.setPerformanceDeclineWeeks);
  const setDeloadProtectionMode = useWorkoutStore((s) => s.setDeloadProtectionMode);

  const prescription = getWeeklyVolumePrescription(userProfile.totalLevel);
  const rank = getWuxiaRankInfo(userProfile.totalLevel);
  const currentWeek = weeks.find((w) => w.id === currentWeekId) ?? weeks[0];

  const volumeMap = useMemo(
    () => calculateWeeklyVolume(sessions, currentWeekId),
    [sessions, currentWeekId]
  );

  const fatigueReport = useMemo(
    () =>
      calculateFatigueReport(
        sessions,
        weeks,
        currentWeekId,
        boostMode,
        performanceDeclineWeeks
      ),
    [sessions, weeks, currentWeekId, boostMode, performanceDeclineWeeks]
  );

  const { overMrvCount, sessionCapExceededMuscles } = useMemo(() => {
    let over = 0;
    const capMuscles: string[] = [];
    for (const m of MUSCLE_GROUP_ORDER) {
      if (getEffectiveVolumeZone(m, volumeMap[m].total, boostMode) === 'above_mrv') {
        over += 1;
      }
      if (volumeMap[m].maxSessionSets > SESSION_VOLUME_CAP.SOFT_CAP) {
        capMuscles.push(MUSCLE_VOLUME_LANDMARKS[m].shortKo);
      }
    }
    return { overMrvCount: over, sessionCapExceededMuscles: capMuscles };
  }, [volumeMap, boostMode]);

  const anyBoostActive =
    boostMode.globalEnabled || Object.values(boostMode.groups).some(Boolean);

  const meterTone = {
    fresh: {
      border: 'border-sky-500/30 bg-sky-950/15',
      bar: 'bg-sky-400',
      text: 'text-sky-300',
    },
    moderate: {
      border: 'border-emerald-500/30 bg-emerald-950/15',
      bar: 'bg-emerald-500',
      text: 'text-emerald-300',
    },
    high: {
      border: 'border-amber-500/35 bg-amber-950/15',
      bar: 'bg-amber-400',
      text: 'text-amber-300',
    },
    critical: {
      border: 'border-rose-500/45 bg-rose-950/20',
      bar: 'bg-rose-500',
      text: 'text-rose-300',
    },
  }[fatigueReport.level];

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div>
        <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
          <Zap className="h-5 w-5 text-orange-400" />
          개인화 볼륨 & 부스트(Over-Volume)
        </h1>
        <p className="text-xs text-slate-400">
          Deep Research 표준(주 10–20세트 · 세션 11세트 상한) 기반 + 고볼륨 부스트 모드
        </p>
      </div>

      {/* Personalized Baseline Card */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-emerald-400" />
            <span className="text-xs font-bold text-slate-100">
              {rank.title} 기본 주간 볼륨 처방
            </span>
          </div>
          <div className="flex items-center gap-1">
            <ScienceInfoButton guideKey="volumeLandmarks" label="MEV·MRV" compact />
            <ScienceInfoButton guideKey="sessionVolumeCap" label="11세트 상한" compact />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3">
            <div className="text-[10px] text-slate-400">기본 주간 목표</div>
            <div className="mt-0.5 text-base font-extrabold tabular-nums text-emerald-400">
              {prescription.rangeLabel}
            </div>
            <div className="text-[10px] text-slate-500">표준 Deep Research 10–20세트</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-950 p-3">
            <div className="text-[10px] text-slate-400">단일 세션 상한</div>
            <div className="mt-0.5 text-base font-extrabold tabular-nums text-slate-100">
              최대 {SESSION_VOLUME_CAP.HARD_CAP}세트
            </div>
            <div className="text-[10px] text-slate-500">초과 정크 볼륨 XP 미반영</div>
          </div>
        </div>
      </section>

      {/* Boost Mode (Over-Volume) Controller */}
      <section
        data-testid="boost-mode-panel"
        className={`rounded-3xl border p-4 space-y-3.5 transition ${
          anyBoostActive
            ? 'border-orange-500/60 bg-gradient-to-br from-orange-950/30 via-slate-900/90 to-rose-950/25 shadow-sm shadow-orange-500/15'
            : 'border-slate-800 bg-slate-900/75'
        }`}
      >
        {/* Global Toggle */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <Zap
                className={`h-4 w-4 shrink-0 ${
                  anyBoostActive ? 'text-orange-400' : 'text-slate-400'
                }`}
              />
              <h2
                className={`text-sm font-bold transition ${
                  anyBoostActive ? 'text-orange-200' : 'text-slate-50'
                }`}
              >
                부스트 모드 (Over-Volume)
              </h2>
            </div>
            <p className="mt-1 text-[11px] text-slate-400 leading-relaxed">
              권장량 이상의 고볼륨 특화 블록을 원할 때 주간 목표 상한선을{' '}
              <span className="font-semibold text-orange-300">24~30+ 세트</span>로 확장합니다.
            </p>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={boostMode.globalEnabled}
            aria-label="전체 부위 부스트 모드 토글"
            onClick={toggleGlobalBoostMode}
            className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${
              boostMode.globalEnabled
                ? 'bg-gradient-to-r from-orange-500 to-rose-500 shadow-sm shadow-orange-500/40'
                : 'bg-slate-700'
            }`}
          >
            <div
              className={`h-5 w-5 rounded-full bg-white transition-transform ${
                boostMode.globalEnabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Per Body-Part Individual Toggles (가슴 · 등 · 어깨 · 팔 · 하체) */}
        <div>
          <div className="text-[11px] font-bold text-slate-300 mb-2">
            부위별 개별 부스트 적용 (가슴 · 등 · 어깨 · 팔 · 하체)
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {BOOST_BODY_GROUPS.map((g) => {
              const active = boostMode.globalEnabled || boostMode.groups[g.id];
              return (
                <button
                  key={g.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleBoostBodyGroup(g.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2 px-1 transition active:scale-95 ${
                    active
                      ? 'border-orange-400/70 bg-orange-500/20 text-orange-200'
                      : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className="text-xs font-extrabold">{g.labelKo}</span>
                  <span className="mt-0.5 text-[9px] font-bold">
                    {active ? 'BOOST' : '표준'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Boost Ceiling Selector (24 ~ 32+) */}
        {anyBoostActive && (
          <div className="rounded-2xl border border-orange-500/25 bg-slate-950/80 p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-orange-200">부스트 주간 목표 상한선</span>
              <span className="font-extrabold tabular-nums text-orange-300">
                {boostMode.targetMaxSets >= 30
                  ? `${boostMode.targetMaxSets}+ 세트 (초고볼륨)`
                  : `${boostMode.targetMaxSets} 세트`}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {BOOST_CEILING_OPTIONS.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setBoostTargetMaxSets(val)}
                  className={`h-8 rounded-lg text-xs font-extrabold tabular-nums transition ${
                    boostMode.targetMaxSets === val
                      ? 'bg-orange-500 text-slate-950'
                      : 'bg-slate-900 border border-slate-800 text-slate-300'
                  }`}
                >
                  {val === 32 ? '32+' : val}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-amber-200/85 leading-relaxed">
              <span className="font-bold text-amber-300">Pelland et al. (2026) 주의:</span> 주
              30세트 이상 구간에서는 근비대 1단위당 피로 비용이{' '}
              <span className="font-extrabold text-rose-300">3.1배 급등</span>하므로 특화 부위 외
              나머지는 유지 볼륨(MV)으로 낮추세요.
            </p>
          </div>
        )}
      </section>

      {/* Fatigue Meter (Pelland 2026 & Coleman 2024) */}
      <section
        data-testid="fatigue-meter-card"
        className={`rounded-3xl border p-4 space-y-3 ${meterTone.border}`}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-50">
              <Flame className={`h-4 w-4 ${meterTone.text}`} />
              근피로 누적 게이지 (Fatigue Meter)
            </h2>
            <p className="text-[11px] text-slate-400">
              고강도(0–1 RIR) 세트 누적 & Pelland(2026)·Coleman(2024) 근거 반영
            </p>
          </div>
          <span className={`text-xl font-extrabold tabular-nums ${meterTone.text}`}>
            {fatigueReport.overallScore}%
          </span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-950 border border-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-300 ${meterTone.bar}`}
            style={{ width: `${Math.max(4, fatigueReport.overallScore)}%` }}
          />
        </div>

        <div className="grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400">고강도 (0–1 RIR)</div>
            <div className="text-sm font-extrabold tabular-nums text-amber-300">
              {fatigueReport.totalHighIntensitySets}세트
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400">최대 부위 볼륨</div>
            <div className="text-sm font-extrabold tabular-nums text-slate-100">
              {fatigueReport.maxMuscleSets}세트
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2">
            <div className="text-[10px] text-slate-400">피로 비용 배율</div>
            <div className="text-sm font-extrabold tabular-nums text-rose-300">
              ×{fatigueReport.maxCostMultiplier.toFixed(1)}
            </div>
          </div>
        </div>

        {/* 2-Week Performance Decline Self-Check for Coleman et al. (2024) Active Deload Trigger */}
        <div className="rounded-2xl border border-slate-800 bg-slate-950/85 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-200">
              최근 주간 퍼포먼스·회복 신호 체크
            </span>
            {fatigueReport.autoDetectedDeclineWeeks > 0 && (
              <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-bold text-amber-300">
                자동 감지 {fatigueReport.autoDetectedDeclineWeeks}주
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { weeks: 0, label: '정상 상승' },
                { weeks: 1, label: '1주 저하' },
                { weeks: 2, label: '2주 연속 저하' },
              ] as const
            ).map((opt) => {
              const active = performanceDeclineWeeks === opt.weeks;
              return (
                <button
                  key={opt.weeks}
                  type="button"
                  onClick={() => setPerformanceDeclineWeeks(opt.weeks)}
                  className={`h-8 rounded-xl border text-[11px] font-bold transition ${
                    active
                      ? opt.weeks >= 2
                        ? 'border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                      : 'border-slate-800 bg-slate-900 text-slate-400'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Deload Proposal Box */}
        {fatigueReport.recommendActiveDeload ? (
          <div
            data-testid="active-deload-proposal"
            className="rounded-2xl border border-rose-500/45 bg-slate-950 p-3.5 space-y-2"
          >
            <div className="flex items-start gap-2 text-xs font-extrabold text-rose-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{fatigueReport.deloadHeadline}</span>
            </div>
            <p className="text-[11px] text-slate-200 leading-relaxed">
              {fatigueReport.deloadGuidance}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10px] font-bold">
              <span className="rounded-md bg-rose-500/15 border border-rose-500/30 px-2 py-0.5 text-rose-200">
                세트 40–50% 축소
              </span>
              <span className="rounded-md bg-sky-500/15 border border-sky-500/30 px-2 py-0.5 text-sky-200">
                사용 중량 유지
              </span>
              <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-emerald-200">
                3–4 RIR 수행
              </span>
            </div>
            {!userProfile.deloadProtectionMode && (
              <button
                type="button"
                onClick={() => setDeloadProtectionMode(true)}
                className="mt-1 inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-500 px-3 text-xs font-bold text-slate-950 active:scale-95"
              >
                <Shield className="h-3.5 w-3.5" />
                디로드 보호 모드 켜기 (내공 하락 방지)
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>
              현재 회복 상태가 양호합니다. 2주 연속 퍼포먼스 저하 시 1주 활성 디로드가 자동 제안됩니다.
            </span>
          </div>
        )}
      </section>

      {/* 5-Step Autoregulation Evaluation Gate */}
      <AutoregulationGateCard
        weekNumber={currentWeek?.weekNumber ?? 1}
        overMrvCount={overMrvCount}
        sessionCapExceededMuscles={sessionCapExceededMuscles}
      />
    </div>
  );
}

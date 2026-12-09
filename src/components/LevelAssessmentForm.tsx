import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Info,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import {
  LOWER_BENCHMARK_META,
  PULL_BENCHMARK_META,
  PUSH_BENCHMARK_META,
  WUXIA_TIER_OVERVIEW,
  calculateAssessmentLevels,
  getWeeklyVolumePrescription,
  getWuxiaRankInfo,
  type LowerBodyBenchmarkType,
  type PullBenchmarkType,
  type PushBenchmarkType,
} from '../constants/levelSystem';

interface LevelAssessmentFormProps {
  onSaved?: () => void;
  submitLabel?: string;
}

export function LevelAssessmentForm({
  onSaved,
  submitLabel = '등급 확정 & 주간 볼륨 적용',
}: LevelAssessmentFormProps) {
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const saveOnboardingAssessment = useWorkoutStore((s) => s.saveOnboardingAssessment);

  const [bodyWeightKg, setBodyWeightKg] = useState(userProfile.bodyWeightKg);
  const [pullExercise, setPullExercise] = useState<PullBenchmarkType>(
    userProfile.pullExercise ?? 'pullup'
  );
  const [pullupMaxReps, setPullupMaxReps] = useState(userProfile.pullupMaxReps);
  const [pullAddedWeightKg, setPullAddedWeightKg] = useState(
    userProfile.pullAddedWeightKg ?? 0
  );
  const [latPulldownWeightKg, setLatPulldownWeightKg] = useState(
    userProfile.latPulldownWeightKg ?? 55
  );
  const [latPulldownReps, setLatPulldownReps] = useState(
    userProfile.latPulldownReps ?? 10
  );

  const [pushExercise, setPushExercise] = useState<PushBenchmarkType>(
    userProfile.pushExercise ?? 'barbell_bench'
  );
  const [benchWeightKg, setBenchWeightKg] = useState(userProfile.benchWeightKg);
  const [benchReps, setBenchReps] = useState(userProfile.benchReps);

  const [lowerExercise, setLowerExercise] = useState<LowerBodyBenchmarkType>(
    userProfile.lowerExercise ?? 'squat'
  );
  const [lowerWeightKg, setLowerWeightKg] = useState(userProfile.lowerWeightKg);
  const [lowerReps, setLowerReps] = useState(userProfile.lowerReps);

  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setBodyWeightKg(userProfile.bodyWeightKg);
    setPullExercise(userProfile.pullExercise ?? 'pullup');
    setPullupMaxReps(userProfile.pullupMaxReps);
    setPullAddedWeightKg(userProfile.pullAddedWeightKg ?? 0);
    setLatPulldownWeightKg(userProfile.latPulldownWeightKg ?? 55);
    setLatPulldownReps(userProfile.latPulldownReps ?? 10);
    setPushExercise(userProfile.pushExercise ?? 'barbell_bench');
    setBenchWeightKg(userProfile.benchWeightKg);
    setBenchReps(userProfile.benchReps);
    setLowerExercise(userProfile.lowerExercise ?? 'squat');
    setLowerWeightKg(userProfile.lowerWeightKg);
    setLowerReps(userProfile.lowerReps);
  }, [userProfile]);

  const preview = useMemo(
    () =>
      calculateAssessmentLevels({
        bodyWeightKg: bodyWeightKg || 75,
        pullExercise,
        pullupMaxReps: Math.max(0, pullupMaxReps || 0),
        pullAddedWeightKg: Math.max(0, pullAddedWeightKg || 0),
        latPulldownWeightKg: Math.max(0, latPulldownWeightKg || 0),
        latPulldownReps: Math.max(0, latPulldownReps || 0),
        pushExercise,
        benchWeightKg: Math.max(0, benchWeightKg || 0),
        benchReps: Math.max(0, benchReps || 0),
        lowerExercise,
        lowerWeightKg: Math.max(0, lowerWeightKg || 0),
        lowerReps: Math.max(0, lowerReps || 0),
      }),
    [
      bodyWeightKg,
      pullExercise,
      pullupMaxReps,
      pullAddedWeightKg,
      latPulldownWeightKg,
      latPulldownReps,
      pushExercise,
      benchWeightKg,
      benchReps,
      lowerExercise,
      lowerWeightKg,
      lowerReps,
    ]
  );

  const previewRank = getWuxiaRankInfo(preview.totalLevel);
  const previewPrescription = getWeeklyVolumePrescription(preview.totalLevel);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveOnboardingAssessment({
      bodyWeightKg: Math.max(30, bodyWeightKg || 75),
      pullExercise,
      pullupMaxReps: Math.max(0, pullupMaxReps || 0),
      pullAddedWeightKg: Math.max(0, pullAddedWeightKg || 0),
      latPulldownWeightKg: Math.max(0, latPulldownWeightKg || 0),
      latPulldownReps: Math.max(0, latPulldownReps || 0),
      pushExercise,
      benchWeightKg: Math.max(0, benchWeightKg || 0),
      benchReps: Math.max(0, benchReps || 0),
      lowerExercise,
      lowerWeightKg: Math.max(0, lowerWeightKg || 0),
      lowerReps: Math.max(0, lowerReps || 0),
    });
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
    onSaved?.();
  };

  return (
    <div className="space-y-3.5">
      {/* Live Calculated Wuxia Rank Preview Card */}
      <div className="rounded-3xl border border-slate-800 bg-slate-900 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              실시간 산출 등급 ({previewRank.tierLabel})
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span
                data-testid="assessment-preview-level"
                className={`inline-flex items-center rounded-lg px-2.5 py-1 text-sm font-extrabold tabular-nums ${previewRank.pillClass}`}
              >
                내공 {preview.totalLevel.toFixed(1)}
              </span>
              <span
                data-testid="assessment-preview-rank"
                className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold ${previewRank.badgeClass}`}
              >
                {previewRank.title}
              </span>
            </div>
          </div>
          <Award className="h-8 w-8 shrink-0" style={{ color: previewRank.colorHex }} />
        </div>

        {/* 3-Axis Breakdown */}
        <div className="mt-3 grid grid-cols-3 gap-1.5">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-center">
            <div className="text-[10px] text-slate-400">당기기 (30%)</div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-100">
              내공 {preview.pullLevel.toFixed(1)}
            </div>
            <div className="text-[9px] tabular-nums text-slate-500">
              {pullExercise === 'pullup'
                ? `유효 ${preview.pullEffectiveReps}회`
                : `BW×${preview.pullRatio}`}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-center">
            <div className="text-[10px] text-slate-400">밀기 (35%)</div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-100">
              내공 {preview.benchLevel.toFixed(1)}
            </div>
            <div className="text-[9px] tabular-nums text-slate-500">
              등가 BW×{preview.benchRatio}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-center">
            <div className="text-[10px] text-slate-400">하체 (35%)</div>
            <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-100">
              내공 {preview.lowerLevel.toFixed(1)}
            </div>
            <div className="text-[9px] tabular-nums text-slate-500">
              스쿼트환산 ×{preview.lowerSquatEqRatio}
            </div>
          </div>
        </div>

        {/* Auto-prescribed Weekly Volume */}
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-950/20 px-3 py-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <TrendingUp className="h-3.5 w-3.5 shrink-0" />
            부위별 주간 유효 세트 자동 처방
          </div>
          <span className="rounded-lg bg-emerald-500/20 px-2 py-0.5 text-xs font-extrabold tabular-nums text-emerald-200">
            {previewPrescription.rangeLabel}
          </span>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed">
          {previewPrescription.guidance}
        </p>
      </div>

      {/* Assessment Form */}
      <form onSubmit={handleSubmit} className="space-y-3">
        {/* Body Weight */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 flex items-center justify-between gap-3">
          <div>
            <label htmlFor="lvl-bw" className="block text-xs font-bold text-slate-100">
              체중 (BW, kg)
            </label>
            <p className="text-[10px] text-slate-400">
              체중 보정 계수 k=(BW/75)^0.35 및 체중 대비 1RM 환산 기준
            </p>
          </div>
          <input
            id="lvl-bw"
            type="number"
            inputMode="decimal"
            min={30}
            max={200}
            step="0.5"
            value={bodyWeightKg || ''}
            onChange={(e) => setBodyWeightKg(parseFloat(e.target.value) || 0)}
            className="h-10 w-24 shrink-0 rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        {/* ① 상체 당기기 (가중치 30%) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-100">
              ① 상체 당기기 (가중치 30%)
            </span>
            <span className="text-[10px] font-semibold tabular-nums text-slate-400">
              {pullExercise === 'pullup'
                ? `유효 ${preview.pullEffectiveReps}회`
                : `e1RM ${preview.pullE1rm}kg`}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {(['pullup', 'lat_pulldown'] as PullBenchmarkType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setPullExercise(type)}
                className={`h-9 rounded-xl border px-2 text-xs font-bold transition ${
                  pullExercise === type
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                {PULL_BENCHMARK_META[type].label}
              </button>
            ))}
          </div>

          {pullExercise === 'pullup' ? (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="lvl-pull-reps" className="block text-[10px] text-slate-400 mb-0.5">
                  최대 반복수 (회)
                </label>
                <input
                  id="lvl-pull-reps"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={60}
                  value={pullupMaxReps}
                  onChange={(e) =>
                    setPullupMaxReps(Math.max(0, parseInt(e.target.value, 10) || 0))
                  }
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lvl-pull-add" className="block text-[10px] text-slate-400 mb-0.5">
                  추가 중량 (kg, 맨몸=0)
                </label>
                <input
                  id="lvl-pull-add"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={100}
                  step="2.5"
                  value={pullAddedWeightKg}
                  onChange={(e) =>
                    setPullAddedWeightKg(Math.max(0, parseFloat(e.target.value) || 0))
                  }
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="lvl-lat-w" className="block text-[10px] text-slate-400 mb-0.5">
                  랫풀다운 무게 (kg)
                </label>
                <input
                  id="lvl-lat-w"
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={250}
                  step="2.5"
                  value={latPulldownWeightKg || ''}
                  onChange={(e) => setLatPulldownWeightKg(parseFloat(e.target.value) || 0)}
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="lvl-lat-r" className="block text-[10px] text-slate-400 mb-0.5">
                  반복수 (회)
                </label>
                <input
                  id="lvl-lat-r"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={30}
                  value={latPulldownReps || ''}
                  onChange={(e) => setLatPulldownReps(parseInt(e.target.value, 10) || 0)}
                  className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* ② 상체 밀기 (가중치 35%) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-100">
              ② 상체 밀기 (가중치 35%)
            </span>
            <span className="text-[10px] font-semibold tabular-nums text-slate-400">
              e1RM {preview.benchE1rm}kg
              {pushExercise !== 'barbell_bench' && ` (등가 ${preview.benchBarbellEqE1rm}kg)`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['barbell_bench', 'dumbbell_press', 'chest_press_machine'] as PushBenchmarkType[]).map(
              (type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setPushExercise(type)}
                  className={`rounded-xl border py-2 px-1 text-center text-[11px] font-bold transition ${
                    pushExercise === type
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-700 bg-slate-950 text-slate-400'
                  }`}
                >
                  <div>{PUSH_BENCHMARK_META[type].shortLabel}</div>
                  <div className="text-[9px] opacity-75">
                    ×{PUSH_BENCHMARK_META[type].factor.toFixed(2)}
                  </div>
                </button>
              )
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="lvl-push-w" className="block text-[10px] text-slate-400 mb-0.5">
                {pushExercise === 'dumbbell_press' ? '양손 합계 무게 (kg)' : '무게 (kg)'}
              </label>
              <input
                id="lvl-push-w"
                type="number"
                inputMode="decimal"
                min={0}
                max={300}
                step="2.5"
                value={benchWeightKg || ''}
                onChange={(e) => setBenchWeightKg(parseFloat(e.target.value) || 0)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="lvl-push-r" className="block text-[10px] text-slate-400 mb-0.5">
                반복수 (회)
              </label>
              <input
                id="lvl-push-r"
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={benchReps || ''}
                onChange={(e) => setBenchReps(parseInt(e.target.value, 10) || 0)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* ③ 하체 (가중치 35%) */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-100">③ 하체 (가중치 35%)</span>
            <span className="text-[10px] font-semibold tabular-nums text-slate-400">
              e1RM {preview.lowerE1rm}kg
              {lowerExercise !== 'squat' && ` (스쿼트환산 ${preview.lowerSquatEqE1rm}kg)`}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['squat', 'leg_press', 'leg_extension'] as LowerBodyBenchmarkType[]).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setLowerExercise(type)}
                className={`rounded-xl border py-2 px-1 text-center text-[11px] font-bold transition ${
                  lowerExercise === type
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                <div>{LOWER_BENCHMARK_META[type].shortLabel}</div>
                <div className="text-[9px] opacity-75">
                  ×{LOWER_BENCHMARK_META[type].factor.toFixed(2)}
                </div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="lvl-lower-w" className="block text-[10px] text-slate-400 mb-0.5">
                무게 (kg)
              </label>
              <input
                id="lvl-lower-w"
                type="number"
                inputMode="decimal"
                min={0}
                max={600}
                step="2.5"
                value={lowerWeightKg || ''}
                onChange={(e) => setLowerWeightKg(parseFloat(e.target.value) || 0)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="lvl-lower-r" className="block text-[10px] text-slate-400 mb-0.5">
                반복수 (회)
              </label>
              <input
                id="lvl-lower-r"
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={lowerReps || ''}
                onChange={(e) => setLowerReps(parseInt(e.target.value, 10) || 0)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Wuxia Tier Palette Overview */}
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60 p-3">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
            내공 1–49 메탈릭 실버 · 내공 50부터 10단위 등급 색상 개방
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {WUXIA_TIER_OVERVIEW.map((tier) => (
              <div
                key={tier.range}
                className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5"
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{
                    background:
                      tier.range === '내공 90–100'
                        ? 'linear-gradient(135deg, #EF4444, #F59E0B)'
                        : tier.hex,
                  }}
                />
                <div className="min-w-0">
                  <div className="text-[10px] font-bold text-slate-200 leading-tight">
                    {tier.range} · {tier.label}
                  </div>
                  <div className="truncate text-[9px] text-slate-500">{tier.examples}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EXP Rules Note */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-3 text-[11px] text-slate-400 space-y-1">
          <div className="flex items-center gap-1 font-bold text-slate-200">
            <Info className="h-3.5 w-3.5 text-emerald-400" />
            일상 운동 경험치(EXP) 규칙
          </div>
          <p>• 기준축 e1RM 갱신 시 즉시 내공에 반영됩니다.</p>
          <p>• 일반 머신·고립 종목은 직전 동일 기구 대비 무게 또는 반복수 1회 갱신 시 내공 경험치가 누적됩니다.</p>
          <p>• 세션당 부위별 11 분수 세트를 초과한 정크 볼륨은 내공 경험치에 반영되지 않습니다.</p>
        </div>

        {savedToast && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4" />
            측정 결과(내공 {preview.totalLevel.toFixed(1)} · {previewRank.title})가 저장되었습니다!
          </div>
        )}

        <button
          type="submit"
          className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-slate-950 active:scale-[0.99] transition"
        >
          <CheckCircle2 className="h-4 w-4" />
          {submitLabel}
        </button>
      </form>
    </div>
  );
}

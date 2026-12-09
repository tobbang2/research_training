import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CheckCircle2,
  Shield,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import {
  WUXIA_TIER_OVERVIEW,
  calculateAssessmentLevels,
  getWeeklyVolumePrescription,
  getWuxiaRankInfo,
  type LowerBodyBenchmarkType,
} from '../constants/levelSystem';

interface ProfileOnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileOnboardingModal({ open, onClose }: ProfileOnboardingModalProps) {
  const userProfile = useWorkoutStore((s) => s.userProfile);
  const saveOnboardingAssessment = useWorkoutStore((s) => s.saveOnboardingAssessment);
  const dismissOnboarding = useWorkoutStore((s) => s.dismissOnboarding);
  const toggleDeloadProtectionMode = useWorkoutStore((s) => s.toggleDeloadProtectionMode);

  const [bodyWeightKg, setBodyWeightKg] = useState(userProfile.bodyWeightKg);
  const [pullupMaxReps, setPullupMaxReps] = useState(userProfile.pullupMaxReps);
  const [benchWeightKg, setBenchWeightKg] = useState(userProfile.benchWeightKg);
  const [benchReps, setBenchReps] = useState(userProfile.benchReps);
  const [lowerExercise, setLowerExercise] = useState<LowerBodyBenchmarkType>(
    userProfile.lowerExercise
  );
  const [lowerWeightKg, setLowerWeightKg] = useState(userProfile.lowerWeightKg);
  const [lowerReps, setLowerReps] = useState(userProfile.lowerReps);

  useEffect(() => {
    if (!open) return;
    setBodyWeightKg(userProfile.bodyWeightKg);
    setPullupMaxReps(userProfile.pullupMaxReps);
    setBenchWeightKg(userProfile.benchWeightKg);
    setBenchReps(userProfile.benchReps);
    setLowerExercise(userProfile.lowerExercise);
    setLowerWeightKg(userProfile.lowerWeightKg);
    setLowerReps(userProfile.lowerReps);
  }, [open, userProfile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!userProfile.onboardingCompleted) dismissOnboarding();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, userProfile.onboardingCompleted, dismissOnboarding]);

  const preview = useMemo(
    () =>
      calculateAssessmentLevels({
        bodyWeightKg: bodyWeightKg || 75,
        pullupMaxReps: Math.max(0, pullupMaxReps || 0),
        benchWeightKg: Math.max(0, benchWeightKg || 0),
        benchReps: Math.max(0, benchReps || 0),
        lowerExercise,
        lowerWeightKg: Math.max(0, lowerWeightKg || 0),
        lowerReps: Math.max(0, lowerReps || 0),
      }),
    [
      bodyWeightKg,
      pullupMaxReps,
      benchWeightKg,
      benchReps,
      lowerExercise,
      lowerWeightKg,
      lowerReps,
    ]
  );

  const previewRank = getWuxiaRankInfo(preview.totalLevel);
  const previewPrescription = getWeeklyVolumePrescription(preview.totalLevel);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveOnboardingAssessment({
      bodyWeightKg: Math.max(30, bodyWeightKg || 75),
      pullupMaxReps: Math.max(0, pullupMaxReps || 0),
      benchWeightKg: Math.max(0, benchWeightKg || 0),
      benchReps: Math.max(0, benchReps || 0),
      lowerExercise,
      lowerWeightKg: Math.max(0, lowerWeightKg || 0),
      lowerReps: Math.max(0, lowerReps || 0),
    });
    onClose();
  };

  const handleClose = () => {
    if (!userProfile.onboardingCompleted) {
      dismissOnboarding();
    }
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-modal-title"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl border-t border-slate-800 bg-slate-950 px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-800" />

        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
              <Sparkles className="h-3 w-3 text-emerald-400" />
              30초 개인화 초기 진단 · Lv.1~100 무협 등급
            </span>
            <h2
              id="onboarding-modal-title"
              className="mt-1.5 text-base font-bold text-slate-50"
            >
              내 3대 기준축 진단 & 주간 볼륨 자동 처방
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Live Calculated Wuxia Rank Preview Card */}
        <div className="mt-3 rounded-2xl border border-slate-800 bg-slate-900 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                실시간 산출 등급 ({previewRank.tierLabel})
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 text-sm font-extrabold tabular-nums ${previewRank.pillClass}`}
                >
                  Lv.{preview.totalLevel.toFixed(1)}
                </span>
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-bold ${previewRank.badgeClass}`}
                >
                  {previewRank.title}
                </span>
              </div>
            </div>
            <Award
              className="h-8 w-8 shrink-0"
              style={{ color: previewRank.colorHex }}
            />
          </div>

          {/* 3-Axis Breakdown */}
          <div className="mt-3 grid grid-cols-3 gap-1.5">
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">턱걸이 (30%)</div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-100">
                Lv.{preview.pullLevel.toFixed(1)}
              </div>
              <div className="text-[9px] tabular-nums text-slate-500">
                유효 {preview.pullEffectiveReps}회
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">벤치 (35%)</div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-100">
                Lv.{preview.benchLevel.toFixed(1)}
              </div>
              <div className="text-[9px] tabular-nums text-slate-500">
                BW×{preview.benchRatio}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-2 text-center">
              <div className="text-[10px] text-slate-400">하체 (35%)</div>
              <div className="mt-0.5 text-sm font-extrabold tabular-nums text-slate-100">
                Lv.{preview.lowerLevel.toFixed(1)}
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

        {/* Deload Protection Mode Toggle */}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900 p-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Shield
              className={`mt-0.5 h-5 w-5 shrink-0 ${
                userProfile.deloadProtectionMode ? 'text-sky-400' : 'text-slate-500'
              }`}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100">
                디로드 보호 모드 (레벨 하락 방지)
              </div>
              <div className="text-[11px] text-slate-400 leading-snug">
                활성 디로드·회복 주간 중 중량 감소 시에도 최고 레벨(Lv.{userProfile.peakLevel.toFixed(1)})을 유지합니다.
              </div>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={userProfile.deloadProtectionMode}
            onClick={toggleDeloadProtectionMode}
            className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${
              userProfile.deloadProtectionMode ? 'bg-sky-500' : 'bg-slate-700'
            }`}
          >
            <div
              className={`h-5 w-5 rounded-full bg-white transition-transform ${
                userProfile.deloadProtectionMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* 30-Second Assessment Form */}
        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3">
          {/* 1. Body Weight + 2. Pull-up */}
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3">
              <label
                htmlFor="onb-bw"
                className="block text-[11px] font-bold text-slate-300 mb-1"
              >
                체중 (BW, kg)
              </label>
              <input
                id="onb-bw"
                type="number"
                inputMode="decimal"
                min={30}
                max={200}
                step="0.5"
                value={bodyWeightKg || ''}
                onChange={(e) => setBodyWeightKg(parseFloat(e.target.value) || 0)}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3">
              <label
                htmlFor="onb-pullup"
                className="block text-[11px] font-bold text-slate-300 mb-1"
              >
                맨몸 턱걸이 최대 (회)
              </label>
              <input
                id="onb-pullup"
                type="number"
                inputMode="numeric"
                min={0}
                max={60}
                value={pullupMaxReps}
                onChange={(e) => setPullupMaxReps(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="h-10 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 text-center text-sm font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* 3. Barbell Bench Press */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-slate-200">
                바벨 벤치프레스 주력 세트
              </span>
              <span className="text-[10px] font-semibold tabular-nums text-slate-400">
                추정 1RM {preview.benchE1rm}kg
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="onb-bench-w" className="block text-[10px] text-slate-400 mb-0.5">
                  무게 (kg)
                </label>
                <input
                  id="onb-bench-w"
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
                <label htmlFor="onb-bench-r" className="block text-[10px] text-slate-400 mb-0.5">
                  반복수 (회)
                </label>
                <input
                  id="onb-bench-r"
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

          {/* 4. Lower Body Benchmark */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[11px] font-bold text-slate-200">
                하체 대표 종목 (택1)
              </span>
              <span className="text-[10px] font-semibold tabular-nums text-slate-400">
                추정 1RM {preview.lowerE1rm}kg
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1.5 mb-2.5">
              <button
                type="button"
                onClick={() => setLowerExercise('squat')}
                className={`h-9 rounded-xl border text-xs font-bold transition ${
                  lowerExercise === 'squat'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                바벨 스쿼트 (×1.0)
              </button>
              <button
                type="button"
                onClick={() => setLowerExercise('leg_press')}
                className={`h-9 rounded-xl border text-xs font-bold transition ${
                  lowerExercise === 'leg_press'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-700 bg-slate-950 text-slate-400'
                }`}
              >
                45° 레그프레스 (×0.6)
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor="onb-lower-w" className="block text-[10px] text-slate-400 mb-0.5">
                  무게 (kg)
                </label>
                <input
                  id="onb-lower-w"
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
                <label htmlFor="onb-lower-r" className="block text-[10px] text-slate-400 mb-0.5">
                  반복수 (회)
                </label>
                <input
                  id="onb-lower-r"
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
              무협 등급 구간 색상표 (Lv.50부터 10레벨 단위 색상 개방)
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
                        tier.range === 'Lv. 90–100'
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

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-slate-950 active:scale-[0.99] transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              등급 확정 & 주간 볼륨 적용
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

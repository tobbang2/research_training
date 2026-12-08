import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import { ScienceInfoButton } from './ScienceInfoButton';

interface AutoregulationStep {
  id: 'progressing' | 'plateau' | 'cap_reached' | 'deload' | 'calibrate_rir';
  stepNum: string;
  label: string;
  condition: string;
  prescription: string;
  citation: string;
  tone: 'emerald' | 'sky' | 'amber' | 'rose' | 'violet';
}

const AUTOREGULATION_STEPS: AutoregulationStep[] = [
  {
    id: 'progressing',
    stepNum: 'STEP 1',
    label: '정상 상승 (볼륨 유지)',
    condition: '지난 2~4주간 중량 또는 반복수가 꾸준히 상승하고 관절·회복이 양호함',
    prescription:
      '현재 주간 세트 수(10~15 분수 세트)를 그대로 유지하세요. 목표 반복수 상단에 도달하면 중량을 +2.5~5% 올리는 이중 점진적 과부하를 우선 적용합니다.',
    citation: 'Plotkin et al. (2022) · Helms 반응형 모델',
    tone: 'emerald',
  },
  {
    id: 'plateau',
    stepNum: 'STEP 2',
    label: '3~4주 정체 (+15~20% 증량)',
    condition: '3~4주간 중량·반복수가 정체되었으나 수면·관절·근육 회복 상태는 양호함',
    prescription:
      '정체된 부위에만 주당 +1~2세트(직전 개인 볼륨 대비 +15~20%)를 반응형으로 추가하세요. 전체 부위를 일괄 증량하지 말고 약점 부위만 선별 조정합니다.',
    citation: 'Scarpelli et al. (2022) · Pelland et al. (2026)',
    tone: 'sky',
  },
  {
    id: 'cap_reached',
    stepNum: 'STEP 3',
    label: '상한 도달 (특화 블록 전환)',
    condition: '약점 부위가 주 20세트 또는 단일 세션 11 분수 세트 상한선에 도달함',
    prescription:
      '다른 부위는 유지 볼륨(MV, 주 2~6세트)으로 낮춰 전신 피로 예산을 확보하고, 우선 부위만 주 3회 빈도로 재배분하는 특화(Specialization) 블록으로 전환하세요.',
    citation: 'Remmert & Pelland (2025/2026) · ACSM (2026)',
    tone: 'amber',
  },
  {
    id: 'deload',
    stepNum: 'STEP 4',
    label: '2주 연속 저하 (1주 활성 디로드)',
    condition: '2주 연속 퍼포먼스 하락 + 관절 불편감·만성 피로·의욕 저하가 동반됨',
    prescription:
      '완전 휴식 대신 1주간 활성 디로드(Active Deload)를 실행하세요: 주간 세트 수를 40~50% 축소하되 사용 중량은 유지하고, 3~4 RIR로 여유 있게 수행한 뒤 재개합니다.',
    citation: 'Coleman et al. (2024, PeerJ)',
    tone: 'rose',
  },
  {
    id: 'calibrate_rir',
    stepNum: 'STEP 5',
    label: '3~4주 주기 RIR 영점 보정',
    condition: '실제보다 RIR을 보수적으로 추정해 자극이 약해졌을 가능성이 있음',
    prescription:
      '경력자도 RIR을 평균 약 0.95회 과소평가합니다. 3~4주마다 안전한 머신·단관절 고립 종목의 마지막 세트에서 0 RIR(기술적 실패)을 경험해 감각을 재보정하세요.',
    citation: 'Halperin et al. (2022) · Refalo et al. (2024)',
    tone: 'violet',
  },
];

const TONE_STYLES: Record<
  AutoregulationStep['tone'],
  { pill: string; border: string; badge: string }
> = {
  emerald: {
    pill: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
    border: 'border-emerald-500/30 bg-emerald-950/15',
    badge: 'text-emerald-400',
  },
  sky: {
    pill: 'bg-sky-500/15 text-sky-300 border-sky-500/35',
    border: 'border-sky-500/30 bg-sky-950/15',
    badge: 'text-sky-400',
  },
  amber: {
    pill: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
    border: 'border-amber-500/30 bg-amber-950/15',
    badge: 'text-amber-400',
  },
  rose: {
    pill: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
    border: 'border-rose-500/30 bg-rose-950/15',
    badge: 'text-rose-400',
  },
  violet: {
    pill: 'bg-violet-500/15 text-violet-300 border-violet-500/35',
    border: 'border-violet-500/30 bg-violet-950/15',
    badge: 'text-violet-400',
  },
};

interface AutoregulationGateCardProps {
  weekNumber: number;
  overMrvCount: number;
  sessionCapExceededMuscles: string[];
}

export function AutoregulationGateCard({
  weekNumber,
  overMrvCount,
  sessionCapExceededMuscles,
}: AutoregulationGateCardProps) {
  const defaultStepId: AutoregulationStep['id'] =
    overMrvCount > 0
      ? 'deload'
      : sessionCapExceededMuscles.length > 0
      ? 'cap_reached'
      : weekNumber > 1 && weekNumber % 3 === 0
      ? 'calibrate_rir'
      : 'progressing';

  const [expanded, setExpanded] = useState(
    overMrvCount > 0 || sessionCapExceededMuscles.length > 0
  );
  const [selectedStepId, setSelectedStepId] = useState<AutoregulationStep['id']>(defaultStepId);

  const selectedStep =
    AUTOREGULATION_STEPS.find((s) => s.id === selectedStepId) ?? AUTOREGULATION_STEPS[0];
  const toneStyle = TONE_STYLES[selectedStep.tone];

  return (
    <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/65 p-3.5">
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex flex-1 items-start gap-2.5 text-left"
        >
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Compass className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h2 className="text-sm font-bold text-zinc-100">5단계 자가조절 평가 게이트</h2>
              <span className="rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300 tabular-nums">
                Week {weekNumber}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] text-zinc-400">
              2~4주 주기 퍼포먼스·회복 신호 기반 볼륨/디로드 의사결정
            </p>
          </div>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <ScienceInfoButton guideKey="volumeLandmarks" compact />
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? '자가조절 게이트 접기' : '자가조절 게이트 펼치기'}
            className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-800/80 text-zinc-300"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Live Contextual Signal Strip */}
      {(overMrvCount > 0 || sessionCapExceededMuscles.length > 0) && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {overMrvCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[11px] font-semibold text-rose-300">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              MRV 초과 {overMrvCount}부위 — 활성 디로드 검토
            </span>
          )}
          {sessionCapExceededMuscles.length > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2 py-1 text-[11px] font-semibold text-amber-300">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              세션 11세트 상한 근접: {sessionCapExceededMuscles.join(', ')}
            </span>
          )}
        </div>
      )}

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-zinc-800/80 pt-3">
          {/* 5-Step Selector Pills */}
          <div className="grid grid-cols-5 gap-1">
            {AUTOREGULATION_STEPS.map((step, idx) => {
              const active = step.id === selectedStep.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => setSelectedStepId(step.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border py-2 px-1 text-center transition active:scale-95 ${
                    active
                      ? TONE_STYLES[step.tone].pill
                      : 'border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span className="text-[10px] font-extrabold tabular-nums">#{idx + 1}</span>
                  <span className="mt-0.5 text-[10px] font-semibold leading-tight">
                    {idx === 0
                      ? '상승'
                      : idx === 1
                      ? '정체'
                      : idx === 2
                      ? '상한'
                      : idx === 3
                      ? '디로드'
                      : 'RIR보정'}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Selected Step Prescription Card */}
          <div className={`rounded-2xl border p-3 space-y-2 ${toneStyle.border}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1 text-xs font-bold ${toneStyle.badge}`}>
                {selectedStep.id === 'progressing' && <TrendingUp className="h-3.5 w-3.5" />}
                {selectedStep.id === 'plateau' && <Activity className="h-3.5 w-3.5" />}
                {selectedStep.id === 'cap_reached' && <AlertTriangle className="h-3.5 w-3.5" />}
                {selectedStep.id === 'deload' && <ShieldAlert className="h-3.5 w-3.5" />}
                {selectedStep.id === 'calibrate_rir' && <RefreshCw className="h-3.5 w-3.5" />}
                {selectedStep.stepNum} · {selectedStep.label}
              </span>
            </div>

            <div className="text-[11px] text-zinc-400">
              <span className="font-semibold text-zinc-300">진단 조건:</span>{' '}
              {selectedStep.condition}
            </div>

            <div className="flex items-start gap-1.5 text-xs leading-relaxed text-zinc-100">
              <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${toneStyle.badge}`} />
              <span>{selectedStep.prescription}</span>
            </div>

            <div className="pt-1 text-[10px] font-medium text-zinc-400">
              근거: {selectedStep.citation}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  Clock,
  Layers,
  Sparkles,
  X,
} from 'lucide-react';
import {
  PROGRAM_FAMILY_META,
  PROGRAM_PRESETS,
  SPLIT_MODE_META,
  type ProgramFamily,
} from '../constants/programPresets';
import { useWorkoutStore } from '../store/useWorkoutStore';

interface ProgramPresetModalProps {
  open: boolean;
  onClose: () => void;
  onApplied?: (presetName: string) => void;
}

export function ProgramPresetModal({ open, onClose, onApplied }: ProgramPresetModalProps) {
  const activePresetId = useWorkoutStore((s) => s.activePresetId);
  const applyProgramPreset = useWorkoutStore((s) => s.applyProgramPreset);

  const [familyFilter, setFamilyFilter] = useState<'all' | ProgramFamily>('all');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const families: ProgramFamily[] =
    familyFilter === 'all' ? ['hypertrophy', 'powerbuilding', 'strength'] : [familyFilter];

  const handleSelect = (presetId: string, presetName: string) => {
    applyProgramPreset(presetId);
    onApplied?.(presetName);
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preset-modal-title"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl border-t border-slate-800 bg-slate-950 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Top inside Modal */}
        <div className="shrink-0 px-4 pt-3 pb-3 border-b border-slate-800/90">
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-800" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                <Sparkles className="h-3 w-3" />
                글로벌 12종 대표 트레이닝 프로그램
              </span>
              <h2 id="preset-modal-title" className="mt-1.5 text-base font-bold text-slate-50">
                프로그램 프리셋 불러오기
              </h2>
              <p className="text-[11px] text-slate-400">
                종목·목표 세트·반복수·권장 RIR·휴식 타이머가 자동 세팅됩니다 (기존 운동 기록 유지)
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="프리셋 모달 닫기"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Family Filter Tabs */}
          <div className="mt-3 grid grid-cols-4 gap-1 rounded-xl border border-slate-800 bg-slate-900 p-1">
            {(
              [
                { id: 'all', label: '전체 12' },
                { id: 'hypertrophy', label: '근비대 5' },
                { id: 'powerbuilding', label: '파워빌딩 3' },
                { id: 'strength', label: '스트렝스 4' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFamilyFilter(tab.id)}
                className={`h-8 rounded-lg text-[11px] font-bold transition ${
                  familyFilter === tab.id
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Preset List */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
          {families.map((family) => {
            const famMeta = PROGRAM_FAMILY_META[family];
            const items = PROGRAM_PRESETS.filter((p) => p.family === family);
            return (
              <div key={family} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-slate-200">{famMeta.label}</h3>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${famMeta.accentClass}`}
                  >
                    {famMeta.badge}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.map((preset) => {
                    const isActive = activePresetId === preset.id;
                    const splitMeta = SPLIT_MODE_META[preset.recommendedSplitMode];

                    return (
                      <div
                        key={preset.id}
                        className={`rounded-2xl border p-3.5 transition ${
                          isActive
                            ? 'border-emerald-500/55 bg-emerald-950/20'
                            : 'border-slate-800 bg-slate-900/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="text-sm font-bold text-slate-50">{preset.name}</h4>
                              {isActive && (
                                <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                                  <Check className="h-3 w-3" />
                                  적용 중
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {preset.author} · {preset.frequencyLabel}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSelect(preset.id, preset.name)}
                            className={`shrink-0 h-9 rounded-xl px-3 text-xs font-bold active:scale-95 transition ${
                              isActive
                                ? 'bg-slate-800 text-slate-200 border border-slate-700'
                                : 'bg-emerald-500 text-slate-950'
                            }`}
                          >
                            {isActive ? '재적용' : '불러오기'}
                          </button>
                        </div>

                        <p className="mt-2 text-xs text-slate-300 leading-relaxed">
                          {preset.summary}
                        </p>

                        {/* Warning Badge (GVT 10x10 / PHAT) */}
                        {preset.warningBadge && (
                          <div className="mt-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200">
                            <div className="flex items-center gap-1.5 font-bold text-amber-300">
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                              {preset.warningBadge}
                            </div>
                            {preset.warningDetail && (
                              <p className="mt-1 text-[10px] text-amber-200/85 leading-relaxed">
                                {preset.warningDetail}
                              </p>
                            )}
                          </div>
                        )}

                        {/* RIR / Rest / Split Chips */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-slate-300">
                            <Layers className="h-2.5 w-2.5 text-emerald-400" />
                            {splitMeta.shortLabel} ({preset.routines.length}일)
                          </span>
                          <span className="rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-slate-300">
                            {preset.rirProfileLabel}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-950 px-2 py-0.5 text-slate-300">
                            <Clock className="h-2.5 w-2.5 text-sky-400" />
                            {preset.restProfileLabel}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>,
    document.body
  );
}

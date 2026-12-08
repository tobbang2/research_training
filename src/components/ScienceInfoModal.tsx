import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Info, Lightbulb, Scale, X } from 'lucide-react';
import {
  CONTEXTUAL_INFO_GUIDES,
  type ScienceGuideKey,
} from '../constants/scienceGuides';

interface ScienceInfoModalProps {
  guideKey: ScienceGuideKey | null;
  onClose: () => void;
}

export function ScienceInfoModal({ guideKey, onClose }: ScienceInfoModalProps) {
  useEffect(() => {
    if (!guideKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guideKey, onClose]);

  if (!guideKey) return null;

  const guide = CONTEXTUAL_INFO_GUIDES[guideKey];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="science-guide-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[86vh] overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-zinc-950 p-4 pb-6 safe-bottom shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-800" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-300">
              <BookOpen className="h-3 w-3 shrink-0" />
              {guide.badge}
            </span>
            <h2
              id="science-guide-title"
              className="mt-2 text-base font-bold text-zinc-50 leading-snug"
            >
              {guide.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="학술 가이드 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary */}
        <p className="mt-3 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-3 text-xs leading-relaxed text-zinc-200">
          {guide.summary}
        </p>

        {/* Evidence List */}
        <div className="mt-3.5 space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            핵심 메타분석 · RCT 근거
          </h3>
          <ul className="space-y-2">
            {guide.evidence.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 rounded-xl border border-zinc-800/70 bg-zinc-900/40 p-2.5 text-xs leading-relaxed text-zinc-300"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-[10px] font-bold text-emerald-400 tabular-nums">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Nuance */}
        <div className="mt-3.5 rounded-2xl border border-amber-500/25 bg-amber-950/15 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
            <Scale className="h-3.5 w-3.5 shrink-0" />
            학계 뉘앙스 & 주의사항
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{guide.nuance}</p>
        </div>

        {/* Practical Tip */}
        <div className="mt-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            실전 적용 팁
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{guide.tip}</p>
        </div>

        {/* Close CTA */}
        <button
          type="button"
          onClick={onClose}
          className="mt-4 h-11 w-full rounded-2xl bg-zinc-800 text-xs font-bold text-zinc-100 active:scale-[0.99] transition"
        >
          확인
        </button>
      </div>
    </div>,
    document.body
  );
}

interface ScienceInfoButtonProps {
  guideKey: ScienceGuideKey;
  label?: string;
  compact?: boolean;
  className?: string;
}

export function ScienceInfoButton({
  guideKey,
  label,
  compact = false,
  className = '',
}: ScienceInfoButtonProps) {
  const [open, setOpen] = useState(false);
  const title = CONTEXTUAL_INFO_GUIDES[guideKey].title;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label={`${title} 학술 근거 보기`}
        title={title}
        className={`inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-900/90 text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300 active:scale-95 transition ${
          compact ? 'h-6 px-1.5 text-[10px] font-semibold' : 'h-7 px-2 text-[11px] font-semibold'
        } ${className}`}
      >
        <Info className={compact ? 'h-3 w-3 text-emerald-400' : 'h-3.5 w-3.5 text-emerald-400'} />
        {label && <span>{label}</span>}
      </button>

      {open && <ScienceInfoModal guideKey={guideKey} onClose={() => setOpen(false)} />}
    </>
  );
}

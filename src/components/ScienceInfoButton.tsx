import { Info } from 'lucide-react';
import {
  CONTEXTUAL_INFO_GUIDES,
  type ScienceGuideKey,
} from '../constants/scienceGuides';
import { useScienceGuideStore } from '../store/useScienceGuideStore';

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
  const openGuide = useScienceGuideStore((s) => s.openGuide);
  const title = CONTEXTUAL_INFO_GUIDES[guideKey].title;

  if (label) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          openGuide(guideKey);
        }}
        aria-label={`${title} 학술 근거 보기`}
        title={title}
        className={`inline-flex min-h-[32px] items-center justify-center gap-1 rounded-lg border border-zinc-700/80 bg-zinc-900/90 text-slate-300 hover:border-emerald-500/40 hover:text-emerald-300 active:scale-95 transition ${
          compact ? 'px-2 text-[11px] font-semibold' : 'px-2.5 text-xs font-semibold'
        } ${className}`}
      >
        <Info className="h-[14px] w-[14px] shrink-0 text-slate-400" />
        <span>{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        openGuide(guideKey);
      }}
      aria-label={`${title} 학술 근거 보기`}
      title={title}
      className={`inline-flex min-w-[32px] min-h-[32px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-zinc-800/70 hover:text-emerald-400 active:scale-95 transition ${className}`}
    >
      <Info className="h-[15px] w-[15px]" />
    </button>
  );
}

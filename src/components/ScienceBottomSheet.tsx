import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Lightbulb, Scale, Sparkles, X } from 'lucide-react';
import { CONTEXTUAL_INFO_GUIDES } from '../constants/scienceGuides';
import { useScienceGuideStore } from '../store/useScienceGuideStore';

export function ScienceBottomSheet() {
  const activeGuideKey = useScienceGuideStore((s) => s.activeGuideKey);
  const closeGuide = useScienceGuideStore((s) => s.closeGuide);

  useEffect(() => {
    if (!activeGuideKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeGuide();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeGuideKey, closeGuide]);

  if (!activeGuideKey) return null;

  const guide = CONTEXTUAL_INFO_GUIDES[activeGuideKey];

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="science-bottom-sheet-title"
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/75 backdrop-blur-xs"
      onClick={closeGuide}
    >
      <div
        className="w-full max-w-md max-h-[85vh] overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-zinc-950 px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-zinc-800" />

        {/* 1. 상단 배지 & 제목 */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-emerald-300">
              <BookOpen className="h-3 w-3 shrink-0" />
              {guide.badge}
            </span>
            <h2
              id="science-bottom-sheet-title"
              className="mt-2 text-base font-bold text-zinc-50 leading-snug"
            >
              {guide.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeGuide}
            aria-label="학술 가이드 닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200 active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 2. 핵심 요약 강조 카드 */}
        <div className="mt-3.5 rounded-2xl border border-emerald-500/25 bg-zinc-900/80 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-400">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            핵심 요약
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-100">{guide.summary}</p>
        </div>

        {/* 3. 메타분석 논문 근거 리스트 */}
        <div className="mt-4 space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            메타분석 · RCT 논문 근거
          </h3>
          <ul className="space-y-2">
            {guide.evidence.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-zinc-800/80 bg-zinc-900/45 p-3 text-xs leading-relaxed text-zinc-300"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-[10px] font-bold text-emerald-400 tabular-nums">
                  {idx + 1}
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* 4. 예외·학계 논쟁 포인트 */}
        <div className="mt-4 rounded-2xl border border-amber-500/25 bg-amber-950/15 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
            <Scale className="h-3.5 w-3.5 shrink-0" />
            예외 · 학계 논쟁 포인트
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{guide.nuance}</p>
        </div>

        {/* 5. 실전 적용 팁 박스 */}
        <div className="mt-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
            <Lightbulb className="h-3.5 w-3.5 shrink-0" />
            실전 적용 팁
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-zinc-200">{guide.tip}</p>
        </div>

        {/* Close CTA */}
        <button
          type="button"
          onClick={closeGuide}
          className="mt-4 h-11 w-full rounded-2xl bg-zinc-800 text-xs font-bold text-zinc-100 hover:bg-zinc-700 active:scale-[0.99] transition"
        >
          확인
        </button>
      </div>
    </div>,
    document.body
  );
}

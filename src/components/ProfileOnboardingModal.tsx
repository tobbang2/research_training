import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X } from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import { LevelAssessmentForm } from './LevelAssessmentForm';

interface ProfileOnboardingModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileOnboardingModal({ open, onClose }: ProfileOnboardingModalProps) {
  const onboardingCompleted = useWorkoutStore((s) => s.userProfile.onboardingCompleted);
  const dismissOnboarding = useWorkoutStore((s) => s.dismissOnboarding);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!onboardingCompleted) dismissOnboarding();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, onboardingCompleted, dismissOnboarding]);

  if (!open) return null;

  const handleClose = () => {
    if (!onboardingCompleted) {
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
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-800" />

        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-0.5 text-[10px] font-bold text-slate-300">
              <Sparkles className="h-3 w-3 text-emerald-400" />
              최초 개인화 레벨 측정 · Lv.1~100 무협 등급
            </span>
            <h2 id="onboarding-modal-title" className="mt-1.5 text-base font-bold text-slate-50">
              3대 움직임 패턴 진단 & 볼륨 자동 처방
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

        <LevelAssessmentForm onSaved={onClose} />
      </div>
    </div>,
    document.body
  );
}

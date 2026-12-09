import { useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  Lightbulb,
  Scale,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useWorkoutStore } from '../store/useWorkoutStore';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  SESSION_VOLUME_CAP,
} from '../constants/hypertrophyRules';
import { getProgramPresetById } from '../constants/programPresets';
import {
  SCIENCE_PRINCIPLES_GUIDE,
  type ScienceGuideKey,
} from '../constants/scienceGuides';
import { ScienceInfoButton } from './ScienceInfoButton';
import { ProgramPresetModal } from './ProgramPresetModal';
import { playRestCompleteBeep, unlockAudioContext } from '../utils/audioAlert';

export function SettingsTab() {
  const soundEnabled = useWorkoutStore((s) => s.soundEnabled);
  const vibrationEnabled = useWorkoutStore((s) => s.vibrationEnabled);
  const activePresetId = useWorkoutStore((s) => s.activePresetId);
  const toggleSoundEnabled = useWorkoutStore((s) => s.toggleSoundEnabled);
  const toggleVibrationEnabled = useWorkoutStore((s) => s.toggleVibrationEnabled);
  const exportStateJson = useWorkoutStore((s) => s.exportStateJson);
  const importStateJson = useWorkoutStore((s) => s.importStateJson);
  const clearAllHistory = useWorkoutStore((s) => s.clearAllHistory);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [openPrincipleId, setOpenPrincipleId] = useState<string | null>(
    SCIENCE_PRINCIPLES_GUIDE[0]?.id ?? null
  );
  const activePreset = getProgramPresetById(activePresetId);

  const handleExport = () => {
    const json = exportStateJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `hypertrack-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg({ type: 'ok', text: `백업 파일(hypertrack-backup-${dateStamp}.json)을 저장했습니다.` });
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importStateJson(text);
      if (res.ok) {
        setStatusMsg({ type: 'ok', text: '백업 데이터를 성공적으로 복원했습니다.' });
      } else {
        setStatusMsg({ type: 'err', text: res.error || '복원에 실패했습니다.' });
      }
    } catch {
      setStatusMsg({ type: 'err', text: '파일을 읽는 중 오류가 발생했습니다.' });
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4 pb-6">
      <div>
        <h1 className="text-lg font-bold text-zinc-50">설정 & 백업</h1>
        <p className="text-xs text-zinc-400">글로벌 프로그램 프리셋, 근비대 과학 해설집, 타이머 및 로컬 백업</p>
      </div>

      {/* 12 Global Program Presets Quick Access */}
      <section className="rounded-3xl border border-emerald-500/30 bg-emerald-950/15 p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
            글로벌 12종 프로그램 프리셋
          </div>
          <div className="mt-0.5 truncate text-sm font-bold text-zinc-100">
            {activePreset?.name ?? '맞춤 3세트 압축 상·하체'}
          </div>
          <div className="text-[11px] text-zinc-400">
            근비대 5종 · 파워빌딩 3종 · 스트렝스 4종 (RIR/휴식 자동 적용)
          </div>
        </div>
        <button
          type="button"
          onClick={() => setPresetModalOpen(true)}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950 active:scale-95 transition"
        >
          <BookMarked className="h-4 w-4" />
          프리셋 불러오기
        </button>
      </section>

      {/* Deep Research Science Principles Guide (Top Section above Backup/Restore) */}
      <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-200">
            <BookOpen className="h-4 w-4 text-emerald-400" />
            근비대 과학 핵심 해설집 (Deep Research 통합)
          </h2>
        </div>

        {/* Quick Topic Modals */}
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'volumeLandmarks', label: 'MEV·MAV·MRV' },
              { key: 'fractionalSets', label: '분수 세트' },
              { key: 'proximityToFailure', label: 'RIR 가이드' },
              { key: 'restIntervals', label: '휴식 시간' },
              { key: 'sessionVolumeCap', label: '11세트 상한' },
            ] as Array<{ key: ScienceGuideKey; label: string }>
          ).map((item) => (
            <ScienceInfoButton
              key={item.key}
              guideKey={item.key}
              label={item.label}
              compact
            />
          ))}
        </div>

        {/* 4 Expandable Academic Principle Cards */}
        <div className="space-y-2.5">
          {SCIENCE_PRINCIPLES_GUIDE.map((principle) => {
            const isOpen = openPrincipleId === principle.id;
            return (
              <div
                key={principle.id}
                className="rounded-2xl border border-zinc-800/80 bg-zinc-950/75 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenPrincipleId(isOpen ? null : principle.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start justify-between gap-3 p-3.5 text-left active:bg-zinc-900/80 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold tracking-wide text-emerald-400">
                      {principle.badge}
                    </div>
                    <div className="mt-1 text-[13px] font-bold text-zinc-100 leading-snug">
                      {principle.title}
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-zinc-400" />
                  ) : (
                    <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-zinc-400" />
                  )}
                </button>

                {isOpen && (
                  <div className="border-t border-zinc-800/80 px-3.5 py-3 space-y-2.5 text-xs leading-relaxed">
                    {/* 1. 한 줄 핵심 결론 */}
                    <div className="rounded-xl border border-emerald-500/20 bg-zinc-900/80 p-2.5">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-400 mb-1">
                        <Sparkles className="h-3 w-3 shrink-0" />
                        한 줄 핵심 결론
                      </div>
                      <p className="text-zinc-100 leading-relaxed">{principle.oneLiner}</p>
                    </div>

                    {/* 2. 최신 메타분석 근거 */}
                    <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-2.5 text-zinc-300">
                      <div className="font-bold text-[11px] text-zinc-200 mb-1">
                        최신 메타분석 근거
                      </div>
                      <p className="leading-relaxed">{principle.evidence}</p>
                    </div>

                    {/* 3. 예외·주의 조건 */}
                    <div className="rounded-xl border border-amber-500/20 bg-amber-950/15 p-2.5 text-zinc-300">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-amber-300 mb-1">
                        <Scale className="h-3 w-3 shrink-0" />
                        예외 · 주의 조건
                      </div>
                      <p className="leading-relaxed">{principle.nuance}</p>
                    </div>

                    {/* 4. 내 루틴 적용 알고리즘 */}
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-950/20 p-2.5 text-zinc-200">
                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-300 mb-1">
                        <Lightbulb className="h-3 w-3 shrink-0" />
                        내 루틴 적용 알고리즘
                      </div>
                      <p className="leading-relaxed">{principle.actionPlan}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Numeric Engine Rules Summary */}
        <div className="rounded-2xl border border-zinc-800/70 bg-zinc-950/50 p-3 space-y-1.5 text-[11px] text-zinc-300 leading-relaxed">
          <div className="font-bold text-zinc-200 mb-1">앱 내장 자동 계산 기준</div>
          <p>
            • <span className="font-semibold text-zinc-100">분수 볼륨 회계:</span> 주동근{' '}
            {FRACTIONAL_SET_WEIGHTS.PRIMARY.toFixed(1)} / 협력근{' '}
            {FRACTIONAL_SET_WEIGHTS.SECONDARY.toFixed(1)} (0–{FRACTIONAL_SET_WEIGHTS.MAX_EFFECTIVE_RIR} RIR 하드 세트만 합산)
          </p>
          <p>
            • <span className="font-semibold text-zinc-100">세션당 상한선:</span> 동일 근육군 1회{' '}
            {SESSION_VOLUME_CAP.SOFT_CAP}–{SESSION_VOLUME_CAP.HARD_CAP}세트 이하 권장 (주 2–3회 분배)
          </p>
          <p>
            • <span className="font-semibold text-zinc-100">축하중 다관절:</span>{' '}
            {EXERCISE_CATEGORY_RULES.axial_compound.recommendedRirMin}–
            {EXERCISE_CATEGORY_RULES.axial_compound.recommendedRirMax} RIR · 휴식{' '}
            {EXERCISE_CATEGORY_RULES.axial_compound.restRangeLabel}
          </p>
          <p>
            • <span className="font-semibold text-zinc-100">일반 다관절:</span>{' '}
            {EXERCISE_CATEGORY_RULES.compound.recommendedRirMin}–
            {EXERCISE_CATEGORY_RULES.compound.recommendedRirMax} RIR · 휴식{' '}
            {EXERCISE_CATEGORY_RULES.compound.restRangeLabel}
          </p>
          <p>
            • <span className="font-semibold text-zinc-100">단관절 고립:</span>{' '}
            {EXERCISE_CATEGORY_RULES.isolation.recommendedRirMin}–
            {EXERCISE_CATEGORY_RULES.isolation.recommendedRirMax} RIR · 휴식{' '}
            {EXERCISE_CATEGORY_RULES.isolation.restRangeLabel}
          </p>
        </div>
      </section>

      {/* Timer Alerts */}
      <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          휴식 타이머 알림
        </h2>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {soundEnabled ? (
              <Volume2 className="h-5 w-5 text-emerald-400" />
            ) : (
              <VolumeX className="h-5 w-5 text-zinc-500" />
            )}
            <div>
              <div className="text-sm font-semibold text-zinc-100">종료 비프음 (Web Audio)</div>
              <div className="text-[11px] text-zinc-400">타이머 종료 시 3연속 알림음 재생</div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleSoundEnabled}
            className={`h-8 w-14 rounded-full p-1 transition ${
              soundEnabled ? 'bg-emerald-500' : 'bg-zinc-700'
            }`}
            aria-label="비프음 토글"
          >
            <div
              className={`h-6 w-6 rounded-full bg-white transition-transform ${
                soundEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5">
            <Vibrate className={`h-5 w-5 ${vibrationEnabled ? 'text-emerald-400' : 'text-zinc-500'}`} />
            <div>
              <div className="text-sm font-semibold text-zinc-100">진동 알림</div>
              <div className="text-[11px] text-zinc-400">지원 기기에서 휴식 종료 시 진동</div>
            </div>
          </div>
          <button
            type="button"
            onClick={toggleVibrationEnabled}
            className={`h-8 w-14 rounded-full p-1 transition ${
              vibrationEnabled ? 'bg-emerald-500' : 'bg-zinc-700'
            }`}
            aria-label="진동 토글"
          >
            <div
              className={`h-6 w-6 rounded-full bg-white transition-transform ${
                vibrationEnabled ? 'translate-x-6' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            unlockAudioContext();
            playRestCompleteBeep();
          }}
          className="h-10 w-full rounded-xl border border-zinc-800 bg-zinc-950 text-xs font-semibold text-zinc-300 active:bg-zinc-800"
        >
          알림음 테스트 재생
        </button>
      </section>

      {/* JSON Backup / Restore */}
      <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-4 space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
          데이터 백업 및 복원 (LocalStorage 유실 대비)
        </h2>
        <p className="text-xs text-zinc-400 leading-relaxed">
          모든 운동 기록과 커스텀 루틴은 기기 내 LocalStorage에 자동 저장됩니다. 브라우저 캐시 삭제나 기기 변경에 대비해 JSON 파일로 백업하세요.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-xs font-bold text-zinc-950 active:scale-95 transition"
          >
            <Download className="h-4 w-4" />
            JSON 내보내기
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-12 items-center justify-center gap-1.5 rounded-2xl border border-zinc-700 bg-zinc-800 text-xs font-bold text-zinc-100 active:scale-95 transition"
          >
            <Upload className="h-4 w-4" />
            JSON 불러오기
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {statusMsg && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-medium ${
              statusMsg.type === 'ok'
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
            }`}
          >
            {statusMsg.text}
          </div>
        )}
      </section>

      {/* iPhone Safari PWA Guide */}
      <section className="rounded-3xl border border-zinc-800/90 bg-zinc-900/60 p-4 space-y-2">
        <h2 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-zinc-400">
          <Smartphone className="h-4 w-4 text-emerald-400" />
          아이폰 Safari 홈 화면 설치 (오프라인 PWA)
        </h2>
        <ol className="list-decimal list-inside space-y-1 text-xs text-zinc-300 leading-relaxed">
          <li>Safari 하단의 <span className="font-semibold text-zinc-100">공유(□↑)</span> 버튼을 탭합니다.</li>
          <li><span className="font-semibold text-zinc-100">[홈 화면에 추가]</span>를 선택합니다.</li>
          <li>홈 화면 아이콘으로 실행하면 전체 화면 및 헬스장 오프라인 환경에서 즉시 작동합니다.</li>
        </ol>
      </section>

      {/* Danger Zone */}
      <section className="rounded-3xl border border-rose-500/20 bg-rose-950/10 p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-sm font-bold text-rose-300">운동 기록 초기화</div>
            <div className="text-[11px] text-zinc-400">주차 및 모든 세션 기록을 삭제합니다</div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmClear((v) => !v)}
            className="flex h-10 items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 text-xs font-bold text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            초기화
          </button>
        </div>

        {confirmClear && (
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                clearAllHistory();
                setConfirmClear(false);
                setStatusMsg({ type: 'ok', text: '모든 운동 기록이 초기화되었습니다.' });
              }}
              className="flex-1 h-10 rounded-xl bg-rose-500 text-xs font-bold text-white"
            >
              정말 삭제하기
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="h-10 rounded-xl bg-zinc-800 px-4 text-xs font-semibold text-zinc-300"
            >
              취소
            </button>
          </div>
        )}
      </section>

      <ProgramPresetModal
        open={presetModalOpen}
        onClose={() => setPresetModalOpen(false)}
        onApplied={(name) =>
          setStatusMsg({ type: 'ok', text: `"${name}" 프로그램 프리셋이 적용되었습니다.` })
        }
      />
    </div>
  );
}

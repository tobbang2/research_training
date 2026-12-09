import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookMarked,
  Check,
  Clock,
  Edit3,
  Layers,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  getNextCyclicRoutineId,
  useWorkoutStore,
  type ExerciseTemplate,
  type RoutineDay,
  type TrainingMaxMap,
} from '../store/useWorkoutStore';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
} from '../constants/hypertrophyRules';
import {
  PROGRAM_FAMILY_META,
  PROGRAM_PRESETS,
  SPLIT_MODE_META,
  getProgramPresetById,
  type ProgramFamily,
  type SplitMode,
} from '../constants/programPresets';
import {
  RESISTANCE_TYPE_META,
  UNILATERAL_MODE_META,
  formatBodyweightBadgeLabel,
  formatWeightValue,
  inferDefaultResistanceType,
} from '../constants/equipmentSpecs';
import { formatSeconds } from '../utils/audioAlert';
import { ScienceInfoButton } from './ScienceInfoButton';
import { ExerciseDeckTab } from './ExerciseDeckTab';
import { ExerciseDeckPickerModal } from './ExerciseDeckPickerModal';
import { ExerciseCardFormModal, type ExerciseFormPayload } from './ExerciseCardFormModal';
import type { RoutinesSubTab } from '../types/navigation';

const SPLIT_MODES: SplitMode[] = ['loop_2', 'loop_3', 'split_4', 'free'];

const TM_LABELS: Array<{ key: keyof TrainingMaxMap; label: string }> = [
  { key: 'squat', label: '스쿼트 TM' },
  { key: 'bench', label: '벤치 TM' },
  { key: 'deadlift', label: '데드 TM' },
  { key: 'ohp', label: 'OHP TM' },
];

interface RoutinesTabProps {
  subTab: RoutinesSubTab;
  onChangeSubTab: (sub: RoutinesSubTab) => void;
}

export function RoutinesTab({ subTab, onChangeSubTab }: RoutinesTabProps) {
  const routines = useWorkoutStore((s) => s.routines);
  const exerciseDeck = useWorkoutStore((s) => s.exerciseDeck);
  const sessions = useWorkoutStore((s) => s.sessions);
  const splitMode = useWorkoutStore((s) => s.splitMode);
  const activePresetId = useWorkoutStore((s) => s.activePresetId);
  const programCycleWeek = useWorkoutStore((s) => s.programCycleWeek);
  const trainingMaxes = useWorkoutStore((s) => s.trainingMaxes);
  const userBodyWeightKg = useWorkoutStore((s) => s.userProfile.bodyWeightKg);

  const setSplitMode = useWorkoutStore((s) => s.setSplitMode);
  const applyProgramPreset = useWorkoutStore((s) => s.applyProgramPreset);
  const setProgramCycleWeek = useWorkoutStore((s) => s.setProgramCycleWeek);
  const updateTrainingMax = useWorkoutStore((s) => s.updateTrainingMax);
  const renameRoutineDay = useWorkoutStore((s) => s.renameRoutineDay);
  const addRoutineDay = useWorkoutStore((s) => s.addRoutineDay);
  const deleteRoutineDay = useWorkoutStore((s) => s.deleteRoutineDay);
  const addExerciseCard = useWorkoutStore((s) => s.addExerciseCard);
  const assembleCardIntoRoutine = useWorkoutStore((s) => s.assembleCardIntoRoutine);
  const updateExerciseInRoutine = useWorkoutStore((s) => s.updateExerciseInRoutine);
  const deleteExerciseFromRoutine = useWorkoutStore((s) => s.deleteExerciseFromRoutine);
  const moveExerciseInRoutine = useWorkoutStore((s) => s.moveExerciseInRoutine);
  const resetRoutinesToDefault = useWorkoutStore((s) => s.resetRoutinesToDefault);

  const [selectedDayId, setSelectedDayId] = useState(routines[0]?.id ?? 'upper_a');
  const [presetToast, setPresetToast] = useState<string | null>(null);
  const [familyFilter, setFamilyFilter] = useState<'all' | ProgramFamily>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  // Routine list action menu (SlidersHorizontal -> [연필 · 빨간 삭제 · 닫기]) & delete confirm modal
  const [actionMenuDayId, setActionMenuDayId] = useState<string | null>(null);
  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [editingDayName, setEditingDayName] = useState('');
  const [pendingDeleteRoutine, setPendingDeleteRoutine] = useState<RoutineDay | null>(null);

  // Deck assembly picker & card form modal (create_and_assemble / override_routine)
  const [deckPickerOpen, setDeckPickerOpen] = useState(false);
  const [formModalMode, setFormModalMode] = useState<
    'create_and_assemble' | 'override_routine' | null
  >(null);
  const [editingRoutineExercise, setEditingRoutineExercise] = useState<ExerciseTemplate | null>(
    null
  );

  useEffect(() => {
    if (!routines.some((r) => r.id === selectedDayId) && routines[0]) {
      setSelectedDayId(routines[0].id);
    }
  }, [routines, selectedDayId]);

  const activeRoutine = routines.find((r) => r.id === selectedDayId) ?? routines[0];
  const activePreset = getProgramPresetById(activePresetId);
  const nextCyclicId = useMemo(
    () => getNextCyclicRoutineId(routines, sessions, splitMode),
    [routines, sessions, splitMode]
  );

  const plannedFractional = useMemo(() => {
    const map: Partial<Record<(typeof MUSCLE_GROUP_ORDER)[number], number>> = {};
    if (!activeRoutine) return [];
    for (const ex of activeRoutine.exercises) {
      map[ex.primaryMuscle] =
        (map[ex.primaryMuscle] ?? 0) + ex.targetSets * FRACTIONAL_SET_WEIGHTS.PRIMARY;
      for (const sec of ex.secondaryMuscles) {
        if (sec === ex.primaryMuscle) continue;
        map[sec] = (map[sec] ?? 0) + ex.targetSets * FRACTIONAL_SET_WEIGHTS.SECONDARY;
      }
    }
    return MUSCLE_GROUP_ORDER.filter((m) => (map[m] ?? 0) > 0).map((m) => ({
      id: m,
      label: MUSCLE_VOLUME_LANDMARKS[m].shortKo,
      sets: map[m] ?? 0,
    }));
  }, [activeRoutine]);

  const beginInlineRename = (dayId: string, currentName: string) => {
    setActionMenuDayId(null);
    setEditingDayId(dayId);
    setEditingDayName(currentName);
  };

  const commitInlineRename = () => {
    if (editingDayId && editingDayName.trim()) {
      renameRoutineDay(editingDayId, editingDayName.trim());
    }
    setEditingDayId(null);
    setEditingDayName('');
  };

  const handleAddRoutine = () => {
    const newId = addRoutineDay(`루틴 ${routines.length + 1}`);
    if (newId) {
      setSelectedDayId(newId);
    }
  };

  const handleFormModalSubmit = (payload: ExerciseFormPayload) => {
    if (!activeRoutine) return;
    if (formModalMode === 'override_routine' && editingRoutineExercise) {
      updateExerciseInRoutine(activeRoutine.id, editingRoutineExercise.id, payload);
    } else if (formModalMode === 'create_and_assemble') {
      const created = addExerciseCard(payload);
      assembleCardIntoRoutine(activeRoutine.id, created.id);
    }
    setFormModalMode(null);
    setEditingRoutineExercise(null);
  };

  // =========================================================================
  // SUB-TAB 3: [종목별 설정] — 마스터 종목 카드 덱 관리
  // =========================================================================
  if (subTab === 'equipment') {
    return <ExerciseDeckTab />;
  }

  if (!activeRoutine) return null;

  // =========================================================================
  // SUB-TAB 4: [프로그램] — 12종 글로벌 프리셋 자동 파라미터 연동
  // =========================================================================
  if (subTab === 'programs') {
    const families: ProgramFamily[] =
      familyFilter === 'all' ? ['hypertrophy', 'powerbuilding', 'strength'] : [familyFilter];
    const activeCycleWeekInfo = activePreset?.cycleWeeks?.find(
      (w) => w.week === programCycleWeek
    );

    return (
      <div className="space-y-4 pb-6">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
              <Sparkles className="h-3 w-3" />
              글로벌 12종 대표 트레이닝 프로그램
            </span>
            <h1 className="mt-1.5 text-lg font-bold text-slate-50">프로그램 프리셋</h1>
            <p className="text-xs text-slate-400">
              목표 세트·반복수·권장 RIR·휴식 타이머가 자동 세팅됩니다 (기존 기록 유지)
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmReset((v) => !v)}
            aria-label="기본 루틴 초기화"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 active:bg-slate-800"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        {presetToast && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-200 flex items-center justify-between gap-2">
            <span>{presetToast}</span>
            <button type="button" onClick={() => setPresetToast(null)} aria-label="알림 닫기">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {confirmReset && (
          <div className="rounded-2xl border border-amber-500/35 bg-slate-900 p-3">
            <p className="text-xs text-slate-200">
              맞춤 3세트 압축 상·하체 기본 프리셋으로 초기화할까요?
            </p>
            <div className="mt-2.5 flex gap-2">
              <button
                type="button"
                onClick={() => {
                  resetRoutinesToDefault();
                  setConfirmReset(false);
                  setPresetToast('기본 프리셋(맞춤 3세트 압축 상·하체)으로 초기화했습니다.');
                }}
                className="flex-1 h-9 rounded-xl bg-amber-500 text-xs font-bold text-slate-950"
              >
                초기화
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="h-9 rounded-xl bg-slate-800 px-4 text-xs font-semibold text-slate-300"
              >
                취소
              </button>
            </div>
          </div>
        )}

        {/* Active TM / Cycle Week Controls for 5/3/1, nSuns, Candito */}
        {activePreset?.usesTrainingMax && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-950/15 p-3 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300">
                {activePreset.name} · Training Max (e1RM × 90%)
              </span>
              {activeCycleWeekInfo && (
                <span className="rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                  {activeCycleWeekInfo.label}
                </span>
              )}
            </div>
            {activePreset.cycleWeeks && (
              <div className="space-y-1.5">
                <div className="flex gap-1 overflow-x-auto pb-0.5">
                  {activePreset.cycleWeeks.map((cw) => (
                    <button
                      key={cw.week}
                      type="button"
                      onClick={() => setProgramCycleWeek(cw.week)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        programCycleWeek === cw.week
                          ? 'bg-amber-500 text-slate-950'
                          : 'border border-slate-800 bg-slate-950 text-slate-300'
                      }`}
                    >
                      {cw.week}주차{cw.isDeload ? '(디로드)' : ''}
                    </button>
                  ))}
                </div>
                {activeCycleWeekInfo && (
                  <p className="text-[11px] text-amber-100/90">{activeCycleWeekInfo.summary}</p>
                )}
              </div>
            )}
            <div className="grid grid-cols-4 gap-1.5">
              {TM_LABELS.map(({ key, label }) => (
                <div
                  key={key}
                  className="rounded-xl border border-slate-800 bg-slate-950 p-1.5 text-center"
                >
                  <div className="text-[9px] font-semibold text-slate-400">{label}</div>
                  <input
                    type="number"
                    inputMode="decimal"
                    step="2.5"
                    value={trainingMaxes[key] || ''}
                    onChange={(e) => updateTrainingMax(key, parseFloat(e.target.value) || 0)}
                    aria-label={`${label} kg`}
                    className="mt-0.5 w-full bg-transparent text-center text-xs font-extrabold tabular-nums text-amber-300 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Family Filter */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl border border-slate-800 bg-slate-900 p-1">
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
              className={`h-8 rounded-xl text-[11px] font-bold transition ${
                familyFilter === tab.id
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Preset Cards */}
        <div className="space-y-5">
          {families.map((family) => {
            const famMeta = PROGRAM_FAMILY_META[family];
            const items = PROGRAM_PRESETS.filter((p) => p.family === family);
            return (
              <div key={family} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-extrabold text-slate-200">{famMeta.label}</h2>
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
                              <h3 className="text-sm font-bold text-slate-50">{preset.name}</h3>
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
                            onClick={() => {
                              applyProgramPreset(preset.id);
                              setPresetToast(`"${preset.name}" 프리셋을 적용했습니다.`);
                            }}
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
    );
  }

  // =========================================================================
  // SUB-TAB 2: [분할·순환] — 2/3/4/자유 분할 전환, NEXT 자동 배지, 루틴명 편집
  // =========================================================================
  if (subTab === 'split') {
    return (
      <div className="space-y-4 pb-6">
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
            <Repeat className="h-5 w-5 text-emerald-400" />
            분할 · 순환 관리
          </h1>
          <p className="text-xs text-slate-400">
            순환 모드에서는 직전 완료 세션 기준으로 다음 차례 루틴에 [NEXT] 배지를 자동 표시합니다
          </p>
        </div>

        {/* 4 Split Modes */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/75 p-3.5 space-y-2.5">
          <div className="text-xs font-bold text-slate-200">분할 모드 선택</div>
          <div className="grid grid-cols-2 gap-2">
            {SPLIT_MODES.map((mode) => {
              const meta = SPLIT_MODE_META[mode];
              const active = splitMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSplitMode(mode)}
                  className={`rounded-2xl border p-3 text-left transition active:scale-[0.99] ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/15'
                      : 'border-slate-800 bg-slate-950/80 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`text-xs font-extrabold ${
                        active ? 'text-emerald-300' : 'text-slate-100'
                      }`}
                    >
                      {meta.label}
                    </span>
                    {meta.isCyclic && (
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                        NEXT 자동
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[10px] text-slate-400 leading-snug">
                    {meta.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Routine Order & Action Menu List */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2.5">
          <div>
            <h2 className="text-xs font-bold text-slate-200">
              현재 순환 루틴 목록 ({routines.length}개)
            </h2>
            <p className="text-[11px] text-slate-400">
              우측 조절 아이콘을 눌러 루틴 이름을 수정하거나 삭제할 수 있습니다
            </p>
          </div>

          <div className="space-y-2">
            {routines.map((day, idx) => {
              const isNext = nextCyclicId === day.id;
              const isEditing = editingDayId === day.id;
              const isActionOpen = actionMenuDayId === day.id;
              return (
                <div
                  key={day.id}
                  className={`rounded-2xl border p-3 transition ${
                    isNext
                      ? 'border-emerald-500/55 bg-emerald-950/20'
                      : 'border-slate-800 bg-slate-950/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-[11px] font-extrabold tabular-nums text-slate-300">
                        {idx + 1}
                      </span>

                      {isEditing ? (
                        <div className="flex items-center gap-1 flex-1">
                          <input
                            type="text"
                            autoFocus
                            value={editingDayName}
                            onChange={(e) => setEditingDayName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitInlineRename();
                              if (e.key === 'Escape') setEditingDayId(null);
                            }}
                            aria-label="루틴 이름 수정 입력"
                            className="h-8 flex-1 rounded-lg border border-emerald-500 bg-slate-900 px-2 text-xs font-bold text-slate-50 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={commitInlineRename}
                            aria-label="저장"
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingDayId(null)}
                            aria-label="취소"
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-800 text-slate-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-bold text-slate-100">
                              {day.name}
                            </span>
                            {isNext && (
                              <span className="rounded-md bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                                NEXT
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {day.exercises.length}종목 · 총{' '}
                            {day.exercises.reduce((a, e) => a + e.targetSets, 0)}세트
                          </div>
                        </div>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="flex items-center gap-1 shrink-0">
                        {isActionOpen ? (
                          <>
                            <button
                              type="button"
                              onClick={() => beginInlineRename(day.id, day.name)}
                              aria-label={`${day.name} 수정`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-200"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={routines.length <= 1}
                              onClick={() => {
                                setActionMenuDayId(null);
                                setPendingDeleteRoutine(day);
                              }}
                              aria-label={`${day.name} 삭제`}
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/15 text-red-400 disabled:opacity-35"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setActionMenuDayId(null)}
                              aria-label="닫기"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-400"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActionMenuDayId(day.id)}
                            aria-label={`${day.name} 조절`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-emerald-300"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleAddRoutine}
            data-testid="split-add-routine-btn"
            className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-700 bg-slate-950/60 text-xs font-bold text-slate-300 hover:border-emerald-500/50 hover:text-emerald-300 active:scale-[0.99] transition"
          >
            <Plus className="h-4 w-4" />
            추가
          </button>
        </section>

        {/* Delete Routine Confirmation Modal */}
        {pendingDeleteRoutine && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-routine-dialog-title"
            data-testid="delete-routine-confirm-modal"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
          >
            <div className="w-full max-w-xs rounded-2xl border border-zinc-800 bg-slate-950 p-4 shadow-2xl space-y-3">
              <h2 id="delete-routine-dialog-title" className="text-sm font-bold text-slate-50">
                삭제하시겠습니까?
              </h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                &ldquo;{pendingDeleteRoutine.name}&rdquo; 루틴을 삭제합니다. (기존 운동 기록은 유지됩니다)
              </p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingDeleteRoutine(null)}
                  className="flex-1 h-10 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
                >
                  취소
                </button>
                <button
                  type="button"
                  data-testid="confirm-delete-routine-btn"
                  onClick={() => {
                    deleteRoutineDay(pendingDeleteRoutine.id);
                    setPendingDeleteRoutine(null);
                  }}
                  className="flex-1 h-10 rounded-xl bg-red-500 text-xs font-bold text-white"
                >
                  삭제
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SUB-TAB 1: [루틴 구성] (Default)
  // =========================================================================
  const isLowerDefault =
    activeRoutine.id.toLowerCase().includes('lower') ||
    activeRoutine.id.toLowerCase().includes('legs') ||
    activeRoutine.name.includes('하체');

  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-zinc-50">루틴 구성</h1>
          <p className="text-xs text-zinc-400">
            종목 카드 덱을 조립하고 루틴별 목표 수치를 개별 조정하세요
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeSubTab('programs')}
            className="flex h-9 items-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950 active:scale-95 transition"
          >
            <BookMarked className="h-3.5 w-3.5" />
            프로그램
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset((v) => !v)}
            aria-label="기본 루틴 초기화"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 active:bg-zinc-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {confirmReset && (
        <div className="rounded-2xl border border-amber-500/35 bg-zinc-900 p-3">
          <p className="text-xs text-zinc-200">
            맞춤 3세트 압축 상·하체 기본 프리셋으로 초기화할까요? (기존 운동 기록과 종목 카드 덱은 유지됩니다)
          </p>
          <div className="mt-2.5 flex gap-2">
            <button
              type="button"
              onClick={() => {
                resetRoutinesToDefault();
                setConfirmReset(false);
              }}
              className="flex-1 h-9 rounded-xl bg-amber-500 text-xs font-bold text-zinc-950"
            >
              초기화
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 rounded-xl bg-zinc-800 px-4 text-xs font-semibold text-zinc-300"
            >
              취소
            </button>
          </div>
        </div>
      )}

      {/* Active Program & Quick Sub-tab Link to Card Deck */}
      {activePreset && (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                현재 적용 프로그램 · {SPLIT_MODE_META[splitMode].shortLabel}
              </div>
              <div className="truncate text-sm font-bold text-slate-100">
                {activePreset.name}{' '}
                <span className="text-xs font-normal text-slate-400">({activePreset.author})</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onChangeSubTab('equipment')}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200"
            >
              <Layers className="h-3 w-3 text-emerald-400" />
              종목별 설정
            </button>
          </div>
          {activePreset.warningBadge && (
            <div className="mt-2 flex items-start gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{activePreset.warningBadge}</span>
            </div>
          )}
        </div>
      )}

      {/* Simplified Routine List with SlidersHorizontal Action Menu & Single '+ 추가' Line Button */}
      <section aria-label="루틴 목록" className="space-y-1.5">
        {routines.map((day) => {
          const isSelected = day.id === activeRoutine.id;
          const isNext = nextCyclicId === day.id;
          const isEditing = editingDayId === day.id;
          const isActionOpen = actionMenuDayId === day.id;
          const totalSets = day.exercises.reduce((a, e) => a + e.targetSets, 0);

          return (
            <div
              key={day.id}
              data-testid={`routine-list-item-${day.id}`}
              className={`flex items-center justify-between gap-2 rounded-2xl border px-3 py-2.5 transition ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-500/15'
                  : 'border-zinc-800/90 bg-zinc-900/70'
              }`}
            >
              {isEditing ? (
                <div className="flex items-center gap-1.5 flex-1">
                  <input
                    type="text"
                    autoFocus
                    value={editingDayName}
                    onChange={(e) => setEditingDayName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitInlineRename();
                      if (e.key === 'Escape') setEditingDayId(null);
                    }}
                    aria-label="루틴 이름 수정 입력"
                    data-testid={`routine-rename-input-${day.id}`}
                    className="h-8 flex-1 rounded-lg border border-emerald-500 bg-slate-950 px-2.5 text-xs font-bold text-slate-50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={commitInlineRename}
                    aria-label="루틴 이름 저장"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500 text-slate-950"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDayId(null)}
                    aria-label="루틴 이름 수정 취소"
                    className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-zinc-300"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setSelectedDayId(day.id)}
                    className="flex flex-1 min-w-0 items-center justify-between gap-2 text-left"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`truncate text-sm font-bold ${
                            isSelected ? 'text-emerald-300' : 'text-zinc-100'
                          }`}
                        >
                          {day.name}
                        </span>
                        {isNext && (
                          <span className="rounded bg-emerald-500 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-slate-950">
                            NEXT
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-zinc-400 tabular-nums">
                        {day.exercises.length}종목 · 총 {totalSets}세트
                      </div>
                    </div>
                  </button>

                  {/* Right Action Area: SlidersHorizontal -> [연필(수정) · 삭제(빨간색) · 닫기] */}
                  <div className="flex items-center gap-1 shrink-0">
                    {isActionOpen ? (
                      <>
                        <button
                          type="button"
                          data-testid={`routine-action-edit-${day.id}`}
                          onClick={() => beginInlineRename(day.id, day.name)}
                          aria-label={`${day.name} 수정`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-100 active:scale-95"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={routines.length <= 1}
                          data-testid={`routine-action-delete-${day.id}`}
                          onClick={() => {
                            setActionMenuDayId(null);
                            setPendingDeleteRoutine(day);
                          }}
                          aria-label={`${day.name} 삭제`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-500/50 bg-red-500/15 text-red-400 disabled:opacity-35 active:scale-95"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          data-testid={`routine-action-close-${day.id}`}
                          onClick={() => setActionMenuDayId(null)}
                          aria-label="닫기"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-400 active:scale-95"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        data-testid={`routine-action-trigger-${day.id}`}
                        onClick={() => setActionMenuDayId(day.id)}
                        aria-label={`${day.name} 조절`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950/80 text-zinc-400 hover:text-emerald-300 active:scale-95 transition"
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}

        {/* Single Clean '+ 추가' Line Button at Bottom of Routine List */}
        <button
          type="button"
          data-testid="add-routine-line-btn"
          onClick={handleAddRoutine}
          className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl border border-dashed border-zinc-700/90 bg-zinc-950/50 text-xs font-bold text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300 active:scale-[0.99] transition"
        >
          <Plus className="h-4 w-4" />
          추가
        </button>
      </section>

      {/* Planned Session Fractional Volume Preview */}
      <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="text-[11px] font-semibold text-zinc-400">
            {activeRoutine.name} 예상 분수 볼륨 (총{' '}
            {activeRoutine.exercises.reduce((a, e) => a + e.targetSets, 0)}세트)
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <ScienceInfoButton guideKey="fractionalSets" label="분수" compact />
            <ScienceInfoButton guideKey="sessionVolumeCap" label="11세트 상한" compact />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {plannedFractional.length === 0 ? (
            <span className="text-[11px] text-zinc-500">
              아래에서 종목 카드 덱을 열어 종목을 조립해 주세요.
            </span>
          ) : (
            plannedFractional.map((item) => (
              <span
                key={item.id}
                className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  item.sets > 10
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'bg-zinc-950 text-zinc-300 border border-zinc-800'
                }`}
              >
                {item.label} {Number.isInteger(item.sets) ? item.sets : item.sets.toFixed(1)}
              </span>
            ))
          )}
        </div>
      </div>

      {/* Assembled Exercises List */}
      <div className="space-y-2.5">
        {activeRoutine.exercises.map((ex, idx) => {
          const rule = EXERCISE_CATEGORY_RULES[ex.category];
          const rirMin = ex.targetRirMin ?? rule.recommendedRirMin;
          const rirMax = ex.targetRirMax ?? rule.recommendedRirMax;
          const resType = ex.resistanceType ?? inferDefaultResistanceType(ex.name);
          const isBodyweight = resType === 'bodyweight';
          const unit = ex.weightUnit ?? 'kg';
          const baseWeight = ex.baseWeight ?? 0;

          return (
            <div
              key={ex.id}
              data-testid={`routine-exercise-card-${ex.id}`}
              className={`rounded-2xl border p-3.5 transition ${RESISTANCE_TYPE_META[resType].cardClass}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[11px] font-bold text-zinc-500 tabular-nums">
                      {idx + 1}.
                    </span>
                    {ex.tierLabel && (
                      <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {ex.tierLabel}
                      </span>
                    )}
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${RESISTANCE_TYPE_META[resType].badgeClass}`}
                    >
                      {isBodyweight
                        ? formatBodyweightBadgeLabel(userBodyWeightKg, baseWeight, unit)
                        : RESISTANCE_TYPE_META[resType].shortLabel}
                    </span>
                    <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      {MUSCLE_VOLUME_LANDMARKS[ex.primaryMuscle].shortKo} 1.0
                    </span>
                    {ex.secondaryMuscles.map((sec) => (
                      <span
                        key={sec}
                        className="rounded-md bg-zinc-800/70 px-1.5 py-0.5 text-[10px] text-zinc-400"
                      >
                        {MUSCLE_VOLUME_LANDMARKS[sec].shortKo} 0.5
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-bold text-zinc-100">{ex.name}</h3>
                    {ex.machineBrand && (
                      <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        [{ex.machineBrand}]
                      </span>
                    )}
                    {unit === 'lb' && (
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-300">
                        lb
                      </span>
                    )}
                    {ex.isUnilateral && (
                      <span className="rounded bg-violet-500/15 px-1.5 py-0.5 text-[10px] font-bold text-violet-300">
                        {UNILATERAL_MODE_META[ex.unilateralMode ?? 'per_side'].shortPrefix}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-zinc-400 tabular-nums">
                    권장 {rirMin}–{rirMax} RIR · 휴식 {formatSeconds(ex.restSeconds)}
                  </p>
                  {ex.note && <p className="mt-0.5 text-[10px] text-zinc-500">{ex.note}</p>}
                </div>
              </div>

              {/* 4-Column Read-Only Target Spec Summary (Override via '수정' modal) */}
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                  <div className="text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap">
                    {isBodyweight ? `추가(+${unit})` : `기준(${unit})`}
                  </div>
                  <div className="mt-0.5 text-xs font-extrabold tabular-nums text-emerald-300">
                    {isBodyweight && baseWeight === 0
                      ? '맨몸'
                      : formatWeightValue(
                          baseWeight,
                          unit,
                          ex.isUnilateral,
                          ex.unilateralMode ?? 'per_side'
                        )}
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                  <div className="text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap">
                    목표 세트
                  </div>
                  <div className="mt-0.5 text-xs font-bold tabular-nums text-zinc-100">
                    {ex.targetSets}세트
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                  <div className="text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap">
                    목표 횟수
                  </div>
                  <div className="mt-0.5 text-xs font-bold tabular-nums text-zinc-100">
                    {ex.targetRepRange}회
                  </div>
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5 text-center">
                  <div className="text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap">
                    휴식(초)
                  </div>
                  <div className="mt-0.5 text-xs font-bold tabular-nums text-zinc-100">
                    {ex.restSeconds}초
                  </div>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-zinc-800/80 pt-2">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveExerciseInRoutine(activeRoutine.id, ex.id, 'up')}
                    aria-label="위로 이동"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 disabled:opacity-30 active:bg-zinc-800"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === activeRoutine.exercises.length - 1}
                    onClick={() => moveExerciseInRoutine(activeRoutine.id, ex.id, 'down')}
                    aria-label="아래로 이동"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-300 disabled:opacity-30 active:bg-zinc-800"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid={`routine-exercise-edit-${ex.id}`}
                    onClick={() => {
                      setEditingRoutineExercise(ex);
                      setFormModalMode('override_routine');
                    }}
                    className="flex h-9 items-center gap-1 rounded-lg bg-zinc-800 px-3 text-xs font-semibold text-zinc-200 active:bg-zinc-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    수정
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteExerciseFromRoutine(activeRoutine.id, ex.id)}
                    aria-label="종목 삭제"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400 active:bg-rose-500/20"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Exercise from Card Deck CTA */}
      <button
        type="button"
        data-testid="open-deck-picker-btn"
        onClick={() => setDeckPickerOpen(true)}
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 active:scale-[0.99] transition"
      >
        <Plus className="h-5 w-5" />
        {activeRoutine.name}에 종목 카드 조립
      </button>

      {/* Card Deck Assembly Modal */}
      <ExerciseDeckPickerModal
        open={deckPickerOpen}
        routineName={activeRoutine.name}
        exerciseDeck={exerciseDeck}
        userBodyWeightKg={userBodyWeightKg}
        onClose={() => setDeckPickerOpen(false)}
        onSelectCard={(card) => {
          assembleCardIntoRoutine(activeRoutine.id, card.id);
          setDeckPickerOpen(false);
        }}
        onCreateNewCard={() => {
          setDeckPickerOpen(false);
          setEditingRoutineExercise(null);
          setFormModalMode('create_and_assemble');
        }}
      />

      {/* Shared Exercise Form Modal (Create New Card & Assemble OR Routine Override) */}
      <ExerciseCardFormModal
        open={formModalMode !== null}
        mode={formModalMode ?? 'create_and_assemble'}
        initialValue={formModalMode === 'override_routine' ? editingRoutineExercise : null}
        defaultPrimaryMuscle={isLowerDefault ? 'quads' : 'chest'}
        userBodyWeightKg={userBodyWeightKg}
        routineName={activeRoutine.name}
        onClose={() => {
          setFormModalMode(null);
          setEditingRoutineExercise(null);
        }}
        onSubmit={handleFormModalSubmit}
      />

      {/* Delete Routine Confirmation Modal */}
      {pendingDeleteRoutine && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-routine-dialog-title"
          data-testid="delete-routine-confirm-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4"
        >
          <div className="w-full max-w-xs rounded-2xl border border-zinc-800 bg-slate-950 p-4 shadow-2xl space-y-3">
            <h2 id="delete-routine-dialog-title" className="text-sm font-bold text-slate-50">
              삭제하시겠습니까?
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              &ldquo;{pendingDeleteRoutine.name}&rdquo; 루틴을 삭제합니다. (기존 운동 기록은 유지됩니다)
            </p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                data-testid="cancel-delete-routine-btn"
                onClick={() => setPendingDeleteRoutine(null)}
                className="flex-1 h-10 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300"
              >
                취소
              </button>
              <button
                type="button"
                data-testid="confirm-delete-routine-btn"
                onClick={() => {
                  deleteRoutineDay(pendingDeleteRoutine.id);
                  setPendingDeleteRoutine(null);
                }}
                className="flex-1 h-10 rounded-xl bg-red-500 text-xs font-bold text-white"
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

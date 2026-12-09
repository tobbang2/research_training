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
  Sliders,
  Sparkles,
  Tag,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {
  getNextCyclicRoutineId,
  useWorkoutStore,
  type ExerciseTemplate,
  type TrainingMaxMap,
} from '../store/useWorkoutStore';
import {
  EXERCISE_CATEGORY_RULES,
  FRACTIONAL_SET_WEIGHTS,
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  type ExerciseCategory,
  type MuscleGroupId,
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
  POPULAR_MACHINE_BRANDS,
  RESISTANCE_TYPES,
  RESISTANCE_TYPE_META,
  UNILATERAL_MODE_META,
  formatBodyweightBadgeLabel,
  formatWeightValue,
  getEffectiveBodyWeightKg,
  inferDefaultResistanceType,
  type ResistanceType,
  type UnilateralMode,
  type WeightUnit,
} from '../constants/equipmentSpecs';
import { formatSeconds } from '../utils/audioAlert';
import { ScienceInfoButton } from './ScienceInfoButton';
import type { RoutinesSubTab } from '../types/navigation';

interface ExerciseFormState {
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  baseWeight: string;
  targetSets: string;
  targetRepRange: string;
  restSeconds: string;
  resistanceType: ResistanceType;
  weightUnit: WeightUnit;
  isUnilateral: boolean;
  unilateralMode: UnilateralMode;
  machineBrand: string;
  note: string;
}

const DEFAULT_FORM: ExerciseFormState = {
  name: '',
  category: 'compound',
  primaryMuscle: 'chest',
  secondaryMuscles: ['triceps'],
  baseWeight: '0',
  targetSets: '3',
  targetRepRange: '8–12',
  restSeconds: '150',
  resistanceType: 'free_weight',
  weightUnit: 'kg',
  isUnilateral: false,
  unilateralMode: 'per_side',
  machineBrand: '',
  note: '',
};

function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  const singleDot =
    dotIdx === -1
      ? cleaned
      : cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
  if (singleDot.length > 1 && singleDot.startsWith('0') && singleDot[1] !== '.') {
    return singleDot.replace(/^0+/, '') || '0';
  }
  return singleDot;
}

function sanitizeIntegerInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length > 1 && digits.startsWith('0')) {
    return digits.replace(/^0+/, '') || '0';
  }
  return digits;
}

function InlineDraftInput({
  id,
  value,
  inputMode,
  sanitize,
  defaultOnEmpty,
  onCommit,
  ariaLabel,
  className,
  placeholder,
  dataTestId,
}: {
  id: string;
  value: string;
  inputMode: 'decimal' | 'numeric' | 'text';
  sanitize?: (val: string) => string;
  defaultOnEmpty: string;
  onCommit: (val: string) => void;
  ariaLabel: string;
  className: string;
  placeholder?: string;
  dataTestId?: string;
}) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value);
    }
  }, [value, focused]);

  return (
    <input
      id={id}
      data-testid={dataTestId}
      type="text"
      inputMode={inputMode}
      value={draft}
      placeholder={placeholder}
      onFocus={() => setFocused(true)}
      onChange={(e) => {
        const next = sanitize ? sanitize(e.target.value) : e.target.value;
        setDraft(next);
      }}
      onBlur={() => {
        setFocused(false);
        const trimmed = draft.trim();
        const finalVal = trimmed === '' ? defaultOnEmpty : trimmed;
        setDraft(finalVal);
        onCommit(finalVal);
      }}
      aria-label={ariaLabel}
      className={className}
    />
  );
}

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
  const addExerciseToRoutine = useWorkoutStore((s) => s.addExerciseToRoutine);
  const updateExerciseInRoutine = useWorkoutStore((s) => s.updateExerciseInRoutine);
  const updateExerciseEquipmentSpec = useWorkoutStore((s) => s.updateExerciseEquipmentSpec);
  const deleteExerciseFromRoutine = useWorkoutStore((s) => s.deleteExerciseFromRoutine);
  const moveExerciseInRoutine = useWorkoutStore((s) => s.moveExerciseInRoutine);
  const resetRoutinesToDefault = useWorkoutStore((s) => s.resetRoutinesToDefault);

  const [selectedDayId, setSelectedDayId] = useState(routines[0]?.id ?? 'upper_a');
  const [modalOpen, setModalOpen] = useState(false);
  const [presetToast, setPresetToast] = useState<string | null>(null);
  const [familyFilter, setFamilyFilter] = useState<'all' | ProgramFamily>('all');
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [form, setForm] = useState<ExerciseFormState>(DEFAULT_FORM);
  const [resistanceTypeTouched, setResistanceTypeTouched] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  // Inline routine rename state
  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [editingDayName, setEditingDayName] = useState('');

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
    const map: Partial<Record<MuscleGroupId, number>> = {};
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

  const openAddModal = () => {
    setEditingExerciseId(null);
    setResistanceTypeTouched(false);
    const isLower =
      selectedDayId.toLowerCase().includes('lower') ||
      selectedDayId.toLowerCase().includes('legs');
    setForm({
      ...DEFAULT_FORM,
      primaryMuscle: isLower ? 'quads' : 'chest',
      secondaryMuscles: isLower ? ['glutes'] : ['triceps'],
    });
    setModalOpen(true);
  };

  const openEditModal = (ex: ExerciseTemplate) => {
    setEditingExerciseId(ex.id);
    setResistanceTypeTouched(true);
    setForm({
      name: ex.name,
      category: ex.category,
      primaryMuscle: ex.primaryMuscle,
      secondaryMuscles: [...ex.secondaryMuscles],
      baseWeight: String(ex.baseWeight ?? 0),
      targetSets: String(ex.targetSets),
      targetRepRange: ex.targetRepRange,
      restSeconds: String(ex.restSeconds),
      resistanceType: ex.resistanceType ?? inferDefaultResistanceType(ex.name),
      weightUnit: ex.weightUnit ?? 'kg',
      isUnilateral: Boolean(ex.isUnilateral),
      unilateralMode: ex.unilateralMode ?? 'per_side',
      machineBrand: ex.machineBrand ?? '',
      note: ex.note ?? '',
    });
    setModalOpen(true);
  };

  const handleCategoryChange = (cat: ExerciseCategory) => {
    setForm((prev) => ({
      ...prev,
      category: cat,
      restSeconds: String(EXERCISE_CATEGORY_RULES[cat].defaultRestSeconds),
    }));
  };

  const toggleSecondaryMuscle = (muscleId: MuscleGroupId) => {
    if (muscleId === form.primaryMuscle) return;
    setForm((prev) => ({
      ...prev,
      secondaryMuscles: prev.secondaryMuscles.includes(muscleId)
        ? prev.secondaryMuscles.filter((m) => m !== muscleId)
        : [...prev.secondaryMuscles, muscleId],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = form.name.trim();
    if (!trimmed || !activeRoutine) return;

    const parsedBaseWeight = form.baseWeight.trim() === '' ? 0 : parseFloat(form.baseWeight);
    const parsedTargetSets = form.targetSets.trim() === '' ? 3 : parseInt(form.targetSets, 10);
    const parsedRestSeconds = form.restSeconds.trim() === '' ? 90 : parseInt(form.restSeconds, 10);

    const payload: Omit<ExerciseTemplate, 'id'> = {
      name: trimmed,
      category: form.category,
      primaryMuscle: form.primaryMuscle,
      secondaryMuscles: form.secondaryMuscles.filter((m) => m !== form.primaryMuscle),
      baseWeight: Math.max(0, Number.isFinite(parsedBaseWeight) ? parsedBaseWeight : 0),
      targetSets: Math.max(1, Math.min(12, Number.isFinite(parsedTargetSets) ? parsedTargetSets : 3)),
      targetRepRange: form.targetRepRange.trim() || '10',
      restSeconds: Math.max(30, Math.min(360, Number.isFinite(parsedRestSeconds) ? parsedRestSeconds : 90)),
      resistanceType: form.resistanceType,
      weightUnit: form.weightUnit,
      isUnilateral: form.isUnilateral,
      unilateralMode: form.unilateralMode,
      machineBrand: form.machineBrand.trim() || undefined,
      note: form.note.trim() || undefined,
    };

    if (editingExerciseId) {
      updateExerciseInRoutine(activeRoutine.id, editingExerciseId, payload);
    } else {
      addExerciseToRoutine(activeRoutine.id, payload);
    }
    setModalOpen(false);
  };

  if (!activeRoutine) return null;

  // =========================================================================
  // SUB-TAB 2: [프로그램] — 12종 글로벌 프리셋 자동 파라미터 연동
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
  // SUB-TAB 3: [분할·순환] — 2/3/4/자유 분할 전환, NEXT 자동 배지, 루틴명 편집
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

        {/* Routine Order & Inline Rename List */}
        <section className="rounded-3xl border border-slate-800 bg-slate-900/70 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold text-slate-200">
                현재 순환 루틴 목록 ({routines.length}개)
              </h2>
              <p className="text-[11px] text-slate-400">
                연필 아이콘을 눌러 루틴 이름을 자유롭게 수정할 수 있습니다
              </p>
            </div>
            <button
              type="button"
              onClick={() => addRoutineDay(`루틴 ${routines.length + 1}`)}
              data-testid="split-add-routine-btn"
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-emerald-500 px-2.5 text-[11px] font-bold text-slate-950 active:scale-95"
            >
              <Plus className="h-3.5 w-3.5" />
              추가
            </button>
          </div>

          <div className="space-y-2">
            {routines.map((day, idx) => {
              const isNext = nextCyclicId === day.id;
              const isEditing = editingDayId === day.id;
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
                        <button
                          type="button"
                          onClick={() => beginInlineRename(day.id, day.name)}
                          aria-label={`${day.name} 이름 수정`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-emerald-300"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        {routines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => deleteRoutineDay(day.id)}
                            aria-label={`${day.name} 삭제`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  // =========================================================================
  // SUB-TAB 4: [기구·무게 설정] — 종목별 저항방식 · kg/lb · 편측 · 브랜드 태그
  // =========================================================================
  if (subTab === 'equipment') {
    return (
      <div className="space-y-4 pb-6">
        <div>
          <h1 className="flex items-center gap-1.5 text-lg font-bold text-slate-50">
            <Wrench className="h-5 w-5 text-emerald-400" />
            기구 · 무게 세부 설정
          </h1>
          <p className="text-xs text-slate-400">
            종목별로 1회만 설정해 두면 운동 화면에 자동 연동됩니다 (타 센터 기구 토글은 운동 카드에 제공)
          </p>
        </div>

        {/* Routine Day Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {routines.map((day) => {
            const isSelected = day.id === activeRoutine.id;
            return (
              <button
                key={day.id}
                type="button"
                onClick={() => setSelectedDayId(day.id)}
                className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                    : 'border-slate-800 bg-slate-900 text-slate-300'
                }`}
              >
                {day.name} ({day.exercises.length})
              </button>
            );
          })}
        </div>

        {/* Exercise Equipment Cards */}
        <div className="space-y-3">
          {activeRoutine.exercises.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-6 text-center text-xs text-slate-500">
              이 루틴에 등록된 종목이 없습니다. [루틴 구성]에서 종목을 추가해 주세요.
            </div>
          ) : (
            activeRoutine.exercises.map((ex, idx) => {
              const resType = ex.resistanceType ?? inferDefaultResistanceType(ex.name);
              const unit = ex.weightUnit ?? 'kg';
              const isUni = Boolean(ex.isUnilateral);
              const uniMode = ex.unilateralMode ?? 'per_side';
              const brand = ex.machineBrand ?? '';

              return (
                <section
                  key={ex.id}
                  data-testid={`equipment-card-${ex.id}`}
                  className={`rounded-3xl border p-3.5 space-y-3 transition ${RESISTANCE_TYPE_META[resType].cardClass}`}
                >
                  {/* Title + Live Preview Pill */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                          #{idx + 1}
                        </span>
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${RESISTANCE_TYPE_META[resType].badgeClass}`}
                        >
                          {RESISTANCE_TYPE_META[resType].shortLabel}
                        </span>
                        {brand && (
                          <span className="inline-flex items-center gap-0.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            <Tag className="h-2.5 w-2.5" />
                            {brand}
                          </span>
                        )}
                      </div>
                      <h2 className="text-sm font-bold text-slate-50 leading-snug">{ex.name}</h2>
                    </div>

                    <span className="shrink-0 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-emerald-300">
                      {formatWeightValue(unit === 'lb' ? 90 : 40, unit, isUni, uniMode)}
                    </span>
                  </div>

                  {/* 1. 저항 방식 */}
                  <div>
                    <div className="text-[10px] font-bold text-slate-400 mb-1.5">저항 방식</div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {RESISTANCE_TYPES.map((type) => {
                        const active = resType === type;
                        return (
                          <button
                            key={type}
                            type="button"
                            onClick={() =>
                              updateExerciseEquipmentSpec(activeRoutine.id, ex.id, {
                                resistanceType: type,
                              })
                            }
                            className={`h-8 rounded-xl border px-2 text-[11px] font-bold transition active:scale-95 ${
                              active
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {RESISTANCE_TYPE_META[type].label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 2. 중량 단위 (kg / lb) + 편측 표기 토글 */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2">
                      <div className="text-[10px] font-bold text-slate-400 mb-1.5">중량 단위</div>
                      <div className="grid grid-cols-2 gap-1">
                        {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                          <button
                            key={u}
                            type="button"
                            onClick={() =>
                              updateExerciseEquipmentSpec(activeRoutine.id, ex.id, {
                                weightUnit: u,
                              })
                            }
                            className={`h-8 rounded-lg text-xs font-extrabold transition ${
                              unit === u
                                ? 'bg-emerald-500 text-slate-950'
                                : 'bg-slate-900 text-slate-400'
                            }`}
                          >
                            {u === 'kg' ? 'kg' : 'lb (파운드)'}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-800 bg-slate-950 p-2 flex flex-col justify-between">
                      <div className="text-[10px] font-bold text-slate-400">
                        원암·원레그 편측 표기
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isUni}
                        onClick={() =>
                          updateExerciseEquipmentSpec(activeRoutine.id, ex.id, {
                            isUnilateral: !isUni,
                          })
                        }
                        className={`mt-1.5 flex h-8 w-full items-center justify-between rounded-lg border px-2.5 text-[11px] font-bold transition ${
                          isUni
                            ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                            : 'border-slate-800 bg-slate-900 text-slate-400'
                        }`}
                      >
                        <span>{isUni ? '편측 표기 ON' : '양측 기본'}</span>
                        <span
                          className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 ${
                            isUni ? 'bg-sky-400 justify-end' : 'bg-slate-700 justify-start'
                          }`}
                        >
                          <span className="h-3 w-3 rounded-full bg-slate-950" />
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Unilateral Mode Selector when ON */}
                  {isUni && (
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['one_arm', 'one_leg', 'per_side'] as UnilateralMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() =>
                            updateExerciseEquipmentSpec(activeRoutine.id, ex.id, {
                              unilateralMode: m,
                            })
                          }
                          className={`rounded-xl border py-1.5 text-center text-[10px] font-bold transition ${
                            uniMode === m
                              ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                              : 'border-slate-800 bg-slate-950 text-slate-400'
                          }`}
                        >
                          <div>{UNILATERAL_MODE_META[m].shortPrefix}</div>
                          <div className="text-[9px] opacity-75">
                            {UNILATERAL_MODE_META[m].example}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* 3. 머신 브랜드/메모 태그 */}
                  <div>
                    <label
                      htmlFor={`brand-${ex.id}`}
                      className="block text-[10px] font-bold text-slate-400 mb-1"
                    >
                      머신 브랜드 / 메모 태그 (예: 뉴텍, 인사이트, 해머스트랭스)
                    </label>
                    <input
                      id={`brand-${ex.id}`}
                      type="text"
                      value={brand}
                      onChange={(e) =>
                        updateExerciseEquipmentSpec(activeRoutine.id, ex.id, {
                          machineBrand: e.target.value,
                        })
                      }
                      placeholder="브랜드 또는 기구 특징 입력"
                      className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs font-semibold text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {POPULAR_MACHINE_BRANDS.map((chip) => {
                        const selected = brand === chip;
                        return (
                          <button
                            key={chip}
                            type="button"
                            onClick={() =>
                              updateExerciseEquipmentSpec(activeRoutine.id, ex.id, {
                                machineBrand: selected ? '' : chip,
                              })
                            }
                            className={`rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition ${
                              selected
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                                : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {chip}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // SUB-TAB 1: [루틴 구성] (Default)
  // =========================================================================
  return (
    <div className="space-y-4 pb-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-zinc-50">루틴 구성</h1>
          <p className="text-xs text-zinc-400">
            루틴명 인라인 수정 · 종목 순서/목표/휴식 편집
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onChangeSubTab('programs')}
            className="flex h-9 items-center gap-1 rounded-xl bg-emerald-500 px-3 text-xs font-bold text-slate-950 active:scale-95 transition"
          >
            <BookMarked className="h-3.5 w-3.5" />
            12종 프로그램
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
            맞춤 3세트 압축 상·하체 기본 프리셋으로 초기화할까요? (기존 운동 기록은 유지됩니다)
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

      {/* Active Program & Quick Sub-tab Bar */}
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
              <Sliders className="h-3 w-3 text-emerald-400" />
              기구 설정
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

      {/* Routine Day Tabs with Inline Pencil Edit & NEXT Badge */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {routines.map((day) => {
            const isSelected = day.id === activeRoutine.id;
            const isNext = nextCyclicId === day.id;
            const isEditing = editingDayId === day.id;

            if (isEditing) {
              return (
                <div
                  key={day.id}
                  className="flex shrink-0 items-center gap-1 rounded-xl border border-emerald-500 bg-slate-900 px-2 py-1"
                >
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
                    className="w-28 bg-transparent text-xs font-bold text-slate-50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={commitInlineRename}
                    aria-label="루틴 이름 저장"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-emerald-500 text-slate-950"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingDayId(null)}
                    aria-label="루틴 이름 수정 취소"
                    className="flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-slate-300"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={day.id}
                className={`flex shrink-0 items-center gap-1 rounded-xl border px-2.5 py-2 transition ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500 text-zinc-950'
                    : 'border-zinc-800 bg-zinc-900 text-zinc-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedDayId(day.id)}
                  className="flex items-center gap-1.5 text-xs font-bold"
                >
                  <span>{day.name}</span>
                  {isNext && (
                    <span
                      className={`rounded px-1 py-0.5 text-[9px] font-extrabold leading-none ${
                        isSelected
                          ? 'bg-zinc-950 text-emerald-400'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      NEXT
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => beginInlineRename(day.id, day.name)}
                  aria-label={`${day.name} 이름 수정`}
                  className={`ml-0.5 flex h-5 w-5 items-center justify-center rounded-md transition ${
                    isSelected
                      ? 'text-zinc-900 hover:bg-zinc-950/15'
                      : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => addRoutineDay(`루틴 ${routines.length + 1}`)}
            aria-label="새 루틴 데이 추가"
            className="flex h-9 shrink-0 items-center gap-1 rounded-xl border border-dashed border-zinc-700 bg-zinc-950 px-2.5 text-xs font-semibold text-zinc-400 hover:text-zinc-200"
          >
            <Plus className="h-3.5 w-3.5" />
            추가
          </button>
        </div>

        {/* Selected Routine Day Header */}
        <div className="flex items-center justify-between rounded-xl border border-zinc-800/80 bg-zinc-900/40 px-3 py-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-bold text-zinc-100">{activeRoutine.name}</span>
              <button
                type="button"
                onClick={() => beginInlineRename(activeRoutine.id, activeRoutine.name)}
                aria-label="선택된 루틴 이름 편집"
                className="inline-flex items-center gap-0.5 rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-300"
              >
                <Pencil className="h-2.5 w-2.5" />
                이름 수정
              </button>
            </div>
            <p className="text-[11px] text-zinc-400">{activeRoutine.subtitle}</p>
          </div>
          {routines.length > 1 && (
            <button
              type="button"
              onClick={() => deleteRoutineDay(activeRoutine.id)}
              aria-label="루틴 탭 삭제"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-500 hover:bg-rose-500/10 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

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
            <span className="text-[11px] text-zinc-500">아래에서 종목을 추가해 주세요.</span>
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

      {/* Exercises List */}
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

              {/* 4-Column Inline Preset Row: [기준 중량] · [목표 세트] · [목표 횟수] · [휴식(초)] */}
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5">
                  <label
                    htmlFor={`inline-basew-${ex.id}`}
                    className="block text-center text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap"
                  >
                    {isBodyweight ? `추가(+${unit})` : `기준(${unit})`}
                  </label>
                  <InlineDraftInput
                    id={`inline-basew-${ex.id}`}
                    dataTestId={`base-weight-input-${ex.id}`}
                    inputMode="decimal"
                    sanitize={sanitizeDecimalInput}
                    value={String(baseWeight)}
                    defaultOnEmpty="0"
                    placeholder="0"
                    onCommit={(val) => {
                      const v = parseFloat(val);
                      updateExerciseInRoutine(activeRoutine.id, ex.id, {
                        baseWeight: Number.isNaN(v) ? 0 : Math.max(0, v),
                      });
                    }}
                    ariaLabel={`${ex.name} ${isBodyweight ? '추가 중량' : '기준 중량'} (${unit})`}
                    className="mt-0.5 w-full bg-transparent text-center text-xs font-extrabold tabular-nums text-emerald-300 focus:outline-none"
                  />
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5">
                  <label
                    htmlFor={`inline-sets-${ex.id}`}
                    className="block text-center text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap"
                  >
                    목표 세트
                  </label>
                  <InlineDraftInput
                    id={`inline-sets-${ex.id}`}
                    inputMode="numeric"
                    sanitize={sanitizeIntegerInput}
                    value={String(ex.targetSets)}
                    defaultOnEmpty="3"
                    onCommit={(val) => {
                      const v = parseInt(val, 10);
                      updateExerciseInRoutine(activeRoutine.id, ex.id, {
                        targetSets: Number.isNaN(v) ? 3 : Math.max(1, Math.min(12, v)),
                      });
                    }}
                    ariaLabel={`${ex.name} 목표 세트`}
                    className="mt-0.5 w-full bg-transparent text-center text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5">
                  <label
                    htmlFor={`inline-reps-${ex.id}`}
                    className="block text-center text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap"
                  >
                    목표 횟수
                  </label>
                  <InlineDraftInput
                    id={`inline-reps-${ex.id}`}
                    inputMode="numeric"
                    value={ex.targetRepRange}
                    defaultOnEmpty="10"
                    onCommit={(val) => {
                      updateExerciseInRoutine(activeRoutine.id, ex.id, {
                        targetRepRange: val || '10',
                      });
                    }}
                    ariaLabel={`${ex.name} 목표 횟수`}
                    className="mt-0.5 w-full bg-transparent text-center text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
                </div>
                <div className="rounded-xl border border-zinc-800/90 bg-zinc-950/75 px-1.5 py-1.5">
                  <label
                    htmlFor={`inline-rest-${ex.id}`}
                    className="block text-center text-[9.5px] font-semibold text-zinc-400 whitespace-nowrap"
                  >
                    휴식(초)
                  </label>
                  <InlineDraftInput
                    id={`inline-rest-${ex.id}`}
                    inputMode="numeric"
                    sanitize={sanitizeIntegerInput}
                    value={String(ex.restSeconds)}
                    defaultOnEmpty="90"
                    onCommit={(val) => {
                      const v = parseInt(val, 10);
                      updateExerciseInRoutine(activeRoutine.id, ex.id, {
                        restSeconds: Number.isNaN(v) ? 90 : Math.max(30, Math.min(360, v)),
                      });
                    }}
                    ariaLabel={`${ex.name} 휴식 초`}
                    className="mt-0.5 w-full bg-transparent text-center text-xs font-bold tabular-nums text-zinc-100 focus:outline-none"
                  />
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
                    onClick={() => openEditModal(ex)}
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

      {/* Add Exercise CTA */}
      <button
        type="button"
        onClick={openAddModal}
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 active:scale-[0.99] transition"
      >
        <Plus className="h-5 w-5" />
        {activeRoutine.name}에 종목 추가
      </button>

      {/* Bottom Sheet Modal for Add/Edit Exercise */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/80">
          <div className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-slate-950 p-4 safe-bottom">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-base font-bold text-zinc-50">
                {editingExerciseId ? '종목 수정' : '새 종목 추가'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="닫기"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">종목명</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => {
                    const nextName = e.target.value;
                    setForm((p) => ({
                      ...p,
                      name: nextName,
                      resistanceType:
                        !editingExerciseId && !resistanceTypeTouched
                          ? inferDefaultResistanceType(nextName)
                          : p.resistanceType,
                    }));
                  }}
                  placeholder="예: 턱걸이, 딥스, 케이블 페이스풀"
                  className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {/* Equipment Specs inside Edit Modal */}
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 space-y-2.5">
                <div className="text-[11px] font-bold text-emerald-400">기구 · 무게 스펙</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {RESISTANCE_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        setResistanceTypeTouched(true);
                        setForm((p) => ({ ...p, resistanceType: type }));
                      }}
                      className={`h-8 rounded-lg border text-[11px] font-bold transition ${
                        form.resistanceType === type
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                          : 'border-slate-800 bg-slate-950 text-slate-400'
                      }`}
                    >
                      {RESISTANCE_TYPE_META[type].label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1">
                    {(['kg', 'lb'] as WeightUnit[]).map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, weightUnit: u }))}
                        className={`h-7 rounded-lg text-xs font-bold ${
                          form.weightUnit === u
                            ? 'bg-emerald-500 text-slate-950'
                            : 'text-slate-400'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, isUnilateral: !p.isUnilateral }))}
                    className={`h-9 rounded-xl border text-xs font-bold ${
                      form.isUnilateral
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-800 bg-slate-950 text-slate-400'
                    }`}
                  >
                    {form.isUnilateral ? '편측 표기 ON' : '편측 표기 OFF'}
                  </button>
                </div>
                <input
                  type="text"
                  value={form.machineBrand}
                  onChange={(e) => setForm((p) => ({ ...p, machineBrand: e.target.value }))}
                  placeholder="머신 브랜드 태그 (예: 뉴텍, 인사이트, 해머스트랭스)"
                  className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  운동 유형 (RIR · 휴식 자동 적용)
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(['axial_compound', 'compound', 'isolation'] as ExerciseCategory[]).map((cat) => {
                    const rule = EXERCISE_CATEGORY_RULES[cat];
                    const active = form.category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleCategoryChange(cat)}
                        className={`rounded-xl border p-2 text-center transition ${
                          active
                            ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                            : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                        }`}
                      >
                        <div className="text-xs font-bold">{rule.shortLabelKo}</div>
                        <div className="text-[10px] opacity-80">
                          {rule.recommendedRirMin}–{rule.recommendedRirMax} RIR
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  주동근 (직접 1.0 세트)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_GROUP_ORDER.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          primaryMuscle: m,
                          secondaryMuscles: p.secondaryMuscles.filter((s) => s !== m),
                        }))
                      }
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                        form.primaryMuscle === m
                          ? 'bg-emerald-500 text-zinc-950'
                          : 'bg-zinc-900 border border-zinc-800 text-zinc-300'
                      }`}
                    >
                      {MUSCLE_VOLUME_LANDMARKS[m].shortKo}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">
                  협력근 (간접 0.5 세트 · 다중 선택)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_GROUP_ORDER.filter((m) => m !== form.primaryMuscle).map((m) => {
                    const selected = form.secondaryMuscles.includes(m);
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => toggleSecondaryMuscle(m)}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                          selected
                            ? 'bg-sky-500/20 border border-sky-400 text-sky-300'
                            : 'bg-zinc-900 border border-zinc-800 text-zinc-400'
                        }`}
                      >
                        {MUSCLE_VOLUME_LANDMARKS[m].shortKo}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap">
                    {form.resistanceType === 'bodyweight'
                      ? `추가 중량(+${form.weightUnit})`
                      : `기준 중량(${form.weightUnit})`}
                  </label>
                  <input
                    data-testid="modal-base-weight-input"
                    type="text"
                    inputMode="decimal"
                    value={form.baseWeight}
                    placeholder="0"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        baseWeight: sanitizeDecimalInput(e.target.value),
                      }))
                    }
                    onBlur={() =>
                      setForm((p) => ({
                        ...p,
                        baseWeight: p.baseWeight.trim() === '' ? '0' : p.baseWeight.trim(),
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-2 text-center text-sm font-bold tabular-nums text-emerald-300"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap">
                    목표 세트
                  </label>
                  <input
                    data-testid="modal-target-sets-input"
                    type="text"
                    inputMode="numeric"
                    value={form.targetSets}
                    placeholder="3"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        targetSets: sanitizeIntegerInput(e.target.value),
                      }))
                    }
                    onBlur={() =>
                      setForm((p) => {
                        const raw = p.targetSets.trim();
                        if (raw === '') return { ...p, targetSets: '3' };
                        const n = Math.max(1, Math.min(12, parseInt(raw, 10) || 3));
                        return { ...p, targetSets: String(n) };
                      })
                    }
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-2 text-center text-sm font-bold tabular-nums text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap">
                    목표 횟수
                  </label>
                  <input
                    data-testid="modal-target-reps-input"
                    type="text"
                    inputMode="numeric"
                    value={form.targetRepRange}
                    placeholder="10"
                    onChange={(e) => setForm((p) => ({ ...p, targetRepRange: e.target.value }))}
                    onBlur={() =>
                      setForm((p) => ({
                        ...p,
                        targetRepRange: p.targetRepRange.trim() === '' ? '10' : p.targetRepRange,
                      }))
                    }
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-1.5 text-center text-sm font-bold text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap">
                    휴식(초)
                  </label>
                  <input
                    data-testid="modal-rest-seconds-input"
                    type="text"
                    inputMode="numeric"
                    value={form.restSeconds}
                    placeholder="90"
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        restSeconds: sanitizeIntegerInput(e.target.value),
                      }))
                    }
                    onBlur={() =>
                      setForm((p) => {
                        const raw = p.restSeconds.trim();
                        if (raw === '') return { ...p, restSeconds: '90' };
                        const n = Math.max(30, Math.min(360, parseInt(raw, 10) || 90));
                        return { ...p, restSeconds: String(n) };
                      })
                    }
                    className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-1.5 text-center text-sm font-bold tabular-nums text-zinc-100"
                  />
                </div>
              </div>
              {form.resistanceType === 'bodyweight' && (
                <p className="text-[11px] text-cyan-300/90">
                  맨몸운동은 추가 중량을 0 또는 빈칸으로 두면 순수 맨몸(저장 체중{' '}
                  {getEffectiveBodyWeightKg(userBodyWeightKg)}kg, 미입력 시 기본 75kg)으로 총 톤수와 내공이 계산됩니다.
                </p>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1">메모 (선택)</label>
                <input
                  type="text"
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                  placeholder="예: 최대 신장 1초 정지"
                  className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100"
                />
              </div>

              <button
                type="submit"
                className="h-12 w-full rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 active:scale-[0.99]"
              >
                {editingExerciseId ? '변경 사항 저장' : '종목 추가하기'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

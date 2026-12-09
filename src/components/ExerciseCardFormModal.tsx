import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  EXERCISE_CATEGORY_RULES,
  MUSCLE_GROUP_ORDER,
  MUSCLE_VOLUME_LANDMARKS,
  type ExerciseCategory,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import {
  POPULAR_MACHINE_BRANDS,
  RESISTANCE_TYPES,
  RESISTANCE_TYPE_META,
  UNILATERAL_MODE_META,
  getEffectiveBodyWeightKg,
  inferDefaultResistanceType,
  type ResistanceType,
  type UnilateralMode,
  type WeightUnit,
} from '../constants/equipmentSpecs';
import type { ExerciseCard, ExerciseTemplate } from '../store/useWorkoutStore';

export interface ExerciseFormPayload {
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  baseWeight: number;
  targetSets: number;
  targetRepRange: string;
  restSeconds: number;
  resistanceType: ResistanceType;
  weightUnit: WeightUnit;
  isUnilateral: boolean;
  unilateralMode: UnilateralMode;
  machineBrand?: string;
  note?: string;
}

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

interface FieldErrors {
  name?: boolean;
  baseWeight?: boolean;
  targetSets?: boolean;
  targetRepRange?: boolean;
  restSeconds?: boolean;
}

const ERROR_INPUT_CLASS = 'border-red-500 ring-1 ring-red-500 bg-red-500/10';
const NORMAL_INPUT_CLASS = 'border-zinc-800 bg-zinc-900';

function sanitizeDecimalInput(raw: string): string {
  if (raw === '') return '';
  const cleaned = raw.replace(/[^0-9.]/g, '');
  if (cleaned === '') return '';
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
  if (raw === '') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits === '') return '';
  if (digits.length > 1 && digits.startsWith('0')) {
    return digits.replace(/^0+/, '') || '0';
  }
  return digits;
}

function createBlankForm(defaultPrimary: MuscleGroupId = 'chest'): ExerciseFormState {
  return {
    name: '',
    category: 'compound',
    primaryMuscle: defaultPrimary,
    secondaryMuscles: defaultPrimary === 'quads' ? ['glutes'] : ['triceps'],
    baseWeight: '',
    targetSets: '',
    targetRepRange: '',
    restSeconds: '',
    resistanceType: 'free_weight',
    weightUnit: 'kg',
    isUnilateral: false,
    unilateralMode: 'per_side',
    machineBrand: '',
    note: '',
  };
}

function createEditForm(initial: ExerciseCard | ExerciseTemplate): ExerciseFormState {
  const resType = initial.resistanceType ?? inferDefaultResistanceType(initial.name);
  const bw = initial.baseWeight ?? 0;
  return {
    name: initial.name,
    category: initial.category,
    primaryMuscle: initial.primaryMuscle,
    secondaryMuscles: [...initial.secondaryMuscles],
    baseWeight: resType === 'bodyweight' && bw === 0 ? '' : String(bw),
    targetSets: String(initial.targetSets),
    targetRepRange: initial.targetRepRange,
    restSeconds: String(initial.restSeconds),
    resistanceType: resType,
    weightUnit: initial.weightUnit ?? 'kg',
    isUnilateral: Boolean(initial.isUnilateral),
    unilateralMode: initial.unilateralMode ?? 'per_side',
    machineBrand: initial.machineBrand ?? '',
    note: initial.note ?? '',
  };
}

export interface ExerciseCardFormModalProps {
  open: boolean;
  mode: 'create_card' | 'edit_card' | 'create_and_assemble' | 'override_routine';
  initialValue?: ExerciseCard | ExerciseTemplate | null;
  defaultPrimaryMuscle?: MuscleGroupId;
  userBodyWeightKg?: number;
  routineName?: string;
  onClose: () => void;
  onSubmit: (payload: ExerciseFormPayload) => void;
}

export function ExerciseCardFormModal({
  open,
  mode,
  initialValue,
  defaultPrimaryMuscle = 'chest',
  userBodyWeightKg,
  routineName,
  onClose,
  onSubmit,
}: ExerciseCardFormModalProps) {
  const [form, setForm] = useState<ExerciseFormState>(() =>
    initialValue ? createEditForm(initialValue) : createBlankForm(defaultPrimaryMuscle)
  );
  const [resistanceTypeTouched, setResistanceTypeTouched] = useState(Boolean(initialValue));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!open) return;
    setFieldErrors({});
    if (initialValue) {
      setForm(createEditForm(initialValue));
      setResistanceTypeTouched(true);
    } else {
      setForm(createBlankForm(defaultPrimaryMuscle));
      setResistanceTypeTouched(false);
    }
  }, [open, initialValue, defaultPrimaryMuscle]);

  if (!open) return null;

  const isOverrideMode = mode === 'override_routine';
  const isEditingExisting = mode === 'edit_card' || mode === 'override_routine';

  const modalTitle =
    mode === 'edit_card'
      ? '종목 카드 수정'
      : mode === 'override_routine'
      ? '루틴 수치 개별 덮어쓰기'
      : mode === 'create_and_assemble'
      ? '새 종목 카드 만들기 · 바로 조립'
      : '새 종목 카드 만들기';

  const submitLabel =
    mode === 'edit_card'
      ? '종목 카드 저장'
      : mode === 'override_routine'
      ? '루틴 수정 저장'
      : mode === 'create_and_assemble'
      ? '카드 저장 및 루틴에 추가'
      : '종목 카드 저장';

  const toggleSecondaryMuscle = (muscleId: MuscleGroupId) => {
    if (muscleId === form.primaryMuscle) return;
    setForm((prev) => ({
      ...prev,
      secondaryMuscles: prev.secondaryMuscles.includes(muscleId)
        ? prev.secondaryMuscles.filter((m) => m !== muscleId)
        : [...prev.secondaryMuscles, muscleId],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const errors: FieldErrors = {};
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      errors.name = true;
    }

    const isBodyweight = form.resistanceType === 'bodyweight';
    const rawWeight = form.baseWeight.trim();
    let parsedWeight = 0;
    if (rawWeight === '') {
      if (!isBodyweight) {
        errors.baseWeight = true;
      } else {
        parsedWeight = 0;
      }
    } else {
      const w = parseFloat(rawWeight);
      if (!Number.isFinite(w) || w < 0) {
        errors.baseWeight = true;
      } else {
        parsedWeight = w;
      }
    }

    const rawSets = form.targetSets.trim();
    const parsedSets = rawSets === '' ? NaN : parseInt(rawSets, 10);
    if (rawSets === '' || !Number.isFinite(parsedSets) || parsedSets < 1) {
      errors.targetSets = true;
    }

    const trimmedReps = form.targetRepRange.trim();
    if (trimmedReps === '') {
      errors.targetRepRange = true;
    }

    const rawRest = form.restSeconds.trim();
    const parsedRest = rawRest === '' ? NaN : parseInt(rawRest, 10);
    if (rawRest === '' || !Number.isFinite(parsedRest) || parsedRest < 1) {
      errors.restSeconds = true;
    }

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors);
      return;
    }

    onSubmit({
      name: trimmedName,
      category: form.category,
      primaryMuscle: form.primaryMuscle,
      secondaryMuscles: form.secondaryMuscles.filter((m) => m !== form.primaryMuscle),
      baseWeight: parsedWeight,
      targetSets: Math.max(1, Math.min(12, parsedSets)),
      targetRepRange: trimmedReps,
      restSeconds: Math.max(10, Math.min(600, parsedRest)),
      resistanceType: form.resistanceType,
      weightUnit: form.weightUnit,
      isUnilateral: form.isUnilateral,
      unilateralMode: form.unilateralMode,
      machineBrand: form.machineBrand.trim() || undefined,
      note: form.note.trim() || undefined,
    });
  };

  const hasAnyError = Object.values(fieldErrors).some(Boolean);

  return (
    <div
      data-testid="exercise-form-modal"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80"
    >
      <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-3xl border-t border-zinc-800 bg-slate-950 p-4 safe-bottom">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-bold text-zinc-50">{modalTitle}</h2>
            {isOverrideMode && routineName && (
              <p className="text-[11px] text-emerald-300/90 mt-0.5">
                [{routineName}] 루틴에만 개별 적용되며, 마스터 카드 덱 원본은 유지됩니다.
              </p>
            )}
            {mode === 'create_and_assemble' && routineName && (
              <p className="text-[11px] text-emerald-300/90 mt-0.5">
                종목별 설정 카드 덱에 저장됨과 동시에 [{routineName}] 루틴에 조립됩니다.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-zinc-400"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          {/* 종목명 */}
          <div>
            <label
              htmlFor="exercise-form-name"
              className="block text-xs font-semibold text-zinc-400 mb-1"
            >
              종목명
            </label>
            <input
              id="exercise-form-name"
              data-testid="modal-exercise-name-input"
              type="text"
              value={form.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setFieldErrors((prev) => ({ ...prev, name: false }));
                setForm((p) => ({
                  ...p,
                  name: nextName,
                  resistanceType:
                    !isEditingExisting && !resistanceTypeTouched
                      ? inferDefaultResistanceType(nextName)
                      : p.resistanceType,
                }));
              }}
              placeholder="예: 인클라인 체스트 프레스, 턱걸이, 케이블 페이스풀"
              className={`h-11 w-full rounded-xl border px-3 text-sm text-zinc-100 focus:outline-none ${
                fieldErrors.name
                  ? ERROR_INPUT_CLASS
                  : `${NORMAL_INPUT_CLASS} focus:border-emerald-500`
              }`}
            />
          </div>

          {/* 4대 숫자 입력란: 기준 중량 · 목표 세트 · 목표 횟수 · 휴식(초) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-zinc-300">
                목표 수치 {isOverrideMode ? '(이 루틴 개별 덮어쓰기)' : '(필수)'}
              </span>
              {form.resistanceType === 'bodyweight' && (
                <span className="text-[10px] font-semibold text-cyan-300">
                  맨몸: 추가 중량 빈칸 가능
                </span>
              )}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              <div>
                <label
                  htmlFor="modal-base-weight"
                  className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap"
                >
                  {form.resistanceType === 'bodyweight'
                    ? `추가(+${form.weightUnit})`
                    : `기준(${form.weightUnit})`}
                </label>
                <input
                  id="modal-base-weight"
                  data-testid="modal-base-weight-input"
                  type="text"
                  inputMode="decimal"
                  value={form.baseWeight}
                  placeholder={form.resistanceType === 'bodyweight' ? '맨몸' : '입력'}
                  onChange={(e) => {
                    setFieldErrors((prev) => ({ ...prev, baseWeight: false }));
                    setForm((p) => ({
                      ...p,
                      baseWeight: sanitizeDecimalInput(e.target.value),
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.baseWeight)}
                  className={`h-11 w-full rounded-xl border px-2 text-center text-sm font-bold tabular-nums text-emerald-300 focus:outline-none ${
                    fieldErrors.baseWeight
                      ? ERROR_INPUT_CLASS
                      : `${NORMAL_INPUT_CLASS} focus:border-emerald-500`
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-target-sets"
                  className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap"
                >
                  목표 세트
                </label>
                <input
                  id="modal-target-sets"
                  data-testid="modal-target-sets-input"
                  type="text"
                  inputMode="numeric"
                  value={form.targetSets}
                  placeholder="입력"
                  onChange={(e) => {
                    setFieldErrors((prev) => ({ ...prev, targetSets: false }));
                    setForm((p) => ({
                      ...p,
                      targetSets: sanitizeIntegerInput(e.target.value),
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.targetSets)}
                  className={`h-11 w-full rounded-xl border px-2 text-center text-sm font-bold tabular-nums text-zinc-100 focus:outline-none ${
                    fieldErrors.targetSets
                      ? ERROR_INPUT_CLASS
                      : `${NORMAL_INPUT_CLASS} focus:border-emerald-500`
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-target-reps"
                  className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap"
                >
                  목표 횟수
                </label>
                <input
                  id="modal-target-reps"
                  data-testid="modal-target-reps-input"
                  type="text"
                  inputMode="numeric"
                  value={form.targetRepRange}
                  placeholder="입력"
                  onChange={(e) => {
                    setFieldErrors((prev) => ({ ...prev, targetRepRange: false }));
                    setForm((p) => ({ ...p, targetRepRange: e.target.value }));
                  }}
                  aria-invalid={Boolean(fieldErrors.targetRepRange)}
                  className={`h-11 w-full rounded-xl border px-1.5 text-center text-sm font-bold text-zinc-100 focus:outline-none ${
                    fieldErrors.targetRepRange
                      ? ERROR_INPUT_CLASS
                      : `${NORMAL_INPUT_CLASS} focus:border-emerald-500`
                  }`}
                />
              </div>

              <div>
                <label
                  htmlFor="modal-rest-seconds"
                  className="block text-[10px] font-semibold text-zinc-400 mb-1 whitespace-nowrap"
                >
                  휴식(초)
                </label>
                <input
                  id="modal-rest-seconds"
                  data-testid="modal-rest-seconds-input"
                  type="text"
                  inputMode="numeric"
                  value={form.restSeconds}
                  placeholder="입력"
                  onChange={(e) => {
                    setFieldErrors((prev) => ({ ...prev, restSeconds: false }));
                    setForm((p) => ({
                      ...p,
                      restSeconds: sanitizeIntegerInput(e.target.value),
                    }));
                  }}
                  aria-invalid={Boolean(fieldErrors.restSeconds)}
                  className={`h-11 w-full rounded-xl border px-1.5 text-center text-sm font-bold tabular-nums text-zinc-100 focus:outline-none ${
                    fieldErrors.restSeconds
                      ? ERROR_INPUT_CLASS
                      : `${NORMAL_INPUT_CLASS} focus:border-emerald-500`
                  }`}
                />
              </div>
            </div>
            {form.resistanceType === 'bodyweight' && (
              <p className="mt-1.5 text-[11px] text-cyan-300/90">
                맨몸운동은 추가 중량을 빈칸으로 저장하면 순수 맨몸(저장 체중{' '}
                {getEffectiveBodyWeightKg(userBodyWeightKg)}kg, 미입력 시 기본 75kg)으로 계산됩니다.
              </p>
            )}
          </div>

          {/* 기구 · 무게 스펙 */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 space-y-2.5">
            <div className="text-[11px] font-bold text-emerald-400">저항 방식 · 단위 · 편측 · 브랜드</div>
            <div className="grid grid-cols-2 gap-1.5">
              {RESISTANCE_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setResistanceTypeTouched(true);
                    if (type === 'bodyweight') {
                      setFieldErrors((prev) => ({ ...prev, baseWeight: false }));
                    }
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
                {form.isUnilateral ? '편측(원암/원레그) ON' : '편측 표기 OFF'}
              </button>
            </div>

            {form.isUnilateral && (
              <div className="grid grid-cols-3 gap-1.5">
                {(['one_arm', 'one_leg', 'per_side'] as UnilateralMode[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, unilateralMode: m }))}
                    className={`rounded-xl border py-1.5 text-center text-[10px] font-bold transition ${
                      form.unilateralMode === m
                        ? 'border-sky-400 bg-sky-500/15 text-sky-200'
                        : 'border-slate-800 bg-slate-950 text-slate-400'
                    }`}
                  >
                    <div>{UNILATERAL_MODE_META[m].shortPrefix}</div>
                    <div className="text-[9px] opacity-75">{UNILATERAL_MODE_META[m].example}</div>
                  </button>
                ))}
              </div>
            )}

            <div>
              <input
                type="text"
                value={form.machineBrand}
                onChange={(e) => setForm((p) => ({ ...p, machineBrand: e.target.value }))}
                placeholder="머신 브랜드 태그 (예: 뉴텍, 해머스트랭스)"
                className="h-9 w-full rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap gap-1">
                {POPULAR_MACHINE_BRANDS.map((chip) => {
                  const selected = form.machineBrand === chip;
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          machineBrand: selected ? '' : chip,
                        }))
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
          </div>

          {/* 운동 유형 */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              운동 유형 (권장 RIR 기준)
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(['axial_compound', 'compound', 'isolation'] as ExerciseCategory[]).map((cat) => {
                const rule = EXERCISE_CATEGORY_RULES[cat];
                const active = form.category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, category: cat }))}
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

          {/* 주동근 (1.0) */}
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

          {/* 협력근 (0.5) */}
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

          {/* 메모 */}
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">메모 (선택)</label>
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="예: 최대 신장 1초 정지"
              className="h-11 w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 text-sm text-zinc-100 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {hasAnyError && (
            <p
              data-testid="modal-validation-error"
              className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300"
            >
              빨간 테두리로 표시된 필수 항목을 입력해 주세요.
            </p>
          )}

          <button
            type="submit"
            data-testid="modal-save-btn"
            className="h-12 w-full rounded-2xl bg-emerald-500 text-sm font-bold text-zinc-950 active:scale-[0.99] transition"
          >
            {submitLabel}
          </button>
        </form>
      </div>
    </div>
  );
}

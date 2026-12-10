import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  useWorkoutStore,
  type MemoImportEntryInput,
  type WorkoutSession,
} from '../store/useWorkoutStore';
import {
  parseWorkoutMemo,
  type MatchableExerciseOption,
  type ParsedMemoExercise,
} from '../utils/workoutMemoParser';
import { inferDefaultResistanceType } from '../constants/equipmentSpecs';
import { EXERCISE_CATEGORY_RULES } from '../constants/hypertrophyRules';

const MEMO_PLACEHOLDER = `예시)
턱걸이 15-10+스트랩5-5+스트랩4
벤치 70키로 8회 후 60키로 11회-9회
삼두 케이블 오버익스텐션 35키로 16-40키로 12-7`;

interface WorkoutMemoImportModalProps {
  open: boolean;
  onClose: () => void;
  activeSession: WorkoutSession | null;
  defaultRoutineId?: string;
}

export function WorkoutMemoImportModal({
  open,
  onClose,
  activeSession,
  defaultRoutineId,
}: WorkoutMemoImportModalProps) {
  const routines = useWorkoutStore((s) => s.routines);
  const exerciseDeck = useWorkoutStore((s) => s.exerciseDeck);
  const sessions = useWorkoutStore((s) => s.sessions);
  const currentWeekId = useWorkoutStore((s) => s.currentWeekId);
  const startSession = useWorkoutStore((s) => s.startSession);
  const setActiveSession = useWorkoutStore((s) => s.setActiveSession);
  const applyParsedMemoToSession = useWorkoutStore((s) => s.applyParsedMemoToSession);

  const [memoText, setMemoText] = useState('');
  const [step, setStep] = useState<'input' | 'preview'>('input');
  const [parsedItems, setParsedItems] = useState<ParsedMemoExercise[]>([]);
  const [options, setOptions] = useState<MatchableExerciseOption[]>([]);
  const [unparsedLines, setUnparsedLines] = useState<string[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [targetRoutineId, setTargetRoutineId] = useState<string>(
    defaultRoutineId ?? routines[0]?.id ?? ''
  );

  useEffect(() => {
    if (!open) return;
    setTargetRoutineId(activeSession?.routineDayId ?? defaultRoutineId ?? routines[0]?.id ?? '');
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, activeSession?.routineDayId, defaultRoutineId, routines]);

  const selectedRoutine = useMemo(
    () => routines.find((r) => r.id === targetRoutineId) ?? routines[0],
    [routines, targetRoutineId]
  );

  const totalParsedSets = useMemo(
    () =>
      parsedItems.reduce(
        (sum, item) =>
          item.inActiveSession || item.addToSessionIfMissing ? sum + item.sets.length : sum,
        0
      ),
    [parsedItems]
  );

  const applicableItemCount = useMemo(
    () =>
      parsedItems.filter(
        (item) => (item.inActiveSession || item.addToSessionIfMissing) && item.sets.length > 0
      ).length,
    [parsedItems]
  );

  if (!open) return null;

  const handleAnalyze = () => {
    if (!memoText.trim()) {
      setParseError('운동 메모 텍스트를 입력하거나 붙여넣어 주세요.');
      return;
    }

    const result = parseWorkoutMemo({
      text: memoText,
      sessionExercises: activeSession?.exercises ?? [],
      routineExercises: selectedRoutine?.exercises ?? [],
      exerciseDeck,
    });

    if (result.items.length === 0) {
      setParseError(
        '인식된 운동 세트 기록이 없습니다. 종목명과 무게/횟수 형식을 확인해 주세요.'
      );
      return;
    }

    setParseError(null);
    setParsedItems(result.items);
    setOptions(result.options);
    setUnparsedLines(result.unparsedLines);
    setStep('preview');
  };

  const handleChangeMatch = (itemId: string, nextOptionKey: string) => {
    const matched = options.find((o) => o.optionKey === nextOptionKey) ?? null;

    setParsedItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        if (!matched) {
          const inferredRes = inferDefaultResistanceType(item.rawExerciseName);
          const fallbackRir =
            inferredRes === 'cable'
              ? EXERCISE_CATEGORY_RULES.isolation.defaultTargetRir
              : EXERCISE_CATEGORY_RULES.compound.defaultTargetRir;
          return {
            ...item,
            matchedOptionKey: null,
            matchedName: item.rawExerciseName,
            inActiveSession: false,
            addToSessionIfMissing: true,
            isBodyweight: inferredRes === 'bodyweight',
            defaultRir: fallbackRir,
          };
        }
        return {
          ...item,
          matchedOptionKey: matched.optionKey,
          matchedName: matched.name,
          inActiveSession: matched.inActiveSession,
          addToSessionIfMissing: matched.inActiveSession ? false : true,
          isBodyweight: matched.resistanceType === 'bodyweight',
          defaultRir: matched.defaultRir,
          sets: item.sets.map((st) => ({
            ...st,
            rir: st.rir === item.defaultRir ? matched.defaultRir : st.rir,
          })),
        };
      })
    );
  };

  const handleToggleAddMissing = (itemId: string) => {
    setParsedItems((prev) =>
      prev.map((item) =>
        item.id !== itemId
          ? item
          : { ...item, addToSessionIfMissing: !item.addToSessionIfMissing }
      )
    );
  };

  const handleUpdateSet = (
    itemId: string,
    setId: string,
    patch: Partial<{ weight: number; reps: number; rir: number; memo: string }>
  ) => {
    setParsedItems((prev) =>
      prev.map((item) =>
        item.id !== itemId
          ? item
          : {
              ...item,
              sets: item.sets.map((st) => (st.id !== setId ? st : { ...st, ...patch })),
            }
      )
    );
  };

  const handleRemoveSet = (itemId: string, setId: string) => {
    setParsedItems((prev) =>
      prev
        .map((item) =>
          item.id !== itemId
            ? item
            : { ...item, sets: item.sets.filter((st) => st.id !== setId) }
        )
        .filter((item) => item.sets.length > 0)
    );
  };

  const handleAddSet = (itemId: string) => {
    setParsedItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const last = item.sets[item.sets.length - 1];
        return {
          ...item,
          sets: [
            ...item.sets,
            {
              id: `mset_add_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
              weight: last ? last.weight : 0,
              unit: last ? last.unit : 'kg',
              reps: last ? last.reps : 10,
              rir: last ? last.rir : item.defaultRir,
            },
          ],
        };
      })
    );
  };

  const handleRemoveItem = (itemId: string) => {
    setParsedItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleApplyToSession = () => {
    if (applicableItemCount === 0) return;

    // Resolve or start the target session
    let sessionId = activeSession?.id ?? '';
    let resolvedSession = activeSession;

    if (!sessionId) {
      const routineIdToUse = selectedRoutine?.id ?? routines[0]?.id;
      if (!routineIdToUse) return;
      const existingInProgress = sessions.find(
        (s) =>
          s.weekId === currentWeekId &&
          s.routineDayId === routineIdToUse &&
          s.status === 'in_progress'
      );
      if (existingInProgress) {
        sessionId = existingInProgress.id;
        setActiveSession(sessionId);
      } else {
        sessionId = startSession(routineIdToUse);
      }
      resolvedSession = useWorkoutStore
        .getState()
        .sessions.find((s) => s.id === sessionId) ?? null;
    }

    if (!sessionId || !resolvedSession) return;

    const entries: MemoImportEntryInput[] = parsedItems
      .filter((item) => (item.inActiveSession || item.addToSessionIfMissing) && item.sets.length > 0)
      .map((item) => {
        const matchedOpt = options.find((o) => o.optionKey === item.matchedOptionKey);

        // If we just started a fresh session from home view, try matching by exercise name in the new session
        let sessionExerciseId = matchedOpt?.sessionExerciseId;
        if (!sessionExerciseId && matchedOpt) {
          const foundInNewSession = resolvedSession.exercises.find(
            (ex) => ex.exerciseName === matchedOpt.name
          );
          if (foundInNewSession) {
            sessionExerciseId = foundInNewSession.exerciseId;
          }
        }

        return {
          sessionExerciseId,
          cardId: matchedOpt?.cardId,
          fallbackName: matchedOpt?.name ?? item.rawExerciseName,
          addToSessionIfMissing: Boolean(sessionExerciseId) || item.addToSessionIfMissing,
          sets: item.sets.map((st) => ({
            weight: st.weight,
            reps: st.reps,
            rir: st.rir,
            memo: st.memo,
          })),
        };
      });

    applyParsedMemoToSession(sessionId, entries);
    setMemoText('');
    setStep('input');
    setParsedItems([]);
    onClose();
  };

  const handleResetAndClose = () => {
    setStep('input');
    setParseError(null);
    onClose();
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="memo-import-modal-title"
      data-testid="memo-import-modal"
      className="fixed inset-0 z-[70] flex items-end justify-center bg-black/80"
      onClick={handleResetAndClose}
    >
      <div
        className="w-full max-w-md max-h-[92dvh] flex flex-col rounded-t-3xl border-t border-slate-800 bg-[#090d16] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Handle + Header */}
        <div className="shrink-0 px-4 pt-3 pb-2.5 border-b border-slate-800/90">
          <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-slate-800" />
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                  <WifiOff className="h-3 w-3" />
                  오프라인 스마트 파서
                </span>
                {step === 'preview' && (
                  <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                    미리보기 검수
                  </span>
                )}
              </div>
              <h2
                id="memo-import-modal-title"
                className="mt-1 text-base font-bold text-slate-50"
              >
                {step === 'input'
                  ? '운동 메모 붙여넣기'
                  : `파싱 결과 검수 (${parsedItems.length}종목)`}
              </h2>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              aria-label="닫기"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
          {step === 'input' ? (
            <>
              <p className="text-xs text-slate-400 leading-relaxed">
                메모 앱에 적어둔 운동 기록을 그대로 붙여넣으세요. 종목명 약어 매칭, 중간 중량 변경, 하이픈(-) 연속 세트, 레스트-포즈(+) 합산 및 메모 태그를 오프라인에서 즉시 분석합니다.
              </p>

              {!activeSession && routines.length > 0 && (
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-2.5">
                  <label
                    htmlFor="memo-target-routine"
                    className="block text-[11px] font-bold text-slate-300 mb-1"
                  >
                    적용할 루틴 선택 (세션 자동 시작)
                  </label>
                  <select
                    id="memo-target-routine"
                    value={targetRoutineId}
                    onChange={(e) => setTargetRoutineId(e.target.value)}
                    className="h-9 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
                  >
                    {routines.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} — {r.subtitle}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="workout-memo-textarea"
                    className="text-xs font-bold text-slate-200"
                  >
                    운동 메모 텍스트
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setMemoText(
                        '턱걸이 15-10+스트랩5-5+스트랩4\n벤치 70키로 8회 후 60키로 11회-9회\n삼두 케이블 오버익스텐션 35키로 16-40키로 12-7'
                      );
                      setParseError(null);
                    }}
                    className="text-[11px] font-semibold text-emerald-400 hover:text-emerald-300"
                  >
                    예시 텍스트 채우기
                  </button>
                </div>
                <textarea
                  id="workout-memo-textarea"
                  data-testid="memo-import-textarea"
                  rows={7}
                  value={memoText}
                  onChange={(e) => {
                    setMemoText(e.target.value);
                    if (parseError) setParseError(null);
                  }}
                  placeholder={MEMO_PLACEHOLDER}
                  className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none leading-relaxed"
                />
              </div>

              {parseError && (
                <div
                  role="alert"
                  className="flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-300"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {parseError}
                </div>
              )}
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 px-3 py-2 text-[11px] text-emerald-200 leading-relaxed">
                종목 매칭과 세트별 무게·횟수·RIR·메모를 검수하고 필요 시 수정한 뒤{' '}
                <strong className="text-emerald-300">[세션에 일괄 적용]</strong>을 눌러주세요.
              </div>

              {parsedItems.map((item, idx) => (
                <div
                  key={item.id}
                  data-testid={`memo-preview-card-${idx}`}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-3 space-y-2.5"
                >
                  {/* Card Header: Raw line + Delete card */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] font-semibold text-slate-400 truncate">
                        원본: {item.rawLine}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        {item.isBodyweight && (
                          <span className="rounded-md border border-cyan-500/35 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-bold text-cyan-300">
                            맨몸 (추가 중량 0kg)
                          </span>
                        )}
                        {item.inActiveSession ? (
                          <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300">
                            현재 세션 종목
                          </span>
                        ) : (
                          <span className="rounded-md bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            세션 외 종목
                          </span>
                        )}
                        <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                          기본 {item.defaultRir} RIR
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      aria-label="종목 제외"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Matched Exercise Dropdown */}
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 mb-1">
                      매칭된 종목 (변경 가능)
                    </label>
                    <select
                      value={item.matchedOptionKey ?? '__custom__'}
                      onChange={(e) => handleChangeMatch(item.id, e.target.value)}
                      data-testid={`memo-preview-select-${idx}`}
                      className="h-9 w-full rounded-xl border border-slate-700 bg-slate-950 px-2.5 text-xs font-bold text-slate-100 focus:border-emerald-500 focus:outline-none"
                    >
                      <option value="__custom__">
                        [직접 추가] {item.rawExerciseName}
                      </option>
                      {options.map((opt) => (
                        <option key={opt.optionKey} value={opt.optionKey}>
                          {opt.inActiveSession ? '[현재 세션] ' : '[종목 덱] '}
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Add to session toggle if not currently in active session */}
                  {!item.inActiveSession && (
                    <label className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.addToSessionIfMissing}
                        onChange={() => handleToggleAddMissing(item.id)}
                        className="h-4 w-4 rounded accent-emerald-500"
                      />
                      현재 세션에 이 종목 즉시 추가하여 기록 반영
                    </label>
                  )}

                  {/* Parsed Sets Table */}
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-[24px_1fr_1fr_52px_1fr_28px] gap-1 text-[10px] font-semibold text-slate-500 px-0.5 text-center">
                      <span>#</span>
                      <span>{item.isBodyweight ? '추가(kg)' : '무게(kg)'}</span>
                      <span>횟수</span>
                      <span>RIR</span>
                      <span>메모</span>
                      <span />
                    </div>
                    {item.sets.map((st, sIdx) => (
                      <div
                        key={st.id}
                        data-testid={`memo-preview-set-${idx}-${sIdx}`}
                        className="grid grid-cols-[24px_1fr_1fr_52px_1fr_28px] items-center gap-1"
                      >
                        <span className="text-center text-[11px] font-bold tabular-nums text-slate-400">
                          {sIdx + 1}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          value={st.weight}
                          onChange={(e) =>
                            handleUpdateSet(item.id, st.id, {
                              weight: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          aria-label={`${sIdx + 1}세트 무게`}
                          className="h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-1.5 text-center text-xs font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          value={st.reps}
                          onChange={(e) =>
                            handleUpdateSet(item.id, st.id, {
                              reps: Math.max(1, parseInt(e.target.value, 10) || 1),
                            })
                          }
                          aria-label={`${sIdx + 1}세트 횟수`}
                          className="h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-1.5 text-center text-xs font-bold tabular-nums text-slate-100 focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={6}
                          value={st.rir}
                          onChange={(e) =>
                            handleUpdateSet(item.id, st.id, {
                              rir: Math.max(0, Math.min(6, parseInt(e.target.value, 10) || 0)),
                            })
                          }
                          aria-label={`${sIdx + 1}세트 RIR`}
                          className="h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-1 text-center text-xs font-bold tabular-nums text-emerald-300 focus:border-emerald-500 focus:outline-none"
                        />
                        <input
                          type="text"
                          value={st.memo ?? ''}
                          placeholder="메모"
                          onChange={(e) =>
                            handleUpdateSet(item.id, st.id, { memo: e.target.value })
                          }
                          aria-label={`${sIdx + 1}세트 메모`}
                          className="h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-1.5 text-[11px] text-amber-200 placeholder:text-slate-600 focus:border-emerald-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSet(item.id, st.id)}
                          aria-label={`${sIdx + 1}세트 삭제`}
                          className="flex h-8 w-7 items-center justify-center rounded-lg text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* Memo summary tags + Add Set */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap gap-1">
                      {Array.from(
                        new Set(item.sets.map((s) => s.memo).filter(Boolean))
                      ).map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-0.5 rounded-md border border-amber-500/35 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-300"
                        >
                          <Tag className="h-2.5 w-2.5" />
                          {tag}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddSet(item.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] font-bold text-slate-300"
                    >
                      <Plus className="h-3 w-3" />
                      세트 추가
                    </button>
                  </div>
                </div>
              ))}

              {unparsedLines.length > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                  <div className="font-bold text-amber-300 mb-0.5">
                    인식되지 않은 줄 ({unparsedLines.length})
                  </div>
                  {unparsedLines.map((line, i) => (
                    <div key={i} className="truncate opacity-85">
                      • {line}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Fixed Footer Action Bar */}
        <div className="shrink-0 border-t border-slate-800/90 px-4 pt-2.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] bg-[#090d16]">
          {step === 'input' ? (
            <button
              type="button"
              data-testid="memo-analyze-btn"
              onClick={handleAnalyze}
              className="flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-slate-950 active:scale-[0.99] transition"
            >
              <Sparkles className="h-4 w-4" />
              분석하기
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setStep('input')}
                className="flex h-12 shrink-0 items-center justify-center gap-1 rounded-2xl border border-slate-700 bg-slate-900 px-3.5 text-xs font-bold text-slate-200 active:scale-95"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                다시 입력
              </button>
              <button
                type="button"
                data-testid="memo-apply-btn"
                disabled={applicableItemCount === 0}
                onClick={handleApplyToSession}
                className="flex h-12 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-emerald-500 text-sm font-bold text-slate-950 disabled:opacity-40 active:scale-[0.99] transition"
              >
                <CheckCircle2 className="h-4 w-4" />
                세션에 일괄 적용 ({applicableItemCount}종목 · {totalParsedSets}세트)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Reusable trigger button for WorkoutTab header/action areas
 */
export function MemoPasteButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      data-testid="open-memo-import-btn"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-2.5 py-1 text-[11px] font-bold text-cyan-300 active:scale-95 transition"
    >
      <ClipboardPaste className="h-3 w-3" />
      메모 붙여넣기
    </button>
  );
}

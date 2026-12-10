import {
  EXERCISE_CATEGORY_RULES,
  type ExerciseCategory,
  type MuscleGroupId,
} from '../constants/hypertrophyRules';
import {
  inferDefaultResistanceType,
  type ResistanceType,
  type WeightUnit,
} from '../constants/equipmentSpecs';
import type { ExerciseCard, ExerciseLog, ExerciseTemplate } from '../store/useWorkoutStore';

export interface ParsedMemoSet {
  id: string;
  weight: number;
  unit: WeightUnit;
  reps: number;
  rir: number;
  memo?: string;
}

export interface MatchableExerciseOption {
  /** Unique option key (e.g. 'session:<exerciseId>' or 'card:<cardId>' or 'routine:<tplId>') */
  optionKey: string;
  name: string;
  category: ExerciseCategory;
  primaryMuscle: MuscleGroupId;
  secondaryMuscles: MuscleGroupId[];
  resistanceType: ResistanceType;
  weightUnit: WeightUnit;
  defaultRir: number;
  inActiveSession: boolean;
  sessionExerciseId?: string;
  cardId?: string;
}

export interface ParsedMemoExercise {
  id: string;
  rawLine: string;
  rawExerciseName: string;
  matchedOptionKey: string | null;
  matchedName: string;
  matchConfidence: number; // 0..1
  inActiveSession: boolean;
  addToSessionIfMissing: boolean;
  isBodyweight: boolean;
  defaultRir: number;
  sets: ParsedMemoSet[];
}

export interface ParseWorkoutMemoInput {
  text: string;
  sessionExercises?: ExerciseLog[];
  routineExercises?: ExerciseTemplate[];
  exerciseDeck: ExerciseCard[];
}

export interface ParseWorkoutMemoResult {
  items: ParsedMemoExercise[];
  options: MatchableExerciseOption[];
  unparsedLines: string[];
}

/**
 * 한국어 헬스 메모 약어 / 동의어 사전
 * key: 정규화된 약어(공백 제거, 소문자), value: 확장 키워드 목록
 */
const ABBREVIATION_SYNONYMS: Array<{ patterns: string[]; expansions: string[] }> = [
  {
    patterns: ['벤치', '벤프', '플랫벤치', '바벨벤치', 'bp'],
    expansions: ['벤치프레스', '바벨벤치프레스', '바벨인클라인벤치프레스', '플랫프레스'],
  },
  {
    patterns: ['인클벤치', '인클라인벤치', '인벤', '인클'],
    expansions: ['인클라인벤치프레스', '바벨인클라인벤치프레스', '인클라인덤벨프레스'],
  },
  {
    patterns: ['덤프', '덤벨벤치', '덤벨프레스'],
    expansions: ['덤벨플랫프레스', '인클라인덤벨프레스', '덤벨프레스'],
  },
  {
    patterns: ['턱걸이', '풀업', '친업', 'pullup', 'chinup'],
    expansions: ['턱걸이', '중량턱걸이', '중량친업', '풀업', '친업'],
  },
  {
    patterns: ['랫풀', '렛풀', '랫풀다운', '렛풀다운'],
    expansions: ['랫풀다운', '뉴트럴그립랫풀다운', '중량친업랫풀다운'],
  },
  {
    patterns: ['사레레', '사이드레터럴', '레레', '측면어깨', '사레'],
    expansions: ['사이드레터럴레이즈', '케이블레터럴레이즈', '덤벨레터럴레이즈', '레터럴레이즈'],
  },
  {
    patterns: ['시티드로우', '시로우', '케이블로우', '원암시티드로우'],
    expansions: ['원암시티드로우', '시티드케이블로우', '체스트서포티드머신로우', '시티드로우'],
  },
  {
    patterns: ['티바로우', 't바로우', '티바'],
    expansions: ['체스트서포티드t바로우', 't바로우'],
  },
  {
    patterns: ['오버익스텐션', '삼두오버익스텐션', '삼두케이블오버익스텐션', '오버헤드익스텐션', '삼두익스텐션', '트라이셉스익스텐션'],
    expansions: ['오버헤드케이블삼두익스텐션', '케이블삼두익스텐션', '삼두익스텐션'],
  },
  {
    patterns: ['푸시다운', '푸쉬다운', '삼두푸시다운', '삼두푸쉬다운'],
    expansions: ['케이블삼두푸시다운', '삼두푸시다운'],
  },
  {
    patterns: ['스퀏', '스쿼트', '백스쿼트', 'sq'],
    expansions: ['바벨백스쿼트', '백스쿼트', '핵스쿼트', '스쿼트'],
  },
  {
    patterns: ['핵스쿼트', '핵스퀏'],
    expansions: ['핵스쿼트', '바벨백스쿼트핵스쿼트'],
  },
  {
    patterns: ['루데드', '알디엘', 'rdl', '루마니안'],
    expansions: ['바벨루마니안데드리프트', '루마니안데드리프트'],
  },
  {
    patterns: ['데드', '컨벤', '데드리프트', 'dl'],
    expansions: ['바벨데드리프트', '데드리프트', '바벨루마니안데드리프트'],
  },
  {
    patterns: ['레프', '레그프레스'],
    expansions: ['45레그프레스', '레그프레스'],
  },
  {
    patterns: ['레익', '레그익스텐션', '레익스'],
    expansions: ['레그익스텐션'],
  },
  {
    patterns: ['레컬', '레그컬', '시레컬', '라레컬'],
    expansions: ['시티드레그컬', '라잉레그컬', '레그컬'],
  },
  {
    patterns: ['이두컬', '덤벨컬', '인클컬', '인클라인컬'],
    expansions: ['인클라인덤벨컬', '덤벨컬'],
  },
  {
    patterns: ['프리처컬', '프리쳐컬', 'ez바컬', '이지바컬'],
    expansions: ['ez바프리처컬', '프리처컬'],
  },
  {
    patterns: ['플라이', '체스트플라이', '팩덱', '펙덱'],
    expansions: ['케이블체스트플라이', '팩덱플라이', '체스트플라이'],
  },
  {
    patterns: ['카프', '카프레이즈', '종아리'],
    expansions: ['스탠딩카프레이즈', '레그프레스카프레이즈', '카프레이즈'],
  },
  {
    patterns: ['힙쓰', '힙쓰러스트', '힙스'],
    expansions: ['바벨힙쓰러스트', '힙쓰러스트'],
  },
  {
    patterns: ['불스스', '불가리안'],
    expansions: ['불가리안스플릿스쿼트'],
  },
  {
    patterns: ['오버헤드프레스', '밀프', 'ohp', '숄프', '숄더프레스'],
    expansions: ['오버헤드프레스', '바벨오버헤드프레스', '덤벨숄더프레스', '하이인클라인덤벨프레스'],
  },
  {
    patterns: ['딥스', '중량딥스', 'dips'],
    expansions: ['딥스', '중량딥스'],
  },
];

let uidCounter = 0;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function normalizeForMatch(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[°()[\]\/·•,_+~-]/g, ' ')
    .replace(/\s+/g, '')
    .trim();
}

function tokenizeForMatch(raw: string): string[] {
  return raw
    .toLowerCase()
    .replace(/[°()[\]\/·•,_+~-]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

function getBigrams(str: string): Set<string> {
  const set = new Set<string>();
  if (str.length < 2) {
    if (str.length === 1) set.add(str);
    return set;
  }
  for (let i = 0; i < str.length - 1; i += 1) {
    set.add(str.slice(i, i + 2));
  }
  return set;
}

function diceSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const bigramsA = getBigrams(a);
  const bigramsB = getBigrams(b);
  let overlap = 0;
  for (const bg of bigramsA) {
    if (bigramsB.has(bg)) overlap += 1;
  }
  return (2 * overlap) / (bigramsA.size + bigramsB.size);
}

/**
 * 후보 종목 목록(현재 세션 종목 + 현재 루틴 + 종목 카드 덱) 구성
 */
export function buildMatchableExerciseOptions(
  exerciseDeck: ExerciseCard[],
  sessionExercises: ExerciseLog[] = [],
  routineExercises: ExerciseTemplate[] = []
): MatchableExerciseOption[] {
  const options: MatchableExerciseOption[] = [];
  const seenNormalizedNames = new Set<string>();

  // 1. Active session exercises first (highest priority)
  for (const ex of sessionExercises) {
    const rule = EXERCISE_CATEGORY_RULES[ex.category];
    const defaultRir = ex.targetRirMin ?? rule.defaultTargetRir;
    const resType = ex.resistanceType ?? inferDefaultResistanceType(ex.exerciseName);
    options.push({
      optionKey: `session:${ex.exerciseId}`,
      name: ex.exerciseName,
      category: ex.category,
      primaryMuscle: ex.primaryMuscle,
      secondaryMuscles: [...ex.secondaryMuscles],
      resistanceType: resType,
      weightUnit: ex.weightUnit ?? 'kg',
      defaultRir,
      inActiveSession: true,
      sessionExerciseId: ex.exerciseId,
    });
    seenNormalizedNames.add(normalizeForMatch(ex.exerciseName));
  }

  // 2. Current routine exercises (if not already in active session)
  for (const tpl of routineExercises) {
    const norm = normalizeForMatch(tpl.name);
    if (seenNormalizedNames.has(norm)) continue;
    const rule = EXERCISE_CATEGORY_RULES[tpl.category];
    const defaultRir = tpl.defaultRir ?? tpl.targetRirMin ?? rule.defaultTargetRir;
    const resType = tpl.resistanceType ?? inferDefaultResistanceType(tpl.name);
    options.push({
      optionKey: tpl.cardId ? `card:${tpl.cardId}` : `routine:${tpl.id}`,
      name: tpl.name,
      category: tpl.category,
      primaryMuscle: tpl.primaryMuscle,
      secondaryMuscles: [...tpl.secondaryMuscles],
      resistanceType: resType,
      weightUnit: tpl.weightUnit ?? 'kg',
      defaultRir,
      inActiveSession: false,
      cardId: tpl.cardId,
    });
    seenNormalizedNames.add(norm);
  }

  // 3. Exercise card deck
  for (const card of exerciseDeck) {
    const norm = normalizeForMatch(card.name);
    if (seenNormalizedNames.has(norm)) continue;
    const rule = EXERCISE_CATEGORY_RULES[card.category];
    const defaultRir = rule.defaultTargetRir;
    const resType = card.resistanceType ?? inferDefaultResistanceType(card.name);
    options.push({
      optionKey: `card:${card.id}`,
      name: card.name,
      category: card.category,
      primaryMuscle: card.primaryMuscle,
      secondaryMuscles: [...card.secondaryMuscles],
      resistanceType: resType,
      weightUnit: card.weightUnit ?? 'kg',
      defaultRir,
      inActiveSession: false,
      cardId: card.id,
    });
    seenNormalizedNames.add(norm);
  }

  return options;
}

/**
 * 종목명 문자열과 후보 목록 간의 최적 매칭 계산
 */
export function matchExerciseOption(
  rawName: string,
  options: MatchableExerciseOption[]
): { option: MatchableExerciseOption | null; confidence: number } {
  const normInput = normalizeForMatch(rawName);
  if (!normInput || options.length === 0) {
    return { option: null, confidence: 0 };
  }

  const inputTokens = tokenizeForMatch(rawName);

  // Collect synonym expansions for the raw input
  const expandedTargets: string[] = [normInput];
  for (const entry of ABBREVIATION_SYNONYMS) {
    const matchedPattern = entry.patterns.some(
      (p) => normInput === p || normInput.includes(p) || p === normInput
    );
    if (matchedPattern) {
      for (const exp of entry.expansions) {
        if (!expandedTargets.includes(exp)) expandedTargets.push(exp);
      }
    }
  }

  let bestOption: MatchableExerciseOption | null = null;
  let bestScore = 0;

  for (const opt of options) {
    const normOpt = normalizeForMatch(opt.name);
    const optTokens = tokenizeForMatch(opt.name);
    let score = 0;

    // 1. Exact match
    if (normOpt === normInput) {
      score = 1.0;
    } else {
      // 2. Direct substring match
      if (normOpt.includes(normInput) || normInput.includes(normOpt)) {
        const lenRatio = Math.min(normInput.length, normOpt.length) / Math.max(normInput.length, normOpt.length);
        score = Math.max(score, 0.72 + lenRatio * 0.22);
      }

      // 3. Synonym expansion match
      for (const exp of expandedTargets) {
        if (exp === normInput) continue;
        if (normOpt === exp) {
          score = Math.max(score, 0.94);
        } else if (normOpt.includes(exp) || exp.includes(normOpt)) {
          score = Math.max(score, 0.84);
        } else {
          const sim = diceSimilarity(exp, normOpt);
          if (sim >= 0.45) {
            score = Math.max(score, sim * 0.88);
          }
        }
      }

      // 4. Token overlap (great for reordered Korean exercise names like "삼두 케이블 오버익스텐션" vs "오버헤드 케이블 삼두 익스텐션")
      if (inputTokens.length > 0 && optTokens.length > 0) {
        let tokenHits = 0;
        for (const it of inputTokens) {
          const hit = optTokens.some(
            (ot) => ot === it || ot.includes(it) || it.includes(ot) || diceSimilarity(it, ot) >= 0.55
          );
          if (hit) tokenHits += 1;
        }
        const tokenScore = tokenHits / Math.max(inputTokens.length, 1);
        if (tokenHits >= 2 || (inputTokens.length === 1 && tokenHits === 1)) {
          score = Math.max(score, 0.55 + tokenScore * 0.35);
        }
      }

      // 5. Character bigram similarity fallback
      const rawDice = diceSimilarity(normInput, normOpt);
      score = Math.max(score, rawDice * 0.9);
    }

    // Small priority tie-breaker for exercises already in the active session
    const adjustedScore = score + (opt.inActiveSession && score >= 0.45 ? 0.04 : 0);

    if (adjustedScore > bestScore) {
      bestScore = adjustedScore;
      bestOption = opt;
    }
  }

  if (bestScore < 0.38) {
    return { option: null, confidence: 0 };
  }

  return {
    option: bestOption,
    confidence: Math.min(1, Number(bestScore.toFixed(2))),
  };
}

/**
 * 한 줄의 텍스트를 [종목명 부분]과 [세트 기록 부분]으로 분리
 * 예:
 *  - "턱걸이 15-10+스트랩5-5+스트랩4" -> name="턱걸이", setsPart="15-10+스트랩5-5+스트랩4"
 *  - "벤치 70키로 8회 후 60키로 11회-9회" -> name="벤치", setsPart="70키로 8회 후 60키로 11회-9회"
 *  - "삼두 케이블 오버익스텐션 35키로 16-40키로 12-7" -> name="삼두 케이블 오버익스텐션", setsPart="35키로 16-40키로 12-7"
 *  - "45° 레그프레스 160kg 12-10-10" -> name="45° 레그프레스", setsPart="160kg 12-10-10"
 */
function splitExerciseNameAndSetsPart(line: string): { name: string; setsPart: string } | null {
  // Strip leading bullet/numbering like "- ", "• ", "1) ", "1. "
  const cleaned = line
    .trim()
    .replace(/^[-•*·]\s+/, '')
    .replace(/^\d+[.)]\s+/, '')
    .trim();

  if (!cleaned) return null;

  // Colon separator explicitly splits name : sets (e.g. "벤치프레스: 70kg 8-8-8")
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 0 && colonIdx < cleaned.length - 1) {
    const left = cleaned.slice(0, colonIdx).trim();
    const right = cleaned.slice(colonIdx + 1).trim();
    if (left && /\d/.test(right)) {
      return { name: left, setsPart: right };
    }
  }

  // Find the first numeric token that starts the workout log section.
  // Skip angle prefixes like "45°" or "30도" or "15°" that belong to the exercise name.
  const tokenRegex = /(?:^|\s)(\d+(?:\.\d+)?(?:°|도|kg|키로|킬로|k|lbs?|파운드|회|개|reps?|세트|set)?[^\s]*)/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(cleaned)) !== null) {
    const token = match[1];
    // Ignore angle tokens like "45°" or "30도"
    if (/^\d+(?:\.\d+)?(?:°|도)$/.test(token)) {
      continue;
    }
    const splitIndex = match.index + (match[0].startsWith(' ') ? 1 : 0);
    const namePart = cleaned.slice(0, splitIndex).trim();
    const setsPart = cleaned.slice(splitIndex).trim();
    if (namePart.length > 0 && setsPart.length > 0) {
      return { name: namePart, setsPart };
    }
  }

  return null;
}

const WEIGHT_TOKEN_RE = /^(\d+(?:\.\d+)?)\s*(kg|키로|킬로|k|lbs?|파운드)$/i;
const WEIGHT_INLINE_START_RE = /^(\d+(?:\.\d+)?)\s*(kg|키로|킬로|k|lbs?|파운드)\b/i;

function normalizeUnit(rawUnit: string): WeightUnit {
  const lower = rawUnit.toLowerCase();
  if (lower === 'lb' || lower === 'lbs' || lower === '파운드') return 'lb';
  return 'kg';
}

/**
 * 레스트-포즈(+) 포함 단일 세트 토큰 파싱
 * 예:
 *  - "15" -> { reps: 15 }
 *  - "8회" -> { reps: 8 }
 *  - "10+스트랩5" -> { reps: 15, memo: "스트랩" }
 *  - "5+스트랩4회" -> { reps: 9, memo: "스트랩" }
 *  - "12(보조)" -> { reps: 12, memo: "보조" }
 */
function parseRepChunkWithRestPause(chunk: string): { reps: number; memo?: string } | null {
  const trimmed = chunk.trim();
  if (!trimmed) return null;

  // Split by '+' for rest-pause summation
  const plusParts = trimmed.split('+').map((p) => p.trim()).filter(Boolean);
  let totalReps = 0;
  let foundNumeric = false;
  const memos: string[] = [];

  for (const part of plusParts) {
    // Extract all numbers in this sub-part
    const numMatch = part.match(/(\d+)/);
    if (numMatch) {
      const val = parseInt(numMatch[1], 10);
      if (Number.isFinite(val) && val > 0) {
        totalReps += val;
        foundNumeric = true;
      }
    }

    // Extract Korean or descriptive memo keywords (excluding unit words like 회/개/번/후/세트/reps)
    const stripped = part
      .replace(/\d+(?:\.\d+)?/g, ' ')
      .replace(/\b(reps?|sets?|rir|rpe)\b/gi, ' ')
      .replace(/(회|개|번|세트|후|에서|하고|다음|그후|그리고|및)/g, ' ')
      .replace(/[()[\].,/!~]/g, ' ')
      .trim();

    if (stripped.length > 0) {
      const words = stripped.split(/\s+/).filter((w) => w.length >= 1);
      for (const w of words) {
        if (!memos.includes(w)) memos.push(w);
      }
    }
  }

  if (!foundNumeric || totalReps <= 0) return null;

  return {
    reps: totalReps,
    memo: memos.length > 0 ? memos.join(', ') : undefined,
  };
}

/**
 * 세트 문자열 전체를 개별 세트로 파싱
 * 지원 패턴:
 * 1. "15-10+스트랩5-5+스트랩4"
 * 2. "70키로 8회 후 60키로 11회-9회"
 * 3. "35키로 16-40키로 12-7"
 * 4. "80kg 10x3" / "80kg 3세트 10회" / "80kg 10 10 8"
 * 5. "@2RIR" / "2RIR" / "RIR 1"
 */
export function parseSetsExpression(
  setsPart: string,
  defaultRir: number,
  defaultUnit: WeightUnit = 'kg'
): ParsedMemoSet[] {
  let working = setsPart.trim();

  // Extract explicit RIR if mentioned anywhere in the line
  let lineRir = defaultRir;
  const rirMatch = working.match(/(?:@?\s*(\d)\s*rir\b|\brir\s*[:=]?\s*(\d))/i);
  if (rirMatch) {
    const rirVal = parseInt(rirMatch[1] ?? rirMatch[2], 10);
    if (Number.isFinite(rirVal) && rirVal >= 0 && rirVal <= 6) {
      lineRir = rirVal;
    }
    working = working.replace(rirMatch[0], ' ').trim();
  }

  // Normalize "35키로 16-40키로 12-7" -> separate hyphen immediately before a weight expression
  // e.g. "16-40키로" -> "16 40키로"
  working = working.replace(
    /-\s*(\d+(?:\.\d+)?\s*(?:kg|키로|킬로|k|lbs?|파운드))/gi,
    ' $1'
  );

  // Normalize glue words like "후", "다음", "그후", "그리고", ",", "/" between clauses
  working = working.replace(/(?:^|\s)(후|이후|그후|다음|그리고|하고)(?=\s|$)/g, ' ');
  working = working.replace(/[,/]/g, ' ');

  // Normalize spaces around '+' so "10 + 스트랩 5" stays glued as "10+스트랩5"
  working = working.replace(/\s*\+\s*/g, '+');
  // Glue Korean memo keyword directly after '+' to its following number: "+스트랩 5" -> "+스트랩5"
  working = working.replace(/\+([가-힣a-zA-Z]+)\s+(\d+)/g, '+$1$2');
  // Glue spaces around '-' when separating numeric rep tokens: "11회 - 9회" -> "11회-9회"
  working = working.replace(/\s*-\s*/g, '-');

  const tokens = working.split(/\s+/).filter(Boolean);
  const results: ParsedMemoSet[] = [];

  let currentWeight = 0;
  let currentUnit: WeightUnit = defaultUnit;

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];

    // 1. Standalone weight token: "70키로", "60kg", "100lb"
    const weightMatch = token.match(WEIGHT_TOKEN_RE);
    if (weightMatch) {
      currentWeight = parseFloat(weightMatch[1]);
      currentUnit = normalizeUnit(weightMatch[2]);
      continue;
    }

    // 2. Weight stuck to something else with '-' or 'x', e.g., "70kg-8-8" or "70kgx8x3"
    const inlineWeight = token.match(WEIGHT_INLINE_START_RE);
    if (inlineWeight) {
      currentWeight = parseFloat(inlineWeight[1]);
      currentUnit = normalizeUnit(inlineWeight[2]);
      const remainder = token.slice(inlineWeight[0].length).replace(/^[-x×*]+/i, '');
      if (remainder) {
        tokens.splice(i + 1, 0, remainder);
      }
      continue;
    }

    // 3. "10회x3" or "10x3" (reps x sets) or "3x10"
    const multiMatch = token.match(/^(\d+)회?\s*[x×*]\s*(\d+)(세트|set|회)?$/i);
    if (multiMatch) {
      const a = parseInt(multiMatch[1], 10);
      const b = parseInt(multiMatch[2], 10);
      const suffix = (multiMatch[3] ?? '').toLowerCase();
      // If suffix is 세트/set -> a is reps, b is sets.
      // If suffix is 회 -> a is sets, b is reps.
      // Otherwise if a <= 6 && b >= 5 -> likely sets x reps, else reps x sets.
      let reps = a;
      let setCount = b;
      if (suffix === '회') {
        setCount = a;
        reps = b;
      } else if (suffix !== '세트' && suffix !== 'set' && a <= 6 && b > 6) {
        setCount = a;
        reps = b;
      }
      const clampedSets = Math.max(1, Math.min(15, setCount));
      for (let s = 0; s < clampedSets; s += 1) {
        results.push({
          id: nextUid('mset'),
          weight: currentWeight,
          unit: currentUnit,
          reps,
          rir: lineRir,
        });
      }
      continue;
    }

    // 4. "3세트" immediately after a single set -> duplicate last set to reach N sets
    const setCountMatch = token.match(/^(\d+)\s*(?:세트|set|sets)$/i);
    if (setCountMatch && results.length > 0) {
      const targetCount = Math.max(1, Math.min(15, parseInt(setCountMatch[1], 10)));
      const last = results[results.length - 1];
      for (let extra = 1; extra < targetCount; extra += 1) {
        results.push({
          ...last,
          id: nextUid('mset'),
        });
      }
      continue;
    }

    // 5. Hyphen-separated continuous sets: "15-10+스트랩5-5+스트랩4", "11회-9회", "12-7"
    const hyphenParts = token.split('-').filter(Boolean);
    for (const part of hyphenParts) {
      // Check if an inner part is actually a weight token (safety net)
      const innerW = part.match(WEIGHT_TOKEN_RE);
      if (innerW) {
        currentWeight = parseFloat(innerW[1]);
        currentUnit = normalizeUnit(innerW[2]);
        continue;
      }

      const parsedRep = parseRepChunkWithRestPause(part);
      if (parsedRep) {
        results.push({
          id: nextUid('mset'),
          weight: currentWeight,
          unit: currentUnit,
          reps: parsedRep.reps,
          rir: lineRir,
          memo: parsedRep.memo,
        });
      }
    }
  }

  return results;
}

/**
 * 전체 메모 텍스트를 파싱해 검수 카드용 구조체 배열로 반환
 */
export function parseWorkoutMemo(input: ParseWorkoutMemoInput): ParseWorkoutMemoResult {
  const options = buildMatchableExerciseOptions(
    input.exerciseDeck,
    input.sessionExercises ?? [],
    input.routineExercises ?? []
  );

  const lines = input.text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const items: ParsedMemoExercise[] = [];
  const unparsedLines: string[] = [];

  for (const line of lines) {
    const split = splitExerciseNameAndSetsPart(line);

    if (!split) {
      // If a line has no exercise name but has set numbers, attach to the previous parsed exercise
      if (items.length > 0 && /\d/.test(line)) {
        const prev = items[items.length - 1];
        const extraSets = parseSetsExpression(line, prev.defaultRir, prev.sets[0]?.unit ?? 'kg');
        if (extraSets.length > 0) {
          prev.sets.push(...extraSets);
          prev.rawLine = `${prev.rawLine}\n${line}`;
          continue;
        }
      }
      unparsedLines.push(line);
      continue;
    }

    const { option, confidence } = matchExerciseOption(split.name, options);
    const inferredResType = option
      ? option.resistanceType
      : inferDefaultResistanceType(split.name);
    const isBodyweight = inferredResType === 'bodyweight';

    // Default RIR from matched card/category (compound=2, isolation=1)
    const defaultRir = option
      ? option.defaultRir
      : inferredResType === 'cable' ||
        /컬|익스텐션|레이즈|플라이|카프|푸시다운|푸쉬다운/.test(split.name)
      ? EXERCISE_CATEGORY_RULES.isolation.defaultTargetRir
      : EXERCISE_CATEGORY_RULES.compound.defaultTargetRir;

    const defaultUnit: WeightUnit = option?.weightUnit ?? 'kg';
    const parsedSets = parseSetsExpression(split.setsPart, defaultRir, defaultUnit);

    if (parsedSets.length === 0) {
      unparsedLines.push(line);
      continue;
    }

    items.push({
      id: nextUid('mitem'),
      rawLine: line,
      rawExerciseName: split.name,
      matchedOptionKey: option ? option.optionKey : null,
      matchedName: option ? option.name : split.name,
      matchConfidence: confidence,
      inActiveSession: Boolean(option?.inActiveSession),
      addToSessionIfMissing: !option?.inActiveSession,
      isBodyweight,
      defaultRir,
      sets: parsedSets,
    });
  }

  return {
    items,
    options,
    unparsedLines,
  };
}

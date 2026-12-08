export interface ContextualGuideItem {
  title: string;
  badge: string;
  summary: string;
  evidence: string[];
  nuance: string;
  tip: string;
}

export interface SciencePrincipleItem {
  id: string;
  badge: string;
  title: string;
  oneLiner: string;
  evidence: string;
  nuance: string;
  actionPlan: string;
}

export const CONTEXTUAL_INFO_GUIDES = {
  volumeLandmarks: {
    title: "주간 유효 세트 기준 (MEV · MAV · MRV)",
    badge: "WEEKLY VOLUME · PELLAND 2026 / ACSM 2026",
    summary: "근비대는 주간 세트 수에 따라 제곱근 곡선 형태로 증가하며, 주 10~20 분수 세트가 최적 효율 구간이고 초과 시 성장당 피로 비용이 최대 3.1배 급등합니다.",
    evidence: [
      "Pelland et al. (2026, Sports Med, 67개 연구·2,058명 메타회귀): 최소 유효 용량(MED)은 주 4 분수 세트, 평균(12.25세트) 지점 기울기는 세트당 +0.24%이며, 30~42세트 구간은 최초 성장 대비 3.1배 이상의 세트 비용이 소요됩니다.",
      "ACSM 입장 성명 (Currier et al., 2026): 주 10세트 이상에서 근비대가 증진되나 주 18~20세트 이후 정체 및 수확 체감이 뚜렷해집니다.",
      "RP Strength 2024 개정 랜드마크(중·상급자): 가슴·대퇴사두 MEV는 주 4~6세트, 표준 학계 합의 MAV는 주 12~20세트, 대퇴사두 MRV는 14~18세트, 햄스트링 MRV는 8~14세트 수준입니다."
    ],
    nuance: "Israetel(매주 MEV→MRV 세트 램핑)과 Helms(적정 볼륨 유지 + 중량·반복수 과부하 우선 후 정체 시 +15~20% 반응형 증량) 간 견해 차이가 있으며, Scarpelli et al.(2022)은 직전 개인 볼륨 대비 +20% 개별화 증량의 우위를 입증했습니다.",
    tip: "매주 기계적으로 세트를 늘리기보다 주 10~15 분수 세트 구간에서 중량과 반복수를 먼저 올리고, 3~4주 정체 시에만 해당 부위에 +1~2세트를 반응형으로 추가하세요."
  },
  fractionalSets: {
    title: "주동근(1.0) vs 협력근(0.5) 분수 세트 회계",
    badge: "FRACTIONAL SETS · PELLAND 2026",
    summary: "다관절 복합 운동 수행 시 주동근은 1.0세트, 보조로 개입하는 협력근은 0.5세트의 유효 근비대 자극으로 합산합니다.",
    evidence: [
      "Pelland et al. (2026) 및 현대 코칭 합의(Schoenfeld · Helms · Nuckols): 프레스 계열(벤치·인클라인) 수행 시 가슴은 1.0세트, 전면 삼각근과 삼두근은 0.5세트로 산정합니다.",
      "풀업·로우 계열 수행 시 등은 1.0세트, 상완이두근과 후면 삼각근은 0.5세트로 자동 누적됩니다."
    ],
    nuance: "삼두 장두, 대퇴직근, 햄스트링처럼 두 관절을 가로지르는 이관절 근육은 복합관절 운동만으로 충분한 신장성 자극을 받기 어려우므로 간접 볼륨을 과대평가하지 않고 직접 고립 세트를 병행해야 합니다.",
    tip: "팔과 어깨 직접 세트가 적어 보여도 다관절 운동의 0.5세트 합산을 포함해 주간 10~15세트 골든존이 채워지는지 먼저 확인하세요."
  },
  proximityToFailure: {
    title: "실패 지점 접근도 (RIR: Reps in Reserve)",
    badge: "PROXIMITY TO FAILURE · REFALO 2024 / ROBINSON 2024",
    summary: "중·고중량 훈련에서는 실패 직전 1~3회 여유(1~3 RIR)만 남겨도 완전 실패(0 RIR)와 동등한 근비대를 얻으면서 급성 신경근 피로를 절반으로 줄입니다.",
    evidence: [
      "Refalo et al. (2024, J Sports Sci, 경력자 18명 8주 RCT): 레그프레스 2-RIR·익스텐션 1-RIR군(+6.98%)과 순간적 근실패군(+6.96%)의 대퇴사두 성장은 동일했으나, 실패군의 세션 내 속도 손실(-12.6% vs -5.8%)이 2배 이상 컸습니다.",
      "Robinson et al. (2024, Sports Med 메타회귀): 근비대는 실패에 가까울수록 소폭 유리(SMD β = -0.019/RIR)하나 근력은 평탄하며, Robinson et al. (2025) 경력자 스쿼트·벤치 실험에서는 전 세트 0 RIR군이 부상·불편감으로 조기 종료되었습니다."
    ],
    nuance: "Lasevicius et al. (2022)에 따르면 고중량(80% 1RM)은 비실패(+7.7%)와 실패(+8.1%)가 동등하지만, 저중량(30% 1RM)은 비실패 시 성장이 +2.8%로 64% 급감합니다. 또한 Halperin et al. (2022)은 경력자도 RIR을 평균 약 0.95회 과소평가함을 보고했습니다.",
    tip: "고중량 다관절은 1~3 RIR에서 끊어 관절과 다음 세트 출력을 보호하고, 단관절 고립 및 15~20회 이상 저중량 세트는 0~1 RIR까지 밀어붙이세요. 3~4주마다 안전 종목에서 0 RIR 감각을 보정하세요."
  },
  restIntervals: {
    title: "세트 간 휴식 시간과 볼륨 부하(Volume Load)",
    badge: "REST INTERVALS · LONGO 2022 / SINGER 2024",
    summary: "근비대의 핵심 매개 변수는 대사적 스트레스(펌핑)가 아니라 충분한 휴식을 통한 '총 볼륨 부하와 기계적 장력 보존'입니다.",
    evidence: [
      "Longo et al. (2022, JSCR): 1분 휴식군은 3분 휴식군보다 반복수가 급락해 근비대가 절반(+6.8% vs +13.1%)에 그쳤으나, 1분 휴식군에 추가 세트를 넣어 총 볼륨 부하를 일치시키자 성장(+12.9%)이 동등해졌습니다.",
      "Schoenfeld et al. (2016) 및 Singer et al. (2024, Frontiers 베이지안 메타분석): 경력자 고중량 다관절 운동은 2.5~4분 휴식이 볼륨 보존에 유리하며, 단관절 고립 운동은 90초~2분 내외로 충분합니다."
    ],
    nuance: "Van Every et al. (2025/2026) 리뷰에 따라 대사산물 축적과 급성 호르몬 상승은 직접적 동화 신호가 아닌 것으로 재평가되었습니다. 시간이 부족할 때는 메인 휴식을 깎지 말고 길항근 슈퍼세트를 활용하세요.",
    tip: "고중량 다관절(벤치·풀업·로우·레그프레스)은 2.5~4분 충분히 쉬고, 이두·삼두 등 길항근 슈퍼세트는 60초 교대 휴식으로 각 근육에 2분 이상의 실질 휴식을 확보하세요."
  },
  sessionVolumeCap: {
    title: "1회 세션당 11세트 상한선과 주간 빈도",
    badge: "SESSION CAP & FREQUENCY · REMMERT 2025 / PELLAND 2026",
    summary: "주간 총 볼륨이 같다면 빈도의 독립 근비대 효과는 미미하지만, 1회 세션당 유효 세트 상한선(약 8~11 분수 세트)을 넘기지 않기 위해 주 2~3회 분할이 필수적입니다.",
    evidence: [
      "Remmert & Pelland et al. (2025/2026, 세션 볼륨 메타회귀): 근비대 기준 추가 세트의 검출 가능 우위 상한선(PUOS)은 세션당 약 11 분수 세트(Krieger 기준 6~8세트 최적, >10세트 정크 볼륨 급증)입니다.",
      "Pelland et al. (2026) & Boutagy & McKean (2026): 볼륨 통제 시 빈도의 근비대 한계 기울기는 세션당 +0.32%(g = -0.06, 비유의)로 미미하나, 근력은 세션당 +3.27% 유의하게 상승합니다."
    ],
    nuance: "경력자는 훈련 후 근단백질 합성(MPS) 지속 시간이 초보자(48시간)보다 짧은 약 24~36시간으로 단축되며(Damas et al., 2015), Henselmans와 Zaroni et al.(2019)은 고빈도가 피로를 낮춰 총 작업량을 +22% 높일 수 있다고 강조합니다.",
    tip: "주간 16세트를 주 1회(세션당 16세트)로 몰아치면 11세트 상한선을 5세트 초과해 후반 품질이 무너집니다. 주 2회 상·하체 분할(세션당 6~9세트)로 고밀도 자극을 유지하세요."
  }
} as const;

export type ScienceGuideKey = keyof typeof CONTEXTUAL_INFO_GUIDES;

export const SCIENCE_PRINCIPLES_GUIDE: SciencePrincipleItem[] = [
  {
    id: "volume",
    badge: "원칙 01 · WEEKLY VOLUME (PELLAND 2026 · ACSM 2026)",
    title: "주간 유효 세트: 주 10~20 분수 세트가 표준 골든존이다",
    oneLiner: "제곱근 용량-반응 곡선에 따라 주 10~20세트가 최적 효율이며, 30세트 이상은 성장당 비용이 3.1배 급등합니다.",
    evidence: "Pelland et al.(2026, 67개 연구)과 ACSM(2026) 통합 리뷰에 따르면 최소 유효 볼륨(MED)은 주 4세트, 표준 최적 구간은 주 10~20 분수 세트입니다. 한 세션당 유효 상한선은 약 11 분수 세트(Remmert et al., 2025)이므로 주간 볼륨을 2~3회로 나누어 수행해야 합니다.",
    nuance: "이관절 근육(삼두 장두·대퇴직근·햄스트링)은 복합관절의 0.5세트 간접 자극만으로 부족하므로 직접 고립 운동을 포함해야 합니다.",
    actionPlan: "초기 기준선(주 10~15 분수 세트)에서 시작해 Plotkin et al.(2022)이 입증한 '이중 점진적 과부하(목표 반복수 상단 도달 시 중량 +2.5~5% 증량)'를 우선 적용하세요."
  },
  {
    id: "rir",
    badge: "원칙 02 · PROXIMITY TO FAILURE (REFALO 2024 · ROBINSON 2024)",
    title: "실패 지점 접근도: 다관절 1~3 RIR, 고립·저중량 0~1 RIR",
    oneLiner: "1~2 RIR은 0 RIR과 동일한 근비대를 만들면서 세션 내 속도 손실과 급성 피로를 절반 이하로 줄입니다.",
    evidence: "Refalo et al.(2024) 경력자 RCT에서 1~2 RIR(+6.98%)과 실패(+6.96%)의 성장은 같았으나 피로는 절반이었고, Robinson et al.(2025) 연구에서는 전 세트 0 RIR 다관절 훈련이 부상 우려로 조기 종료되었습니다.",
    nuance: "저중량(≤50% 1RM, 20회 이상) 세트는 Lasevicius et al.(2022)에 따라 0~1 RIR까지 가야 최대 근섬유가 동원됩니다. 또한 경력자도 RIR을 평균 약 1회 과소평가하므로(Halperin et al., 2022) 3~4주마다 안전 종목에서 0 RIR 영점을 보정하세요.",
    actionPlan: "벤치·풀업·로우·프레스는 1~3 RIR에서 정자세로 끊고, 사레레·팔·머신 고립 마지막 세트만 0~1 RIR까지 쥐어짜세요."
  },
  {
    id: "rest",
    badge: "원칙 03 · REST INTERVALS (LONGO 2022 · SINGER 2024)",
    title: "세트 간 휴식: 펌핑보다 총 볼륨 부하와 기계적 장력을 지켜라",
    oneLiner: "짧은 휴식으로 반복수가 급락하면 근비대도 반토막 나며, 다관절은 2.5~4분 휴식이 정석입니다.",
    evidence: "Longo et al.(2022)은 1분 휴식의 성장 저하(+6.8% vs +13.1%)가 휴식 시간 자체가 아니라 '볼륨 부하 감소' 때문임을 입증했습니다. Singer et al.(2024)과 Schoenfeld et al.(2016)은 고중량 다관절에서 2~3분 이상 휴식의 우위를 지지합니다.",
    nuance: "대사적 스트레스와 급성 호르몬 상승은 직접적 근비대 동인이 아닙니다(Van Every et al., 2025/2026). 운동 시간을 줄이려면 메인 휴식을 줄이지 말고 이두·삼두 길항근 슈퍼세트를 쓰세요.",
    actionPlan: "메인 다관절 운동은 2.5~4분 충분히 쉬고, 단관절 고립 운동은 90초~2분(슈퍼세트 시 교대 60초)으로 설정하세요."
  },
  {
    id: "algorithm",
    badge: "원칙 04 · 5-STEP AUTOREGULATION (COLEMAN 2024 · SCARPELLI 2022)",
    title: "2~4주 평가 게이트 및 반응형 활성 디로드 알고리즘",
    oneLiner: "맹목적 세트 증량이나 강제 완전 휴식 대신, 2~4주마다 퍼포먼스와 회복 신호에 따라 볼륨을 자동 조율합니다.",
    evidence: "Coleman et al.(2024, PeerJ)은 5주 차 1주 완전 휴식 디로드가 추가 근비대를 만들지 못하고 근력과 의욕을 저하시킴을 보였습니다. Scarpelli et al.(2022)은 직전 볼륨 대비 +15~20% 반응형 증량의 우수성을 입증했습니다.",
    nuance: "약점 부위가 주 20세트 또는 세션당 11세트에 도달하면 타 부위를 유지 볼륨(MV, 주 2~6세트)으로 낮추고 우선 부위만 주 3회 빈도로 재배분하는 특화(Specialization) 블록으로 전환하세요.",
    actionPlan: "① 정상 상승 시 볼륨 유지 → ② 3~4주 정체+회복 양호 시 해당 부위만 +1~2세트(+15~20%) 증량 → ③ 2주 연속 저하+관절통 시 1주 활성 디로드(세트 40~50% 축소, 중량 유지, 3~4 RIR) 후 재개하세요."
  }
];

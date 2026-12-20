import type { Verdict, VerdictBand } from "./types"

/** 품종별 구간을 정하기 전(judgment.md 2장)에 쓰는 구간: 평소가 ±10%. */
export const DEFAULT_BAND: VerdictBand = { lower: -10, upper: 10 }

/**
 * 가격을 평소가와 견준 판정. 목록 칩과 품종 상세, "내가 본 가격"이 모두 이 함수를 쓴다.
 * 차이는 반올림한 정수 %이고, 구간 비교도 반올림한 값으로 해서 화면의 %와 판정이 어긋나지 않는다.
 * 평소가가 없으면(또는 0 이하면) 판정 전이다.
 */
export function verdictOf(price: number, usual: number | null, band: VerdictBand): Verdict {
  if (usual == null || usual <= 0) return { kind: "none", pct: null }
  // 나눗셈을 마지막에 해서 정확히 .5인 차이(1105원 / 1000원)가 10.4999…%로 깎이지 않게 한다. -0은 0으로 맞춘다.
  return verdictOfPct(Math.round(((price - usual) * 100) / usual) || 0, band)
}

/**
 * 이미 낸 차이(반올림한 정수 %)를 구간에 견준 판정. 판정 배치가 최근 3 조사일 편차의 중앙값(judgment.md 2장)으로 부른다.
 */
export function verdictOfPct(pct: number, band: VerdictBand): Verdict {
  const kind = pct < band.lower ? "cheap" : pct > band.upper ? "pricey" : "normal"
  return { kind, pct }
}

/** 목록 행의 최신 시세 차이와 판정 차이가 이만큼(%p) 벌어지면 판정 기준을 한 줄로 밝힌다. */
export const FLOW_GAP = 5

/**
 * 목록 행은 최신 시세와 평소가를 나란히 보이지만 판정은 최근 3 조사일 편차의 중앙값이다(judgment.md 2장).
 * 두 차이가 FLOW_GAP 이상 벌어지면("+2%인데 싸요") 판정 차이(%)를 내고, 아니면 null.
 * 판정 전이거나 평소가가 없으면(또는 0 이하면) null.
 */
export function flowGap(price: number, usual: number | null, verdict: Verdict): number | null {
  if (verdict.pct == null || usual == null || usual <= 0) return null
  const latest = verdictOf(price, usual, DEFAULT_BAND).pct!
  return Math.abs(latest - verdict.pct) >= FLOW_GAP ? verdict.pct : null
}

/**
 * 평소 범위: 판정이 "보통"인 가격의 띠(low 이상 high 미만). 화면의 띠는 모두 이 값으로 그린다.
 * verdictOf가 반올림한 %로 비교하므로 경계는 구간 끝에서 0.5%p 바깥이다(+10.4%도 보통).
 * 평소가가 없으면(또는 0 이하면) 없다.
 */
export function usualRange(usual: number | null, band: VerdictBand): { low: number; high: number } | null {
  if (usual == null || usual <= 0) return null
  return { low: usual + (usual * (band.lower - 0.5)) / 100, high: usual + (usual * (band.upper + 0.5)) / 100 }
}

import type { Sql, TransactionSql } from "postgres"

import { CALCULATOR_VARIETY_KEYS, calculatorVarietySchema } from "@workspace/price/schema"
import type { CalculatorVariety } from "@workspace/price/types"

import { readJudgmentRows } from "./list-varieties"

/**
 * 단위가격 계산기(/unit-price)가 품종 시세와 견줄 때 읽는 행(.scratch/unit-price-calculator/spec.md Q11).
 * 목록 행 키에 판정 구간(band) · 브랜드 편차(priceSpread)를 더해 읽는다. 순서 · 어긋난 행 처리는 readVarieties와 같다.
 */
export async function readCalculatorVarieties(sql: Sql | TransactionSql): Promise<CalculatorVariety[]> {
  return readJudgmentRows(sql, CALCULATOR_VARIETY_KEYS, calculatorVarietySchema, "계산기 품종")
}

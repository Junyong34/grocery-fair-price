import type { Sql, TransactionSql } from "postgres"

import { VARIETY_SUMMARY_KEYS, varietySummarySchema } from "@workspace/price/schema"
import type { VarietySummary } from "@workspace/price/types"

/**
 * 현재 판정 묶음의 목록 행. payload에서 목록 행의 키(VARIETY_SUMMARY_KEYS)만 골라 읽고 모양을 검사한다.
 * 순서는 카테고리(category.sort) · 품종 이름. 모양이 어긋난 행(배치보다 먼저 배포된 웹이 옛 payload를 읽는 경우)은 빼고 로그를 남긴다.
 */
export async function readVarieties(sql: Sql | TransactionSql): Promise<VarietySummary[]> {
  return readJudgmentRows(sql, VARIETY_SUMMARY_KEYS, varietySummarySchema, "판정 목록")
}

/**
 * 현재 판정 묶음의 행마다 payload에서 keys만 골라 schema로 검사한다. 순서와 어긋난 행 처리는 readVarieties와 같다.
 * 목록(readVarieties)과 단위가격 계산기(readCalculatorVarieties)가 읽는 키만 다르다.
 */
export async function readJudgmentRows<T>(
  sql: Sql | TransactionSql,
  keys: readonly string[],
  schema: RowSchema<T>,
  label: string
): Promise<T[]> {
  const rows = await sql<{ summary: unknown }[]>`
    select (
      select jsonb_object_agg(k.key, cj.payload -> k.key)
      from unnest(${keys as string[]}::text[]) as k (key)
      where cj.payload ? k.key
    ) as summary
    from price.current_judgment cj
    join price.variety v on v.id = cj.variety_id
    join price.item i on i.id = v.item_id
    join price.category c on c.id = i.category_id
    order by c.sort nulls last, c.name, cj.payload ->> 'name'
  `
  return rows.flatMap(({ summary }) => {
    const parsed = schema.safeParse(summary)
    if (parsed.success) return [parsed.data]
    console.error(`[price] ${label} 행의 모양이 어긋나 뺀다: ${idOf(summary)}`, parsed.error.issues)
    return []
  })
}

/** 행 검사에 쓰는 zod 스키마의 모양(@workspace/price/schema). web은 zod를 직접 의존하지 않는다. */
type RowSchema<T> = {
  safeParse(value: unknown): { success: true; data: T } | { success: false; error: { issues: unknown } }
}

function idOf(summary: unknown): string {
  const id = (summary as { id?: unknown } | null)?.id
  return typeof id === "string" ? id : "(id 없음)"
}

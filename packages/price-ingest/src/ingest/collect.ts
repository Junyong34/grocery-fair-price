// 출처별로 API를 불러 원본 파일 재료를 모은다 (pipeline 5-1 수집 일정, 3-7 원본 파일 단위).
// 원본 파일은 한 번 실행에서 같은 기능·같은 대상 기간으로 받은 것을 하나로 묶는다 (2026-10-26 결정).
// 행은 받은 그대로(계약 스키마를 통과한 값) 호출 순서대로 잇는다. 호출 기록의 행 수가 행을 호출로 되돌리는 열쇠다.
import type { CallOptions, CallRecord, FetchLike } from "../http.ts"
import type { Json } from "../load/raw-file.ts"
import { isFoodProduct } from "../load/chamga.ts"
import {
  CHAMGA_ENDPOINT,
  fetchChamgaPrice,
  fetchChamgaProduct,
  fetchChamgaStore,
} from "../sources/chamgagyeok.ts"
import { EKAPE_ENDPOINT, fetchEkapeConsumerPrice } from "../sources/ekape.ts"
import { KAMIS_ENDPOINT, fetchKamisPerDayAll } from "../sources/kamis.ts"
import { ApiGatewayError, ApiTransportError } from "../errors.ts"
import { callWithPolicy, CallBudget, SourceStopped, UNREACHABLE_AFTER, type Sleep, type StopReason } from "./calls.ts"
import { KAMIS_ITEMS, type KamisItem } from "./kamis-items.ts"

export type CollectedFile = {
  endpoint: string
  label: string // 원본 파일 이름의 묶음 라벨. 같은 라벨·같은 대상 기간이면 같은 대상이다 (중복 판정)
  targetFrom: string | null
  targetTo: string | null
  rows: Json[]
  requests: CallRecord[]
}

export type Collected = {
  files: CollectedFile[]
  failedCalls: number // 다시 불러도 실패한 논리 호출 수 (출처는 계속 받는다)
  stop: StopReason | null // 출처를 멈춘 이유. 멈추기 전에 받은 것은 files에 있다
}

export type CollectContext = {
  serviceKey: string
  fetch?: FetchLike
  budget: CallBudget
  sleep: Sleep
  delays?: readonly number[]
  log?: (line: string) => void // 진행·느린 호출·실패 (값·키·주소 없음)
  now?: () => number // 걸린 시간 (ms). 테스트가 바꾼다
  deadline?: number // 이 시각(ms)이 지나면 새 호출을 하지 않고 time_limit으로 멈춘다
}

// 이보다 오래 걸린 논리 호출(다시 부르기 포함)은 로그에 남긴다. 러너에서 data.go.kr이 늦는지 보려고 (ingest-schedule/11)
const SLOW_CALL_MS = 5_000
const PROGRESS_EVERY = 20

// YYYY-MM-DD → YYYYMMDD
const compact = (day: string) => day.replaceAll("-", "")

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10)
}

// 한 파일의 호출들을 모은다. 실패한 호출은 세고 넘어가며, 출처를 멈출 오류면 멈춘 이유를 남긴다.
class FileBuilder {
  readonly file: CollectedFile
  failedCalls = 0
  stop: StopReason | null = null
  private readonly ctx: CollectContext

  constructor(ctx: CollectContext, file: Omit<CollectedFile, "rows" | "requests">) {
    this.ctx = ctx
    this.file = { ...file, rows: [], requests: [] }
  }

  private call(): CallOptions {
    return {
      serviceKey: this.ctx.serviceKey,
      fetch: this.ctx.fetch,
      onCall: (record) => {
        this.file.requests.push(record)
        this.ctx.budget.count()
      },
    }
  }

  private added = 0
  private unreachableInRow = 0

  // 호출 기록에서 요청을 가리키는 짧은 이름 (키 없는 파라미터 중 품목·축종·상품·날짜)
  private lastTarget(): string {
    const params = this.file.requests.at(-1)?.params ?? {}
    return ["cond[item_cd::EQ]", "judgeKind", "goodId", "standYmd", "pageNo"]
      .filter((k) => params[k] !== undefined)
      .map((k) => `${k}=${params[k]}`)
      .join(" ")
  }

  // 받은 행을 파일에 더하고 돌려준다. 실패했거나 멈췄으면 null
  async add<Row extends object>(fetchRows: (call: CallOptions) => Promise<Row[]>): Promise<Row[] | null> {
    if (this.stop) return null
    const now = this.ctx.now ?? Date.now
    const started = now()
    if (this.ctx.deadline !== undefined && started >= this.ctx.deadline) {
      this.stop = "time_limit"
      this.ctx.log?.(`시간 한도: ${this.file.label} ${this.added}번째 호출까지 받고 멈춘다`)
      return null
    }
    const before = this.file.requests.length
    const statuses = () => this.file.requests.slice(before).map((r) => r.httpStatus || "응답없음").join(",")
    this.added += 1
    if (this.added % PROGRESS_EVERY === 0) this.ctx.log?.(`진행: ${this.file.label} ${this.added}번째 호출, 실제 호출 ${this.ctx.budget.used}회`)
    try {
      const rows = await callWithPolicy(() => fetchRows(this.call()), this.ctx)
      this.file.rows.push(...(rows as unknown as Json[]))
      this.unreachableInRow = 0
      const took = now() - started
      if (took >= SLOW_CALL_MS) this.ctx.log?.(`느린 호출: ${this.lastTarget()} ${Math.round(took / 1000)}초, HTTP ${statuses()}`)
      return rows
    } catch (error) {
      const took = Math.round((now() - started) / 1000)
      const kind =
        error instanceof ApiGatewayError
          ? `${error.name}(코드 ${error.code})`
          : error instanceof ApiTransportError
            ? `${error.name}(${error.reason})`
            : error instanceof Error
              ? error.name
              : "unknown"
      this.ctx.log?.(`호출 실패: ${this.lastTarget()} ${kind} ${took}초, HTTP ${statuses()}`)
      if (error instanceof SourceStopped) {
        this.stop = error.reason
        return null
      }
      this.failedCalls += 1
      this.unreachableInRow = error instanceof ApiTransportError ? this.unreachableInRow + 1 : 0
      if (this.unreachableInRow >= UNREACHABLE_AFTER) {
        this.stop = "unreachable"
        this.ctx.log?.(`닿지 않음: ${this.file.label} 논리 호출 ${UNREACHABLE_AFTER}개가 이어서 응답 없이 끝나 멈춘다`)
      }
      return null
    }
  }

  result(): Collected {
    return { files: [this.file], failedCalls: this.failedCalls, stop: this.stop }
  }
}

// KAMIS: 기준일 D의 D-3~D-1을 품목마다 기간 호출 한 번 (소매 01, 140개 품목).
// recheckDays를 주면 D-N~D-1을 다시 받는다 (주간 14일 다시 받기, pipeline 5-1). 라벨이 달라 매일 파일과 따로 중복 판정한다
export const KAMIS_DAILY_DAYS = 3

// extraDays: 빈 날 메우기가 더한 날 (fill-gaps.ts). 기간 호출이라 시작일만 앞당긴다 (품목당 호출 수는 그대로, 축산은 페이지가 는다)
export async function collectKamis(ctx: CollectContext, day: string, recheckDays?: number, extraDays: readonly string[] = []): Promise<Collected> {
  const from = [addDays(day, -(recheckDays ?? KAMIS_DAILY_DAYS)), ...extraDays].sort()[0]!
  const to = addDays(day, -1)
  const label = recheckDays === undefined ? "daily" : "recheck"
  const builder = new FileBuilder(ctx, { endpoint: KAMIS_ENDPOINT, label, targetFrom: from, targetTo: to })
  for (const item of KAMIS_ITEMS) {
    await builder.add((call) => fetchKamisRetail(call, item, from, to))
    if (builder.stop) break
  }
  return builder.result()
}

function fetchKamisRetail(call: CallOptions, item: KamisItem, from: string, to: string, regSince?: string) {
  return fetchKamisPerDayAll(call, {
    fromYmd: compact(from),
    toYmd: compact(to),
    ctgryCd: item.ctgryCd,
    itemCd: item.itemCd,
    seCd: "01",
    ...(regSince === undefined ? {} : { regSince }),
  })
}

// 재등록 감시가 보는 조사일 기간. KAMIS 원본을 1년 두고(3-9 보관 5) 재등록은 최대 249일 뒤였다 (kamis.md 6-1)
export const KAMIS_WATCH_DAYS = 365

// KAMIS 재등록 감시 (ingest-schedule/09, kamis.md 6-3의 2): 품목마다 D-365~D-1 중 regSince 이후 등록된 행만 받는다.
// 재등록된 행만 와서 대개 품목당 1회다. 축산은 등록 시각이 null이라 잡히지 않는다 (매일·주간 범위와 축평원이 맡는다)
export async function collectKamisWatch(ctx: CollectContext, day: string, regSince: string): Promise<Collected> {
  const from = addDays(day, -KAMIS_WATCH_DAYS)
  const to = addDays(day, -1)
  const builder = new FileBuilder(ctx, { endpoint: KAMIS_ENDPOINT, label: "reregistration", targetFrom: from, targetTo: to })
  for (const item of KAMIS_ITEMS) {
    await builder.add((call) => fetchKamisRetail(call, item, from, to, regSince))
    if (builder.stop) break
  }
  return builder.result()
}

// KAMIS 백필 묶음 하나: 품목 하나의 from~to를 기간 호출 한 번(모든 페이지)으로 받는다 (ingest-foundation/04).
// 페이지 중간에 실패하면 다시 부르기는 첫 페이지부터 다시 받는다. 행은 묶음이 다 받아졌을 때만 파일에 든다
export async function collectKamisRange(ctx: CollectContext, item: KamisItem, range: { from: string; to: string; label: string }): Promise<Collected> {
  const builder = new FileBuilder(ctx, { endpoint: KAMIS_ENDPOINT, label: range.label, targetFrom: range.from, targetTo: range.to })
  await builder.add((call) => fetchKamisRetail(call, item, range.from, range.to))
  return builder.result()
}

// 축평원 축종 7개 (ekape.md 2장). itemCd 없이 축종 단위로 부른다 (ekape.md 1장)
export const EKAPE_JUDGE_KINDS = ["4301", "4304", "4401", "4402", "9901", "9903", "9908"] as const

// 축평원: 기준일 D의 D-1, D-2, D-3 × 축종 7개 (하루 21회). extraDays: 빈 날 메우기가 더한 날 (날마다 7회 더)
export async function collectEkape(ctx: CollectContext, day: string, extraDays: readonly string[] = []): Promise<Collected> {
  const days = [...[-1, -2, -3].map((offset) => addDays(day, offset)), ...extraDays.filter((d) => d < addDays(day, -3)).sort()]
  const builder = new FileBuilder(ctx, {
    endpoint: EKAPE_ENDPOINT,
    label: "daily",
    targetFrom: [...days].sort()[0]!,
    targetTo: addDays(day, -1),
  })
  for (const target of days) {
    for (const judgeKind of EKAPE_JUDGE_KINDS) {
      await builder.add((call) => fetchEkapeConsumerPrice(call, { standYmd: compact(target), judgeKind }))
      if (builder.stop) return builder.result()
    }
  }
  return builder.result()
}

// 축평원 백필 묶음 하나: 축종 하나의 from~to를 하루씩 부른다 (ingest-foundation/04, 기간 조회가 없다)
export async function collectEkapeRange(
  ctx: CollectContext,
  judgeKind: string,
  range: { from: string; to: string; label: string },
): Promise<Collected> {
  const builder = new FileBuilder(ctx, { endpoint: EKAPE_ENDPOINT, label: range.label, targetFrom: range.from, targetTo: range.to })
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) {
    await builder.add((call) => fetchEkapeConsumerPrice(call, { standYmd: compact(day), judgeKind }))
    if (builder.stop) break
  }
  return builder.result()
}

// 참가격: 점포·상품 마스터를 먼저 받고(06 Answer 1), 조사일마다 식품 상품 가격을 상품마다 받는다 (chamgagyeok.md 8장).
// 조사일 하나가 가격 파일 하나다. 어느 조사일을 받을지는 chamga-schedule.ts가 정한다 (10).
export async function collectChamga(ctx: CollectContext, surveyDays: readonly string[]): Promise<Collected> {
  if (surveyDays.length === 0) return { files: [], failedCalls: 0, stop: null }
  const stores = new FileBuilder(ctx, { endpoint: CHAMGA_ENDPOINT.store, label: "store-master", targetFrom: null, targetTo: null })
  await stores.add((call) => fetchChamgaStore(call, {}))
  const products = new FileBuilder(ctx, { endpoint: CHAMGA_ENDPOINT.product, label: "product-master", targetFrom: null, targetTo: null })
  const productRows = stores.stop ? null : await products.add((call) => fetchChamgaProduct(call, {}))
  // 상품 마스터가 없으면 부를 상품을 모른다. 가격은 받지 않는다
  const goods = (productRows ?? []).filter(isFoodProduct).map((product) => product.goodId)

  const parts = [stores, products]
  for (const surveyDay of surveyDays) {
    if (parts.some((part) => part.stop)) break
    const prices = new FileBuilder(ctx, { endpoint: CHAMGA_ENDPOINT.price, label: "price", targetFrom: surveyDay, targetTo: surveyDay })
    parts.push(prices)
    for (const goodId of goods) {
      await prices.add((call) => fetchChamgaPrice(call, { goodInspectDay: compact(surveyDay), goodId }))
      if (prices.stop) break
    }
  }
  return {
    files: parts.map((part) => part.file).filter((file) => file.requests.length > 0),
    failedCalls: parts.reduce((sum, part) => sum + part.failedCalls, 0),
    stop: parts.find((part) => part.stop)?.stop ?? null,
  }
}

// 조사일 감지용 상품: 여러 업태가 취급하는 3개 (chamgagyeok.md 5-4). 1000 팔도 왕뚜껑, 1395 CJ 콩나물, 1075 CJ 계란 15개
export const CHAMGA_PROBE_GOODS = ["1000", "1395", "1075"] as const

export type Detection = { found: boolean; failedCalls: number; stop: StopReason | null }

// 조사일에 가격이 들어왔는가: 감지 상품 셋 중 하나라도 행이 있으면 그렇다. 찾으면 남은 상품은 부르지 않는다.
// 감지 응답은 원본으로 남기지 않는다. 찾으면 같은 날 전체 수집이 같은 행을 다시 받는다.
export async function detectChamgaSurvey(ctx: CollectContext, surveyDay: string): Promise<Detection> {
  const probe = new FileBuilder(ctx, { endpoint: CHAMGA_ENDPOINT.price, label: "probe", targetFrom: surveyDay, targetTo: surveyDay })
  for (const goodId of CHAMGA_PROBE_GOODS) {
    const rows = await probe.add((call) => fetchChamgaPrice(call, { goodInspectDay: compact(surveyDay), goodId }))
    if (rows && rows.length > 0) return { found: true, failedCalls: probe.failedCalls, stop: null }
    if (probe.stop) break
  }
  return { found: false, failedCalls: probe.failedCalls, stop: probe.stop }
}

// 참가격: surveyDays를 주면 그 조사일들을 받는다(과거분 채우기 12). 주지 않으면 자동 모드(감지·완료 규칙, 10)
// KAMIS recheckDays: 주간 다시 받기의 날 수 (없으면 매일 수집)
// fillGaps: D-14~D-4의 끝나지 않은 날도 받는다 (08). extraDays는 run.ts가 source_day를 읽어 채운다
export type CollectRequest =
  // job reregistration_watch: 재등록 감시 (09). regSince는 run.ts가 직전 성공 감시의 시작 시각으로 채운다
  | {
      source: "kamis"
      day: string
      recheckDays?: number
      fillGaps?: boolean
      extraDays?: readonly string[]
      job?: "reregistration_watch"
      regSince?: string
    }
  | { source: "ekape"; day: string; fillGaps?: boolean; extraDays?: readonly string[] }
  | { source: "chamga"; surveyDays?: readonly string[] }

export function collect(ctx: CollectContext, request: CollectRequest): Promise<Collected> {
  switch (request.source) {
    case "kamis":
      if (request.job === "reregistration_watch") {
        if (request.regSince === undefined) throw new Error("재등록 감시에는 기준 시각(regSince)이 있어야 한다")
        return collectKamisWatch(ctx, request.day, request.regSince)
      }
      return collectKamis(ctx, request.day, request.recheckDays, request.extraDays)
    case "ekape":
      return collectEkape(ctx, request.day, request.extraDays)
    case "chamga":
      return collectChamga(ctx, request.surveyDays ?? [])
  }
}

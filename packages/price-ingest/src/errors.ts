// 수집 오류의 종류. 메시지에는 출처 이름과 코드만 넣는다. 주소와 인증키는 넣지 않는다 (grocery-price/docs/30-data/pipeline.md 3-0 "키").

export type Source = "kamis" | "ekape" | "chamgagyeok"

const LABEL: Record<Source, string> = { kamis: "KAMIS", ekape: "축평원", chamgagyeok: "참가격" }

// resultCode가 성공값이 아니다 (HTTP 200이어도 올 수 있다)
export class ApiBusinessError extends Error {
  source: Source
  code: string
  constructor(source: Source, code: string) {
    super(`${LABEL[source]} 업무 오류 (resultCode ${code})`)
    this.name = "ApiBusinessError"
    this.source = source
    this.code = code
  }
}

// data.go.kr 게이트웨이 오류 (OpenAPI_ServiceResponse). 인증키 오류·없는 주소 등.
// 일시 장애(HTTP 503)도 이 본문으로 온다 (2026-10-28 백필 실측). 그래서 HTTP 상태를 함께 담는다
export class ApiGatewayError extends Error {
  source: Source
  code: string
  httpStatus: number
  constructor(source: Source, errMsg: string, code: string, httpStatus = 200) {
    super(`${LABEL[source]} 인증·요청 오류 (${errMsg}, 코드 ${code}, HTTP ${httpStatus})`)
    this.name = "ApiGatewayError"
    this.source = source
    this.code = code
    this.httpStatus = httpStatus
  }
}

// 성공 응답 형식이 아닌 HTTP 상태
export class ApiHttpError extends Error {
  source: Source
  status: number
  constructor(source: Source, status: number) {
    super(`${LABEL[source]} HTTP ${status}`)
    this.name = "ApiHttpError"
    this.source = source
    this.status = status
  }
}

// 연결 실패·시간 초과. 원래 오류 메시지는 주소를 담을 수 있어 버린다.
// reason은 원인만 남긴다: "시간초과"(우리 제한 시간), 오류 코드(ECONNRESET, UND_ERR_CONNECT_TIMEOUT 등), 그 밖은 "연결실패".
// 출처가 멈춘 것(시간초과)과 연결을 거부·차단한 것(ECONNRESET 등)을 로그에서 가르려고 둔다
export class ApiTransportError extends Error {
  source: Source
  reason: string
  constructor(source: Source, reason = "연결실패") {
    super(`${LABEL[source]} 네트워크 오류 또는 시간 초과 (${reason})`)
    this.name = "ApiTransportError"
    this.source = source
    this.reason = reason
  }
}

// fetch가 던진 오류에서 밖으로 내도 되는 원인만 고른다. 코드는 대문자 · 숫자 · 밑줄 모양만 받는다(주소나 키가 섞이지 않게)
export function transportReason(error: unknown): string {
  if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) return "시간초과"
  const code = error instanceof Error ? (error.cause as { code?: unknown } | undefined)?.code : undefined
  return typeof code === "string" && /^[A-Z][A-Z0-9_]{1,39}$/.test(code) ? code : "연결실패"
}

// 응답이 계약 스키마와 다르다. issues에 필드별 사유를 담는다
export class ApiContractError extends Error {
  source: Source
  issues: string[]
  constructor(source: Source, issues: string[]) {
    super(`${LABEL[source]} 응답이 계약과 다르다\n${issues.map((issue) => `  - ${issue}`).join("\n")}`)
    this.name = "ApiContractError"
    this.source = source
    this.issues = issues
  }
}

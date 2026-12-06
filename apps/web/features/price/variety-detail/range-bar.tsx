"use client"

import { cn } from "@workspace/ui/lib/utils"

import { isAverageBasis, PRICE_COPY } from "@workspace/price/copy"
import { detailPicture } from "@workspace/price/detail-picture"
import { won } from "@workspace/price/format"
import type { VarietyDetail } from "@workspace/price/types"

import { VERDICT_TONE } from "../components/verdict-tone"
import { useMyPrice } from "./my-price"

const COPY = PRICE_COPY.detail

/** 핀 이름표는 막대 밖으로 나가지 않게 가장자리에서 안쪽으로 민다. */
const labelLeft = (x: number) => `clamp(2.5rem, ${x}%, calc(100% - 2.5rem))`

/**
 * P3 조사 범위 막대: 그날 조사한 곳들의 시세 범위(싼 곳 ~ 비싼 곳), 평소 범위 띠, 평소가 눈금, 시세 핀,
 * "내가 본 가격"을 적으면 그 핀. 평소가가 없으면 평소 범위 띠와 눈금을 그리지 않는다.
 */
export function RangeBar({ detail }: { detail: VarietyDetail }) {
  // 핀은 "내가 본 가격" 카드와 같은 값(기준 단위 환산가, 반올림 전)이다. 판정이 난 경우만 있다(계란 소포장 · 지나친 차이는 null).
  // 견줄 수 없는 품종(평소가 없음 · 품종 · 브랜드 편차)은 예전에 적어 둔 값이 있어도 핀을 꽂지 않는다(detailPicture가 버린다).
  const picture = detailPicture(detail, useMyPrice(detail)?.result.pinPrice ?? null)
  const { band, usualAt, survey, quote, mine } = picture
  const { range, usual } = detail
  const averageOnly = isAverageBasis(detail.basis) && range.min === range.max
  const x = (at: number) => at * 100

  return (
    <section aria-label={COPY.rangeTitle(detail.surveyedOn, range.n, detail.basis)} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between text-[13px]">
        <span className="font-semibold text-ink">{COPY.rangeTitle(detail.surveyedOn, range.n, detail.basis)}</span>
        <span className="text-caption">{detail.baseUnit}</span>
      </div>
      <div className={cn("relative h-11", mine != null ? "mb-9" : "mb-1")}>
        {/* 바탕 줄 */}
        <div className="absolute inset-x-0 top-8 h-3 rounded-full bg-hairline" />
        {/* 평소 범위 띠와 평소가 눈금 */}
        {band && usualAt != null && (
          <>
            <div
              className="absolute top-7 h-5 rounded-md border border-verdict-normal/40 bg-verdict-normal-wash"
              style={{ left: `${x(band.from)}%`, width: `${x(band.to) - x(band.from)}%` }}
            />
            <div className="absolute top-6 h-7 border-l-2 border-dashed border-stone" style={{ left: `${x(usualAt)}%` }} />
          </>
        )}
        {/* 조사 범위 */}
        {!averageOnly && (
          <div
            className="absolute top-[34px] h-2 rounded-full bg-stone/45"
            style={{ left: `${x(survey.from)}%`, width: `${x(survey.to) - x(survey.from)}%` }}
          />
        )}
        {/* 시세 핀 */}
        <Pin x={x(quote.at)} className={VERDICT_TONE[quote.tone].fill} label={COPY.rangePin(won(detail.price), detail.basis)} above />
        {mine && (
          <Pin
            x={x(mine.at)}
            ring
            className={VERDICT_TONE[mine.verdict.kind].border}
            labelClassName={VERDICT_TONE[mine.verdict.kind].solid}
            label={COPY.rangeMine(won(mine.price))}
          />
        )}
      </div>
      {(!averageOnly || usual != null) && (
        <div className={cn("flex gap-2 text-xs text-caption tabular-nums", averageOnly ? "justify-center" : "justify-between")}>
          {!averageOnly && (
            <span>
              {COPY.rangeLow} <b className="font-semibold text-ink">{won(range.min)}</b>
            </span>
          )}
          {usual != null && <span className="text-center">┆ {COPY.rangeUsual(won(usual))}</span>}
          {!averageOnly && (
            <span>
              {COPY.rangeHigh} <b className="font-semibold text-ink">{won(range.max)}</b>
            </span>
          )}
        </div>
      )}
    </section>
  )
}

function Pin({
  x,
  label,
  className,
  labelClassName,
  above,
  ring,
}: {
  x: number
  label: string
  className: string
  /** 이름표 색. 없으면 위 핀은 잉크, 아래 핀은 흰 바탕 */
  labelClassName?: string
  above?: boolean
  ring?: boolean
}) {
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "absolute top-[38px] size-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-sm",
          ring ? "border-[3px] bg-surface" : "border-2 border-surface",
          className
        )}
        style={{ left: `${x}%` }}
      />
      <span
        className={cn(
          "absolute -translate-x-1/2 rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap tabular-nums",
          above ? "top-0" : "top-[52px] shadow-sm",
          labelClassName ?? (above ? "bg-ink text-canvas" : "border border-silver bg-surface text-ink")
        )}
        style={{ left: labelLeft(x) }}
      >
        {label}
      </span>
    </>
  )
}

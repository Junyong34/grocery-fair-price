"use client"

import { useMemo } from "react"
import { create } from "zustand"

import type { CalculatorVariety } from "@workspace/price/types"
import {
  calcFromText,
  convertAmountOnUnitChange,
  sanitizePrice,
  type InputUnit,
  type PriceItemInput,
  type UnitPrice,
} from "@workspace/price/unit-price"

// 단위가격 계산기의 입력 상태. 기기에도 주소에도 저장하지 않는다(스펙 Q14): 이 화면을 떠났다 돌아오면 남아 있지만 새로 고치면 사라진다.
// 입력 카드 · 결과 · 상단 요약 · 품종 선택기가 같은 값을 본다.

export type ItemKey = "a" | "b"

/** 입력칸 글자 그대로. 계산은 calcFromText가 한다. */
export type ItemFields = {
  price: string
  amount: string
  unit: InputUnit
  packCount: string
}

type Draft = {
  a: ItemFields
  b: ItemFields
  /** 상품 B 카드를 열었나 */
  compareOpen: boolean
  marketOpen: boolean
  /** 시세와 견줄 품종. 고르지 않았으면 null */
  variety: CalculatorVariety | null
}

const EMPTY: ItemFields = { price: "", amount: "", unit: "g", packCount: "" }

const EMPTY_DRAFT: Draft = {
  a: EMPTY,
  b: EMPTY,
  compareOpen: false,
  marketOpen: false,
  variety: null,
}

const useStore = create<Draft & { previous: Draft | null }>(() => ({
  ...EMPTY_DRAFT,
  previous: null,
}))

export const priceInputId = (key: ItemKey) => `unit-price-${key}-price`
/** 입력 카드의 용량 입력칸 id. 단위를 다른 차원으로 바꾸면 여기에 포커스를 준다. */
export const amountInputId = (key: ItemKey) => `unit-price-${key}-amount`

export function useItemFields(key: ItemKey): ItemFields {
  return useStore((state) => state[key])
}

/** 상품 하나의 단위가격. 입력이 잘못됐으면 null. B 카드를 닫았으면 B는 null. */
export function useUnitPrice(key: ItemKey): UnitPrice | null {
  const fields = useStore((state) => state[key])
  const open = useStore((state) => key === "a" || state.compareOpen)
  return useMemo(() => (open ? calcFromText(fields) : null), [fields, open])
}

export const useCompareOpen = () => useStore((state) => state.compareOpen)
export const useMarketOpen = () => useStore((state) => state.marketOpen)
export const useSelectedVariety = () => useStore((state) => state.variety)
export const useCanReset = () =>
  useStore(({ a, b, variety }) =>
    Boolean(
      a.price ||
      a.amount ||
      a.packCount ||
      a.unit !== EMPTY.unit ||
      b.price ||
      b.amount ||
      b.packCount ||
      b.unit !== EMPTY.unit ||
      variety
    )
  )
export const useCanUndoReset = () => useStore((state) => state.previous != null)

/** 매대가 바뀌면 입력을 비운다. 새로 편집하기 전까지 직전 계산을 되돌릴 수 있다. */
export function resetCalculation() {
  useStore.setState(({ a, b, compareOpen, marketOpen, variety }) => ({
    ...EMPTY_DRAFT,
    previous: { a, b, compareOpen, marketOpen, variety },
  }))
}

export function undoReset() {
  const { previous } = useStore.getState()
  if (previous) useStore.setState({ ...previous, previous: null })
}

export function setField(
  key: ItemKey,
  field: "price" | "amount" | "packCount",
  value: string
) {
  useStore.setState((state) => ({
    [key]: { ...state[key], [field]: value },
    previous: null,
  }))
}

/**
 * 단위 바꾸기. 같은 물리 차원이면 총량을 지켜 용량을 바꾸고, 다른 차원이면 용량을 비우고 그 칸에 포커스를 준다(스펙 2.1).
 */
export function changeUnit(key: ItemKey, unit: InputUnit) {
  const current = useStore.getState()[key]
  const next = convertAmountOnUnitChange(current.amount, current.unit, unit)
  useStore.setState({
    [key]: { ...current, unit, amount: next.amount },
    previous: null,
  })
  if (next.cleared) document.getElementById(amountInputId(key))?.focus()
}

export function openCompare(open: boolean) {
  useStore.setState(({ a, b }) => ({
    b: open && b === EMPTY && a.unit !== b.unit ? { ...b, unit: a.unit } : b,
    compareOpen: open,
    previous: null,
  }))
}

export function openMarket(open: boolean) {
  useStore.setState({ marketOpen: open, previous: null })
}

export function selectVariety(variety: CalculatorVariety | null) {
  useStore.setState({ variety, previous: null })
}

/** 정적 예시를 계산기에 넣는다. 상품이 둘이면 B 카드도 연다. 고른 품종은 그대로 둔다. */
export function applyExample(items: readonly PriceItemInput[]) {
  const [a, b] = items.map((item): ItemFields => ({
    price: sanitizePrice(String(item.price)),
    amount: String(item.amount),
    unit: item.unit,
    packCount: item.packCount > 1 ? String(item.packCount) : "",
  }))
  useStore.setState({
    a: a ?? EMPTY,
    b: b ?? EMPTY,
    compareOpen: b != null,
    previous: null,
  })
}

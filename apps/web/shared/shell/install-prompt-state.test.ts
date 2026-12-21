import { describe, expect, it } from "vitest"

import { canShowInstallPrompt, INSTALL_FIRST_VISIT_MS, INSTALL_SNOOZE_MS } from "./install-prompt-state"

const now = 1_800_000_000_000
/** 전에 온 적이 있고, 설치도 닫기도 하지 않은 기기 */
const returning = { installed: false, dismissedUntil: 0, firstVisitAt: now - INSTALL_FIRST_VISIT_MS }

describe("홈 화면 설치 안내 기록", () => {
  it("첫 방문에는 숨기고, 첫 방문에서 30분이 지난 뒤부터 보여준다", () => {
    expect(INSTALL_FIRST_VISIT_MS).toBe(30 * 60 * 1000)
    expect(canShowInstallPrompt({ ...returning, firstVisitAt: null }, now)).toBe(false)
    expect(canShowInstallPrompt({ ...returning, firstVisitAt: now }, now)).toBe(false)
    expect(canShowInstallPrompt({ ...returning, firstVisitAt: now }, now + INSTALL_FIRST_VISIT_MS - 1)).toBe(false)
    expect(canShowInstallPrompt({ ...returning, firstVisitAt: now }, now + INSTALL_FIRST_VISIT_MS)).toBe(true)
  })

  it("닫은 뒤 7일이 지나기 전에는 숨기고 만료 시각부터 다시 보여준다", () => {
    expect(INSTALL_SNOOZE_MS).toBe(7 * 24 * 60 * 60 * 1000)
    const preferences = { ...returning, dismissedUntil: now + INSTALL_SNOOZE_MS }
    expect(canShowInstallPrompt(preferences, now)).toBe(false)
    expect(canShowInstallPrompt(preferences, preferences.dismissedUntil - 1)).toBe(false)
    expect(canShowInstallPrompt(preferences, preferences.dismissedUntil)).toBe(true)
  })

  it("설치를 완료한 기기는 닫기 기한이 지나도 다시 안내하지 않는다", () => {
    expect(canShowInstallPrompt({ ...returning, installed: true }, now)).toBe(false)
    expect(canShowInstallPrompt(returning, now)).toBe(true)
  })
})

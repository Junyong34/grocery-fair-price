export type InstallPreferences = {
  installed: boolean
  dismissedUntil: number
  /** 이 기기로 처음 온 시각. 아직 기록하지 않았으면 null */
  firstVisitAt: number | null
}

export const INSTALL_SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

/** 첫 방문으로 보는 시간. 검색으로 처음 온 사람이 가격과 판정을 가림 없이 읽게 한다. */
export const INSTALL_FIRST_VISIT_MS = 30 * 60 * 1000

/** 첫 방문에는 안내하지 않는다. 설치 기록은 기한 없이, 닫기 기록은 만료 시각 전까지만 안내를 막는다. */
export function canShowInstallPrompt(
  { installed, dismissedUntil, firstVisitAt }: InstallPreferences,
  now: number
): boolean {
  if (installed || firstVisitAt === null) return false
  return now >= firstVisitAt + INSTALL_FIRST_VISIT_MS && now >= dismissedUntil
}

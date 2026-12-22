import { afterEach, describe, expect, it, vi } from "vitest"

import { createMetadata } from "./meta"

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("createMetadata robots", () => {
  it("색인 스위치가 켜져 있고 noIndex가 꺼져 있으면 large 이미지 미리보기를 허용한다", () => {
    vi.stubEnv("SITE_INDEXABLE", "true")
    expect(createMetadata({ title: "테스트" }).robots).toEqual({
      index: true,
      follow: true,
      "max-image-preview": "large",
    })
    expect(createMetadata({ title: "테스트", noIndex: false }).robots).toEqual({
      index: true,
      follow: true,
      "max-image-preview": "large",
    })
  })

  it("색인 스위치가 켜져 있어도 noIndex가 참이면 색인을 막고 max-image-preview를 넣지 않는다", () => {
    vi.stubEnv("SITE_INDEXABLE", "true")
    const robots = createMetadata({ title: "테스트", noIndex: true }).robots
    expect(robots).toEqual({ index: false, follow: false })
    expect(robots).not.toHaveProperty("max-image-preview")
  })

  it("색인 스위치가 꺼져 있으면 noIndex 값과 상관없이 색인을 막고 max-image-preview를 넣지 않는다", () => {
    vi.stubEnv("SITE_INDEXABLE", "false")
    for (const noIndex of [false, true]) {
      const robots = createMetadata({ title: "테스트", noIndex }).robots
      expect(robots).toEqual({ index: false, follow: false })
      expect(robots).not.toHaveProperty("max-image-preview")
    }
  })
})

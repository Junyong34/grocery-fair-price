/* global console */
// 검색 결과 썸네일·공유 카드에 쓰는 대표 그림을 만든다. 품종 그림 여섯 개를 글자 없이 한 장에 모은다.
//
//   pnpm images:search
//
// 입력: packages/seasonal/src/data/search-images.ts(품종·크기·경로), apps/web/public/foods/<id>/color.svg
// 출력: apps/web/public/images/search/seasonal-year.jpg, seasonal-month-1..12.jpg

import { mkdirSync, readFileSync } from "node:fs"
import { dirname, join, resolve } from "node:path"
import { fileURLToPath } from "node:url"

import sharp from "sharp"

import { MONTH_IMAGE_FOODS, monthImagePath, SEARCH_IMAGE_SIZE, YEAR_IMAGE_FOODS, YEAR_IMAGE_PATH } from "../packages/seasonal/src/data/search-images.ts"

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const publicDir = join(root, "apps/web/public")

const COLUMNS = 3
// 구글은 가로 그림의 가운데를 정사각형으로 잘라 보여 주기도 한다. 그래도 여섯 그림이 모두 남도록 칸을 가운데로 모은다.
const CELL = { width: 290, height: 370 }
const ART = { width: 262, height: 300 }

/** 배경은 화면 바탕색과 같은 토큰을 읽는다. */
const canvas = /--color-canvas:\s*(#[0-9a-f]{6})/i.exec(readFileSync(join(root, "packages/ui/src/styles/globals.css"), "utf8"))?.[1]
if (!canvas) throw new Error("globals.css에서 --color-canvas 값을 찾지 못했습니다")

async function art(id) {
  const svg = readFileSync(join(publicDir, "foods", id, "color.svg"))
  // 그림마다 상자 안 여백이 달라 먼저 여백을 잘라 낸 뒤 칸에 맞춘다.
  const trimmed = await sharp(svg, { density: 144 }).png().trim().toBuffer()
  return sharp(trimmed).resize({ ...ART, fit: "inside" }).png().toBuffer({ resolveWithObject: true })
}

async function build(ids, path) {
  const { width, height } = SEARCH_IMAGE_SIZE
  const rows = Math.ceil(ids.length / COLUMNS)
  const left = (width - CELL.width * COLUMNS) / 2
  const top = (height - CELL.height * rows) / 2
  const layers = await Promise.all(
    ids.map(async (id, index) => {
      const { data, info } = await art(id)
      return {
        input: data,
        left: Math.round(left + CELL.width * (index % COLUMNS) + (CELL.width - info.width) / 2),
        top: Math.round(top + CELL.height * Math.floor(index / COLUMNS) + (CELL.height - info.height) / 2),
      }
    })
  )
  const file = join(publicDir, path)
  mkdirSync(dirname(file), { recursive: true })
  const { size } = await sharp({ create: { width, height, channels: 3, background: canvas } })
    .composite(layers)
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(file)
  console.log(`${path} ${Math.round(size / 1024)}KB`)
}

await build(YEAR_IMAGE_FOODS, YEAR_IMAGE_PATH)
for (const [month, ids] of Object.entries(MONTH_IMAGE_FOODS)) await build(ids, monthImagePath(Number(month)))

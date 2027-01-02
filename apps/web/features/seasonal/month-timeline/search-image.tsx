import { cn } from "@workspace/ui/lib/utils"

import type { OgImageFile } from "@/shared/meta"

/**
 * 2b 머리의 대표 그림. 검색 결과 썸네일로 쓰이려면 og:image와 같은 파일이 본문 <img>에 있어야 한다.
 * 그래서 주소를 바꾸는 next/image를 쓰지 않는다. 첫 화면에 걸리므로 늦게 불러오지 않는다.
 */
export function SearchImage({ image, className }: { image: OgImageFile; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.url}
      alt={image.alt}
      width={image.width}
      height={image.height}
      decoding="async"
      className={cn("h-auto rounded-2xl border border-hairline", className)}
    />
  )
}

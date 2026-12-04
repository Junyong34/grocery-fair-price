import { FruitsDashboard } from "@/features/baby-food/fruits/fruits-dashboard"
import { EditionCard } from "@/shared/downloads/downloads-card"

/**
 * 도감은 레이아웃에 둔다. 월령을 바꾸면 페이지(메타데이터·구조화 데이터)만 바뀌고 도감은 그대로 남아,
 * 다시 그리지 않는다. 고른 월령은 도감이 주소의 세그먼트로 읽고, "이달 제철" 배지는 클라이언트에서 useSeoulToday()로 켜
 * 레이아웃 전체가 요청 시점 서버 렌더링(connection)에 묶이지 않게 한다.
 */
export default function FruitsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <FruitsDashboard
        download={<EditionCard kind="baby-food-fruits" placement="baby-food-fruits" />}
      />
    </>
  )
}

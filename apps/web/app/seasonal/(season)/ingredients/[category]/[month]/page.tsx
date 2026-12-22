import { notFound } from "next/navigation"

import { MONTHLY_INGREDIENT_CATEGORIES } from "@workspace/seasonal/data/ingredient-calendar"
import { MONTHS } from "@workspace/seasonal/data/months"

import { IngredientMonthView } from "@/features/seasonal/ingredients/ingredient-month-view"
import { createMetadata } from "@/shared/meta"
import { routes } from "@/shared/routes"
import { breadcrumb, JsonLd } from "@/shared/seo/json-ld"
import { ingredientMonthSeo } from "@/shared/seo/titles"

type Props = PageProps<"/seasonal/ingredients/[category]/[month]">

export function generateStaticParams() {
  return MONTHLY_INGREDIENT_CATEGORIES.flatMap(({ slug }) =>
    MONTHS.map((month) => ({ category: slug, month: String(month) }))
  )
}

export async function generateMetadata({ params }: Props) {
  const { category, month } = await params
  const group = MONTHLY_INGREDIENT_CATEGORIES.find(
    ({ slug }) => slug === category
  )
  const value = MONTHS.find((candidate) => String(candidate) === month)
  if (!group || !value) notFound()

  return createMetadata({
    ...ingredientMonthSeo(group, value),
    path: routes.seasonal.ingredientMonth(group.slug, value),
  })
}

export const instant = false

export default async function Page({ params }: Props) {
  const { category, month } = await params
  const group = MONTHLY_INGREDIENT_CATEGORIES.find(
    ({ slug }) => slug === category
  )
  const value = MONTHS.find((candidate) => String(candidate) === month)
  if (!group || !value) notFound()

  return (
    <>
      <JsonLd
        data={breadcrumb([
          { name: "제철 음식 달력", path: routes.seasonal.root },
          { name: "제철 식재료", path: routes.seasonal.ingredients },
          {
            name: `${value}월 ${group.title}`,
            path: routes.seasonal.ingredientMonth(group.slug, value),
          },
        ])}
      />
      <IngredientMonthView category={group} month={value} />
    </>
  )
}

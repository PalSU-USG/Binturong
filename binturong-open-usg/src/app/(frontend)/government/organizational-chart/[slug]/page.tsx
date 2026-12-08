import { OrganizationChartPage } from '@/components/records/GovernmentPages'

export const dynamic = 'force-dynamic'

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug?: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  return <OrganizationChartPage params={params} searchParams={searchParams} />
}

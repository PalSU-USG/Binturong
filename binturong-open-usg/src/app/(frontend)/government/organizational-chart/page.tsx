import { OrganizationalChartPage } from '@/components/records/GovernmentPages'

export const dynamic = 'force-static'
export const revalidate = 300

export default function Page() {
  return <OrganizationalChartPage />
}

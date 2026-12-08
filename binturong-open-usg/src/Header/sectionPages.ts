import type { NavLink } from './resolveNavigation'

/**
 * Public child pages each section owns, in reading order. The Header CMS remains the
 * source of labels and extra rows; this fills the gaps so the section index never
 * hides a page that the app actually serves.
 */
const sectionPages: Partial<Record<string, readonly { label: string; href: string }[]>> = {
  updates: [{ label: 'All updates', href: '/posts' }],
  government: [
    { label: 'Government', href: '/government' },
    { label: 'Organizational chart', href: '/government/organizational-chart' },
    { label: 'Offices', href: '/government/offices' },
    { label: 'Participating CSGs', href: '/government/participating-csgs' },
  ],
  transparency: [
    { label: 'Transparency', href: '/transparency' },
    { label: 'Financial Reports', href: '/transparency/financial-reports' },
    { label: 'Accomplishment reports', href: '/transparency/accomplishment-reports' },
  ],
  archives: [
    { label: 'Archives', href: '/archives' },
    { label: 'Executive', href: '/archives/executive' },
    { label: 'Legislative', href: '/archives/legislative' },
    { label: 'Judicial', href: '/archives/judicial' },
    { label: 'Participating CSGs', href: '/archives/participating-csgs' },
  ],
}

/**
 * Known pages first, reusing the CMS row (and its label) when it already exists, then
 * CMS-only rows such as external links or review-mode unavailable entries.
 */
export function mergeSectionPages(section: string | null, children: NavLink[]): NavLink[] {
  const pages = (section && sectionPages[section]) || []
  const byHref = new Map(children.flatMap((child) => (child.href ? [[child.href, child] as const] : [])))
  const merged = pages.map((page) => {
    const existing = byHref.get(page.href)
    byHref.delete(page.href)
    return (
      existing ?? {
        id: `section-page-${page.href}`,
        label: page.label,
        href: page.href,
        newTab: false,
        available: true,
      }
    )
  })
  return [...merged, ...children.filter((child) => !child.href || byHref.has(child.href))]
}

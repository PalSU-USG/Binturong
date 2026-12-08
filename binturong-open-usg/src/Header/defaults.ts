import type { Header } from '@/payload-types'

type NavItem = NonNullable<Header['navItems']>[number]

/** Safe top-level menu for a fresh site. Only destinations the app actually serves. */
export const defaultNavItems: Partial<NavItem>[] = [
  { link: { type: 'custom', url: '/', label: 'Home', newTab: false }, section: 'home' },
  {
    link: { type: 'custom', url: '/posts', label: 'Latest Updates', newTab: false },
    section: 'updates',
  },
  {
    link: { type: 'custom', url: '/government', label: 'Government', newTab: false },
    section: 'government',
  },
  {
    link: { type: 'custom', url: '/transparency', label: 'Transparency', newTab: false },
    section: 'transparency',
  },
  {
    link: { type: 'custom', url: '/archives', label: 'Archives', newTab: false },
    section: 'archives',
  },
]

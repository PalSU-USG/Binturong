import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { matchPath } from '@/Header/currentPath'

const state = vi.hoisted(() => ({ review: false, pathname: '/government/offices', read: vi.fn() }))
vi.mock('next/headers', () => ({ draftMode: async () => ({ isEnabled: state.review }) }))
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }))
vi.mock('@/utilities/getGlobals', () => ({ getCachedGlobal: () => state.read }))

import { HeaderNavigation } from '@/Header/Navigation'

const render = async () => renderToStaticMarkup(await HeaderNavigation())
const custom = (id: string, label: string, url: string) => ({
  id,
  link: { type: 'custom', label, url },
})

describe('current path matching', () => {
  it.each([
    ['/government', '/government', 'page'],
    ['/government/', '/government', 'page'],
    ['/government?x=1#y', '/government', 'page'],
    ['/government', '/government/offices', 'section'],
    ['/gov', '/government', null],
    ['/', '/', 'page'],
    ['/', '/government', null],
    ['https://example.invalid/government', '/government', null],
    ['//evil.example/government', '/government', null],
    [null, '/government', null],
    ['/government', null, null],
  ])('%s against %s is %s', (href, path, expected) => {
    expect(matchPath(href as string | null, path as string | null)).toBe(expected)
  })
})

describe('header navigation states', () => {
  beforeEach(() => {
    state.review = false
    state.pathname = '/government/offices'
    state.read.mockReset()
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  it('renders_every_eligible_link_in_server_html_with_current_markers', async () => {
    state.read.mockResolvedValue({
      navItems: [
        {
          ...custom('g', 'Government', '/government'),
          section: 'government',
          children: [custom('o', 'Offices', '/government/offices')],
        },
      ],
    })
    const html = await render()
    expect(html).toContain('aria-label="Primary"')
    expect(html).toContain('href="/government/offices"')
    expect(html).toContain('aria-current="page"')
    expect(html).toContain('data-section-current="true"')
    expect(html).toContain('Show Government links')
    expect(html).not.toContain('href="#"')
  })

  it('shows_unavailable_destinations_as_plain_text_only_in_review', async () => {
    state.read.mockResolvedValue({
      navItems: [
        custom('a', 'Available', '/available'),
        {
          id: 'u',
          link: {
            type: 'reference',
            label: 'Archives',
            reference: { relationTo: 'pages', value: 7 },
          },
        },
      ],
    })
    expect(await render()).not.toContain('Archives')
    state.review = true
    const html = await render()
    expect(html).toContain('Archives')
    expect(html).toContain('Not yet available')
    expect(html).not.toMatch(/<a[^>]*>\s*Archives/)
  })

  it('empty_configuration_is_not_an_error', async () => {
    state.read.mockResolvedValue({ navItems: [] })
    const html = await render()
    expect(html).toContain('Home')
    expect(html).toContain('Search')
    expect(html).not.toContain('unavailable')
  })

  it('failed_reads_keep_a_minimal_shell_and_say_so_without_leaking_details', async () => {
    state.read.mockRejectedValue(new Error('secret-connection-string'))
    const html = await render()
    expect(html).toContain('href="/"')
    expect(html).toContain('href="/search"')
    expect(html).toContain('Navigation is unavailable')
    expect(html).not.toContain('secret-connection-string')
    expect(console.error).toHaveBeenCalled()
  })

  it('omits_disclosure_chevron_when_a_group_has_no_distinct_child_pages', async () => {
    state.read.mockResolvedValue({
      navItems: [
        { ...custom('u', 'Latest Updates', '/posts'), section: 'updates', children: [] },
        { ...custom('c', 'Contact', '/contact'), section: 'contact', children: [] },
        {
          ...custom('g', 'Government', '/government'),
          section: 'government',
          children: [custom('o', 'Offices', '/government/offices')],
        },
      ],
    })
    const html = await render()
    expect(html).not.toContain('Show Latest Updates links')
    expect(html).not.toContain('Show Contact links')
    expect(html).toContain('Show Government links')
    expect(html).toContain('href="/contact"')
  })

  it('keeps_search_active_on_search_and_ancestor_on_advanced_search_without_false_section_state', async () => {
    state.read.mockResolvedValue({
      navItems: [
        {
          ...custom('s', 'Student Services', '/student-helpdesk'),
          section: 'services',
          children: [
            custom('h', 'Student Helpdesk', '/student-helpdesk'),
            custom('sr', 'Search', '/search'),
          ],
        },
      ],
    })

    state.pathname = '/search'
    const searchHtml = await render()
    expect(searchHtml).toMatch(/site-nav-search[^"]*" aria-current="page" href="\/search"/)
    expect(searchHtml.match(/aria-current="page"/g)).toHaveLength(1)
    expect(searchHtml).not.toContain('data-section-current="true"')

    state.pathname = '/advanced-search'
    const advancedHtml = await render()
    expect(advancedHtml).not.toContain('aria-current="page"')
    expect(advancedHtml).toMatch(/site-nav-search[^"]*" data-section-current="true" href="\/search"/)
    expect(advancedHtml.match(/data-section-current="true"/g)).toHaveLength(1)
  })
})

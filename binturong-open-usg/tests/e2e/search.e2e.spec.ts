import { randomUUID } from 'node:crypto'
import { test, expect, type Page } from '@playwright/test'
import { getPayload, type Payload } from 'payload'
import config from '../../src/payload.config'
import { syntheticContent } from '../helpers/contentFixtures'

const ADVANCED_SEARCH_PATH = '/advanced-search'
const PAGE_SIZE = 12
const PAGED_COUNT = PAGE_SIZE + 2 // forces a second page on `/advanced-search`

/** Supported `/advanced-search` content types only; no XenForo-only tabs. */
const SUPPORTED_TYPES = ['all', 'updates', 'issuances', 'reports'] as const
const FILTERED_QUERY = (q: string) =>
  `q=${encodeURIComponent(q)}&type=updates&titleOnly=1&newerThan=2025-12-31&olderThan=2026-12-31&order=date`

async function focusInfo(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null
    if (!el) return null
    const style = getComputedStyle(el)
    return {
      tag: el.tagName,
      name: el.getAttribute('name') ?? el.getAttribute('type') ?? null,
      id: el.id,
      type: el.getAttribute('type'),
      label:
        (el.id && document.querySelector(`label[for="${el.id}"]`)?.textContent?.trim()) ||
        el.textContent?.trim() ||
        el.getAttribute('aria-label') ||
        null,
      outlineStyle: style.outlineStyle,
      outlineWidth: style.outlineWidth,
      outlineColor: style.outlineColor,
      hasVisibleFocus: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth || '0') > 0,
    }
  })
}

async function assertNoHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
}

/** The app's own error boundary; ignore Next's always-present `__next-route-announcer__`. */
function searchError(page: Page) {
  return page.locator('[role="alert"]', { hasText: 'Advanced search is unavailable' })
}

async function assertNoRawColors(page: Page) {
  const raw = await page.evaluate(() => {
    const offenders: string[] = []
    for (const el of Array.from(document.querySelectorAll('[style]'))) {
      const style = (el as HTMLElement).getAttribute('style') ?? ''
      // raw color values (not `color:transparent` emitted by next/image, not CSS-variable references)
      if (/#([0-9a-f]{3,8})\b|rgb(a)?\(|hsl(a)?\(|oklch\(|oklab\(/i.test(style))
        offenders.push(style)
    }
    return offenders
  })
  expect(raw).toEqual([])
  // no raw markup injection sink on rendered page content
  expect(await page.locator('script', { hasText: 'xss' }).count()).toBe(0)
}

test.describe('public search', () => {
  let payload: Payload
  const tag = randomUUID().replaceAll('-', '').slice(0, 10)
  const title = `Searchable${tag} update`
  let postID: number

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    const post = await payload.create({
      collection: 'posts',
      data: { title, slug: `searchable-${tag}`, content: syntheticContent, _status: 'published' },
      context: { disableRevalidate: true },
    })
    postID = post.id
  })
  test.afterAll(async () => {
    if (postID)
      await payload.delete({
        collection: 'posts',
        where: { id: { equals: postID } },
        context: { disableRevalidate: true },
      })
  })

  test('shows the prompt for an empty or one-character query and lists nothing', async ({
    page,
  }) => {
    for (const url of ['/search', '/search?q=', '/search?q=a']) {
      await page.goto(url)
      await expect(page.getByText('Enter at least two characters')).toBeVisible()
      await expect(page.locator('ol.site-destinations')).toHaveCount(0)
    }
  })

  test('finds a published update and links to its page', async ({ page }) => {
    await page.goto(`/search?q=searchable${tag}`)
    const link = page.getByRole('link', { name: title })
    await expect(link).toHaveAttribute('href', `/posts/searchable-${tag}`)
    await expect(page.getByText('Recent')).toBeVisible()
  })

  test.describe('without JavaScript', () => {
    test.use({ javaScriptEnabled: false })
    test('submits the plain GET form', async ({ page }) => {
      await page.goto('/search')
      await page.getByRole('searchbox').fill(`searchable${tag}`)
      await page.getByRole('button', { name: 'Search' }).click()
      await expect(page).toHaveURL(new RegExp(`/search\\?q=searchable${tag}$`))
      await expect(page.getByRole('link', { name: title })).toBeVisible()
    })
  })

  test('encodes special characters, renders them as text and adds no history per keystroke', async ({
    page,
  }) => {
    const hostile = '<script>window.xss=1</script> a&b #c 50%'
    await page.goto('/search')
    const historyBefore = await page.evaluate(() => history.length)
    await page.getByRole('searchbox').pressSequentially('abcd', { delay: 400 })
    expect(await page.evaluate(() => history.length)).toBe(historyBefore)
    await page.getByRole('searchbox').fill(hostile)
    await page.getByRole('button', { name: 'Search' }).click()
    await expect(page).toHaveURL(/\/search\?q=/)
    const url = new URL(page.url())
    expect(url.searchParams.get('q')).toBe(hostile)
    await expect(page.getByText('No results for')).toBeVisible()
    await expect(page.getByRole('searchbox')).toHaveValue('<script>window.xss=1</script> a&b #c 50')
    expect(await page.evaluate(() => (window as unknown as { xss?: number }).xss)).toBeUndefined()
    await expect(page.locator('script', { hasText: 'xss' })).toHaveCount(0)
  })

  test('shows no results for an unmatched query and keeps it distinct from an error', async ({
    page,
  }) => {
    await page.goto(`/search?q=nomatch${tag}`)
    await expect(page.getByText(`No results for “nomatch${tag}”`)).toBeVisible()
    await expect(page.getByText('Search is unavailable')).toHaveCount(0)
  })

  test('has an accessible search form and works at a narrow width with keyboard focus', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await page.goto('/search')
    await expect(page.getByRole('search')).toBeVisible()
    await page.keyboard.press('Tab')
    const focused = await page.evaluate(() => document.activeElement?.tagName)
    expect(['A', 'BUTTON', 'INPUT']).toContain(focused)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true)
  })
})

test.describe('advanced search', () => {
  let payload: Payload
  const tag = randomUUID().replaceAll('-', '').slice(0, 10)
  const q = `asearch${tag}`
  const postIDs: number[] = []

  test.beforeAll(async () => {
    payload = await getPayload({ config })
    for (let i = 0; i < PAGED_COUNT; i++) {
      const day = String(i + 1).padStart(2, '0')
      const post = await payload.create({
        collection: 'posts',
        data: {
          title: `Asearch${tag} update ${day}`,
          slug: `asearch-${tag}-${day}`,
          content: syntheticContent,
          _status: 'published',
          publishedAt: `2026-01-${day}T00:00:00.000Z`,
        },
        context: { disableRevalidate: true },
      })
      postIDs.push(post.id)
    }
  })

  test.afterAll(async () => {
    for (const id of postIDs) {
      await payload.delete({
        collection: 'posts',
        where: { id: { equals: id } },
        context: { disableRevalidate: true },
      })
    }
  })

  const resultsHeadingTitles = (page: Page) =>
    page.locator('.site-destinations h2').allTextContents()

  test.describe('without JavaScript (native no-JS GET)', () => {
    test.use({ javaScriptEnabled: false })

    test('renders a native GET role=search form with labelled controls and no page field', async ({
      page,
    }) => {
      await page.goto(ADVANCED_SEARCH_PATH)

      const form = page.locator('form[role="search"]')
      await expect(form).toBeAttached()
      await expect(form).toHaveAttribute('method', 'get')
      expect((await form.getAttribute('action'))?.replace(/\/$/, '')).toBe(ADVANCED_SEARCH_PATH)
      await expect(form).toHaveAttribute('aria-label', 'Advanced search')

      // labelled, named controls with restored (empty) current values
      const keywords = page.getByLabel('Keywords')
      await expect(keywords).toHaveAttribute('name', 'q')
      await expect(keywords).toHaveAttribute('type', 'search')
      const searchIn = page.getByLabel('Search in')
      await expect(searchIn).toHaveAttribute('name', 'type')
      const typeValues = await searchIn.locator('option').evaluateAll((opts) =>
        opts.map((o) => (o as HTMLOptionElement).value),
      )
      expect(typeValues).toEqual([...SUPPORTED_TYPES])

      // filters in a fieldset/legend
      const filters = page.locator('fieldset', { hasText: 'Filters' })
      await expect(filters).toBeAttached()
      await expect(filters.locator('legend')).toHaveText('Filters')
      await expect(
        filters.getByLabel('Search titles only'),
      ).toHaveAttribute('name', 'titleOnly')
      await expect(filters.getByLabel('Search titles only')).toHaveAttribute('type', 'checkbox')
      await expect(filters.getByLabel('Search titles only')).toHaveAttribute('value', '1')
      await expect(filters.getByLabel('Posted by')).toHaveAttribute('name', 'postedBy')
      await expect(filters.getByLabel('Newer than')).toHaveAttribute('name', 'newerThan')
      await expect(filters.getByLabel('Newer than')).toHaveAttribute('type', 'date')
      await expect(filters.getByLabel('Older than')).toHaveAttribute('name', 'olderThan')
      await expect(filters.getByLabel('Older than')).toHaveAttribute('type', 'date')

      // order in a fieldset/legend; relevance default checked
      const orderGroup = page.locator('fieldset', { hasText: 'Order by' })
      await expect(orderGroup).toBeAttached()
      await expect(orderGroup.locator('legend')).toHaveText('Order by')
      const relevance = page.locator('input[name="order"][value="relevance"]')
      const byDate = page.locator('input[name="order"][value="date"]')
      await expect(relevance).toHaveAttribute('name', 'order')
      await expect(relevance).toHaveAttribute('value', 'relevance')
      await expect(relevance).toBeChecked()
      await expect(byDate).toHaveAttribute('value', 'date')
      await expect(byDate).not.toBeChecked()

      // `page` is never rendered; filter changes reset paging
      await expect(form.locator('[name="page"]')).toHaveCount(0)

      // real submit button
      await expect(form.locator('button[type="submit"]', { hasText: 'Search' })).toBeAttached()
      await expect(form.locator('button[type="submit"]', { hasText: 'Search' })).toHaveText('Search')

      // no XenForo-only tabs/data
      for (const forbidden of ['media', 'albums', 'profile posts', 'direct messages', 'tags', 'member search', 'match phrase', 'match any']) {
        await expect(form.getByText(new RegExp(forbidden, 'i'))).toHaveCount(0)
      }
    })

    test('submits a native GET, restores current values, preserves filters, resets page (no JS)', async ({
      page,
    }) => {
      await page.goto(ADVANCED_SEARCH_PATH)

      // no-JS: set native control values directly; submission still needs no JS
      await page.locator('input[name="q"]').evaluate((el, value) => {
        ;(el as HTMLInputElement).value = value as string
      }, q)
      await page.locator('select[name="type"]').evaluate((el) => {
        ;(el as HTMLSelectElement).value = 'updates'
      })
      await page.locator('input[name="titleOnly"]').evaluate((el) => {
        ;(el as HTMLInputElement).checked = true
      })
      await page.locator('input[name="postedBy"]').evaluate((el) => {
        ;(el as HTMLInputElement).value = 'Nobody Known'
      })
      await page.locator('input[name="newerThan"]').evaluate((el) => {
        ;(el as HTMLInputElement).value = '2025-12-31'
      })
      await page.locator('input[name="olderThan"]').evaluate((el) => {
        ;(el as HTMLInputElement).value = '2026-12-31'
      })
      // no-JS: select the native radio directly; submission still needs no JS
      await page.locator('input[name="order"][value="date"]').evaluate((el) => {
        ;(el as HTMLInputElement).checked = true
      })

      await page.locator('form[role="search"]').evaluate((el) => {
        ;(el as HTMLFormElement).requestSubmit() // native GET submit; no JS required in the page
      })

      await page.waitForURL((u) => u.searchParams.get('q') === q)
      const url = new URL(page.url())
      expect(url.pathname).toBe(ADVANCED_SEARCH_PATH)
      expect(url.searchParams.get('q')).toBe(q)
      expect(url.searchParams.get('type')).toBe('updates')
      expect(url.searchParams.get('titleOnly')).toBe('1')
      expect(url.searchParams.get('postedBy')).toBe('Nobody Known')
      expect(url.searchParams.get('newerThan')).toBe('2025-12-31')
      expect(url.searchParams.get('olderThan')).toBe('2026-12-31')
      expect(url.searchParams.get('order')).toBe('date')
      expect(url.searchParams.has('page')).toBe(false)

      // current values restored (no JS needed); invalid/unknown postedBy does not error
      await expect(page.getByLabel('Keywords')).toHaveValue(q)
      await expect(page.getByLabel('Search in')).toHaveValue('updates')
      await expect(page.getByLabel('Search titles only')).toBeChecked()
      await expect(page.getByLabel('Posted by')).toHaveValue('Nobody Known')
      await expect(page.getByLabel('Newer than')).toHaveValue('2025-12-31')
      await expect(page.getByLabel('Older than')).toHaveValue('2026-12-31')
      await expect(page.locator('input[name="order"][value="date"]')).toBeChecked()
      await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)
    })

    test('pager works without JavaScript; filters persist; page resets to page 1 (no JS)', async ({
      page,
    }) => {
      await page.goto(`${ADVANCED_SEARCH_PATH}?${FILTERED_QUERY(q)}`)

      await expect(page.getByText(`Page 1 of 2`)).toBeAttached()
      const firstPageTitles = await resultsHeadingTitles(page)
      expect(firstPageTitles.length).toBe(PAGE_SIZE)

      // preserve filters + set page on Next; no JS
      await page.locator('a[rel="next"]').evaluate((el) => (el as HTMLAnchorElement).click())
      await page.waitForURL(/[?&]page=2\b/)
      let url = new URL(page.url())
      expect(url.searchParams.get('page')).toBe('2')
      for (const [key, value] of [
        ['q', q],
        ['type', 'updates'],
        ['titleOnly', '1'],
        ['newerThan', '2025-12-31'],
        ['olderThan', '2026-12-31'],
        ['order', 'date'],
      ] as const) {
        expect(url.searchParams.get(key)).toBe(value)
      }
      await expect(page.getByText(`Page 2 of 2`)).toBeAttached()

      // current values retained on page 2; page itself not rendered in form
      await expect(page.getByLabel('Keywords')).toHaveValue(q)
      await expect(page.getByLabel('Search titles only')).toBeChecked()
      await expect(page.locator('form[role="search"] [name="page"]')).toHaveCount(0)

      // filters persist; Previous back to page 1 removes `page`
      await page.locator('a[rel="prev"]').evaluate((el) => (el as HTMLAnchorElement).click())
      await page.waitForURL((u) => !u.searchParams.has('page'))
      url = new URL(page.url())
      expect(url.searchParams.has('page')).toBe(false)
      expect(url.searchParams.get('order')).toBe('date')

      // page reset: submitting the form on a page-2 view drops `page` (no page field)
      await page.goto(`${ADVANCED_SEARCH_PATH}?${FILTERED_QUERY(q)}&page=2`)
      await expect(page.getByText(`Page 2 of 2`)).toBeAttached()
      await page.locator('form[role="search"]').evaluate((el) => {
        ;(el as HTMLFormElement).requestSubmit()
      })
      await page.waitForURL((u) => !u.searchParams.has('page'))
      url = new URL(page.url())
      expect(url.searchParams.has('page')).toBe(false)
    })
  })

  test('order=date lists newest first; order control + filters persist across pager', async ({
    page,
  }) => {
    await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&order=date`)
    await expect(page.getByRole('radio', { name: 'Date, newest first' })).toBeChecked()
    const titles = await resultsHeadingTitles(page)
    // newest (2026-01-14) first on page 1; PAGE_SIZE=12
    expect(titles[0]).toContain(`update 14`)
    expect(titles[0]).toContain(`Asearch${tag}`)
    // order persists across pager; wait for native GET + `page=2` before reading `page.url`
    await page.getByRole('link', { name: 'Next' }).click()
    await page.waitForURL(
      (url) => url.searchParams.get('order') === 'date' && url.searchParams.get('page') === '2',
    )
    expect(new URL(page.url()).searchParams.get('order')).toBe('date')
    await expect(page.getByRole('radio', { name: 'Date, newest first' })).toBeChecked()
  })

  test('filters persist: filtered URL keeps every filter across pager and restores controls', async ({
    page,
  }) => {
    await page.goto(`${ADVANCED_SEARCH_PATH}?${FILTERED_QUERY(q)}`)
    await expect(page.getByLabel('Search titles only')).toBeChecked()
    await expect(page.getByLabel('Newer than')).toHaveValue('2025-12-31')
    await expect(page.getByLabel('Older than')).toHaveValue('2026-12-31')
    await expect(page.getByRole('radio', { name: 'Date, newest first' })).toBeChecked()
    await expect(page.getByLabel('Search in')).toHaveValue('updates')

    await page.getByRole('link', { name: 'Next' }).click()
    await page.waitForURL(/[?&]page=2\b/)
    const url = new URL(page.url())
    expect(url.searchParams.get('titleOnly')).toBe('1')
    expect(url.searchParams.get('newerThan')).toBe('2025-12-31')
    expect(url.searchParams.get('olderThan')).toBe('2026-12-31')
    expect(url.searchParams.get('order')).toBe('date')
    expect(url.searchParams.get('type')).toBe('updates')
    expect(url.searchParams.get('q')).toBe(q)
    expect(url.searchParams.get('page')).toBe('2')
  })

  test('titleOnly=1 + newerThan + olderThan narrow results; title-only body exclusion; order=date applied', async ({
    page,
  }) => {
    // synthetic body-only match: title does NOT contain `q`, but published body does.
    const bodyOnlyTitle = `Bodyonly${tag} exclusion fixture`
    const bodyOnly = await payload.create({
      collection: 'posts',
      data: {
        title: bodyOnlyTitle,
        slug: `bodyonly-${tag}`,
        content: {
          root: {
            type: 'root',
            children: [
              {
                type: 'paragraph',
                children: [
                  { type: 'text', text: `Synthetic ${q} body match`, detail: 0, format: 0, mode: 'normal', style: '', version: 1 },
                ],
                direction: null,
                format: '',
                indent: 0,
                version: 1,
              },
            ],
            direction: null,
            format: '',
            indent: 0,
            version: 1,
          },
        },
        _status: 'published',
        publishedAt: '2026-01-15T00:00:00.000Z',
      },
      context: { disableRevalidate: true },
    })
    const bodyOnlyID = bodyOnly.id

    try {
      // without titleOnly, a published body match IS returned (do not weaken)
      await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}`)
      const unfiltered = await page.locator('.site-destinations h2').allTextContents()
      expect(unfiltered.some((t) => t.includes(`Bodyonly${tag}`))).toBe(true)

      // titleOnly=1 + inclusive newerThan/olderThan + order=date: results narrowed to title-only; body-only excluded
      await page.goto(
        `${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&titleOnly=1&newerThan=2025-12-31&olderThan=2026-12-31&order=date`,
      )
      await expect(page.locator('.site-destinations li').first()).toBeVisible()
      await expect(page.getByLabel('Search titles only')).toBeChecked()
      const titles = await page.locator('.site-destinations h2').allTextContents()
      expect(titles.length).toBeGreaterThan(0)
      expect(titles.every((t) => t.includes(`Asearch${tag}`))).toBe(true) // title-only
      expect(titles.some((t) => t.includes(`Bodyonly${tag}`))).toBe(false) // title-only body exclusion
      expect(titles[0]).toContain('update 14') // order=date applied, newest first
      await expect(page.getByRole('radio', { name: 'Date, newest first' })).toBeChecked()

      // inclusive range; out-of-range excluded -> empty, not error
      await page.goto(
        `${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&newerThan=2030-01-01&olderThan=2030-12-31`,
      )
      await expect(page.getByText(`No results for`)).toBeVisible()
      await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)

      // inverted range -> no results, not an error
      await page.goto(
        `${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&newerThan=2026-12-31&olderThan=2025-12-31`,
      )
      await expect(page.getByText(`No results for`)).toBeVisible()
      await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)
    } finally {
      await payload.delete({
        collection: 'posts',
        where: { id: { equals: bodyOnlyID } },
        context: { disableRevalidate: true },
      })
    }
  })

  test('keyboard + visible focus on every control; logical order; no removed outline', async ({
    page,
  }) => {
    await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&order=date`)

    const form = page.locator('form[role="search"]')
    // logical tab order == DOM order, source order == visual order
    const domOrder = await form
      .locator(':is(input, select, button, textarea)')
      .evaluateAll((els) => els.map((e) => `${e.tagName}:${e.getAttribute('name') ?? e.getAttribute('type') ?? ''}`))
    expect(domOrder).toEqual([
      'INPUT:q',
      'SELECT:type',
      'INPUT:titleOnly',
      'INPUT:postedBy',
      'INPUT:newerThan',
      'INPUT:olderThan',
      'INPUT:order',
      'INPUT:order',
      'BUTTON:submit',
    ])

    // every control keyboard-focusable with a visible indicator (no removed outline);
    // DOM order == logical order; `<input type="date">` adds internal segments but does not reorder controls
    const controls = form.locator(':is(input, select, button, textarea)')
    const controlCount = await controls.count()
    for (let i = 0; i < controlCount; i++) {
      await controls.nth(i).focus()
      const info = await focusInfo(page)
      expect(info?.hasVisibleFocus, `focus visible on ${info?.tag}:${info?.name}`).toBe(true)
      expect(info?.outlineStyle).not.toBe('none')
    }

    // real keyboard Tab walk starts logically at the first control; nothing focusable is skipped before the form fields
    await controls.first().focus()
    await page.keyboard.press('Tab')
    expect((await focusInfo(page))?.name).toBe('type')

    // Shift+Tab moves backwards
    await page.keyboard.press('Shift+Tab')
    expect((await focusInfo(page))?.name).toBe('q')

    // checkbox toggles with Space (keyboard operable)
    await page.getByLabel('Search titles only').focus()
    const before = await page.getByLabel('Search titles only').isChecked()
    await page.keyboard.press('Space')
    expect(await page.getByLabel('Search titles only').isChecked()).toBe(!before)

    // radio group keyboard: arrow moves selection within group
    await page.getByRole('radio', { name: 'Relevance' }).focus()
    await page.keyboard.press('ArrowDown')
    expect(await page.getByRole('radio', { name: 'Date, newest first' }).isChecked()).toBe(true)

    // real submit activatable with keyboard (Enter) -> native GET
    await page.getByRole('button', { name: 'Search', exact: true }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/advanced-search\?/)
  })

  test('keyboard + focus on pager and result links; pager links keyboard-operable', async ({
    page,
  }) => {
    await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&order=date`)
    const next = page.getByRole('link', { name: 'Next' })
    await next.focus()
    expect((await focusInfo(page))?.hasVisibleFocus).toBe(true)
    await next.press('Enter') // keyboard-activated link
    await page.waitForURL(/[?&]page=2\b/)
    await expect(page.getByText(`Page 2 of 2`)).toBeVisible()
    const prev = page.getByRole('link', { name: 'Previous' })
    await prev.focus()
    await prev.press('Enter') // keyboard-activated link
    await expect(page.getByText(`Page 1 of 2`)).toBeVisible()
    // result link keyboard-operable
    const firstResult = page.locator('.site-destinations h2 a').first()
    await firstResult.focus()
    expect((await focusInfo(page))?.hasVisibleFocus).toBe(true)
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/posts\//)
  })

  test('invalid params are safe: no crash, safe defaults, not an error, still not "no results" confusion', async ({
    page,
  }) => {
    test.setTimeout(240_000) // many sequential page loads over one synthetic dataset
    const base = `${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}`
    const invalids = [
      'page=abc',
      'page=0',
      'page=-1',
      'page=1e3',
      'page=999999999',
      'page=1.5',
      'page=',
      'page=99999999',
      'type=bogus',
      'type=REPORTS',
      'type=',
      'titleOnly=TRUE',
      'titleOnly=yes',
      'titleOnly=onn',
      'titleOnly=maybe',
      'titleOnly=',
      'order=bogus',
      'order=DATE',
      'order=',
      'newerThan=2026-02-30',
      'newerThan=not-a-date',
      'newerThan=2026-13-01',
      'newerThan=2026-1-1',
      'newerThan=2026-01-01T00:00:00Z',
      'newerThan=',
      'olderThan=2026-04-31',
      'olderThan=abc',
      'newerThan=2026-01-01&newerThan=2030-01-01', // repeated uses first
    ]
    for (const invalid of invalids) {
      const response = await page.goto(`${base}&${invalid}`, { waitUntil: 'domcontentloaded' })
      expect(response?.status(), invalid).toBeLessThan(500)
      await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)
      await expect(searchError(page)).toHaveCount(0)
      // q still matches -> not "no results" caused by the invalid param
      await expect(page.locator('.site-destinations li').first()).toBeVisible()
    }

    // invalid `type` falls back to `all`; invalid order falls back to `relevance`; invalid titleOnly=false
    await page.goto(`${base}&type=bogus&order=bogus&titleOnly=maybe&page=abc`)
    await expect(page.getByLabel('Search in')).toHaveValue('all')
    await expect(page.getByRole('radio', { name: 'Relevance' })).toBeChecked()
    await expect(page.getByLabel('Search titles only')).not.toBeChecked()

    // invalid dates ignored (not applied) -> results still returned
    await page.goto(`${base}&newerThan=2026-02-30&olderThan=not-a-date`)
    await expect(page.locator('.site-destinations li').first()).toBeVisible()

    // safe titleOnly values
    await page.goto(`${base}&titleOnly=1`)
    await expect(page.getByLabel('Search titles only')).toBeChecked()

    // one-char / missing query -> prompt, no query, no error
    for (const url of [ADVANCED_SEARCH_PATH, `${ADVANCED_SEARCH_PATH}?q=`, `${ADVANCED_SEARCH_PATH}?q=a`]) {
      await page.goto(url)
      await expect(page.getByText('Enter at least two characters')).toBeVisible()
      await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)
    }
  })

  test('errors are not empty: no-results is distinct from the error boundary', async ({ page }) => {
    // unmatched query -> no results, NOT an error
    await page.goto(`${ADVANCED_SEARCH_PATH}?q=nomatch${tag}`)
    await expect(page.getByText(`No results for “nomatch${tag}”.`)).toBeVisible()
    await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)
    await expect(searchError(page)).toHaveCount(0)
  })

  test('a backend failure shows an error, not an empty result', async ({ page }) => {
    // induce a real backend failure on the app server without changing schema/app code
    const dbPool = (payload.db as unknown as { pool?: { query: (sql: string) => Promise<unknown> } })
      .pool
    const killSql = `SELECT pg_terminate_backend(pid) FROM pg_stat_activity
                     WHERE datname = current_database()
                       AND pid <> pg_backend_pid()
                       AND backend_type = 'client backend'`
    let stop = false
    const killer = (async () => {
      while (!stop) {
        try {
          await dbPool?.query(killSql)
        } catch {
          // pool reconnecting; keep trying
        }
      }
    })()
    try {
      await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}`, {
        waitUntil: 'domcontentloaded',
      })
    } finally {
      stop = true
      await killer
    }

    await expect(page.getByText('Advanced search is unavailable')).toBeVisible()
    await expect(searchError(page)).toBeVisible()
    await expect(page.getByText(`No results for`)).toHaveCount(0)
    await expect(page.getByText('Enter at least two characters')).toHaveCount(0)
  })

  test('safe rendering: hostile query is text, not markup; no raw colors', async ({ page }) => {
    const hostile = '<script>window.xss=1</script> a&b #c 50% _x'
    await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(hostile)}`)
    await expect(page.getByText('Advanced search is unavailable')).toHaveCount(0)
    expect(await page.evaluate(() => (window as unknown as { xss?: number }).xss)).toBeUndefined()
    await expect(page.locator('script', { hasText: 'xss' })).toHaveCount(0)
    // the query value is rendered as escaped text
    await expect(page.getByLabel('Keywords')).not.toHaveValue('')
    await assertNoRawColors(page)
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`responsive + ${theme}: no overflow, controls visible + keyboard reachable, no raw colors`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: 360, height: 740 }) // mobile
      await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&order=date`)
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme)
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)

      await assertNoHorizontalOverflow(page)
      const form = page.locator('form[role="search"]')
      await expect(form).toBeVisible()
      await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible()

      // keyboard reachable in narrow + themed mode
      await form.locator(':is(input, select, button, textarea)').first().focus()
      await page.keyboard.press('Tab')
      expect((await focusInfo(page))?.hasVisibleFocus).toBe(true)

      await assertNoRawColors(page)
      await assertNoHorizontalOverflow(page)

      // results list + pager fit narrow width
      await expect(page.locator('.site-destinations').first()).toBeVisible()
      await assertNoHorizontalOverflow(page)
    })
  }

  test('@antislop keyboard + no-raw + safe + light/dark + mobile smoke', async ({
    page,
  }) => {
    const evidence: { element: string; action: string; result: string }[] = []
    await page.goto(`${ADVANCED_SEARCH_PATH}?q=${encodeURIComponent(q)}&order=date`)

    // enumerate every interactive element in logical order
    const interactive = page.locator(
      'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])',
    )
    const total = await interactive.count()
    expect(total).toBeGreaterThan(0)

    // each control is keyboard-reachable with visible focus
    const formControls = page
      .locator('form[role="search"]')
      .locator(':is(input, select, button, textarea)')
    const formCount = await formControls.count()
    for (let i = 0; i < formCount; i++) {
      const control = formControls.nth(i)
      await control.focus()
      const info = await focusInfo(page)
      expect(info?.hasVisibleFocus).toBe(true)
      const name = info?.name ?? info?.type ?? info?.tag ?? `control-${i}`
      evidence.push({
        element: `${info?.tag}:${name}${info?.label ? ` "${info.label}"` : ''}`,
        action: 'keyboard focus',
        result: `visible focus (outline ${info?.outlineWidth} ${info?.outlineStyle})`,
      })
    }

    // exercise: checkbox toggles + restores; order radio switches; submit re-runs GET
    const titleOnly = page.getByLabel('Search titles only')
    await titleOnly.check()
    evidence.push({ element: 'checkbox titleOnly', action: 'check', result: 'checked=true' })
    expect(await titleOnly.isChecked()).toBe(true)
    await titleOnly.uncheck()
    evidence.push({ element: 'checkbox titleOnly', action: 'uncheck', result: 'checked=false' })

    await page.getByRole('radio', { name: 'Date, newest first' }).check()
    evidence.push({ element: 'radio order=date', action: 'check', result: 'order=date' })
    await page.getByRole('button', { name: 'Search', exact: true }).click()
    await page.waitForURL(/order=date/) // wait for the native GET re-run before reading page.url
    evidence.push({ element: 'submit Search', action: 'click', result: 'native GET re-run' })

    // pager links navigate; result links navigate
    if (await page.getByRole('link', { name: 'Next' }).count()) {
      await page.getByRole('link', { name: 'Next' }).click()
      await expect(page.getByText(`Page 2 of 2`)).toBeVisible()
      evidence.push({ element: 'pager Next', action: 'click', result: 'page=2' })
      await page.getByRole('link', { name: 'Previous' }).click()
      evidence.push({ element: 'pager Previous', action: 'click', result: 'page=1' })
    }

    const resultLink = page.locator('.site-destinations h2 a').first()
    const href = await resultLink.getAttribute('href')
    await resultLink.click()
    await expect(page).toHaveURL(new RegExp(`${(href ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`))
    evidence.push({ element: `result link ${href}`, action: 'click', result: 'navigates to record' })

    expect(evidence.length).toBeGreaterThan(0)
  })

  test('/search is unchanged: plain search preserved; advanced filters not leaked into /search', async ({
    page,
  }) => {
    await page.goto(`/search?q=${encodeURIComponent(q)}`)
    const form = page.locator('form[role="search"]')
    await expect(form).toHaveAttribute('action', '/search')
    await expect(form).toHaveAttribute('method', 'get')
    // no advanced-only controls on /search
    for (const name of ['titleOnly', 'postedBy', 'newerThan', 'olderThan', 'order']) {
      await expect(form.locator(`[name="${name}"]`)).toHaveCount(0)
    }
    await expect(form).not.toHaveAttribute('aria-label', 'Advanced search')
    // /advanced-search is separate
    await page.goto(ADVANCED_SEARCH_PATH)
    await expect(page.locator('form[role="search"]')).toHaveAttribute('action', ADVANCED_SEARCH_PATH)
  })
})

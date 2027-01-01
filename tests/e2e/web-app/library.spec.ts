import { installCloudLibraryFixture } from '../fixtures/cloud-library'
import { expect, test, type BrowserContext, type Page } from '@playwright/test'

const basePath = process.env.TRACER_TEST_BASE_PATH || '/'
const owner = '00000000-0000-4000-8000-000000000001'
const runtimeErrors = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const errors: string[] = []
  runtimeErrors.set(page, errors)
  page.on('pageerror', error => errors.push(error.message))
})
test.afterEach(({ page }) => {
  expect(runtimeErrors.get(page) ?? [], 'No uncaught browser errors').toEqual([])
})

function classicFlashcardPreferences() {
  return new Map([[owner + ':preferences:app', {
    owner_id: owner, kind: 'preferences', id: 'app', revision: 1, deleted: false,
    payload: { smartReviewEnabled: false },
  }]])
}

async function signInFixture(context: BrowserContext, page: Page, userId = owner, cloudRows?: Map<string, any>, beforeHome?: () => Promise<void>, role: 'student' | 'teacher' | 'super' = 'student') {
  // No real accounts, provider keys, or cloud writes are used in this suite.
  const user = { id: userId, email: 'web-test@example.com', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'google', providers: ['google'] }, user_metadata: { full_name: 'Web Test' }, created_at: new Date().toISOString() }
  const expires = Math.floor(Date.now() / 1000) + 3600
  const token = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: userId, exp: expires, role: 'authenticated' })).toString('base64url')}.fixture`
  await context.addInitScript(({ user, token, expires, basePath }) => {
    if (window !== window.top) return
    const key = `tracer:${basePath}:auth`
    if (!sessionStorage.getItem('fixture-initialized')) {
      localStorage.setItem(key, JSON.stringify({ access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_at: expires, expires_in: 3600, user }))
      sessionStorage.setItem('fixture-initialized', '1')
    }
  }, { user, token, expires, basePath })
  if (userId !== owner) {
    await page.evaluate(({ user, token, expires, basePath }) => {
      localStorage.setItem(`tracer:${basePath}:auth`, JSON.stringify({ access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_at: expires, expires_in: 3600, user }))
    }, { user, token, expires, basePath })
  }
  await context.route('**/auth/v1/**', route => route.fulfill({ json: user }))
  await context.route('**/rest/v1/**', route => route.fulfill({ json: route.request().url().includes('user_roles') ? [{ role }] : [] }))
  await context.route('**/api/web/credentials', route => route.fulfill({ json: { openai: false, anthropic: false, gemini: false, ollama_cloud: false, openai_compat: false } }))
  await context.route('**/api/ai/usage', route => route.fulfill({ json: { limit:65, used:0, reserved:0, remaining:65, resetsAt:'2026-12-01T00:00:00Z', available:true, throttled:false, retryAfter:0 } }))
  const cloud = await installCloudLibraryFixture(context, userId, cloudRows)
  await beforeHome?.()
  await page.goto('first-run')
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
  if ((page.viewportSize()?.width ?? 1280) < 768) await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible()
  await page.mouse.move(800, 80)
  return cloud
}

async function createSet(page: Page) {
  await page.goto('create/basic')
  await page.getByLabel('Title', { exact: true }).fill('Persistent web set')
  const terms = page.locator('input[id^="term-"]')
  const definitions = page.locator('textarea[id^="definition-"]')
  await terms.nth(0).fill('Browser')
  await definitions.nth(0).fill('Runs Tracer on a phone or laptop')
  await page.getByRole('button', { name: 'Add card', exact: true }).click()
  await terms.nth(1).fill('Desktop')
  await definitions.nth(1).fill('Shares the same study logic')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Persistent web set', exact: true })).toBeVisible()
  return page.url()
}

test('card shortcut inserts below the current card and Add card still appends', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000013'
  const rows = new Map([[owner + ':set:' + id, {
    owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
    payload: {
      id, title: 'Card insertion test set', folderId: null, createdAt: '2026-01-01', updatedAt: '2026-01-01',
      terms: ['Alpha', 'Beta', 'Gamma'].map(front => ({ id: front, front, back: front + ' definition' })),
    },
  }]])
  await signInFixture(context, page, owner, rows)

  const terms = page.locator('input[id^="term-"]')
  const definitions = page.locator('textarea[id^="definition-"]')
  const addCard = page.getByRole('button', { name: 'Add card', exact: true })
  async function checkInsertion(shortcut: string) {
    await definitions.nth(0).press(shortcut)
    await expect(terms).toHaveCount(4)
    await expect(terms.nth(1)).toHaveValue('')
    await expect(terms.nth(1)).toBeFocused()
    await expect(terms.nth(0)).toHaveValue('Alpha')
    await expect(terms.nth(2)).toHaveValue('Beta')
    await expect(definitions.nth(2)).toHaveValue('Beta definition')
    await expect(terms.nth(3)).toHaveValue('Gamma')
    await addCard.click()
    await expect(terms).toHaveCount(5)
    await expect(terms.nth(3)).toHaveValue('Gamma')
    await expect(terms.nth(4)).toHaveValue('')
    await expect(terms.nth(4)).toBeFocused()
  }

  await page.goto('create/basic')
  for (const [index, front] of ['Alpha', 'Beta', 'Gamma'].entries()) {
    if (index) await addCard.click()
    await terms.nth(index).fill(front)
    await definitions.nth(index).fill(front + ' definition')
  }
  await checkInsertion('Control+Enter')

  await page.goto('set/' + id + '/edit')
  await expect(terms.nth(2)).toHaveValue('Gamma')
  await checkInsertion('Meta+Enter')
})

test('Back returns from direct set links and preserves in-app history', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000014'
  const rows = new Map([[owner + ':set:' + id, {
    owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
    payload: {
      id, title: 'Back navigation fixture', folderId: null, createdAt: '2026-01-01', updatedAt: '2026-01-01',
      terms: [{ id: 'alpha', front: 'Alpha', back: 'First letter' }],
    },
  }]])
  await signInFixture(context, page, owner, rows)
  const setPath = 'set/' + id
  const back = () => page.keyboard.press('Control+ArrowLeft')
  const setTitle = page.getByRole('heading', { name: 'Back navigation fixture', exact: true })

  for (const subpage of ['edit', 'results?mode=learn&correct=1&attempted=1']) {
    await page.goto(setPath + '/' + subpage)
    await expect.poll(() => page.evaluate(() => window.history.state?.back)).toBeNull()
    await expect(page.getByRole('banner')).toBeVisible()
    await back()
    await expect(page).toHaveURL(new RegExp('/' + setPath + '$'))
    await expect(setTitle).toBeVisible()
  }

  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await expect(page).toHaveURL(new RegExp('/' + setPath + '/edit$'))
  await back()
  await expect(page).toHaveURL(new RegExp('/' + setPath + '$'))
  await expect.poll(() => page.evaluate(() => window.history.state?.forward)).toContain('/edit')
})

test('inline study updates Insights and manual tips refresh returns new suggestions', async ({ context, page }) => {
  await signInFixture(context, page)
  await createSet(page)
  const rating = page.getByRole('button', { name: '5 · Mastered', exact: true })
  await rating.click()
  await expect(rating).toBeEnabled()
  await page.getByRole('link', { name: 'Home', exact: true }).click()
  const metricPanels = page.getByRole('region', { name: 'Study summary' }).locator('.metric-panel')
  await expect(metricPanels).toHaveCount(2)
  expect(await metricPanels.evaluateAll(panels => panels.map(panel => getComputedStyle(panel).padding))).toEqual(['12px 16px', '12px 16px'])

  let tipsRequests = 0
  await context.route('**/api/ai/requests', route => {
    tipsRequests++
    return route.fulfill({
      contentType: 'text/event-stream',
      body: `data: ${JSON.stringify({ type: 'result', text: 'Review the Browser card.\nTake a short practice quiz.\nReturn tomorrow for spaced review.' })}\n\ndata: {"type":"done","usage":{}}\n\n`,
    })
  })
  await page.getByRole('link', { name: 'Insights', exact: true }).click()
  await expect(page.locator('article').filter({ hasText: 'Questions answered' })).toContainText('1')
  await expect(page.locator('article').filter({ hasText: 'Accuracy' }).first()).toContainText('100%')
  await expect(page.locator('article').filter({ hasText: 'Sessions' })).toContainText('1')
  await expect(page.getByRole('heading', { name: 'Recent studying', exact: true })).toBeVisible()
  const panels = page.locator('.dashboard-lists > section')
  await expect(panels).toHaveCount(2)
  expect(await panels.evaluateAll(nodes => nodes.map(node => getComputedStyle(node).minHeight))).toEqual(['344px', '344px'])
  expect(await panels.first().evaluate(node => node.clientHeight)).toBe(await panels.last().evaluate(node => node.clientHeight))
  await expect(page.locator('[aria-labelledby="tips-title"] li').first()).toHaveCSS('align-items', 'center')

  const setFilter = page.getByRole('combobox', { name: 'Set' })
  await setFilter.click()
  await page.getByRole('option', { name: 'Persistent web set', exact: true }).click()
  await expect(page.getByRole('region', { name: 'Recent studying' })).toContainText('Persistent web set')
  expect(tipsRequests).toBe(0)

  await page.getByRole('button', { name: 'Generate AI tips' }).click()
  await expect(page.getByText('Review the Browser card.', { exact: true })).toBeVisible()
  expect(tipsRequests).toBe(1)
  await expect(page.getByRole('region', { name: 'Study suggestions' }).getByRole('listitem')).toHaveCount(5)
  await expect(page.getByRole('status')).toContainText('refreshed just now')
})

test('Insights overview uses one seven-day window without hiding older history', async ({ context, page }) => {
  const folderId = 'weekly-folder'
  const rows = new Map<string, any>()
  rows.set(owner + ':folder:' + folderId, { owner_id: owner, kind: 'folder', id: folderId, revision: 1, deleted: false,
    payload: { id: folderId, name: 'Weekly fixture folder', sortOrder: 0, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  for (const [id, title, folder] of [
    ['inside-set', 'Weekly fixture set', folderId],
    ['outside-set', 'Another fixture set', null],
    ['empty-set', 'Set with no answers', folderId],
  ]) {
    rows.set(owner + ':set:' + id, { owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
      payload: { id, title, folderId: folder, terms: [], createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  }
  function dayStart(daysAgo: number) {
    const date = new Date()
    date.setDate(date.getDate() - daysAgo)
    date.setHours(0, 0, 0, 0)
    return date.getTime()
  }
  const makeSession = (id: string, setId: string, ended: number, correct: number, attempted: number, mode = 'practice') => ({
    id, set_id: setId, mode, started_at: new Date(ended - 60_000).toISOString(), ended_at: new Date(ended).toISOString(),
    duration_seconds: 60, correct_count: correct, attempted_count: attempted,
  })
  await signInFixture(context, page, owner, rows, async () => {
    await context.route('**/rest/v1/study_sessions?**', route => route.fulfill({
      json: route.request().method() === 'GET' ? [
        makeSession('weekly-new', 'inside-set', dayStart(1), 1, 2),
        makeSession('weekly-edge', 'outside-set', dayStart(6), 3, 3),
        makeSession('older-a', 'outside-set', dayStart(8), 1, 2),
        makeSession('older-b', 'outside-set', dayStart(9), 1, 2),
        makeSession('weekly-old', 'inside-set', dayStart(6) - 1, 8, 8, 'match'),
      ] : [],
    }))
    await context.route('**/api/ai/requests', route => route.fulfill({
      contentType: 'text/event-stream',
      body: 'data: {"type":"result","text":"Try a short review."}\n\ndata: {"type":"done","usage":{}}\n\n',
    }))
  })
  await page.getByRole('link', { name: 'Insights', exact: true }).click()
  const overview = page.getByRole('region', { name: 'Study overview' })
  const metric = (label: string) => overview.getByRole('article').filter({ hasText: label }).locator('.tracer-dashboard-value')
  await expect(overview.getByText('in the past week')).toHaveCount(0)
  await overview.getByRole('button', { name: 'Metrics time range' }).hover()
  await expect(overview.getByRole('tooltip')).toHaveText('Metrics are determined from data during the past week.')
  const recent = page.getByRole('region', { name: 'Recent studying' })
  await expect(recent.getByRole('listitem')).toHaveCount(5)
  expect(await recent.evaluate(panel => {
    const bottom = panel.querySelector('li:last-child')!.getBoundingClientRect().bottom
    return bottom - panel.getBoundingClientRect().top
  })).toBeCloseTo(344, 0)
  await expect(metric('Accuracy')).toHaveText('80%')
  await expect(metric('Accuracy')).toHaveClass(/metric-positive/)
  await expect(metric('Questions answered')).toHaveText('5')
  await expect(metric('Sessions')).toHaveText('2')

  await page.getByRole('combobox', { name: 'Topic', exact: true }).click()
  await page.getByRole('option', { name: 'Weekly fixture folder', exact: true }).click()
  await expect(metric('Accuracy')).toHaveText('50%')
  await expect(metric('Accuracy')).toHaveClass(/metric-negative/)
  await expect(metric('Questions answered')).toHaveText('2')
  await expect(metric('Sessions')).toHaveText('1')
  await expect(metric('Study time')).toHaveText('1 min')
  await expect(page.getByText(/^match · /i)).toBeVisible()

  await page.getByRole('combobox', { name: 'Set', exact: true }).click()
  await page.getByRole('option', { name: 'Set with no answers', exact: true }).click()
  await expect(metric('Accuracy')).toHaveText('—')
  await expect(metric('Questions answered')).toHaveText('0')
  await expect(metric('Sessions')).toHaveText('0')
})

test('Home updates accuracy and progress from the user’s study sessions', async ({ context, page }) => {
  const earlier = new Date(Date.now() - 8 * 86_400_000).toISOString()
  await signInFixture(context, page, owner, classicFlashcardPreferences(), async () => {
    await context.route('**/rest/v1/study_sessions?**', route => route.fulfill({
      json: route.request().method() === 'GET' ? [{
        id: 'earlier-session', set_id: 'prior-set', mode: 'flashcards',
        started_at: earlier, ended_at: earlier, duration_seconds: 30,
        correct_count: 1, attempted_count: 2,
      }] : [],
    }))
  })
  await createSet(page)
  await page.getByRole('button', { name: 'Got it', exact: true }).click()
  await page.getByRole('link', { name: 'Home', exact: true }).click()
  const summary = page.getByRole('region', { name: 'Study summary' })
  await expect(summary).toContainText('100%')
  await expect(summary).toContainText('+50 pp')
})

test('Super accounts show the three destinations without wrapping their labels', async ({ context, page }) => {
  await signInFixture(context, page, owner, undefined, undefined, 'super')
  await page.setViewportSize({ width: 830, height: 900 })
  const sidebar = page.getByRole('complementary', { name: 'Study navigation' })
  await sidebar.hover()
  for (const name of ['Insights', 'Public sets', 'Dashboard']) {
    const link = sidebar.getByRole('link', { name, exact: true })
    await expect(link).toBeVisible()
    await expect(link.locator('.sidebar-label')).toHaveCSS('white-space', 'nowrap')
  }
})

test('Insights can refresh AI tips before the first study session', async ({ context, page }) => {
  await signInFixture(context, page)
  await context.route('**/api/ai/requests', route => route.fulfill({
    contentType: 'text/event-stream',
    body: `data: ${JSON.stringify({ type: 'result', text: 'Start with a short flashcard session.\nTest yourself after review.\nReturn tomorrow to reinforce recall.' })}\n\ndata: {"type":"done","usage":{}}\n\n`,
  }))
  await page.getByRole('link', { name: 'Insights', exact: true }).click()
  await expect(page.locator('article').filter({ hasText: 'Sessions' })).toContainText('0')
  await page.getByRole('button', { name: 'Generate AI tips' }).click()
  await expect(page.getByText('Start with a short flashcard session.', { exact: true })).toBeVisible()
  await expect(page.getByRole('status')).toContainText('refreshed just now')
})

test('authentication defaults to sign in and skips browser profile editing', async ({ context, page }) => {
  await page.goto('first-run')
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Need an account? Sign up', exact: true })).toBeVisible()

  await signInFixture(context, page)
  await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible()
  await expect(page.getByLabel('Name', { exact: true })).toHaveCount(0)
})

test('creation pages stay open without a configured AI model', async ({ context, page }) => {
  await context.addInitScript(() => Object.freeze(Object.prototype))
  await signInFixture(context, page)
  for (const path of ['basic', 'generate', 'synthesize']) {
    await page.getByRole('complementary', {name:'Study navigation'}).locator(`a[href="${basePath}create/${path}"]`).click()
    await expect(page.locator('main h1')).toBeVisible()
    await expect(page).toHaveURL(new RegExp(`/create/${path}$`))
    await page.goBack()
    await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible()
  }
})

test('creation and set actions use shared primary buttons', async ({ context, page }) => {
  await signInFixture(context, page)
  for (const [path, label] of [['basic', 'Create'], ['synthesize', 'Create'], ['generate', 'Generate']]) {
    await page.goto(`create/${path}`)
    const action = page.getByRole('button', { name: label, exact: true }).first()
    await expect(action).toHaveAttribute('data-slot', 'base')
    if (await action.isEnabled()) await expect(action).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  }
  const setPath = await createSet(page)
  await page.goto(setPath)
  await expect(page.getByRole('link', { name: 'Edit', exact: true })).toHaveAttribute('data-slot', 'base')
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toHaveAttribute('data-slot', 'base')
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Update', exact: true })).toHaveAttribute('data-slot', 'base')
})

test('creation navigation reports a failed module load and offers recovery', async ({ context, page }) => {
  test.skip(
    process.env.TRACER_TEST_PRODUCTION === '1' || process.env.TRACER_TEST_CLOUDFLARE === '1',
    'Fault injection targets Vite development module URLs, not bundled production assets'
  )
  await signInFixture(context, page)
  await context.route('**/pages/create/basic.vue*', route => route.abort('failed'))
  await page.getByRole('link', { name: 'Basic', exact: true }).click()
  const alert = page.getByRole('alert').filter({ hasText: 'Could not open the creation page.' })
  await expect(alert).toBeVisible()
  await context.unroute('**/pages/create/basic.vue*')
  await alert.getByRole('link', { name: 'Reload this page and try again' }).click()
  await expect(page).toHaveURL(/\/create\/basic$/)
  await expect(page.getByLabel('Title', { exact: true })).toBeVisible()
})

test('dropping on the top, middle, or bottom of a folder moves the set into it', async ({ context, page }) => {
  const rows = new Map<string, any>()
  const folderId = 'drop-folder'
  rows.set(`${owner}:folder:${folderId}`, { owner_id: owner, kind: 'folder', id: folderId, revision: 1, deleted: false,
    payload: { id: folderId, name: 'Drop target', sortOrder: 0, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  for (let index = 0; index < 3; index++) {
    const id = `drop-set-${index}`
    rows.set(`${owner}:set:${id}`, { owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
      payload: { id, title: `Drop set ${index}`, terms: [], folderId: null, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  }
  await signInFixture(context, page, owner, rows)
  const folder = page.locator('[data-root-entry-kind="folder"]').filter({ hasText: 'Drop target' }).locator('[data-root-entry-hit]')
  const lastSet = page.locator('main [data-home-library-item]').filter({ hasText: 'Drop set 2' })
  await expect(folder).toHaveCSS('padding', '16px')
  await expect(lastSet.locator('article')).toHaveCSS('padding', '16px')
  // Wait for the page transition and card layout before measuring the drop target.
  await folder.hover()
  const target = (await lastSet.boundingBox())!
  await expect(folder.getByRole('button', { name: 'Drag folder' })).toHaveCount(0)
  await page.mouse.down()
  await page.mouse.move(target.x + target.width / 2, target.y + target.height * 0.75, { steps: 10 })
  await page.mouse.up()
  await expect(page).toHaveURL(/\/library$/)
  await expect(folder.locator('..')).toHaveCSS('order', '3')
  for (const [index, fraction] of [0.1, 0.5, 0.9].entries()) {
    const source = page.locator('main [data-home-library-item]').filter({ hasText: `Drop set ${index}` })
    await source.hover()
    const folderBox = await folder.boundingBox()
    if (!folderBox) throw new Error('Missing drag geometry')
    await page.mouse.down()
    await page.mouse.move(folderBox.x + folderBox.width / 2, folderBox.y + folderBox.height * fraction, { steps: 10 })
    await expect(page.getByRole('status', { name: 'Moving 1 item' })).toBeVisible()
    await expect(folder).toHaveClass(/folder-card--target/)
    await page.mouse.up()
    await expect.poll(() => rows.get(`${owner}:set:drop-set-${index}`)?.payload.folderId).toBe(folderId)
    const folderButton = folder.getByRole('button', { name: 'Open folder Drop target' })
    await expect(folderButton.getByText(`Drop set ${index}`, { exact: true })).toBeVisible()
    expect((await folderButton.locator('h3').boundingBox())!.y).toBeCloseTo((await folderButton.boundingBox())!.y)
  }
  await page.getByRole('button', { name: 'Open folder Drop target' }).click()
  await expect(page).toHaveURL(/\/folder\/drop-folder/)
  for (let index = 0; index < 3; index++) await expect(page.locator('main').getByText(`Drop set ${index}`, { exact: true })).toBeVisible()
})

test('dragging a set near the library edges scrolls until the pointer moves away', async ({ context, page }) => {
  const rows = new Map<string, any>()
  for (let index = 0; index < 24; index++) {
    const id = `scroll-set-${index}`
    rows.set(`${owner}:set:${id}`, { owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
      payload: { id, title: `Scroll set ${index}`, terms: [], folderId: null, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  }
  await signInFixture(context, page, owner, rows)
  await page.setViewportSize({ width: 1100, height: 650 })
  const first = page.getByRole('link', { name: 'Scroll set 0', exact: true })
  await first.hover()
  await page.mouse.down()
  await page.mouse.move(600, 645, { steps: 8 })
  await expect(page.locator('html')).toHaveClass(/library-dragging/)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(80)
  await page.mouse.move(600, 5, { steps: 4 })
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  await page.mouse.up()
})

test('real browser library persists edits and progress across reloads and tabs', async ({ context, page, browser, baseURL }) => {
  const { rows } = await signInFixture(context, page, owner, classicFlashcardPreferences())
  const url = await createSet(page)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Persistent web set', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill('Edited on the web')
  await page.getByRole('button', { name: 'Update', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Edited on the web', exact: true })).toBeVisible()
  const second = await context.newPage()
  await second.goto(url)
  await expect(second.getByRole('heading', { name: 'Edited on the web', exact: true })).toBeVisible()
  await second.getByRole('button', { name: 'Got it', exact: true }).click()
  await expect(second.getByRole('region', { name: 'Flashcards' }).getByText('1/2', { exact: true })).toBeVisible()
  await second.reload()
  await expect(second.getByRole('region', { name: 'Flashcards' }).getByText('1/2', { exact: true })).toBeVisible()
  const device = await browser.newContext({ baseURL })
  try {
    const fresh = await device.newPage()
    await signInFixture(device, fresh, owner, rows)
    await fresh.goto(url)
    await expect(fresh.getByRole('region', { name: 'Flashcards' }).getByText('1/2', { exact: true })).toBeVisible()
  } finally {
    await device.close()
  }
})

test('practice and results remain usable at desktop and phone widths', async ({ context, page }) => {
  await signInFixture(context, page)
  const setPath = new URL(await createSet(page)).pathname
  for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport)
    for (const path of [`${setPath}?mode=learn&seed=1`, `${setPath}-learn?seed=1`]) {
      await page.goto(path)
      await expect(page.locator('.tracer-practice-card')).toBeVisible()
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
    await page.goto(`${setPath}/results?mode=learn&correct=1&attempted=2`)
    await expect(page.locator('.tracer-result-surface')).toContainText('50%')
    await expect(page.getByRole('link', { name: 'Restart practice' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  }
})

test('empty Spaced repetition queue fills when cards become due without replacing an active pass', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000031'
  const terms = [
    { id: '00000000-0000-4000-8000-000000000032', front: 'First due term', back: 'First due definition' },
    { id: '00000000-0000-4000-8000-000000000033', front: 'Second due term', back: 'Second due definition' },
  ]
  const rows = new Map([[owner + ':set:' + id, {
    owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
    payload: {
      id, title: 'Spaced repetition clock fixture', folderId: null, createdAt: '2026-01-01',
      updatedAt: '2026-01-01', terms,
    },
  }]])
  await signInFixture(context, page, owner, rows)
  await page.clock.install({ time: new Date() })
  await page.evaluate(({ id, terms, storageOwner }) => {
    const now = Date.now()
    localStorage.setItem(`tracer:smart-review:${storageOwner}:${id}`, 'true')
    localStorage.setItem(`tracer:smart-review-cards:${storageOwner}:${id}`, JSON.stringify(
      Object.fromEntries(terms.map((term, index) => [term.id, {
        schedulerVersion: 3, lastReviewAt: now, nextReviewAt: now + (index + 1) * 120_000,
        repetitions: 3, stability: 1, difficulty: 5, lapses: 0,
      }])),
    ))
  }, { id, terms, storageOwner: `tracer:${basePath}:study:${owner}` })

  await page.goto(`set/${id}?mode=flashcards`)
  const viewer = page.getByRole('region', { name: 'Flashcards' })
  const firstCard = viewer.locator('.flashcard-content-row').getByText('First due term', { exact: true })
  const ready = (count: number) => viewer.getByRole('button', { name: `Ready now (${count})`, exact: true })
  await expect(firstCard).toBeVisible()
  const surface = viewer.locator('.flashcard-surface')
  const filledCardHeight = (await surface.boundingBox())!.height
  await viewer.getByRole('button', { name: 'Review now (0)', exact: true }).click()
  await expect(firstCard).toHaveCount(0)
  await expect(viewer.getByText("You don't have any unknown concepts. Good job!")).toBeVisible()
  await expect(viewer.getByRole('button', { name: 'All terms', exact: true })).toBeVisible()
  expect((await surface.boundingBox())!.height).toBeCloseTo(filledCardHeight)

  await page.clock.fastForward(150_000)
  await expect(ready(1)).toHaveAttribute('aria-pressed', 'true')
  await expect(firstCard).toBeVisible()
  await viewer.getByRole('button', { name: 'Show back of card', exact: true }).click()
  const definition = viewer.locator('.flashcard-content-row').getByText('First due definition', { exact: true })
  await expect(definition).toBeVisible()

  await page.clock.fastForward(120_000)
  await expect(ready(2)).toHaveAttribute('aria-pressed', 'true')
  await expect(definition).toBeVisible()

  const switcher = viewer.getByRole('group', { name: 'Spaced repetition' })
  await expect(viewer.locator('.study-mode-header').getByRole('group', { name: 'Spaced repetition' })).toBeVisible()
  for (const fullscreen of [false, true]) {
    if (fullscreen) await page.goto(`set/${id}-flashcards`)
    await expect(switcher).toBeVisible()
    const ratings = viewer.locator('button[data-rating]')
    await expect(ratings).toHaveCount(5)
    const colors = await ratings.evaluateAll(buttons => buttons.map(button => {
      const { color, borderTopColor, borderTopWidth } = getComputedStyle(button)
      return { color, borderTopColor, borderTopWidth }
    }))
    expect(new Set(colors.map(rating => rating.color)).size).toBe(5)
    for (const rating of colors) {
      expect(rating.borderTopColor).toBe(rating.color)
      expect(rating.borderTopWidth).toBe('1px')
    }
  }
})

test('public Practice resumes only for the same published revision', async ({ context, page }) => {
  await signInFixture(context, page)
  const id = '00000000-0000-4000-8000-000000000021'
  const storageKey = `tracer:practice-progress:${id}`
  const originalVersion = '2026-12-01T00:00:00.000Z'
  const updatedVersion = '2026-12-02T00:00:00.000Z'
  const termId = '00000000-0000-4000-8000-000000000022'
  let updatedAt = originalVersion
  await context.route('**/rest/v1/published_sets?*', route => route.fulfill({
    json: {
      id, title: 'Public Practice revision test', description: '',
      publisher_name: 'Fixture author', publisher_username: 'fixture', publisher_is_dev: false,
      tags: [], allow_copying: true, card_count: 1, created_at: originalVersion,
      updated_at: updatedAt, icon_key: null, icon_tone: null,
      terms: [{
        id: termId, front: updatedAt === originalVersion ? 'Original term' : 'Current term',
        back: updatedAt === originalVersion ? 'Original definition' : 'Corrected definition',
      }],
    },
  }))
  await page.evaluate(({ storageKey, originalVersion, termId }) => {
    localStorage.setItem(storageKey, JSON.stringify({
      setUpdatedAt: originalVersion,
      currentQuestionId: 'resume-fixture',
      questions: [{
        id: 'resume-fixture', kind: 'true_false', prompt: 'Original Practice question',
        answer: true, termId,
      }],
      answersByQuestionId: {},
    }))
  }, { storageKey, originalVersion, termId })

  await page.goto(`public-sets/${id}?mode=learn&seed=1`)
  const question = page.locator('.tracer-practice-card')
  await expect(question).toContainText('Original Practice question')

  updatedAt = updatedVersion
  await page.reload()
  await expect(question).toContainText('Current term')
  await expect(question).not.toContainText('Original Practice question')
  await expect.poll(() => page.evaluate(key => {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw).setUpdatedAt : null
  }, storageKey)).toBe(updatedVersion)
})

test('local practice settings open a generated fullscreen test', async ({ context, page }) => {
  await signInFixture(context, page)
  const url = await createSet(page)
  const setPath = new URL(url).pathname.slice(basePath.length)

  await page.goto(`${setPath}?mode=learn&seed=1`)
  await page.getByRole('button', { name: 'Practice settings' }).click()
  await page.getByRole('button', { name: 'Test', exact: true }).click()
  await page.getByRole('button', { name: 'Restart test' }).click()

  await expect(page).toHaveURL(/\/set\/.+-test\?/)
  await expect(page.getByRole('region', { name: 'Test questions' }).locator('article')).toHaveCount(2)
  await expect(page.getByText('No questions could be generated for this test.')).toHaveCount(0)
})

test('phone layout supports creation, study modes and settings without horizontal overflow', async ({ context, page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signInFixture(context, page, owner, classicFlashcardPreferences())
  const url = await createSet(page)
  const setPath = new URL(url).pathname.slice(basePath.length)

  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto(setPath)
  const studyModes = page.getByRole('navigation', { name: 'Study modes' }).filter({ visible: true })
  await expect(studyModes.getByRole('link', { name: 'Flashcards', exact: true })).toBeVisible()
  await expect(studyModes.getByRole('link', { name: 'Chat', exact: true })).toHaveAttribute('href', /[?&]mode=chat(?:&|$)/)
  await expect(page.getByText('Space to flip · ←/→ to browse · Mark correct/incorrect to progress')).toBeHidden()
  await expect(page.getByRole('link', { name: 'Open Flashcards fullscreen', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Prev', exact: true }).getByText('Prev', { exact: true })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Next', exact: true }).getByText('Next', { exact: true })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Missed it', exact: true }).locator('svg')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Got it', exact: true }).locator('svg')).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)

  await page.goto(`${setPath}?mode=match&seed=1`)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.locator('[data-match-tile="true"]').first()).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)

  await page.goto(`${setPath}-test?types=multiple_choice&count=2&seed=1`)
  await expect(page.getByText('No questions could be generated for this test.')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Test questions' }).locator('article')).toHaveCount(2)

  await page.goto('library')
  await page.getByRole('button', { name: 'Add Folder', exact: true }).click()
  const folderName = page.getByRole('textbox', { name: 'Folder name', exact: true })
  await expect(folderName).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true)
  await folderName.fill('Temporary folder')
  await folderName.press('Enter')
  page.on('dialog', dialog => {
    throw new Error(`Folder deletion unexpectedly prompted: ${dialog.message()}`)
  })
  await page.getByRole('button', { name: 'Delete folder', exact: true }).click()
  await expect(page.getByText('Temporary folder', { exact: true })).toHaveCount(0)
  await expect(page.locator('main').getByText('Persistent web set', { exact: true })).toBeVisible()

  for (const path of [setPath, `${setPath}/edit`, `${setPath}-flashcards`, `${setPath}-learn`, `${setPath}-match`, `${setPath}-test`, 'create/generate', 'create/synthesize', 'settings']) {
    await page.goto(path)
    await expect(page.locator('body')).not.toContainText('Internal Server Error')
    if (path.endsWith('-flashcards')) await expect(page.getByRole('button', { name: 'Got it', exact: true })).toBeVisible()
    else if (path.endsWith('-learn')) await expect(page.getByRole('button', { name: 'Practice settings' })).toBeVisible()
    else if (path.endsWith('-match')) await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
    else if (path.endsWith('-test')) await expect(page.getByRole('progressbar', { name: 'Test progress' })).toBeVisible()
    else await expect(page.locator('h1').first()).toBeVisible()
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), { message: `No horizontal overflow on ${path} at ${width}px` }).toBe(true)
    }
  }
  await testInfo.attach('mobile settings', {
    body: await page.screenshot({ fullPage: true }),
    contentType: 'image/png',
  })
})

test('web endpoints reject unauthenticated requests', async ({ request }) => {
  for (const path of ['api/web/credentials', 'api/web/ai']) {
    const response = path.endsWith('ai') ? await request.post(path, { data: {} }) : await request.get(path)
    expect(response.status()).toBe(401)
  }
})

test('account deletion requires typed confirmation and calls the self-delete RPC', async ({ context, page }) => {
  await signInFixture(context, page)
  await page.evaluate(() => sessionStorage.removeItem('tracer:connection-status-snapshot'))
  await page.goto('settings')
  await expect(page.getByText('Connected', { exact: true })).toBeVisible()

  const accountControls = page.getByLabel('Reset and account controls')
  await accountControls.getByRole('button', { name: 'Delete account', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Delete account' })
  const deleteButton = dialog.getByRole('button', { name: 'Delete account', exact: true })
  await expect(deleteButton).toBeDisabled()

  await dialog.getByLabel('Type DELETE to confirm.').fill('DELETE')
  const deletionRequest = page.waitForRequest(request =>
    request.method() === 'POST' && request.url().includes('/rest/v1/rpc/delete_own_account'),
  )
  await deleteButton.click()

  expect((await deletionRequest).postDataJSON()).toEqual({ confirmation: 'DELETE' })
  await expect(page.getByLabel('Email or handle', { exact: true })).toBeVisible()
  expect(await page.evaluate(key => localStorage.getItem(key), `tracer:${basePath}:auth`)).toBeNull()
})


test('switching accounts does not expose another browser library', async ({ context, page }) => {
  await signInFixture(context, page)
  await createSet(page)
  await signInFixture(context, page, '00000000-0000-4000-8000-000000000002')
  await expect(page.getByText('Persistent web set', { exact: true })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible()
  await expect(page.getByText('Persistent web set', { exact: true })).toHaveCount(0)
})

test('failed cloud saves preserve an editor draft across reloads', async ({ context, page }) => {
  await signInFixture(context, page)
  await createSet(page)
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Title', { exact: true }).fill('Draft survives failed save')
  await context.route('**/rest/v1/rpc/save_cloud_library_item', route => route.fulfill({ status: 503, json: { message: 'Cloud unavailable' } }))
  await page.getByRole('button', { name: 'Update', exact: true }).click()
  await expect(page.getByText('Cloud unavailable', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Draft survives failed save')
  await expect(page.getByText(/Recovered an unsaved draft/)).toBeVisible()
})


test('a fresh device opens and edits cloud sets without the original local database', async ({ browser, context, page }) => {
  const cloud = await signInFixture(context, page)
  const url = await createSet(page)
  const otherContext = await browser.newContext()
  try {
    const otherPage = await otherContext.newPage()
    await signInFixture(otherContext, otherPage, owner, cloud.rows)
    await otherPage.goto(url)
    await expect(otherPage.getByRole('heading', { name: 'Persistent web set', exact: true })).toBeVisible()
    await otherPage.getByRole('link', { name: 'Edit', exact: true }).click()
    await otherPage.getByLabel('Title', { exact: true }).fill('Edited on another device')
    await otherPage.getByRole('button', { name: 'Update', exact: true }).click()
    await expect(otherPage.getByRole('heading', { name: 'Edited on another device', exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Edited on another device', exact: true })).toBeVisible()
  } finally { await otherContext.close() }
})

test('settings groups controls and restores a saved session after going offline', async ({ context, page }) => {
  await signInFixture(context, page)
  await page.goto('settings')
  const cards = page.locator('.settings-card')
  await expect(cards.locator(':scope > h2')).toHaveText(['Account', 'Preferences', 'Danger zone'])
  await expect(cards.first().getByText('Connected', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Reconnect', exact: true })).toHaveCount(0)
  await expect(cards.nth(1).getByRole('switch', { name: 'Dark mode' })).toBeVisible()
  await expect(cards.nth(1).getByRole('region', { name: 'AI', exact: true })).toHaveCSS('border-top-width', '1px')
  await cards.last().getByRole('button', { name: 'Delete local data' }).click()
  const confirm = page.getByRole('dialog', { name: 'Delete local data' })
  await expect(confirm).toContainText('Your cloud data stays intact.')
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await context.setOffline(true)
  await expect(cards.first().getByText(/Offline/)).toBeVisible()
  await expect(cards.last().getByRole('button', { name: 'Delete account' })).toBeDisabled()
  await context.setOffline(false)
  await expect(cards.first().getByText('Connected', { exact: true })).toBeVisible()
  await expect(cards.last().getByRole('button', { name: 'Delete account' })).toBeEnabled()
  await page.setViewportSize({ width: 320, height: 700 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('settings stay usable during slow profile reads and preference saves', async ({ context, page }) => {
  await signInFixture(context, page)
  let releaseProfile!: () => void
  const profileGate = new Promise<void>(resolve => { releaseProfile = resolve })
  let profileRequests = 0
  await context.route('**/rest/v1/profiles*', async route => {
    const fields = new URL(route.request().url()).searchParams.get('select')
    const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
    if (fields === 'avatar_path,display_name') {
      return route.fulfill({ headers, json: { avatar_path: null, display_name: 'Web Test' } })
    }
    profileRequests++
    await profileGate
    await route.fulfill({ headers, json: { display_name: 'Web Test', username: 'web_test' } })
  })
  let releaseSave!: () => void
  const saveGate = new Promise<void>(resolve => { releaseSave = resolve })
  let saving = false
  await context.route('**/rest/v1/rpc/save_cloud_library_item', async route => {
    if (route.request().postDataJSON()?.item_payload?.smartReviewEnabled === false) {
      saving = true
      await saveGate
    }
    await route.fallback()
  })
  try {
    await page.goto('settings')
    await expect.poll(() => profileRequests).toBe(1)
    const smart = page.getByRole('switch', { name: 'Spaced repetition', exact: true })
    const chat = page.getByRole('switch', { name: 'Page chat button', exact: true })
    await expect(smart).toBeEnabled()
    await expect(smart).toBeChecked()
    await smart.click()
    await expect.poll(() => saving).toBe(true)
    await expect(smart).toBeDisabled()
    await expect(smart).not.toBeChecked()
    releaseProfile()
    await page.getByRole('button', { name: 'Configure', exact: true }).click()
    await page.getByText('Other settings', { exact: true }).click()
    await expect(chat).toBeEnabled()
    await chat.click()
    await expect(chat).not.toBeChecked()
    await expect(chat).toBeEnabled()
    await page.getByRole('button', { name: 'Close AI configuration', exact: true }).last().click()
    releaseSave()
    await expect(smart).not.toBeChecked()
    await expect(smart).toBeEnabled()
    releaseProfile()
    await expect(page.getByText('@web_test', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Home', exact: true }).click()
    await page.getByRole('link', { name: 'Settings', exact: true }).click()
    await expect(page.getByText('@web_test', { exact: true })).toBeVisible()
    expect(profileRequests).toBe(1)
  } finally {
    releaseSave()
    releaseProfile()
  }
})


test('failed preference saves restore the previous toggle state', async ({ context, page }) => {
  const cloud = await signInFixture(context, page)
  await page.goto('settings')
  const smart = page.getByRole('switch', { name: 'Spaced repetition', exact: true })
  await expect(smart).toBeChecked()
  cloud.failWrites(true)
  await smart.click()
  await expect(smart).toBeChecked()
  await expect(smart).toBeEnabled()
})

test('a single folder click and keyboard activation open its page', async ({ context, page }) => {
  await signInFixture(context, page)
  await page.getByRole('button', { name: 'Add Folder', exact: true }).click()
  const name = page.getByRole('textbox', { name: 'Folder name', exact: true })
  await name.fill('Single click folder')
  await name.press('Enter')
  const folder = page.getByRole('button', { name: 'Open folder Single click folder', exact: true })
  const title = folder.locator('h3')
  await expect(title).toBeVisible()
  expect((await title.boundingBox())!.y).toBeCloseTo((await folder.boundingBox())!.y)
  await folder.click()
  await expect(page).toHaveURL(/\/folder\//)
  await expect(page.getByRole('heading', { name: 'Single click folder', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Back to library' }).click()
  await page.getByRole('button', { name: 'Open folder Single click folder', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Single click folder', exact: true })).toBeVisible()
})


test('classroom loading starts while the first library read is delayed', async ({ context, page }) => {
  let releaseLibrary!: () => void
  const gate = new Promise<void>(resolve => { releaseLibrary = resolve })
  let libraryPending = false
  let classesRequested = false
  try {
    await signInFixture(context, page, owner, undefined, async () => {
      await context.route('**/rest/v1/cloud_library_summaries**', async route => {
        libraryPending = true
        await gate
        await route.fallback()
      })
      await context.route('**/rest/v1/classes**', async route => {
        classesRequested = true
        await route.fallback()
      })
    })
    await expect.poll(() => libraryPending).toBe(true)
    await expect.poll(() => classesRequested).toBe(true)
  } finally { releaseLibrary() }
})


test('a folder page moves a multi-selection to the library through either edge', async ({ context, page }) => {
  const rows = new Map<string, any>()
  const folderId = 'move-folder'
  rows.set(`${owner}:folder:${folderId}`, { owner_id: owner, kind: 'folder', id: folderId, revision: 1, deleted: false,
    payload: { id: folderId, name: 'Move folder', sortOrder: 0, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  for (let index = 0; index < 3; index++) {
    const id = `move-set-${index}`
    rows.set(`${owner}:set:${id}`, { owner_id: owner, kind: 'set', id, revision: 1, deleted: false,
      payload: { id, title: `Move set ${index}`, terms: [], folderId, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  }
  await signInFixture(context, page, owner, rows)
  await page.getByRole('button', { name: 'Open folder Move folder' }).click()
  await expect(page).toHaveURL(/\/folder\/move-folder/)
  await expect(page.getByRole('heading', { name: 'Move folder', exact: true })).toBeVisible()
  const first = page.locator('[data-home-library-item]').filter({ hasText: 'Move set 0' })
  const second = page.locator('[data-home-library-item]').filter({ hasText: 'Move set 1' })
  await first.click({ modifiers: ['Meta'] })
  await second.click({ modifiers: ['Meta'] })
  const source = await first.boundingBox()
  if (!source) throw new Error('Missing source card')
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
  await page.mouse.down()
  await page.mouse.move(source.x + source.width / 2 + 20, source.y + source.height / 2, { steps: 4 })
  await expect(page.getByRole('status', { name: 'Moving 2 items' })).toBeVisible()
  await expect(page.locator('.folder-move-zone')).toHaveCount(2)
  await page.mouse.move((page.viewportSize()?.width ?? 1280) - 20, source.y + source.height / 2, { steps: 8 })
  await expect(page.locator('.folder-move-zone--right')).toHaveClass(/folder-move-zone--active/)
  await page.mouse.up()
  await expect.poll(() => rows.get(`${owner}:set:move-set-0`)?.payload.folderId).toBeNull()
  await expect.poll(() => rows.get(`${owner}:set:move-set-1`)?.payload.folderId).toBeNull()
  await expect(page).toHaveURL(/\/library$/)
  await page.getByRole('button', { name: 'Open folder Move folder' }).click()
  const third = page.locator('[data-home-library-item]').filter({ hasText: 'Move set 2' })
  const thirdBox = await third.boundingBox()
  if (!thirdBox) throw new Error('Missing remaining card')
  await page.mouse.move(thirdBox.x + thirdBox.width / 2, thirdBox.y + thirdBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(20, thirdBox.y + thirdBox.height / 2, { steps: 8 })
  await expect(page.getByRole('status', { name: 'Moving 1 item' })).toBeVisible()
  await expect(page.locator('.folder-move-zone--left')).toHaveClass(/folder-move-zone--active/)
  await page.mouse.up()
  await expect.poll(() => rows.get(`${owner}:set:move-set-2`)?.payload.folderId).toBeNull()
  await expect(page).toHaveURL(/\/library$/)
  await expect(page.locator('main').getByText('Move set 0', { exact: true })).toBeVisible()
})

test('a study guide can be dragged out of its folder', async ({ context, page }) => {
  const rows = new Map<string, any>()
  const folderId = 'guide-folder', setId = 'guide-set'
  rows.set(`${owner}:folder:${folderId}`, { owner_id: owner, kind: 'folder', id: folderId, revision: 1, deleted: false,
    payload: { id: folderId, name: 'Guides folder', sortOrder: 0, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  rows.set(`${owner}:set:${setId}`, { owner_id: owner, kind: 'set', id: setId, revision: 1, deleted: false,
    payload: { id: setId, title: 'Guide source', terms: [], folderId, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  rows.set(`${owner}:guide:${setId}`, { owner_id: owner, kind: 'guide', id: setId, revision: 1, deleted: false,
    payload: { id: 'guide-id', setId, markdown: '# Notes', createdAt: '2026-01-01' } })
  await signInFixture(context, page, owner, rows)
  await page.getByRole('button', { name: 'Study guides', exact: true }).click()
  await page.getByRole('button', { name: 'Open folder Guides folder' }).click()
  const guide = page.locator('[data-home-library-item]').filter({ hasText: 'Study guide · Guide source' })
  await expect(guide).toBeVisible()
  const box = await guide.boundingBox()
  if (!box) throw new Error('Missing guide card')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(20, box.y + box.height / 2, { steps: 8 })
  await expect(page.getByRole('status', { name: 'Moving 1 item' })).toBeVisible()
  await page.mouse.up()
  await expect.poll(() => rows.get(`${owner}:set:${setId}`)?.payload.folderId).toBeNull()
  await expect(page).toHaveURL(/\/library\?kind=study-guide$/)
  await expect(page.locator('main').getByText('Study guide · Guide source', { exact: true })).toBeVisible()
})

test('dragging opens a folder after hovering and its edge returns to the library', async ({ context, page }) => {
  const rows = new Map<string, any>()
  const folderId = 'hover-folder', setId = 'hover-set'
  rows.set(`${owner}:folder:${folderId}`, { owner_id: owner, kind: 'folder', id: folderId, revision: 1, deleted: false, payload: { id: folderId, name: 'Hover folder', sortOrder: 0, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  rows.set(`${owner}:set:${setId}`, { owner_id: owner, kind: 'set', id: setId, revision: 1, deleted: false, payload: { id: setId, title: 'Hover set', terms: [], folderId: null, createdAt: '2026-01-01', updatedAt: '2026-01-01' } })
  await signInFixture(context, page, owner, rows)
  const source = await page.locator('[data-home-library-item]').filter({ hasText: 'Hover set' }).boundingBox()
  const folder = await page.locator('.folder-card').filter({ hasText: 'Hover folder' }).boundingBox()
  if (!source || !folder) throw new Error('Missing drag geometry')
  await page.mouse.move(source.x + 30, source.y + 30); await page.mouse.down()
  await page.mouse.move(folder.x + folder.width / 2, folder.y + folder.height / 2, { steps: 8 })
  await expect(page.getByRole('heading', { name: 'Hover folder', exact: true, level: 1 })).toBeVisible({ timeout: 3000 })
  await expect(page).toHaveURL(/\/folder\/hover-folder$/)
  await expect(page.getByRole('status', { name: 'Moving 1 item' })).toBeVisible()
  await page.mouse.move(20, 300)
  await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible({ timeout: 2000 })
  await page.mouse.up()
  await expect(page).toHaveURL(/\/library$/)
})

test('Match outlines mismatches red and keeps matched pairs green', async ({ context, page }) => {
  await signInFixture(context, page)
  const setPath = new URL(await createSet(page)).pathname
  await page.goto(`${setPath}-match`)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const tiles = page.locator('[data-match-tile="true"]')
  const browser = tiles.filter({ hasText: 'Browser' })
  const desktop = tiles.filter({ hasText: 'Desktop' })
  const definition = tiles.filter({ hasText: 'Runs Tracer on a phone or laptop' })
  await browser.click(); await desktop.click()
  await expect(browser).toHaveClass(/!border-red-600/)
  await expect(desktop).toHaveClass(/!border-red-600/)
  await expect(browser).not.toHaveClass(/!border-red-600/)
  await browser.click(); await definition.click()
  await expect(browser).toHaveClass(/!border-emerald-600/)
  await expect(definition).toHaveClass(/!border-emerald-600/)
  await expect(browser).toBeDisabled()
})

for (const fullscreen of [false, true]) {
  test(`flashcards finish each pass before reviewing misses (${fullscreen ? 'fullscreen' : 'inline'})`, async ({ context, page }) => {
    await signInFixture(context, page, owner, classicFlashcardPreferences())
    const url = await createSet(page)
    if (fullscreen) await page.goto(`${new URL(url).pathname}-flashcards`)
    const result = page.locator('.result-overview:visible')
    await expect(page.getByRole('button', { name: 'Missed it', exact: true }).filter({ visible: true })).toBeEnabled()
    await page.keyboard.press(fullscreen ? ',' : 'm')
    await expect(page.getByText('Desktop', { exact: true }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: 'Got it', exact: true }).filter({ visible: true })).toBeEnabled()
    await page.keyboard.press('ArrowRight')
    await expect(result).toBeVisible()
    await expect(result.getByRole('img')).toHaveAttribute('aria-label', '0 correct, 1 incorrect, 1 not tested')
    await result.getByRole('button', { name: 'Review missed' }).click()
    await expect(result).toBeHidden()
    await page.keyboard.press('ArrowRight')
    await expect(result).toBeVisible()
    await expect(result.getByRole('img')).toHaveAttribute('aria-label', '0 correct, 1 incorrect, 0 not tested')
    await result.getByRole('button', { name: 'Review missed' }).click()
    await page.keyboard.press(fullscreen ? '.' : 'g')
    await expect(result).toBeVisible()
    await expect(result.getByRole('img')).toHaveAttribute('aria-label', '1 correct, 0 incorrect, 0 not tested')
  })
}

test('Next on the final unsorted flashcard opens the review screen', async ({ context, page }) => {
  await signInFixture(context, page)
  await createSet(page)
  const next = page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true })
  await next.click()
  await expect(page.getByText('Desktop', { exact: true }).first()).toBeVisible()
  await expect(next).toBeEnabled()
  await expect(page.locator('.animate-card-swipe-left:visible')).toHaveCount(0)
  await next.click()
  const result = page.locator('.result-overview:visible')
  await expect(result).toBeVisible()
  await expect(result.getByRole('img')).toHaveAttribute('aria-label', '0 correct, 0 incorrect, 2 not tested')
})

for (const fullscreen of [false, true]) {
  test(`completed flashcards restart after leaving (${fullscreen ? 'fullscreen' : 'inline'})`, async ({ context, page }) => {
    await signInFixture(context, page, owner, classicFlashcardPreferences())
    const created = await createSet(page)
    const setPath = new URL(created).pathname
    const studyPath = fullscreen ? `${setPath}-flashcards` : setPath
    if (fullscreen) await page.goto(studyPath)
    const next = page.getByRole('button', { name: 'Next', exact: true }).filter({ visible: true })
    await next.click()
    await expect(page.getByRole('button', { name: 'Show back of card', exact: true }).filter({ visible: true }).getByText('Desktop', { exact: true })).toBeVisible()
    await expect(next).toBeEnabled()
    await expect(page.locator('.animate-card-swipe-left:visible')).toHaveCount(0)
    await page.keyboard.press('ArrowRight')
    await expect(page.locator('.result-overview:visible')).toBeVisible()
    await page.goto('library')
    await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible()
    await page.goto(studyPath)
    await expect(page.getByRole('button', { name: 'Show back of card', exact: true }).filter({ visible: true }).getByText('Browser', { exact: true })).toBeVisible()
    await expect(page.locator('.result-overview:visible')).toHaveCount(0)
    await page.keyboard.press(',')
    await expect(page.getByRole('button', { name: 'Show back of card', exact: true }).filter({ visible: true }).getByText('Desktop', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Got it', exact: true }).filter({ visible: true })).toBeEnabled()
    await page.keyboard.press('.')
    const result = page.locator('.result-overview:visible')
    await expect(result).toBeVisible()
    await expect(result.getByRole('img')).toHaveAttribute('aria-label', '1 correct, 1 incorrect, 0 not tested')
    await page.goto('library')
    await page.goto(studyPath)
    await expect(page.getByRole('button', { name: 'Show back of card', exact: true }).filter({ visible: true }).getByText('Browser', { exact: true })).toBeVisible()
  })
}

for (const fullscreen of [false, true]) {
  test(`mobile flashcards fit long content and retain the outgoing definition (${fullscreen ? 'fullscreen' : 'inline'})`, async ({ context, page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await signInFixture(context, page, owner, classicFlashcardPreferences())
    await page.goto('create/basic')
    await page.getByLabel('Title', { exact: true }).fill('Long flashcards')
    await page.locator('input[id^="term-"]').first().fill('First term')
    const definition = 'Detailed information about this subject helps explain every important concept. '.repeat(6).trim()
    await page.locator('textarea[id^="definition-"]').first().fill(definition)
    await page.getByRole('button', { name: 'Add card', exact: true }).click()
    await page.locator('input[id^="term-"]').nth(1).fill('Second term')
    await page.locator('textarea[id^="definition-"]').nth(1).fill('Second definition')
    await page.getByRole('button', { name: 'Create', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Long flashcards', exact: true })).toBeVisible()
    if (fullscreen) {
      await page.getByRole('link', { name: 'Open Flashcards fullscreen', exact: true }).click()
      await expect(page).toHaveURL(/-flashcards$/)
    }
    const card = page.locator(fullscreen ? '.study-fullscreen-body' : '.set-layout').locator('.flashcard-content-row:visible')
    const parent = card.locator('..')
    await expect(card).toContainText('First term')
    if (!fullscreen) await expect(card).toHaveCSS('font-weight', '400')
    const initialSize = await card.evaluate(el => parseFloat(getComputedStyle(el).fontSize))
    await parent.click()
    await expect(card).toContainText(definition)
    if (fullscreen) {
      await expect.poll(() => card.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeLessThan(initialSize)
    }
    const fitted = await card.evaluate(el => ({ size: parseFloat(getComputedStyle(el).fontSize), scrollHeight: el.scrollHeight, height: el.clientHeight, top: el.scrollTop }))
    expect(fitted.size).toBeGreaterThanOrEqual(16)
    expect(fitted.top).toBe(0)
    if (fitted.scrollHeight > fitted.height + 1) {
      if (fullscreen) expect(fitted.size).toBeLessThan(16.1)
      expect(await card.evaluate(el => { el.scrollTop = el.scrollHeight; return el.scrollTop })).toBeGreaterThan(0)
    }
    await page.getByRole('button', { name: 'Got it', exact: true }).filter({ visible: true }).click()
    await page.waitForTimeout(200)
    await expect(card).toContainText(definition)
    await expect(card).toContainText('Second term')
    await expect(page.locator('.animate-card-swipe-left:visible')).toHaveCount(0)
  })
}

test('linked folder syncs new files after reload', async ({ context, page, browserName }) => {
  test.skip(browserName !== 'chromium')
  await signInFixture(context, page)
  await page.addInitScript(() => {
    const marker = 'tracer-test:biology-directory'
    const folder = {
      name: 'Biology',
      async queryPermission() { return 'granted' },
      async *values() {
        const root = await navigator.storage.getDirectory()
        const directory = await root.getDirectoryHandle('Biology', { create: true })
        yield* (directory as unknown as { values(): AsyncIterable<FileSystemHandle> }).values()
      },
    }
    // This substitutes for the OS picker and its handle serialization. Chromium
    // can crash when an origin-private directory handle is deserialized after reload.
    Object.assign(window, { showDirectoryPicker: async () => folder })
    const put = IDBObjectStore.prototype.put
    IDBObjectStore.prototype.put = function (value, key) {
      return put.call(this, this.transaction.db.name === 'tracer-linked-folder-handles' && value === folder ? marker : value, key)
    }
    const result = Object.getOwnPropertyDescriptor(IDBRequest.prototype, 'result')!
    Object.defineProperty(IDBRequest.prototype, 'result', {
      ...result,
      get() {
        const value = result.get!.call(this)
        return value === marker ? folder : value
      },
    })
  })
  await page.goto('create/generate')
  async function addNote(name: string) {
    await page.evaluate(async name => {
      const root = await navigator.storage.getDirectory()
      const folder = await root.getDirectoryHandle('Biology', { create: true })
      const file = await folder.getFileHandle(name + '.txt', { create: true })
      const writer = await file.createWritable()
      await writer.write(name + ' is a cell structure.')
      await writer.close()
    }, name)
  }
  await context.route('**/api/ai/requests', route => {
    const term = route.request().postData()?.includes('Ribosome') ? 'Ribosome' : 'Nucleus'
    const text = '```study_guide_md\n# Biology\n' + term + '\n```\n```flashcards_tsv\n' + term + '\tCell structure\n```'
    return route.fulfill({ contentType: 'text/event-stream',
      body: 'data: ' + JSON.stringify({ type: 'result', text }) + '\n\ndata: {"type":"done","usage":{}}\n\n' })
  })
  await addNote('Nucleus')
  await page.getByRole('button', { name: 'Link Folder' }).click()
  await expect(page.getByText('Nucleus', { exact: true }).first()).toBeVisible()
  await page.reload()
  await addNote('Ribosome')
  const updated = page.waitForResponse(response =>
    response.url().includes('save_cloud_library_item') && Boolean(response.request().postData()?.includes('Ribosome')))
  await page.getByRole('button', { name: 'Sync now' }).click()
  await updated
  await expect(page.getByRole('button', { name: 'Sync now' })).toBeEnabled()
  await expect(page.getByText('Ribosome', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('Nucleus', { exact: true }).first()).toBeVisible()
})

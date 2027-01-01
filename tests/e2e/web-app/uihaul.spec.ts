import { test, expect, type BrowserContext, type Page } from '@playwright/test'
import { installCloudLibraryFixture } from '../fixtures/cloud-library'

async function seed(context: BrowserContext, page: Page, teacher: boolean | 'super' = false, withGuide = false, deckSize = 0, smartReviewEnabled = true) {
  const owner = '00000000-0000-4000-8000-000000000001'
  const user = { id: owner, email: 'fixture@example.invalid', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'google' }, user_metadata: { full_name: 'UI Test' }, created_at: '2026-01-01' }
  await context.addInitScript(user => {
    localStorage.setItem('tracer:/:auth', JSON.stringify({ access_token: 'fixture-token', refresh_token: 'fixture-refresh', token_type: 'bearer', expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, user }))
  }, user)
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' }
  await context.route('**/auth/v1/**', route => route.fulfill({ headers, json: user }))
  await context.route('**/rest/v1/**', route => {
    const url = route.request().url()
    const json = url.includes('user_roles') ? [{ role: teacher === 'super' ? 'super' : teacher ? 'teacher' : 'student' }]
      : teacher && /\/classes\?/.test(url) ? [{ id: 'class-1', name: 'Biology class', join_code: 'FAE3A9B8C7', created_by: owner, created_at: '2026-01-01', class_memberships: [] }]
      : teacher && url.includes('list_tracer_class_progress') ? [{ student_id: 'student-1', display_name: 'Ada', assignment_id: 'assignment-1', assignment_title: 'Cells', attempt_id: 'attempt-1', mode: 'test', score_earned: 9, score_possible: 10, accuracy_percent: 90, attempt_count: 2, best_accuracy_percent: 100, submitted_at: '2026-11-05T12:00:00Z' }]
      : []
    return route.fulfill({ headers, json })
  })
  await context.route('**/api/ai/**', route => route.fulfill({ json: { enabled: true, used: 0, reserved: 0, remaining: 65, limit: 65, resetsAt: '2026-12-01T00:00:00Z' } }))
  await context.route('**/api/web/credentials', route => route.fulfill({ json: {} }))
  const rows = new Map<string, any>()
  rows.set(`${owner}:preferences:app`, { owner_id: owner, kind: 'preferences', id: 'app', revision: 1, deleted: false, payload: { smartReviewEnabled, aiMode: 'builtin', defaultModelId: null, fallbackModelIds: [] } })
  for (let i = 0; i < 8; i++) {
    const id = `00000000-0000-4000-8000-00000000008${i}`
    rows.set(`${owner}:set:${id}`, { owner_id: owner, kind: 'set', id, revision: 1, deleted: false, payload: { id, title: `Biology ${i}`, description: 'Explore cells, genetics and the living world.', ...(i === 2 ? { iconKey: 'biology', iconTone: 'purple' } : {}), terms: [{ id: 't1', front: 'Cell', back: 'The basic unit of life' }, ...(i === 7 ? [{ id: 't2', front: 'Nucleus', back: 'Contains DNA' }] : [])], folderId: null, createdAt: `2026-01-0${i + 1}`, updatedAt: `2026-01-0${i + 1}` } })
  }
  if (deckSize) {
    const deck = rows.get(`${owner}:set:00000000-0000-4000-8000-000000000082`)
    deck.payload.terms = Array.from({ length: deckSize }, (_, i) => ({ id: `t${i}`, front: `Term ${i}`, back: `Answer ${i}` }))
  }
  if (withGuide) {
    const setId = '00000000-0000-4000-8000-000000000080'
    rows.set(`${owner}:guide:${setId}`, {
      owner_id: owner, kind: 'guide', id: setId, revision: 1, deleted: false,
      payload: { id: 'home-guide', setId, markdown: '# Guide notes', createdAt: '2026-01-10T00:00:00Z' },
    })
  }
  await installCloudLibraryFixture(context, owner, rows)
  const errors: string[] = []
  page.on('pageerror', error => {
    // WebKit reports finite ResizeObserver delivery deferrals while Reka
    // overlays animate. Keep the notification visible in test output; the
    // layout and scrolling assertions below verify the actual behavior.
    if (error.message === 'ResizeObserver loop completed with undelivered notifications.') {
      console.warn(error.message)
      return
    }
    errors.push(error.message)
  })
  await page.goto('/first-run')
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
  await expect(page.locator('section[aria-labelledby=recent-heading] h3')).toHaveCount(8)
  return errors
}

test('Scrollist isolates notes by clip and inserts a skippable quiz', async ({ context, page }) => {
  const errors = await seed(context, page)
  await context.route('**/api/scrollist', route => route.fulfill({
    json: ['abcdefghij1', 'abcdefghij2', 'abcdefghij3', 'abcdefghij4'].map(id => ({ id, title: id, channel: 'Science' })),
  }))
  await context.route('https://www.youtube.com/iframe_api', route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.YT = { Player: class {
      constructor(frame, options) {
        this.frame = frame
        frame.addEventListener('blocked', options.events.onAutoplayBlocked)
        queueMicrotask(options.events.onReady)
      }
      unMute() { this.frame.dataset.muted = 'false' }
      mute() { this.frame.dataset.muted = 'true' }
      getPlayerState() { return this.frame.dataset.playing === 'true' ? 1 : 2 }
      playVideo() { this.frame.dataset.playing = 'true' }
      pauseVideo() { this.frame.dataset.playing = 'false' }
      destroy() {}
    } }; window.onYouTubeIframeAPIReady()`,
  }))
  await context.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: 'Player' }))
  await page.getByRole('link', { name: 'Scrollist' }).click()
  await page.getByRole('button', { name: /Photosynthesis/ }).click()
  await page.getByRole('button', { name: 'Start study feed' }).click()
  const scroll = (delta: number) => page.getByLabel('Study feed', { exact: true })
    .evaluate((el, direction) => el.scrollBy(0, direction * el.clientHeight), delta)
  const frame = page.locator('main iframe[data-playing="true"]')
  await expect(frame).toHaveAttribute('data-muted', 'false')
  await expect(frame).toHaveAttribute('src', /controls=0/)
  await page.keyboard.press('Space')
  await expect(frame).toHaveCount(0)
  await page.keyboard.press('Space')
  await expect(frame).toHaveAttribute('title', 'abcdefghij1')
  await frame.dispatchEvent('blocked')
  await expect(frame).toHaveAttribute('data-muted', 'true')
  await page.getByRole('button', { name: 'Unmute' }).click()
  await expect(frame).toHaveAttribute('data-muted', 'false')
  const preloaded = page.locator('iframe[title="abcdefghij2"]')
  await expect(preloaded).toHaveAttribute('data-playing', 'false')
  await expect(page.locator('iframe[title="abcdefghij3"]')).toHaveAttribute('data-playing', 'false')
  await preloaded.evaluate(el => el.setAttribute('data-preloaded', 'true'))
  await page.getByRole('button', { name: 'Take notes' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toHaveCSS('border-radius', '12px')
  const note = page.getByRole('textbox', { name: 'Video notes' })
  await note.fill('Light')
  await note.press('Space')
  await note.pressSequentially('reactions')
  await note.press('ArrowDown')
  await expect(note).toHaveValue('Light reactions')
  await expect(frame).toHaveAttribute('title', 'abcdefghij1')
  await page.getByRole('button', { name: 'Save note' }).click()
  await expect(dialog).toBeHidden()
  await page.keyboard.press('ArrowDown')
  await expect(frame).toHaveAttribute('title', 'abcdefghij2')
  await expect(frame).toHaveAttribute('data-preloaded', 'true')
  await page.getByRole('button', { name: 'Take notes' }).click()
  await expect(page.getByRole('textbox', { name: 'Video notes' })).toHaveValue('')
  await page.getByRole('button', { name: 'Close video notes' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: 'Saved notes' }).click()
  await expect(page.getByText('Light reactions')).toBeVisible()
  await page.getByRole('button', { name: 'Close saved notes' }).click()
  await expect(dialog).toBeHidden()
  await page.keyboard.press('ArrowUp')
  await expect(frame).toHaveAttribute('title', 'abcdefghij1')
  await page.getByRole('button', { name: 'Take notes' }).click()
  await expect(page.getByRole('textbox', { name: 'Video notes' })).toHaveValue('Light reactions')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  for (const id of ['abcdefghij2', 'abcdefghij3']) {
    await scroll(1)
    await expect(frame).toHaveAttribute('title', id)
  }
  const feed = page.getByLabel('Study feed', { exact: true })
  const gutter = (await feed.boundingBox())!
  await page.mouse.move(gutter.x + 8, gutter.y + gutter.height / 2)
  await page.mouse.wheel(0, gutter.height * 1.7)
  const showAnswer = page.getByRole('button', { name: 'Show answer' })
  await expect(showAnswer).toBeVisible()
  await expect.poll(() => feed.evaluate(el => {
    const quiz = el.querySelector('article')?.closest('section')
    return quiz ? Math.abs(quiz.getBoundingClientRect().top - el.getBoundingClientRect().top) : Infinity
  })).toBeLessThan(2)
  const skip = page.getByRole('button', { name: 'Skip', exact: true })
  expect((await showAnswer.boundingBox())?.y).toBe((await skip.boundingBox())?.y)
  await showAnswer.click()
  await expect(page.getByText(/Water. Light energy/)).toBeVisible()
  await feed.evaluate(el => {
    const start = el.scrollTop
    el.addEventListener('scroll', () => {
      const distance = el.scrollTop - start
      if (distance > 1 && distance < el.clientHeight - 2) el.dataset.animated = 'true'
    })
  })
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(feed).toHaveAttribute('data-animated', 'true')
  await expect(page.locator('main iframe[data-playing="true"]')).toHaveAttribute('title', 'abcdefghij4')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('button', { name: 'Edit topics' }).click()
  await page.getByRole('button', { name: 'Remove Photosynthesis' }).click()
  await page.getByRole('textbox', { name: 'Study topic' }).fill('Organic chemistry')
  await page.getByRole('button', { name: 'Start study feed' }).click()
  await expect(page.locator('main iframe[data-playing="true"]')).toHaveAttribute('title', 'abcdefghij1')
  await expect(page.getByRole('button', { name: 'Open in YouTube' })).toBeInViewport()
  await context.route('https://www.youtube.com/watch**', route => route.fulfill({ body: 'Original' }))
  const opened = context.waitForEvent('page')
  await page.getByRole('button', { name: 'Open in YouTube' }).click()
  const original = await opened
  await expect(original).toHaveURL('https://www.youtube.com/watch?v=abcdefghij1')
  await original.close()
  await page.getByLabel('Study feed', { exact: true }).evaluate(el => el.scrollBy(0, el.clientHeight))
  await expect(page.locator('main iframe[data-playing="true"]')).toHaveAttribute('title', 'abcdefghij2')
  await expect(page.getByRole('button', { name: 'Take notes' })).toBeInViewport()
  expect(errors).toEqual([])
})

test('creation drafts, switches, dialogs and library filters work through real controls', async ({ context, page }) => {
  const errors = await seed(context, page)
  await page.locator('main').getByRole('link', { name: 'Biology 2', exact: true }).click()
  await expect(page).toHaveURL(/\/set\/00000000-0000-4000-8000-000000000082$/)
  await expect(page.getByRole('heading', { name: 'Biology 2', exact: true, level: 1 })).toBeVisible()
  await page.getByRole('banner').getByRole('link', { name: 'Home', exact: true }).click()
  await expect(page.locator('main h3').first()).toHaveText('Biology 2')
  const libraryAction = await page.getByRole('link', { name: 'View library' }).evaluate(button => getComputedStyle(button).backgroundColor)
  await page.getByRole('link', { name: 'Basic', exact: true }).first().click()
  await page.mouse.move(700, 80)
  const create = page.getByRole('button', { name: 'Create', exact: true })
  const factCheck = page.getByRole('button', { name: 'Fact Check', exact: true })
  await expect(create).toHaveCSS('font-weight', '525')
  await expect(create).toHaveCSS('background-color', 'rgb(0, 0, 0)')
  await expect(factCheck).toHaveCSS('font-weight', '525')
  await expect(factCheck).toHaveCSS('background-color', libraryAction)
  await page.getByLabel('Title', { exact: true }).fill('My cached biology')
  await page.getByLabel('Term', { exact: true }).first().fill('Cell')
  await page.locator('input[type=file]').first().setInputFiles({ name: 'cell.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="6"/></svg>') })
  await expect(page.getByText('cell.svg', { exact: true })).toBeVisible()
  const modes = page.getByRole('navigation', { name: 'Creation mode' })
  await modes.getByRole('link', { name: 'Generate', exact: true }).click()
  await page.getByLabel('Prompt', { exact: true }).fill('Create a biology set about cells')
  await expect(page.getByRole('button', { name: 'Generate', exact: true })).toBeEnabled()
  await modes.getByRole('link', { name: 'Basic', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('My cached biology')
  await expect(page.getByLabel('Term', { exact: true }).first()).toHaveValue('Cell')
  await expect(page.getByText('cell.svg', { exact: true })).toBeVisible()
  await modes.getByRole('link', { name: 'Synthesize', exact: true }).click()
  await page.locator('#synth-theme').fill('Compare cell structures')
  await modes.getByRole('link', { name: 'Basic', exact: true }).click()
  await modes.getByRole('link', { name: 'Synthesize', exact: true }).click()
  await expect(page.locator('#synth-theme')).toHaveValue('Compare cell structures')
  await modes.getByRole('link', { name: 'Generate', exact: true }).click()
  await expect(page.getByLabel('Prompt', { exact: true })).toHaveValue('Create a biology set about cells')
  await page.setViewportSize({ width: 390, height: 844 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await page.getByRole('link', { name: 'Settings', exact: true }).last().click()
  await page.getByRole('switch', { name: 'Dark mode', exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: 'Configure', exact: true }).click()
  await page.getByRole('combobox', { name: 'AI service' }).click()
  await expect(page.getByRole('option', { name: 'Built-in AI', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Close AI configuration', exact: true }).click()
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe('hidden')
  await page.mouse.move(1000, 600)
  await page.mouse.wheel(0,500)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await page.goto('/create/basic')
  await page.mouse.move(700, 80)
  await expect(create).toHaveCSS('background-color', 'rgb(255, 255, 255)')
  await expect(factCheck).toHaveCSS('background-color', 'rgb(28, 41, 64)')
  await page.getByRole('button', { name: 'Delete all inputs', exact: true }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete all inputs', exact: true }).click()
  await expect(page.getByLabel('Title', { exact: true })).toHaveValue('')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Insights', exact: true }).click()
  await page.mouse.move(380, 80)
  await page.getByRole('combobox').first().click()
  await expect(page.getByRole('option', { name: 'All topics', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Library', exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('Home shows study metrics and Library adapts its card columns without metrics', async ({ context, page }) => {
  await seed(context, page)
  await expect(page).toHaveTitle('Tracer | Home')
  await expect(page.getByRole('region', { name: 'Study summary' })).toContainText('Avg accuracy')
  await expect(page.getByRole('region', { name: 'Study summary' })).toContainText('Progress')

  await context.route('**/rest/v1/rpc/search_published_sets', route => route.fulfill({
    json: [{ id: 'public-grid', title: 'Published card', description: '', publisher_name: 'Teacher', created_at: '2026-01-01' }],
  }))
  const viewports = [[1440, 4], [1024, 4], [900, 3], [620, 2], [390, 1]]
  const homeWidths: number[] = []
  for (const [width] of viewports) {
    await page.setViewportSize({ width, height: 900 })
    homeWidths.push(await page.locator('section[aria-labelledby=recent-heading] .library-card').first().evaluate(el => el.getBoundingClientRect().width))
  }

  for (const path of ['/library', '/public-sets']) {
    await page.goto(path)
    await expect(page.getByRole('region', { name: 'Study summary' })).toHaveCount(0)
    const card = page.locator('main .library-card').first()
    await expect(card).toBeVisible()
    for (const [index, [width, columns]] of viewports.entries()) {
      await page.setViewportSize({ width, height: 900 })
      await expect.poll(() => card.evaluate(element =>
        getComputedStyle(element.closest('.tracer-card-grid')!).gridTemplateColumns.split(' ').length,
      )).toBe(columns)
      if (width >= 768) {
        expect(Math.abs((await card.boundingBox())!.width - homeWidths[index])).toBeLessThanOrEqual(1)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  }
})

test('real set pages and fullscreen flashcards keep their content and keyboard controls', async ({ context, page }) => {
  const errors = await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  await expect(page.getByRole('heading', { name: 'Biology 2', exact: true, level: 1 })).toBeVisible()
  const viewer = page.getByRole('button', { name: 'Show back of card' })
  await expect(viewer).toBeVisible()
  await expect(viewer).not.toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Show front of card' })).toBeVisible()
  await expect(page.locator('.flashcard-content-row')).toHaveCSS('font-weight', '400')
  await page.goto('/set/00000000-0000-4000-8000-000000000082-flashcards')
  const fullscreenCard = page.getByRole('button', { name: 'Show back of card' })
  await expect(fullscreenCard).toContainText('Cell')
  await expect(fullscreenCard).not.toBeFocused()
  await page.reload()
  await expect(fullscreenCard).toBeVisible()
  await expect(fullscreenCard).not.toBeFocused()
  expect(errors).toEqual([])
})

test('individual terms can be edited and saved on their set page', async ({ context, page }) => {
  const errors = await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  const row = page.locator('.term-row').first()
  await row.getByRole('button', { name: 'Edit Cell' }).click()
  await row.getByRole('textbox', { name: 'Term' }).fill('Edited cell')
  await row.getByRole('textbox', { name: 'Definition' }).fill('Updated definition')
  await row.getByRole('button', { name: 'Save term' }).click()
  await expect(row).toContainText('Edited cell')
  await page.reload()
  await expect(page.locator('.term-row').first()).toContainText('Edited cell')
  await expect(page.locator('.term-row').first()).toContainText('Updated definition')
  const widths = await page.locator('.mastery-filters button').evaluateAll(buttons => buttons.map(button => button.getBoundingClientRect().width))
  expect(widths[0]).toBeGreaterThan(widths[1])
  const mastery = page.getByRole('group', { name: 'Filter terms by mastery' })
  const learning = mastery.getByRole('button', { name: /^Learning/ })
  const improving = mastery.getByRole('button', { name: /^Improving/ })
  await expect(learning).toHaveCSS('border-top-left-radius', '12px')
  await expect(improving).toHaveCSS('border-top-left-radius', '3px')
  expect(await learning.evaluate(button => getComputedStyle(button).backgroundColor))
    .not.toEqual(await improving.evaluate(button => getComputedStyle(button).backgroundColor))
  await improving.click()
  await expect(improving).toHaveAttribute('aria-pressed', 'true')
  await improving.click()
  await expect(improving).toHaveAttribute('aria-pressed', 'false')
  expect(errors).toEqual([])
})

test('inline study modes share header spacing and panel radii', async ({ context, page }) => {
  await seed(context, page)
  const setPath = '/set/00000000-0000-4000-8000-000000000082'
  for (const [mode, surface] of [
    ['flashcards', '.flashcard-surface'],
    ['learn', '.tracer-practice-card'],
    ['match', '.match-start'],
    ['chat', '[role=log]'],
  ]) {
    await page.goto(`${setPath}?mode=${mode}`)
    const panel = page.locator(surface)
    const header = page.locator('.study-mode-header')
    const fullscreen = header.getByRole('link', { name: /fullscreen/i })
    await expect(panel).toHaveCSS('border-top-left-radius', '12px')
    await expect(fullscreen).toHaveCSS('border-top-left-radius', '12px')
    const [headerBox, panelBox] = await Promise.all([header.boundingBox(), panel.boundingBox()])
    expect(panelBox!.y - headerBox!.y - headerBox!.height).toBeCloseTo(12, 0)
  }
})

test('inline match restart returns to the start screen', async ({ context, page }) => {
  const errors = await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000082?mode=match')
  const match = page.getByRole('region', { name: 'Match', exact: true })
  const start = match.getByRole('button', { name: 'Start', exact: true })
  await expect(start).toBeVisible()
  const [panel, ready, instructions, button] = await Promise.all([
    match.boundingBox(),
    match.locator('.match-start').boundingBox(),
    match.locator('.match-start-copy p').boundingBox(),
    start.boundingBox(),
  ])
  expect(ready!.height).toBeGreaterThan(panel!.height * 0.8)
  expect(button!.width / instructions!.width).toBeCloseTo(0.88, 2)
  await start.click()
  await expect(match.locator('[data-match-tile="true"]')).not.toHaveCount(0)
  await match.getByRole('button', { name: 'Restart', exact: true }).click()
  await expect(match.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
  await expect(match.locator('[data-match-tile="true"]')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('an incorrect match leaves the other tiles unchanged', async ({ context, page }) => {
  await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000087?mode=match')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const tiles = page.locator('[data-match-tile]')
  await expect(tiles).toHaveCount(4)
  const colors = await tiles.evaluateAll(async nodes => {
    const read = (node: Element) => {
      const style = getComputedStyle(node)
      return [style.backgroundColor, style.color, style.opacity]
    }
    const others = nodes.filter(node => !/Cell|Nucleus/.test(node.textContent!))
    const before = others.map(read)
    const selected = nodes.filter(node => !others.includes(node))
    selected.forEach(node => (node as HTMLElement).click())
    await new Promise(resolve => setTimeout(resolve, 250))
    return { before, after: others.map(read), selected: selected.map(read) }
  })
  expect(colors.after).toEqual(colors.before)
  expect(colors.selected).toHaveLength(2)
  for (const tile of colors.selected) expect(tile[0]).not.toEqual(colors.before[0]![0])
})

for (const [current, previous, tone] of [[80, 70, 'positive'], [65, 60, 'neutral'], [70, 75, 'neutral'], [55, 70, 'negative']] as const) {
  test(`home colors accuracy and progress for ${previous}% to ${current}%`, async ({ context, page }) => {
    await seed(context, page)
    await context.route('**/rest/v1/study_sessions?**', route => route.fulfill({
      json: [current, previous].map((correct, index) => {
        const end = Date.now() - (1 + index * 7) * 86400000
        return {
          id: String(index), set_id: '00000000-0000-4000-8000-000000000082', mode: 'practice',
          started_at: new Date(end - 60000).toISOString(), ended_at: new Date(end).toISOString(),
          duration_seconds: 60, correct_count: correct, attempted_count: 100,
        }
      }),
    }))
    await page.reload()
    await expect(page.locator('.metric-value').nth(2)).toHaveText(current + '%')
    await expect(page.locator('.metric-' + tone)).toHaveCount(2)
  })
}

test('teachers see recent student activity on the homepage', async ({ context, page }) => {
  const errors = await seed(context, page, true)
  await expect(page.getByRole('heading', { name: 'Recent student activity' })).toBeVisible()
  const activity = page.getByRole('region', { name: 'Recent student activity' })
  await expect(activity.getByRole('listitem').first()).toContainText('Ada')
  await expect(activity.getByRole('listitem').first()).toContainText('Cells')
  await expect(activity.getByRole('listitem').first()).toContainText('90%')
  await expect(activity.getByRole('listitem').first()).toHaveCSS('border-top-width', '0px')
  await expect(activity.getByRole('listitem').first().locator('.size-12').first()).toHaveCSS('width', '48px')
  await expect(activity.getByText('90%').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  const dashboard = activity.getByRole('link', { name: 'Dashboard', exact: true })
  await expect(dashboard).toBeVisible()
  await expect(dashboard.locator('svg:visible')).toHaveCount(0)
  expect(errors).toEqual([])
})


test('sidebar follows hover and cards stay consistent across separate library routes', async ({ context, page }) => {
  const errors = await seed(context, page, true)
  const sidebar = page.getByRole('navigation', { name: 'Library navigation' })
  await expect(sidebar).toHaveCSS('width', '70px')
  const mainX = await page.locator('main').first().evaluate(el => el.getBoundingClientRect().x)
  await sidebar.hover()
  expect(await page.locator('main').first().evaluate(el => el.getBoundingClientRect().x)).toBe(mainX)
  await expect.poll(async () => sidebar.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(200)
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
  await page.mouse.move(700, 80)
  await expect(sidebar).toHaveCSS('width', '70px')
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
  await sidebar.hover()
  await sidebar.getByRole('link', { name:'Library', exact:true }).click()
  await expect(page.getByRole('heading', {name:'Library', exact:true})).toBeVisible()
  await expect(page.getByRole('button', {name:'Classes',exact:true})).toHaveCount(0)
  await expect(page.locator('main .library-card')).toHaveCount(8)
  await page.mouse.move(700, 80)
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
  await sidebar.hover()
  await sidebar.getByRole('link',{name:'Classes',exact:true}).click()
  await expect(page.getByRole('heading',{name:'Classes',exact:true})).toBeVisible()
  await expect(page.locator('main .library-card')).toHaveCount(1)
  await page.mouse.move(700, 80)
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
  await page.getByRole('link',{name:'Settings',exact:true}).click()
  await expect(page.getByRole('switch',{name:'Dark mode',exact:true})).toBeVisible()
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
  await page.setViewportSize({width:390,height:844})
  await page.getByRole('banner').getByRole('link',{name:'Home',exact:true}).click()
  await page.mouse.move(380, 80)
  await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible()
  await expect(page.locator('section[aria-labelledby=recent-heading] .library-card')).toHaveCount(8)
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false)
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
  expect(errors).toEqual([])
})

test('sign-in shows the security check status before the centered submit button', async ({ context, page }) => {
  await context.addInitScript(() => { (window as any).turnstile = { render: () => 'fixture', remove: () => {}, reset: () => {} } })
  await page.goto('/first-run')
  const password = page.getByLabel('Password', { exact:true })
  const submit = page.getByRole('button', { name:'Sign in', exact:true })
  const status = page.getByText('Waiting for the security check…', { exact: true })
  await expect(status).toBeVisible()
  await expect(submit).toBeVisible()
  await expect(submit).toBeDisabled()
  const passwordBox = await password.boundingBox()
  const statusBox = await status.boundingBox()
  const submitBox = await submit.boundingBox()
  expect(statusBox!.y).toBeGreaterThan(passwordBox!.y + passwordBox!.height)
  expect(submitBox!.y - statusBox!.y - statusBox!.height).toBeLessThan(40)
  await expect(submit).toHaveCSS('justify-content','center')
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.waitForTimeout(350)
})


test('class code dialog primary button stays readable', async ({ context, page }) => {
  await seed(context, page, true)
  await page.getByRole('link', { name: 'Classes', exact: true }).click()
  await page.getByRole('link', { name: 'Biology class', exact: true }).first().click()
  await page.getByRole('button', { name: 'Add members', exact: true }).click()
  const button = page.getByRole('dialog').getByRole('button', { name: 'Copy', exact: true })
  await expect(button).toBeVisible()
  await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(button).toHaveCSS('background-color', 'rgb(17, 24, 39)')
  await page.locator('html').evaluate(el => el.classList.add('dark'))
  await expect(button).toHaveCSS('color', 'rgb(17, 23, 34)')
  await expect(button).toHaveCSS('background-color', 'rgb(255, 255, 255)')
})

test('class filters, search and actions share field height and padding', async ({context,page}) => {
  const errors = await seed(context,page,true)
  await page.getByRole('link',{name:'Classes',exact:true}).click()
  await page.mouse.move(800,80)
  await page.getByRole('link',{name:'Biology class',exact:true}).click()
  await expect(page).toHaveURL(/\/teacher\?class=class-1/)
  await expect(page.getByRole('heading', { name: 'Biology class', exact: true, level: 1 })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Your Classes', exact: true })).toHaveCount(0)
  const overview = page.getByRole('region', { name: 'Progress', exact: true })
  await expect(page.getByText('Ada', { exact: true }).first()).toBeVisible()
  await expect(overview.locator('.metric-positive')).toContainText('90%')
  const details = overview.getByRole('link', { name: 'Details' })
  await expect(details).toBeVisible()
  await expect(overview.locator('article')).toHaveCount(3)
  const desktopWidth = await overview.evaluate(el => el.clientWidth)
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(overview).toBeVisible()
  expect(await overview.evaluate(el => el.clientWidth)).toBeLessThan(desktopWidth)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.setViewportSize({ width: 1280, height: 900 })
  await details.click()
  await expect(page.getByRole('heading',{name:'Biology class',exact:true,level:1})).toBeVisible()
  const search = page.getByRole('searchbox',{name:'Search students'})
  await expect(search).toBeVisible()
  const fields = [page.getByRole('combobox').nth(0),search,page.getByRole('combobox').nth(1),page.getByRole('button',{name:'Add members',exact:true})]
  const heights = await Promise.all(fields.map(async field => (await field.boundingBox())!.height))
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1)
  for (const field of fields.slice(0,3)) { await expect(field).toHaveCSS('padding-left','14px'); await expect(field).toHaveCSS('padding-top','8px') }
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  expect(errors).toEqual([])
})

test('editor spacing, shared radii, original artwork and AI allowance are consistent', async ({context,page}) => {
  const errors = await seed(context,page)
  await expect(page.getByRole('button',{name:'Chat with Tracer Assistant',exact:true}).locator('svg')).toHaveAttribute('viewBox','0 0 24 24')
  await page.getByRole('link',{name:'Settings',exact:true}).click()
  const allowance = page.getByRole('progressbar',{name:'Monthly allowance'})
  await expect(allowance).toHaveAttribute('aria-valuenow','65')
  await expect(allowance).toHaveAttribute('aria-valuemax','65')
  await page.getByRole('link',{name:'Basic',exact:true}).first().click()
  await page.mouse.move(800,80)
  await expect(page.locator('.basic-card').first()).toBeVisible()
  await expect(page.locator('main').first()).toHaveCSS('opacity', '1')
  const details = page.locator('.basic-metadata')
  const firstCard = page.locator('.basic-card').first()
  const metadata = (await details.boundingBox())!
  const card = (await firstCard.boundingBox())!
  await expect(details).toHaveCSS('padding', '12px')
  await expect(firstCard).toHaveCSS('padding', '12px')
  const titleField = (await page.getByLabel('Title', { exact: true }).boundingBox())!
  const descriptionField = (await page.getByLabel('Description', { exact: true }).boundingBox())!
  expect(descriptionField.x).toBe(titleField.x)
  expect(descriptionField.y).toBeGreaterThanOrEqual(titleField.y + titleField.height)
  expect(card.y - metadata.y - metadata.height).toBeLessThan(72)
  const term = page.getByLabel('Term', { exact: true })
  const definition = page.getByLabel('Definition', { exact: true })
  expect(Math.abs((await term.boundingBox())!.y - (await definition.boundingBox())!.y)).toBeLessThan(1)
  await page.setViewportSize({ width: 390, height: 844 })
  expect((await definition.boundingBox())!.y).toBeGreaterThan((await term.boundingBox())!.y)
  await expect(page.locator('.basic-metadata')).toHaveCSS('border-radius','12px')
  await expect(page.locator('#set-title')).toHaveCSS('border-radius','12px')
  await expect(page.getByRole('button',{name:'Create',exact:true})).toHaveCSS('border-radius','12px')
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  await page.getByRole('navigation',{name:'Creation mode'}).getByRole('link',{name:'Synthesize',exact:true}).click()
  const sources = page.getByRole('list', { name: 'Available source sets' })
  await expect(sources).toBeVisible()
  const selected = page.getByRole('region', { name: 'Selected sets' })
  const create = page.getByRole('button', { name: 'Create', exact: true })
  await expect(create).toBeDisabled()
  await page.locator('#synth-search').fill('Biology 2')
  await expect(sources.getByRole('listitem')).toHaveCount(1)
  const addSource = sources.getByRole('button', { name: 'Add Biology 2' })
  await expect(addSource).toHaveText('')
  await expect(addSource.locator('svg.lucide-plus')).toBeVisible()
  await addSource.click()
  await expect(selected).toContainText('Biology 2')
  await expect(create).toBeEnabled()
  const removeSource = selected.getByRole('button', { name: 'Remove Biology 2' })
  await expect(removeSource).toHaveText('')
  await expect(removeSource.locator('svg')).toBeVisible()
  await removeSource.click()
  await expect(create).toBeDisabled()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await expect(page.getByRole('navigation', { name: 'Creation mode' })).toHaveCSS('border-radius', '12px')
  await expect(page.locator('main').first()).toHaveCSS('opacity','1')
  expect(errors).toEqual([])
})

for (const role of [false,true,'super'] as const) {
  test(`sidebar Dashboard is teacher-only and points to the teacher dashboard (${role})`,async({context,page})=>{
    await seed(context,page,role)
    const sidebar=page.getByRole('complementary',{name:'Study navigation'})
    await sidebar.hover()
    const dashboard=sidebar.getByRole('link',{name:'Dashboard',exact:true})
    if (!role) await expect(dashboard).toHaveCount(0)
    else await expect(dashboard).toHaveAttribute('href','/teacher')
  })
}

test('fullscreen study returns to the prior page with its content', async ({context,page}) => {
  const errors=await seed(context,page)
  await page.locator('main').getByRole('link',{name:'Biology 2',exact:true}).click()
  await expect(page).toHaveURL(/\/set\/00000000-0000-4000-8000-000000000082$/)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('link',{name:'Open Flashcards fullscreen'}).click()
  await expect(page).toHaveURL(/-flashcards$/)
  await page.getByRole('button',{name:'Back',exact:true}).click()
  await expect(page).toHaveURL(/\/set\/00000000-0000-4000-8000-000000000082$/)
  await expect(page.getByRole('heading',{name:'Biology 2',exact:true,level:1})).toBeVisible()
  expect(errors).toEqual([])
})

test('home lays out recent and suggested sets in matching responsive grids', async ({ context, page }) => {
  await seed(context, page, false, true)
  await context.route('**/rest/v1/rpc/search_published_sets', route => route.fulfill({
    json: Array.from({ length: 6 }, (_, i) => ({ id: `public-${i}`, title: `Public ${i}`, description: 'A set', publisher_name: 'Teacher', created_at: '2026-01-01', icon_key: 'science', icon_tone: 'blue' })),
  }))
  await page.reload()
  const recent = page.locator('section[aria-labelledby=recent-heading] .library-card')
  const suggested = page.locator('section[aria-labelledby=suggested-heading] .library-card')
  await expect(suggested).toHaveCount(4)
  await expect(suggested.first().getByRole('link', { name: 'Public 0' })).toHaveAttribute('href', '/public-sets/public-0')
  const recentSet = recent.filter({ hasText: 'Biology 2' })
  const guide = recent.filter({ has: page.getByRole('img', { name: 'Study guide' }) })
  await expect(guide).toHaveCount(1)
  await expect(guide.getByRole('link', { name: 'Biology 0' })).toHaveAttribute('href', /\/study-guide\//)
  await expect(guide.getByRole('link', { name: 'Flashcards' })).toHaveCount(0)
  await page.mouse.move(0, 0)
  for (const card of [recentSet, suggested.first()]) {
    const shortcuts = card.locator('[data-card-actions]')
    await page.mouse.move(0, 0)
    await expect(shortcuts).toHaveCSS('opacity', '0')
    await card.hover()
    await expect(shortcuts).toHaveCSS('opacity', '1')
    for (const mode of ['Flashcards', 'Practice', 'Chat']) {
      await expect(card.getByRole('link', { name: mode }).locator('svg')).toBeVisible()
    }
  }
  for (const width of [390, 700, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(recent.first()).toBeVisible()
    for (const cards of [recent, suggested]) {
      expect(await cards.first().evaluate(card => {
        const grid = card.parentElement!
        return grid.scrollWidth > grid.clientWidth
      })).toBe(width < 768)
    }
    expect(Math.abs((await recent.first().boundingBox())!.width - (await suggested.first().boundingBox())!.width)).toBeLessThanOrEqual(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('responsive set page connects bookmarks, filters, and sharing to the loaded set', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 900, height: 900 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  await expect(page.getByRole('navigation', { name: 'Mobile navigation' })).toBeVisible()
  const modes = page.getByRole('navigation', { name: 'Study modes' })
  await expect(modes).toHaveCSS('position', 'static')
  const flashcards = page.getByRole('region', { name: 'Flashcards' })
  await flashcards.getByRole('button', { name: 'Bookmark term' }).click()
  const terms = page.getByRole('region', { name: /Terms/ })
  await expect(terms.getByRole('button', { name: 'Remove bookmark' })).toHaveAttribute('aria-pressed', 'true')
  await terms.getByRole('button', { name: 'Filter terms' }).click()
  await terms.getByRole('menuitemradio', { name: 'Starred', exact: true }).click()
  await expect(terms.getByText('Cell', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(modes).toHaveCSS('position', 'fixed')
  await page.getByRole('button', { name: 'Share', exact: true }).click()
  await expect(page.getByRole('dialog', { name: 'Share' })).toBeVisible()
})

test('flashcard settings use compact icon controls in inline and fullscreen views', async ({ context, page }) => {
  await seed(context, page)
  await page.locator('main').getByRole('link', { name: 'Biology 2', exact: true }).click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
  let menu = page.locator('.flashcard-settings-menu:visible')
  await expect(menu.locator('.settings-icon')).toHaveCount(3)
  await expect(menu.locator('.settings-icon svg').first()).toHaveAttribute('width', '16')
  await menu.getByRole('menuitemcheckbox', { name: 'Shuffle' }).click()
  await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
  await expect(menu.getByRole('menuitemcheckbox', { name: 'Shuffle' })).toHaveAttribute('aria-checked', 'true')
  await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
  await page.getByRole('link', { name: 'Open Flashcards fullscreen' }).click()
  await expect(page).toHaveURL(/-flashcards$/)
  await expect(page.locator('.tracer-fullscreen-study .card-face')).toBeVisible()
  await page.getByRole('button', { name: 'Flashcard settings', exact: true }).click()
  menu = page.locator('.flashcard-settings-menu:visible')
  await expect(menu.locator('.settings-icon')).toHaveCount(3)
  await expect(menu.locator('.settings-icon svg').first()).toHaveAttribute('width', '16')
})

test('public catalog places popular topic rows before the remaining sets', async ({ context, page }) => {
  await seed(context, page)
  const longTitle = 'Middle School English: Figurative Language and Literary Devices with Examples and Practice Questions'
  const longDescription = 'Explore the concepts in this set through examples, definitions, and practice questions. '.repeat(5)
  const item = (id: string) => ({ id, title: id === 'featured' ? longTitle : `Public ${id}`, description: id === 'featured' ? longDescription : 'A set', publisher_name: 'Teacher', created_at: '2026-01-01', tags: ['science'] })
  await context.route('**/rest/v1/rpc/popular_published_sets', route => route.fulfill({ json: [{ ...item('featured'), topic: 'science' }] }))
  await context.route('**/rest/v1/rpc/search_published_sets', route => route.fulfill({ json: [item('featured'), item('other')] }))
  await page.goto('/public-sets')
  await expect(page.getByRole('heading', { name: 'Science', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'More sets', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: longTitle })).toHaveCount(1)
  await expect(page.getByRole('link', { name: /Public other/ })).toHaveCount(1)
  const featured = page.locator('article.library-card').filter({ hasText: longTitle })
  await expect(featured.locator('[data-card-actions] svg')).toHaveCount(3)
  await expect(page.locator('#catalog-search')).toHaveCSS('background-color', await page.locator('input.searchbar').first().evaluate(el => getComputedStyle(el).backgroundColor))
  await expect(featured.getByRole('link', { name: 'Flashcards' })).toHaveAttribute('href', '/set/featured-flashcards?published=1')
  const shortCard = page.locator('article.library-card').filter({ hasText: 'Public other' })
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    await expect(featured.locator('p')).toHaveCSS('-webkit-line-clamp', '2')
    const description = await featured.locator('p').evaluate(el => ({
      fullWidth: el.clientWidth === el.parentElement!.clientWidth,
      visibleLines: el.clientHeight / parseFloat(getComputedStyle(el).lineHeight),
      hasOverflow: el.scrollHeight > el.clientHeight,
    }))
    expect(description).toEqual({ fullWidth: true, visibleLines: 2, hasOverflow: true })
    const title = featured.getByRole('link', { name: longTitle })
    await expect(title.locator('span')).toHaveCSS('-webkit-line-clamp', '2')
    expect((await featured.boundingBox())!.height).toBe((await shortCard.boundingBox())!.height)
    await expect(title).toHaveAttribute('href', '/public-sets/featured')
  }
  await page.getByRole('button', { name: 'Filter by subject' }).click()
  const science = page.getByRole('button', { name: 'Science', exact: true })
  await science.click()
  await expect(science).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(science).toHaveAttribute('aria-pressed', 'false')
})

test('the set mode rail opens Practice and its compact settings menu', async ({ context, page }) => {
  const errors = await seed(context, page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  await expect(page.locator('.card-face')).toBeVisible()
  const modes = page.getByRole('navigation', { name: 'Study modes' })
  const flashcardsMode = modes.getByRole('link', { name: 'Flashcards' })
  await expect(flashcardsMode.locator('svg.lucide-playing-cards-fan')).toBeVisible()
  await expect(flashcardsMode.locator('.mode-icon')).toHaveCSS('background-color', 'rgb(255, 245, 196)')
  const flashcardsSelection = await flashcardsMode.evaluate(link => getComputedStyle(link).backgroundColor)
  await page.setViewportSize({ width: 375, height: 740 })
  await expect(page.locator('.study-dock .tracer-chat-control')).toBeVisible()
  await expect(flashcardsMode).not.toHaveCSS('background-color', flashcardsSelection)
  await expect(flashcardsMode.locator('svg')).toHaveCSS('width', '24px')
  await expect(modes.getByRole('link', { name: 'Practice' })).toHaveCSS('background-color', 'rgb(255, 232, 215)')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(page.locator('[data-page-chat-root] .tracer-chat-control')).toBeVisible()
  expect(errors).toEqual([])
  await modes.getByRole('link', { name: 'Practice' }).click()
  const practiceMode = modes.getByRole('link', { name: 'Practice' })
  await expect(practiceMode).toHaveAttribute('aria-current', 'page')
  await expect(practiceMode.locator('.mode-icon')).toHaveCSS('background-color', 'rgb(255, 232, 215)')
  await expect(practiceMode).not.toHaveCSS('background-color', 'rgb(255, 232, 215)')
  await expect(modes.getByRole('link', { name: 'Match' }).locator('.mode-icon')).toHaveCSS('background-color', 'rgb(252, 229, 224)')
  await expect(practiceMode).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(practiceMode).not.toHaveCSS('background-color', flashcardsSelection)
  const question = page.locator('.study-panel--practice .tracer-practice-card')
  await expect(question).toBeVisible()
  await page.getByRole('button', { name: 'Practice settings', exact: true }).click()
  const menu = page.getByRole('dialog', { name: 'Practice and test settings' })
  await expect(menu).toBeVisible()
  expect((await menu.boundingBox())!.width).toBeLessThan(320)
  await expect(menu.getByText('Practice settings', { exact: true })).toHaveCount(0)
  await page.locator('html').evaluate(el => el.classList.add('dark'))
  const restart = menu.getByRole('button', { name: 'Restart practice' })
  await restart.hover()
  await expect(restart).toHaveCSS('background-color', 'rgb(233, 238, 245)')
  await expect(restart).toHaveCSS('color', 'rgb(17, 23, 34)')
  await menu.getByRole('button', { name: 'Written', exact: true }).click()
  await expect(menu.getByRole('button', { name: 'Written', exact: true })).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await page.goto('/set/00000000-0000-4000-8000-000000000082-learn')
  await expect(page.locator('.tracer-practice-card')).toBeVisible()
  const height = (await page.locator('.tracer-practice-card').boundingBox())!.height
  expect(height).toBeGreaterThan(550)
  expect(height).toBeLessThan(650)
})

test('fullscreen written answers sit at the bottom with a soft disabled check button', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082-learn')
  await page.getByRole('button', { name: 'Practice settings', exact: true }).click()
  const menu = page.getByRole('dialog', { name: 'Practice and test settings' })
  await menu.getByRole('button', { name: 'Multiple choice', exact: true }).click()
  await menu.getByRole('button', { name: 'True / false', exact: true }).click()
  await menu.getByRole('button', { name: 'Restart practice', exact: true }).click()
  const card = page.locator('.tracer-practice-card')
  const answer = page.getByPlaceholder('Type your answer…')
  const check = page.getByRole('button', { name: 'Check', exact: true })
  await expect(check).toBeDisabled()
  const [cardBox, answerBox, checkBox] = await Promise.all([card.boundingBox(), answer.boundingBox(), check.boundingBox()])
  expect(cardBox && answerBox && checkBox).toBeTruthy()
  expect(checkBox!.x - (answerBox!.x + answerBox!.width)).toBeGreaterThanOrEqual(15)
  expect(cardBox!.y + cardBox!.height - (checkBox!.y + checkBox!.height)).toBeLessThanOrEqual(36)
  const colors = await check.evaluate(el => ({ color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor }))
  expect(colors.color).toBe('rgb(74, 89, 110)')
  expect(colors.background).toBe('rgb(231, 235, 240)')
})

test('home study shortcut has set page in back and forward history', async ({ context, page }) => {
  await seed(context, page)
  const card = page.locator('main .library-card').filter({ hasText: 'Biology 2' })
  await card.hover()
  await card.getByRole('link', { name: 'Flashcards' }).click()
  await expect(page).toHaveURL(/-flashcards$/)
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await expect(page).toHaveURL(/\/set\/00000000-0000-4000-8000-000000000082$/)
  await page.keyboard.press('Meta+]')
  await expect(page).toHaveURL(/-flashcards$/)
  await page.keyboard.press('Meta+[')
  await expect(page).toHaveURL(/\/set\/00000000-0000-4000-8000-000000000082$/)
  await expect(page.getByRole('heading', { name: 'Biology 2', exact: true, level: 1 })).toBeVisible()
  await page.keyboard.press('Meta+[')
  await expect(page).toHaveURL(/\/$/)
})

test('completed flashcards share the result overview inline and fullscreen', async ({ context, page }) => {
  await seed(context, page, false, false, 0, false)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  const surface = page.locator('.flashcard-surface')
  const normalFill = await surface.evaluate(card => getComputedStyle(card).backgroundColor)
  await page.locator('.inline-flashcards').getByRole('button', { name: 'Got it', exact: true }).click()
  await expect(surface).toHaveClass(/flashcard-feedback-correct/)
  const feedback = await surface.evaluate(card => ({
    fill: getComputedStyle(card).backgroundColor,
    outline: getComputedStyle(card, '::after').borderTopColor,
  }))
  expect(feedback).toEqual({ fill: normalFill, outline: 'rgb(34, 197, 94)' })
  await expect(page.locator('.inline-flashcards').getByRole('heading', { name: 'Good job!' })).toBeVisible()
  await expect(page.locator('.inline-flashcards').getByRole('img', { name: /1 correct/ })).toBeVisible()
  const results = page.locator('.inline-flashcards .tracer-result-surface')
  await expect(results.locator('.result-main')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(results.locator('nav .tracer-button-secondary')).toHaveCount(3)
  await page.goto('/set/00000000-0000-4000-8000-000000000081-flashcards')
  await page.getByRole('button', { name: 'Got it', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Good job!' })).toBeVisible()
  await expect(page.getByRole('img', { name: /1 correct/ })).toBeVisible()
})

test('a missing private study guide can be generated and reopened', async ({ context, page }) => {
  await seed(context, page)
  await context.route('**/api/ai/requests', route => route.fulfill({ contentType: 'text/event-stream', body: 'data: {"type":"result","text":"# Cell guide\\n\\nA cell is the basic unit of life."}\n\ndata: {"type":"done","usage":{}}\n\n' }))
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  await page.getByRole('link', { name: 'Study guide', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'No study guide yet' })).toBeVisible()
  await page.getByRole('button', { name: 'Generate one' }).click()
  await expect(page.getByRole('heading', { name: 'Cell guide' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Cell guide' })).toBeVisible()
})

test('first-run uses a roomy form and unobtrusive secondary controls', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/first-run')
  await expect(page.getByLabel('Email or handle')).toBeVisible()
  const form = page.locator('main > .auth-content')
  expect((await form.boundingBox())!.width).toBeGreaterThan(400)
  await expect(page.getByRole('button', { name: 'Show password' })).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect(page.getByRole('button', { name: /Need an account/ })).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
})

test('practice and match use the shared result overview', async ({ context, page }) => {
  await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000083-learn')
  await page.getByRole('button', { name: 'Practice settings', exact: true }).click()
  const settings = page.getByRole('dialog', { name: 'Practice and test settings' })
  await settings.getByRole('button', { name: 'Multiple choice', exact: true }).click()
  await settings.getByRole('button', { name: 'Written', exact: true }).click()
  await settings.getByRole('button', { name: 'Restart practice', exact: true }).click()
  const practice = page.getByRole('region', { name: 'Practice', exact: true })
  await expect(practice.locator('.tracer-practice-card .markdown-renderer--flashcard')).toHaveCSS('font-weight', '650')
  const trueAnswer = practice.getByRole('button', { name: 'True', exact: true })
  const idleFill = await trueAnswer.evaluate(button => getComputedStyle(button).backgroundColor)
  await trueAnswer.hover()
  await expect(trueAnswer).not.toHaveCSS('background-color', idleFill)
  await trueAnswer.click()
  await expect(page.locator('.result-overview')).toBeVisible()
  await expect(page.locator('.result-overview').getByRole('img')).toHaveAttribute('aria-label', /^(1 correct, 0 incorrect|0 correct, 1 incorrect), 0 not tested$/)
  await page.goto('/library')
  await page.goto('/set/00000000-0000-4000-8000-000000000083-learn')
  await expect(page.locator('.result-overview')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'True', exact: true })).toBeVisible()
  await page.goto('/set/00000000-0000-4000-8000-000000000084-match')
  const ready = page.locator('.match-start')
  await expect(ready).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  await expect.poll(() => ready.evaluate(screen => screen.getBoundingClientRect().height / innerHeight)).toBeGreaterThan(0.65)
  await expect(ready.getByRole('heading', { name: 'Ready, set, match' })).toBeVisible()
  await expect(page.getByText('Ready', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const tiles = page.locator('[data-match-tile="true"]')
  await expect(tiles).toHaveCount(2)
  await tiles.nth(0).click(); await tiles.nth(1).click()
  await expect(page.locator('.result-overview')).toBeVisible()
  await expect(page.locator('.result-overview').getByRole('img')).toHaveAttribute('aria-label', '1 correct, 0 incorrect, 0 not tested')
  await page.goto('/library')
  await page.goto('/set/00000000-0000-4000-8000-000000000084-match')
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible()
})

test('submitted tests use the shared result overview', async ({ context, page }) => {
  await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000085-test?types=true_false&count=1&seed=1')
  await page.getByRole('button', { name: 'True', exact: true }).click()
  await page.getByRole('button', { name: 'Submit test', exact: true }).click()
  await expect(page.locator('.result-overview')).toBeVisible()
  await expect(page.locator('.result-overview').getByRole('img')).toHaveAttribute('aria-label', /^(1 correct, 0 incorrect|0 correct, 1 incorrect), 0 not tested$/)
  await expect(page.getByRole('button', { name: 'Restart test' })).toBeVisible()
  await page.goto('/library')
  await page.goto('/set/00000000-0000-4000-8000-000000000085-test?types=true_false&count=1&seed=1')
  await expect(page.locator('.result-overview')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'True', exact: true })).toBeVisible()
})

test('Update saves the linked personal and public sets from either editor', async ({ context, page }) => {
  await seed(context, page)
  const sourceId = '00000000-0000-4000-8000-000000000082'
  const publicId = '00000000-0000-4000-8000-000000000099'
  let published = {
    id: publicId, source_set_id: sourceId, title: 'Biology 2', description: 'Explore cells',
    publisher_name: 'Owner', publisher_username: 'owner', publisher_is_dev: false,
    tags: ['science'], allow_copying: true, card_count: 1,
    terms: [{ id: 't1', front: 'Cell', back: 'The basic unit of life' }],
    created_at: '2026-01-01', updated_at: '2026-01-01', icon_key: 'default', icon_tone: 'original',
  }
  await context.route('**/rest/v1/published_sets?**', route => {
    const request = route.request()
    const query = new URL(request.url()).searchParams
    if (request.method() === 'PATCH') {
      published = { ...published, ...request.postDataJSON() }
      return route.fulfill({ json: { id: publicId } })
    }
    if (query.has('source_set_id')) return route.fulfill({ json: [published] })
    return route.fulfill({ json: query.get('select') === 'id' ? [published] : published })
  })
  await page.goto(`/set/${sourceId}/edit`)
  await page.getByLabel('Title', { exact: true }).fill('Updated personal set')
  await expect(page.getByRole('group', { name: 'Set icon', exact: true })).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Icon color', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Update', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/set/${sourceId}$`))
  await expect(page.getByRole('heading', { name: 'Updated personal set' })).toBeVisible()
  expect(published).toMatchObject({ title: 'Updated personal set', icon_key: 'biology', icon_tone: 'purple', tags: ['science'] })

  await page.goto('/library')
  const card = page.locator('article.library-card').filter({ hasText: 'Updated personal set' })
  await expect(card.locator('[data-card-actions] svg')).toHaveCount(3)
  await card.hover()
  await expect(card.locator('[data-card-actions]')).toHaveCSS('opacity', '1')

  await page.goto(`/set/${publicId}/edit?published=1`)
  await page.getByLabel('Title', { exact: true }).fill('Updated public set')
  await page.getByRole('button', { name: 'Update', exact: true }).click()
  await expect(page).toHaveURL(new RegExp(`/public-sets/${publicId}$`))
  await expect(page.getByRole('heading', { name: 'Updated public set' })).toBeVisible()
  await page.goto(`/set/${sourceId}`)
  await expect(page.getByRole('heading', { name: 'Updated public set' })).toBeVisible()
})

test('published set edit offers an owner-confirmed unpublish action', async ({ context, page }) => {
  await seed(context, page)
  const id = '00000000-0000-4000-8000-000000000099'
  let removed = false
  await context.route('**/rest/v1/published_sets?**', route => {
    if (route.request().method() === 'DELETE') { removed = true; return route.fulfill({ json: { id } }) }
    return route.fulfill({ json: { id, title: 'Published fixture', description: null, publisher_name: 'Owner', publisher_username: 'owner', publisher_is_dev: false, tags: [], allow_copying: true, card_count: 1, terms: [{ id: 'term', front: 'Term', back: 'Definition' }], created_at: '2026-01-01', updated_at: '2026-01-01', icon_key: null, icon_tone: null } })
  })
  await page.goto(`/set/${id}/edit?published=1`)
  await page.getByRole('button', { name: 'Unpublish', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Unpublish set?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Unpublish', exact: true }).click()
  await expect.poll(() => removed).toBe(true)
  await expect(page).toHaveURL(/\/public-sets$/)
})

test('written Practice uses Enter to check and then advance, with a current-question counter', async ({ context, page }) => {
  await seed(context, page)
  await page.goto('/set/demo-learn')
  await page.getByRole('button', { name: 'Practice settings', exact: true }).click()
  const menu = page.getByRole('dialog', { name: 'Practice and test settings' })
  await menu.getByRole('button', { name: 'Multiple choice', exact: true }).click()
  await menu.getByRole('button', { name: 'True / false', exact: true }).click()
  await menu.getByRole('button', { name: 'Restart practice', exact: true }).click()
  const answer = page.locator('#fullscreen-written-answer')
  await expect(answer).toBeVisible()
  await expect(page.locator('main').getByText('1/2', { exact: true })).toBeVisible()
  await answer.fill('an answer')
  await answer.press('Enter')
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.locator('main').getByText('2/2', { exact: true })).toBeVisible()
  await expect(answer).toBeEnabled()
})

test('flashcard navigation slides out and back in on both study surfaces', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const path of ['/set/demo', '/set/demo-flashcards']) {
    await page.evaluate(() => localStorage.removeItem('tracer:flashcard-progress:demo'))
    await page.goto(path)
    const next = page.locator('.flashcard-next:visible').first()
    await expect(next).toBeEnabled()
    const frames = await next.evaluate(async button => {
      button.click()
      const start = performance.now()
      const samples: { x: number; opacity: number }[] = []
      await new Promise<void>(resolve => {
        const sample = () => {
          const card = Array.from(document.querySelectorAll<HTMLElement>('.animate-card-swipe-left')).find(el => el.getBoundingClientRect().width > 0)
          if (card) {
            const style = getComputedStyle(card)
            samples.push({ x: new DOMMatrixReadOnly(style.transform).m41, opacity: Number(style.opacity) })
          }
          if (performance.now() - start < 320) requestAnimationFrame(sample)
          else resolve()
        }
        requestAnimationFrame(sample)
      })
      return samples
    })
    expect(frames.some(frame => frame.x < -5)).toBe(true)
    expect(frames.some(frame => frame.x > 5)).toBe(true)
    expect(Math.min(...frames.map(frame => frame.opacity))).toBeLessThan(0.2)
  }
})

test('mobile navigation sheet and dedicated search fit the viewport', async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const errors = await seed(context, page)
  const menu = page.getByRole('button', { name: 'Open navigation' })
  await expect(menu).toBeVisible()
  await menu.click()
  await expect(page.getByRole('complementary', { name: 'Study navigation' }).getByRole('link', { name: 'Synthesize' })).toBeVisible()
  await page.getByRole('complementary', { name: 'Study navigation' }).getByRole('link', { name: 'Synthesize' }).click()
  await expect(page).toHaveURL(/\/create\/synthesize/)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('banner').getByRole('searchbox', { name: 'Search' }).click()
  await expect(page).toHaveURL(/\/search$/)
  await page.getByRole('banner').getByRole('searchbox', { name: 'Search' }).fill('Biology')
  await expect(page.getByRole('region', { name: /search results/i }).getByText('Biology 0')).toBeVisible()
  await expect(page.getByText('Explore cells, genetics and the living world.')).toHaveCount(0)
  await page.getByRole('button', { name: 'Close search' }).click()
  await expect(page).toHaveURL(/\/create\/synthesize$/)
  expect(errors).toEqual([])
})

test('page navigation animates and respects reduced motion', async ({ context, page }) => {
  await seed(context, page)
  await page.evaluate(() => {
    const seen: string[] = []
    ;(window as any).__pageTransitions = seen
    new MutationObserver(records => {
      for (const record of records) {
        if (record.target instanceof Element && /page-(enter|leave)-active/.test(record.target.className)) seen.push(record.target.className)
      }
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] })
  })
  await page.getByRole('link', { name: 'Library', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Library' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => (window as any).__pageTransitions.some((value: string) => value.includes('page-enter-active')))).toBe(true)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const duration = await page.evaluate(() => {
    const element = document.createElement('div')
    element.className = 'page-enter-active page-enter-from'
    document.body.append(element)
    const result = { duration: getComputedStyle(element).transitionDuration, opacity: getComputedStyle(element).opacity }
    element.remove()
    return result
  })
  expect(duration.duration).toBe('0s')
  expect(duration.opacity).toBe('1')
})

test('signup checkboxes and mobile study cards render correctly', async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/first-run')
  await page.getByRole('button', { name: 'Need an account? Sign up' }).click()
  const checkbox = page.getByRole('checkbox').first()
  await expect(checkbox).not.toBeChecked()
  await checkbox.click()
  await expect(checkbox).toBeChecked()
  const check = checkbox.locator('[data-slot="indicator"]')
  await expect(check).toBeVisible()
  expect(await check.evaluate(el => getComputedStyle(el, '::after').content)).not.toBe('none')
  await seed(context, page)
  await page.goto('/set/00000000-0000-4000-8000-000000000080')
  await expect(page.locator('.mobile-bottom-nav.study-dock .study-modes')).toBeVisible()
  await expect(page.locator('.set-layout header p').first()).toHaveCSS('-webkit-line-clamp', '1')
  const card = page.locator('.card-face:visible')
  await expect(card).toBeVisible()
  const geometry = await card.evaluate(el => ({ card: el.getBoundingClientRect().height, container: el.parentElement!.getBoundingClientRect().height }))
  expect(Math.abs(geometry.card - geometry.container)).toBeLessThanOrEqual(1)
  await page.goto('/create/generate')
  for (const id of ['gen-title', 'gen-instructions']) {
    await expect(page.locator('label[for="' + id + '"]')).toHaveCSS('font-weight', '650')
  }
  const supportsFolders = await page.evaluate(() => 'showDirectoryPicker' in window)
  await expect(page.getByRole('button', { name: 'Link Folder' })).toHaveCount(supportsFolders ? 1 : 0)
})

test('AI pressure does not claim users must wait and request link has dark hover contrast', async ({ context, page }) => {
  await seed(context, page)
  await page.route('**/api/ai/usage', route => route.fulfill({ json: { limit: 65, used: 1, reserved: 2, remaining: 62, resetsAt: '2026-12-01T00:00:00Z', available: true, throttled: true, retryAfter: 60 } }))
  await page.goto('/settings')
  await expect(page.getByRole('region', { name: 'AI', exact: true })).toContainText('64 of 65')
  await expect(page.getByRole('progressbar', { name: 'Monthly allowance' })).toHaveAttribute('aria-valuenow', '64')
  await expect(page.getByText('Busy · please wait a minute between actions.')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Configure', exact: true })).toBeVisible()
  await page.getByRole('switch', { name: 'Dark mode', exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  const sidebar = page.getByRole('complementary', { name: 'Study navigation' })
  await sidebar.hover()
  const request = sidebar.getByRole('link', { name: 'Request a set' })
  await request.hover()
  await expect(request.locator('span').first()).toHaveCSS('background-color', 'rgb(41, 69, 34)')
  await expect(request.locator('span').first()).toHaveCSS('color', 'rgb(200, 236, 184)')
})

test('assigned materials fit a phone and use compact dates', async ({ context, page }) => {
  await seed(context, page, true)
  await context.route('**/rest/v1/assignments?*', route => route.fulfill({
    json: Array.from({ length: 7 }, (_, index) => ({
      id: `assignment-${index + 1}`,
      title: 'Study guide · A very long biology assignment title for a narrow phone screen',
      status: 'published',
      set_version_id: `version-${index + 1}`,
      settings: { content_kind: 'study-guide', card_count: 58 },
      created_at: '2026-09-15T21:51:00Z',
      set_version: { set_id: 'set-1', set: { title: 'Biology', description: null, local_source_id: null } },
    })),
  }))
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/teacher')
  const section = page.getByRole('region', { name: 'Assigned materials' })
  await expect(section).toBeVisible()
  await expect(section).toContainText('Study guide ·')
  await expect(section).not.toContainText('58 cards')
  await expect(section).not.toContainText('9:51')
  await expect(page.getByRole('group', { name: 'Your Classes' })).toHaveCount(0)
  await expect(section.getByRole('listitem')).toHaveCount(7)
  const dividers = await section.getByRole('listitem').evaluateAll(rows =>
    rows.map(row => getComputedStyle(row, '::before').height))
  expect(dividers.slice(1)).toEqual(Array(6).fill('1px'))
  expect(dividers[0]).not.toBe('1px')
  await expect(section).toHaveCSS('overflow', 'visible')
  expect(await section.getByRole('list').evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true)
  await expect(page.getByRole('region', { name: 'Progress', exact: true }).locator('article').first()).toHaveCSS('border-inline-start-width', '0px')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('teacher class switcher scrolls and its chevron only indicates overflow', async ({ context, page }) => {
  await seed(context, page, true)
  const owner = '00000000-0000-4000-8000-000000000001'
  await context.route(/\/rest\/v1\/classes\?/, route => route.fulfill({
    json: Array.from({ length: 6 }, (_, index) => ({
      id: `class-${index + 1}`,
      name: `Biology period ${index + 1}`,
      created_by: owner,
      created_at: '2026-01-01',
      class_memberships: [],
    })),
  }))
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/teacher')
  const switcher = page.getByRole('group', { name: 'Your Classes' })
  const scroller = switcher.locator('..')
  const chevron = scroller.locator('..').locator(':scope > [aria-hidden="true"]')
  await expect(chevron).toBeVisible()
  await expect(chevron).toHaveCSS('pointer-events', 'none')
  await scroller.evaluate(element => { element.scrollLeft = element.scrollWidth })
  await expect(chevron).toHaveCount(0)
  const lastClass = switcher.getByRole('button', { name: 'Biology period 6', exact: true })
  await lastClass.click()
  await expect(lastClass).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'Biology period 6', level: 1 })).toBeVisible()

  await page.setViewportSize({ width: 1440, height: 900 })
  const materials = await page.getByRole('region', { name: 'Assigned materials' }).boundingBox()
  const activity = await page.getByRole('region', { name: 'Recent activity' }).boundingBox()
  expect(materials!.x + materials!.width).toBeLessThan(activity!.x)
})

test('Insights keeps the filters and both charts usable on a phone', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 320, height: 844 })
  await page.goto('/insights')
  const filters = page.getByRole('group', { name: 'Insight filters' })
  await expect(filters.getByRole('combobox', { name: 'Topic' })).toBeVisible()
  await filters.getByRole('combobox', { name: 'Set' }).click()
  await page.getByRole('option', { name: 'Biology 0', exact: true }).click()
  await expect(filters.getByRole('combobox', { name: 'Set' })).toContainText('Biology 0')
  const recent = page.getByRole('region', { name: 'Recent studying' })
  await expect(recent.getByText("You haven't studied this set.")).toBeVisible()
  await expect(recent.getByRole('link', { name: 'Study now' })).toHaveAttribute('href', '/set/00000000-0000-4000-8000-000000000080')
  const time = page.getByRole('region', { name: 'Study time', exact: true })
  await expect(time.getByRole('img')).toBeVisible()
  await expect(time).not.toContainText('undefined')
  await expect(page.getByRole('region', { name: 'Study overview' }).locator('article').first()).toHaveCSS('border-inline-start-width', '0px')
  await expect(page.getByRole('region', { name: 'Accuracy', exact: true }).getByRole('img')).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('Basic and Edit descriptions and definitions grow and shrink', async ({ context, page }) => {
  await seed(context, page)
  for (const path of ['/create/basic', '/set/00000000-0000-4000-8000-000000000080/edit']) {
    await page.goto(path)
    const fields = [page.getByLabel('Description', { exact: true }), page.getByLabel('Definition', { exact: true }).first()]
    for (const field of fields) {
      await field.fill('Short')
      const height = () => field.evaluate(el => el.clientHeight)
      const short = await height()
      await field.fill(Array.from({ length: 7 }, () => 'More content').join('\n'))
      await expect.poll(height).toBeGreaterThan(short)
      expect(await field.evaluate(el => el.scrollHeight <= el.clientHeight + 1)).toBe(true)
      await field.fill('Short again')
      await expect.poll(height).toBeLessThanOrEqual(short + 1)
    }
    await expect(page.getByRole('button', { name: 'Add image to term for card 1' }).locator('svg')).toBeVisible()
  }
})

test('Edit Fact Check keeps the icon button square while waiting for results', async ({ context, page }) => {
  await seed(context, page)
  let finishResponse!: () => void
  const waiting = new Promise<void>(resolve => { finishResponse = resolve })
  await page.route('**/api/ai/requests', async route => {
    await waiting
    await route.fulfill({
      contentType: 'text/event-stream',
      body: 'data: {"type":"result","text":"No factual issues found."}\n\ndata: {"type":"done"}\n\n',
    })
  })
  await page.goto('/set/00000000-0000-4000-8000-000000000080/edit')
  const button = page.getByRole('button', { name: 'Fact Check', exact: true })
  await expect(button).toBeEnabled()
  const idle = await button.boundingBox()
  try {
    await button.click()
    await expect(button).toHaveAttribute('aria-busy', 'true')
    await expect(button).toHaveText('')
    const loading = await button.boundingBox()
    expect(loading?.width).toBe(idle?.width)
    expect(loading?.height).toBe(idle?.height)
  } finally {
    finishResponse()
  }
  await expect(button).toHaveAttribute('aria-busy', 'false')
})

for (const width of [320, 390, 1440]) {
  test(`fullscreen flashcard mode picker opens each study mode at ${width}px`, async ({ context, page }) => {
    await seed(context, page)
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/create/basic')
    const createSelection = page.getByRole('navigation', { name: 'Creation mode' }).getByRole('link', { name: 'Basic', exact: true })
    const readStyle = (element: HTMLElement, dark?: boolean) => {
      const html = document.documentElement
      const wasDark = html.classList.contains('dark')
      const transition = element.style.transition
      if (dark !== undefined) {
        element.style.transition = 'none'
        html.classList.toggle('dark', dark)
      }
      const style = getComputedStyle(element)
      const result = { fill: style.backgroundColor, color: style.color, weight: style.fontWeight }
      if (dark !== undefined) {
        html.classList.toggle('dark', wasDark)
        element.style.transition = transition
      }
      return result
    }
    const lightStyle = await createSelection.evaluate(readStyle, false)
    const darkStyle = await createSelection.evaluate(readStyle, true)
    expect(darkStyle).not.toEqual(lightStyle)
    for (const [label, suffix, control] of [['Practice', 'learn', 'Practice settings'], ['Match', 'match', 'Start'], ['Chat', 'chat', 'Send message'], ['Test', 'test', 'Test progress']] as const) {
      await page.goto('/set/00000000-0000-4000-8000-000000000082')
      await page.getByRole('link', { name: 'Open Flashcards fullscreen' }).click()
      await expect(page).toHaveURL(/-flashcards$/)
      await expect(page.getByRole('button', { name: 'Flashcard settings', exact: true })).toBeVisible()
      if (width < 900) {
        const trigger = page.getByRole('button', { name: /Flashcards/ }).first()
        await trigger.click()
        const mobileSwitcher = page.getByRole('navigation', { name: 'Study modes' })
        const current = mobileSwitcher.getByRole('button', { name: 'Flashcards', exact: true })
        await expect(current).toHaveAttribute('aria-current', 'page')
        await expect.poll(() => current.evaluate(readStyle)).toEqual(lightStyle)
        await mobileSwitcher.getByRole('button', { name: label, exact: true }).click()
      } else {
        await page.getByRole('navigation', { name: 'Study modes' }).getByRole('button', { name: label, exact: true }).click()
      }
      await expect(page).toHaveURL(new RegExp(`-${suffix}$`))
      await page.mouse.move(0, 0)
      await expect(page.getByRole(suffix === 'test' ? 'progressbar' : 'button', { name: control })).toBeVisible()
      const toolbar = page.locator('.study-fullscreen-header')
      if (suffix === 'match') {
        await page.getByRole('button', { name: 'Start', exact: true }).click()
        await expect(toolbar.getByRole('button', { name: 'Restart', exact: true })).toBeVisible()
      } else if (suffix === 'chat') {
        if (width < 900) {
          await expect(toolbar.getByRole('button', { name: 'More chat options' })).toBeVisible()
        } else {
          await expect(toolbar.getByRole('button', { name: 'History', exact: true })).toBeVisible()
          await expect(toolbar.getByRole('button', { name: 'Clear', exact: true })).toBeVisible()
        }
        await expect(toolbar.getByRole('button', { name: 'New chat', exact: true })).toBeVisible()
      } else {
        await expect(toolbar.getByRole(suffix === 'test' ? 'progressbar' : 'button', { name: control })).toBeVisible()
      }
      if (width >= 900) {
        const picker = toolbar.getByRole('navigation', { name: 'Study modes' })
        await expect(picker).toHaveCSS('border-radius', '12px')
        const selected = picker.getByRole('button', { name: label, exact: true })
        await expect(selected).toHaveAttribute('aria-current', 'page')
        await expect.poll(() => selected.evaluate(readStyle)).toEqual(lightStyle)
        if (suffix === 'learn') {
          expect(await selected.evaluate(readStyle, true)).toEqual(darkStyle)
        }
      }
      const [back, actions] = await Promise.all([
        toolbar.locator('button').first().boundingBox(),
        toolbar.locator('.study-fullscreen-actions').boundingBox(),
      ])
      expect(Math.abs((back!.y + back!.height / 2) - (actions!.y + actions!.height / 2))).toBeLessThan(2)
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      await expect(page.locator('main').first()).toHaveCSS('opacity', '1')
    }
  })
}

test('desktop inline and fullscreen flashcards use their respective typography', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const [path, size] of [['/set/demo', 30], ['/set/demo-flashcards', 36]] as const) {
    await page.goto(path)
    const content = page.locator('.flashcard-content-row:visible').first()
    await expect(content).toBeVisible()
    await expect.poll(() => content.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBe(size)
    expect(await content.evaluate(el => (el as HTMLElement).style.fontSize)).toBe('')
  }
  const surface = await page.locator('.tracer-fullscreen-study .flashcard-surface').boundingBox()
  expect(surface!.height).toBeGreaterThan(580)
  expect(surface!.height).toBeLessThan(650)
  expect(surface!.width).toBeGreaterThan(1180)
  expect(surface!.width).toBeLessThan(1280)
})

test('study controls adapt to their surface and menus share spacing', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082')
  await expect(page.locator('.card-arrow').first()).toHaveCSS('background-color', 'rgb(243, 245, 247)')
  await expect(page.locator('.study-modes')).toHaveCSS('background-color', 'rgb(247, 248, 250)')
  await expect(page.getByRole('link', { name: 'Edit', exact: true })).toHaveCSS('background-color', 'rgb(243, 245, 247)')
  await page.setViewportSize({ width: 360, height: 740 })
  const switcher = page.locator('.study-modes')
  for (const width of [320, 412, 360]) {
    await page.setViewportSize({ width, height: 740 })
    await expect(switcher.locator('a svg')).toHaveCount(5)
    await expect(switcher.locator('.mode-label:visible')).toHaveCount(0)
    await expect(switcher.getByRole('link', { name: 'Study guide' })).toBeVisible()
    await expect(switcher).toHaveCSS('scrollbar-width', 'none')
    await expect(switcher.locator('a').first()).toHaveCSS('width', '68px')
    expect(await switcher.evaluate(el => el.scrollWidth > el.clientWidth && el.clientHeight <= 52)).toBe(true)
    await switcher.evaluate(el => { el.scrollLeft = el.scrollWidth })
    await expect(switcher.getByRole('link', { name: 'Study guide' })).toBeInViewport({ ratio: 1 })
    await switcher.evaluate(el => { el.scrollLeft = 0 })
  }
  await expect(switcher).toBeVisible()
  for (const dark of [false, true]) {
    await page.locator('html').evaluate((el, enabled) => el.classList.toggle('dark', enabled), dark)
    const colors = await switcher.locator('a svg').evaluateAll(icons => icons.map(icon => getComputedStyle(icon).color))
    expect(new Set(colors).size).toBe(5)
    expect(colors[0]).toBe(dark ? 'rgb(255, 240, 163)' : 'rgb(107, 80, 0)')
  }
  await page.locator('html').evaluate(el => el.classList.remove('dark'))
  const nav = page.locator('.mobile-bottom-nav')
  await expect(nav.locator('.study-modes')).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Chat with Tracer Assistant' })).toBeVisible()
  expect(await nav.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await nav.getByRole('button', { name: 'Open navigation' }).click()
  await expect(page.locator('#mobile-navigation')).toBeVisible()
  await nav.getByRole('button', { name: 'Chat with Tracer Assistant' }).click()
  await expect(page.locator('#mobile-navigation')).toBeHidden()
  await page.getByRole('button', { name: 'Close chat' }).click()
  for (const name of ['Flashcard settings', 'Filter terms', 'Practice settings']) {
    if (name === 'Practice settings') await page.getByRole('link', { name: 'Practice', exact: true }).click()
    const trigger = page.getByRole('button', { name, exact: true })
    await trigger.click()
    const menu = page.locator('[role="menu"]:visible, .tracer-menu[role="dialog"]:visible')
    await expect(menu).toHaveCSS('padding', '4px')
    const row = menu.locator('.settings-row, [role="menuitemradio"]').first()
    await expect(row).toHaveCSS('font-weight', '400')
    await expect(row).toHaveCSS('padding', name === 'Flashcard settings' ? '10px 12px' : '8px')
    const box = (await menu.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(360)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.y + box.height).toBeLessThanOrEqual(740 - 60)
    if (name === 'Practice settings') {
      await expect(menu.locator('.horizontal-switcher')).toHaveCSS('background-color', 'rgb(231, 235, 240)')
    } else await trigger.click()
  }
})

test('student activity keeps recent submissions readable on desktop and phones', async ({ context, page }) => {
  await seed(context, page, true)
  const names = ['Ada Chen', 'Mateo Rivera', 'Lena Morrison', 'Emma Li', 'Owen Brooks', 'Older submission']
  const assignments = ['Cell structure', 'Genetics and inheritance', 'Photosynthesis', 'Cellular respiration and energy transfer', 'Plant anatomy']
  await context.route('**/rest/v1/rpc/list_tracer_class_progress', route => route.fulfill({
    json: names.map((name, i) => ({
      student_id: 'student-' + i, display_name: name, assignment_id: 'assignment-' + i,
      assignment_title: assignments[i] ?? 'Older assignment', attempt_id: 'attempt-' + i,
      mode: ['practice', 'test', 'match', 'flashcards'][i % 4],
      accuracy_percent: [90, 72, 55, 100, null, 65][i],
      submitted_at: new Date(Date.UTC(2026, 10, 6, 17 - i, 15)).toISOString(),
    })).reverse(),
  }))
  await page.reload()
  const feed = page.getByRole('region', { name: 'Recent student activity' })
  await expect(feed.locator('.activity-feed')).toHaveCSS('background-color', 'rgb(247, 248, 250)')
  const rows = feed.getByRole('listitem')
  await expect(rows).toHaveCount(5)
  await expect(rows.first()).toContainText('Ada Chen')
  await expect(rows.last()).toContainText('Unrated')
  await expect(rows.first().getByRole('link')).toHaveAttribute('href', '/teacher?class=class-1')
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    await expect.poll(() => feed.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
    await expect(rows.first().locator('.activity-score')).toBeVisible()
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await expect(rows.last().locator('time')).toBeInViewport()
  }
})

test('teacher roster opens individual progress and material search filters the library', async ({ context, page }) => {
  await seed(context, page, true)
  await context.route('**/rest/v1/class_memberships?*', route => route.fulfill({
    json: [{ user_id: 'student-1', joined_at: '2026-01-01', profile: { display_name: 'Ada' } },
      { user_id: 'student-2', joined_at: '2026-01-02', profile: { display_name: 'Ben' } }],
  }))
  const student = { student_id: 'student-1', display_name: 'Ada' }
  await context.route('**/rest/v1/rpc/list_tracer_class_progress', route => route.fulfill({ json: [
    { ...student, assignment_id: 'assignment-1', assignment_title: 'Cells', attempt_id: 'attempt-1', mode: 'test', score_earned: 9, score_possible: 10, accuracy_percent: 90, attempt_count: 2, best_accuracy_percent: 100, submitted_at: '2026-11-05T12:00:00Z' },
    { ...student, assignment_id: 'assignment-2', assignment_title: 'Genetics', attempt_id: null },
    { ...student, assignment_id: 'assignment-3', assignment_title: 'Anatomy', attempt_id: 'attempt-3', mode: 'flashcards', attempt_count: 1, submitted_at: '2026-11-04T12:00:00Z' },
  ] }))
  await context.route('**/rest/v1/attempts?*', route => route.fulfill({ json: route.request().url().includes('assignment-3') ? [
    { submitted_at: '2026-11-04', duration_seconds: 42 },
  ] : [
    { submitted_at: '2026-11-05', score_earned: 9, score_possible: 10 },
    { submitted_at: '2026-11-04', score_earned: 10, score_possible: 10 },
  ] }))
  await page.goto('/teacher/classes/class-1')
  await expect(page.getByRole('columnheader', { name: 'Student (2 total)' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Student roster' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Ada', exact: true }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByRole('combobox')).toHaveValue('assignment-1')
  await expect(dialog.getByRole('figure')).toContainText('90%')
  await expect(dialog).toContainText('Cells')
  await expect(dialog).toContainText('9/10')
  await expect(dialog).toContainText('100%')
  await expect(dialog).toContainText('Attempts: 2')
  await expect(dialog.locator('option[value="assignment-2"]')).toHaveJSProperty('disabled', true)
  await dialog.getByRole('combobox').selectOption('assignment-3')
  await expect(dialog.getByRole('figure')).toContainText('42s')
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Ben', exact: true }).click()
  await expect(dialog).toContainText('0/0')
  await expect(dialog).not.toContainText('Cells')
  await context.route('**/rest/v1/classes?*', route => route.fulfill({
    json: { id: 'class-1', name: 'Biology class', created_at: '2026-01-01' },
  }))
  await page.goto('/teacher/classes/class-1/assign')
  const search = page.locator('.assignment-tools').getByRole('searchbox')
  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 844 })
    const tabs = page.locator('.assignment-tools .horizontal-switcher')
    const box = (await search.boundingBox())!
    const switcher = (await tabs.boundingBox())!
    expect(Math.abs(box.y + box.height / 2 - switcher.y - switcher.height / 2)).toBeLessThan(2)
    expect(box.height).toBe(switcher.height)
    expect(box.width).toBeGreaterThan(70)
  }
  const panel = page.locator('.selection')
  await expect(panel).toHaveCSS('border-top-left-radius', '12px')
  await expect(panel.getByRole('heading', { name: 'Create' })).toBeVisible()
  const handle = panel.getByRole('slider')
  await expect(handle).toBeVisible()
  await handle.press('ArrowUp')
  await expect(handle).toHaveAttribute('aria-valuenow', '35')
  expect(await panel.evaluate(el => el.getBoundingClientRect().bottom)).toBe(844)
  await page.locator('.mobile-bottom-nav button[aria-expanded]').click({ trial: true })
  await page.locator('.tracer-chat-control').click({ trial: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  await search.fill('biology 1')
  await page.getByRole('button', { name: /^Biology 1 / }).click()
  await search.fill('biology 0')
  await expect(page.getByRole('button', { name: /^Biology 0 / })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Biology 1 / })).toHaveCount(0)
  await page.getByRole('button', { name: /^Biology 0 / }).click()
  await expect(panel.getByRole('listitem')).toHaveCount(2)
  await panel.getByRole('button', { name: 'Remove Biology 1' }).click()
  await expect(panel.getByRole('listitem')).toHaveCount(1)
  await search.fill('no such material')
  await expect(page.getByText('No results.', { exact: true })).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(handle).toBeHidden()
  await search.fill('')
  await expect(page.locator('.tracer-card-grid').first()).toHaveCSS('--card-columns', '3')
  await page.getByRole('button', { name: /^Biology 1 / }).click()
  const expandedHeight = (await panel.boundingBox())!.height
  const sent: string[] = []
  await context.route('**/rest/v1/rpc/assign_tracer_class_item', route => {
    sent.push(route.request().postDataJSON().requested_assignment_title)
    return route.fulfill({ json: { assignment_id: 'assigned-' + sent.length } })
  })
  await panel.getByRole('button', { name: 'Assign', exact: true }).click()
  await expect(panel.getByRole('listitem')).toHaveCount(0)
  expect(sent).toEqual(['Biology 0', 'Biology 1'])
  expect((await panel.boundingBox())!.height).toBeLessThan(expandedHeight)
})

test('dashboards fit portrait, landscape and laptop screens', async ({ context, page }) => {
  await seed(context, page, true)
  for (const path of ['/insights', '/teacher']) {
    await page.goto(path)
    await expect(page.locator('.tracer-dashboard-metrics')).toBeVisible()
    for (const [width, height] of [[320, 844], [412, 924], [375, 667], [667, 375], [844, 390], [1024, 600], [1366, 768]] as const) {
      await page.setViewportSize({ width, height })
      await expect.poll(() => page.evaluate(() => (innerWidth < 768 || document.documentElement.scrollHeight <= innerHeight)
        && document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      if (width < 768) {
        await expect(page.locator('.dashboard-picker')).toBeHidden()
        await expect(page.locator('.dashboard-lists > section').last()).toBeVisible()
        if (height === 375) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeGreaterThan(height)
        if (path === '/teacher') {
          const header = page.locator('.teacher-header')
          const title = (await header.locator('h1').boundingBox())!
          const actions = (await header.getByRole('group').boundingBox())!
          expect(Math.abs(title.y + title.height / 2 - actions.y - actions.height / 2)).toBeLessThan(2)
        }
      }
      if (height === 390) {
        const picker = page.locator('.dashboard-picker')
        await picker.selectOption(path === '/teacher' ? 'activity' : 'accuracy')
        await expect(page.locator(path === '/teacher' ? '#activity-title' : '#accuracy-title')).toBeInViewport()
        await picker.selectOption('overview')
      }
    }
  }
})

test('mobile creation and study controls fit a phone', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 412, height: 924 })
  await page.goto('/create/basic')
  const fact = page.getByRole('button', { name: 'Fact Check', exact: true })
  await expect(fact.locator('svg')).toBeVisible()
  await expect(fact.getByText('Fact Check')).toBeHidden()
  const modes = (await page.locator('.creation-mode-switcher').boundingBox())!
  const heading = (await page.getByRole('heading', { level: 1 }).boundingBox())!
  expect(heading.y - modes.y - modes.height).toBeGreaterThanOrEqual(16)
  await page.getByRole('button', { name: 'Chat with Tracer Assistant' }).click()
  const chat = page.getByRole('dialog', { name: 'Chat', exact: true })
  await expect(chat).toBeVisible()
  await expect(chat.locator('header svg:not(button svg)')).toHaveCount(0)
  await chat.getByRole('button', { name: 'Close chat' }).click()
  const set = '/set/00000000-0000-4000-8000-000000000082'
  await page.goto(set + '?mode=learn')
  const card = page.locator('.tracer-practice-card')
  await expect(card).toBeVisible()
  expect((await card.boundingBox())!.height).toBeGreaterThanOrEqual(380)
  for (const mode of ['flashcards', 'learn']) {
    await page.goto(set + '-' + mode)
    const settings = page.locator('.study-fullscreen-actions .flashcard-tool')
    await expect(settings).toBeVisible()
    const box = (await settings.boundingBox())!
    expect(box.width).toBe(box.height)
    await expect(settings).toHaveCSS('padding', '0px')
    for (const width of [412, 360, 320]) {
      await page.setViewportSize({ width, height: 800 })
      const picker = (await page.locator('.study-fullscreen-header .fullscreen-modes').boundingBox())!
      expect(Math.abs(picker.x + picker.width / 2 - width / 2)).toBeLessThan(1)
      expect((await settings.boundingBox())!.x).toBeGreaterThan(picker.x + picker.width)
    }
  }
})

test('mobile flashcards follow a bounded drag and settle on cancellation', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 412, height: 924 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082-flashcards')
  const face = page.locator('.card-face')
  const surface = page.locator('.flashcard-surface')
  await expect(face).toBeVisible()
  await face.dispatchEvent('touchstart', { touches: [{ identifier: 1, clientX: 360, clientY: 300 }] })
  await face.dispatchEvent('touchmove', { touches: [{ identifier: 1, clientX: 10, clientY: 320 }] })
  await expect(surface).toHaveClass(/is-dragging/)
  const offset = await surface.evaluate(el => parseFloat(getComputedStyle(el).translate))
  expect(offset).toBeLessThan(-20)
  expect(offset).toBeGreaterThanOrEqual(-34)
  await face.dispatchEvent('touchcancel')
  await expect(surface).toHaveCSS('translate', 'none')
})


test('fullscreen progress follows offscreen steps on mobile and desktop', async ({ context, page }) => {
  await seed(context, page, false, false, 40)
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 850 })
    await page.goto('/set/00000000-0000-4000-8000-000000000082-flashcards')
    const bar = page.locator('.study-progress')
    await expect(bar).toBeVisible()
    await expect(bar).toHaveCSS('scrollbar-width', 'none')
    expect(await bar.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true)
    await bar.evaluate(el => { el.scrollLeft = el.scrollWidth })
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => bar.evaluate(el => {
      const step = el.querySelector('[aria-current="step"]')!
      return Math.abs(step.getBoundingClientRect().left - el.getBoundingClientRect().left)
    })).toBeLessThan(1)
    await page.goto('/set/00000000-0000-4000-8000-000000000082-learn')
    await expect(bar).toHaveAccessibleName('Practice')
    await expect(bar).toHaveCSS('scrollbar-width', 'none')
  }
})

test('phone study panels share a height and results use the available space', async ({ context, page }) => {
  await seed(context, page, true, false, 0, false)
  await page.setViewportSize({ width: 412, height: 924 })
  const set = '/set/00000000-0000-4000-8000-000000000082'
  const heights: number[] = []
  for (const mode of ['flashcards', 'learn', 'match', 'chat']) {
    await page.goto(set + '?mode=' + mode)
    const panel = page.locator('.set-layout .study-panel')
    await expect(panel).toBeVisible()
    const switcher = page.locator('.study-dock .study-modes')
    await expect(switcher).toBeVisible()
    const box = (await switcher.boundingBox())!
    expect(box.y).toBeGreaterThan(840)
    expect(box.y + box.height).toBeLessThan(924)
    heights.push((await panel.boundingBox())!.height)
    if (mode === 'flashcards') {
      expect((await page.locator('.flashcard-surface').boundingBox())!.height).toBeGreaterThan(350)
      for (const action of ['Edit', 'Share']) {
        const button = page.getByRole(action === 'Edit' ? 'link' : 'button', { name: action, exact: true })
        await expect(button).toHaveCSS('width', '44px')
        await expect(button).toHaveCSS('height', '44px')
      }
    }
  }
  expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(2)
  await page.goto(set + '-flashcards')
  await page.locator('.correct').first().click()
  await expect(page.locator('.result-chart')).toBeVisible()
  expect((await page.locator('.result-chart').boundingBox())!.width).toBeGreaterThan(230)
  expect((await page.locator('.tracer-result-surface').boundingBox())!.height).toBeGreaterThan(760)
})

test('fullscreen chat keeps a centered single row and accessible actions', async ({ context, page }) => {
  await seed(context, page)
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/set/00000000-0000-4000-8000-000000000082-chat')
  const header = page.locator('.study-fullscreen-header')
  const more = header.getByRole('button', { name: 'More chat options' })
  await expect(more).toBeVisible()
  for (const width of [320, 360, 412]) {
    await page.setViewportSize({ width, height: 800 })
    const picker = (await header.locator('.fullscreen-modes').boundingBox())!
    expect(Math.abs(picker.x + picker.width / 2 - width / 2)).toBeLessThan(1)
    const add = (await header.getByRole('button', { name: 'New chat' }).boundingBox())!
    expect(add.x).toBeGreaterThan(picker.x + picker.width)
    expect(add.y).toBe((await more.boundingBox())!.y)
    expect((await header.boundingBox())!.height).toBeLessThan(75)
  }
  await more.click()
  await expect(page.getByRole('menuitem', { name: 'Clear' })).toBeDisabled()
  await page.getByRole('menuitem', { name: 'History' }).click()
  await expect(page.getByRole('dialog', { name: 'History' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(more).toBeHidden()
  await expect(header.getByRole('button', { name: 'History' })).toBeVisible()
  await expect(header.getByRole('button', { name: 'Clear' })).toBeVisible()
})

test('creating an imported set assigns it to the originating class', async ({ context, page }) => {
  await seed(context, page, true)
  await context.route('**/rest/v1/classes?*', route => route.fulfill({
    json: { id: 'class-1', name: 'Biology class', created_at: '2026-01-01' },
  }))
  const sent: any[] = []
  await context.route('**/rest/v1/rpc/assign_tracer_class_item', route => {
    sent.push(route.request().postDataJSON())
    return route.fulfill({ json: { assignment_id: 'assigned' } })
  })
  await page.goto('/teacher/classes/class-1/assign')
  await page.getByRole('button', { name: 'Import from Anki' }).click()
  await expect(page.getByRole('dialog')).toContainText('Import from Anki')
  await expect(page).toHaveURL(/class-1\/assign$/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Import from Quizlet' }).click()
  await expect(page.getByRole('dialog')).toContainText('Import from Quizlet')
  await page.locator('#import-cards').fill('Osmosis\tWater movement\nDiffusion\tParticle movement')
  await page.getByRole('button', { name: 'Import cards' }).click()
  await page.locator('#set-title').fill('Transport')
  await page.getByRole('button', { name: 'Create', exact: true }).click()
  await expect(page).toHaveURL(/class-1\/assign\?assigned=/)
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({ requested_class_id: 'class-1', requested_kind: 'set', requested_assignment_title: 'Transport' })
  expect(sent[0].requested_content.terms).toHaveLength(2)
})

test('teacher schedule validates dates and supports indefinite access', async ({ context, page }) => {
  await seed(context, page, true)
  const updates: Record<string, string | null>[] = []
  await context.route('**/rest/v1/classes?*', route => route.fulfill({
    json: { id: 'class-1', name: 'Biology class', created_at: '2026-01-01' },
  }))
  await context.route('**/rest/v1/rpc/assign_scheduled_class_item', route => {
    updates.push(route.request().postDataJSON())
    return route.fulfill({ json: { assignment_id: 'assigned' } })
  })
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto('/teacher/classes/class-1/assign')
  const clock = page.getByRole('button', { name: 'Schedule availability' })
  await clock.click()
  const dialog = page.getByRole('dialog')
  const save = dialog.getByRole('button', { name: 'Save availability' })
  await dialog.getByLabel('Available from').fill('2027-04-01T10:00')
  await dialog.getByLabel('Available indefinitely').uncheck()
  await dialog.getByLabel('Available until').fill('2027-04-01T09:00')
  await save.click()
  await expect(dialog.getByRole('alert')).toContainText('after the start')
  await dialog.getByLabel('Available until').fill('2027-04-01T11:00')
  await save.click()
  await expect(dialog).toBeHidden()
  expect(updates).toHaveLength(0)
  await clock.click()
  await expect(dialog.getByLabel('Available until')).toHaveValue('2027-04-01T11:00')
  await dialog.getByLabel('Available indefinitely').check()
  await save.click()
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: /^Biology 1 / }).click()
  await page.locator('.selection').getByRole('button', { name: 'Assign', exact: true }).click()
  await expect.poll(() => updates.length).toBe(1)
  expect(updates[0]?.requested_closes_at).toBeNull()
  expect(updates[0]?.requested_available_at).toBeTruthy()
  await context.route('**/rest/v1/assignments?*', route => {
    if (route.request().method() === 'PATCH') updates.push(route.request().postDataJSON())
    return route.fulfill({ json: { id: 'assigned' } })
  })
  await page.getByRole('button', { name: /^Biology 1 / }).click()
  await expect(dialog.getByRole('combobox')).toHaveCount(0)
  await expect(dialog.getByLabel('Available from')).toHaveValue('2027-04-01T10:00')
  await dialog.getByLabel('Available from').fill('')
  await save.click()
  await expect(dialog).toBeHidden()
  expect(updates[1]).toEqual({ available_at: null, closes_at: null })
})

test('teacher schedule and staff controls are available to the owner in Manage', async ({ context, page }) => {
  await seed(context, page, true)
  let added = false
  await context.route('**/rest/v1/rpc/add_class_teacher', route => {
    added = route.request().postDataJSON().teacher_email === 'second@example.invalid'
    return route.fulfill({ status: 204 })
  })
  await context.route('**/rest/v1/class_memberships?*', route => route.fulfill({
    json: added && route.request().url().includes('role=eq.teacher')
      ? [{ user_id: 'second', profile: { display_name: 'Morgan' } }] : [],
  }))
  await page.goto('/teacher/classes/class-1/manage')
  const update = page.getByRole('button', { name: 'Update', exact: true })
  await expect(update).toBeDisabled()
  await page.getByLabel('Class name', { exact: true }).fill('New class')
  await expect(update).toBeEnabled()
  await page.getByLabel('Class name', { exact: true }).fill('Biology class')
  await expect(update).toBeDisabled()
  await page.getByLabel('Teacher email').fill('second@example.invalid')
  await page.getByRole('button', { name: 'Add teacher' }).click()
  await expect(page.getByRole('button', { name: 'Remove teacher: Morgan' }).locator('svg')).toBeVisible()
  const panels = await page.locator('section[aria-labelledby^=manage-]').evaluateAll(nodes =>
    nodes.map(el => ({ top: el.getBoundingClientRect().top, height: el.clientHeight })))
  expect(panels).toHaveLength(2)
  expect(panels[0]).toEqual(panels[1])
})

test('teacher creation notes dismiss independently', async ({context, page}) => {
  await seed(context, page, true)
  await context.route('**/rest/v1/classes?*', route => route.fulfill({
    json: { id: 'class-1', name: 'Biology class', created_at: '2026-01-01' },
  }))
  await page.goto('/teacher/classes/class-1/assign')
  await page.locator('.selection').getByRole('link', { name: 'Generate' }).click()
  await page.getByLabel('Dismiss assignment note').click()
  await expect(page.getByText('This set will be assigned', { exact: false })).toHaveCount(0)
  await page.getByLabel('Dismiss AI provider note').click()
  await expect(page.getByText('Prompts and files are sent', { exact: false })).toHaveCount(0)
})

test('teacher class code requests wait for owner approval', async ({ context, page }) => {
  await seed(context, page, true)
  let requested = ''
  let approved = false
  await context.route('**/rest/v1/rpc/request_teacher_access', route => {
    requested = route.request().postDataJSON().requested_code
    return route.fulfill({ json: 'pending' })
  })
  await context.route('**/rest/v1/rpc/review_teacher_requests', route => {
    const body = route.request().postDataJSON()
    approved = body.approve && body.applicant === 'teacher-2'
    return route.fulfill({ json: approved ? [] : [{ user_id: 'teacher-2', email: 'teacher@example.invalid' }] })
  })
  await page.goto('/classes')
  await expect(page.locator('.library-card').filter({ hasText: 'Biology class' })).toHaveCSS('padding', '16px')
  await page.getByRole('button', { name: 'Join class', exact: true }).click()
  await page.getByRole('dialog').locator('input').fill('fae3a-9b8c7')
  await page.getByRole('button', { name: 'Request access' }).click()
  await expect(page.getByRole('dialog')).toContainText('Request sent')
  expect(requested).toBe('FAE3A9B8C7')
  await page.keyboard.press('Escape')
  await page.goto('/teacher')
  await expect(page.getByRole('button', { name: 'Join class', exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Manage', exact: true }).click()
  await expect(page.getByText('teacher@example.invalid')).toBeVisible()
  await page.getByRole('button', { name: 'Approve' }).click()
  await expect(page.getByText('Teacher added.')).toBeVisible()
  expect(approved).toBe(true)
})

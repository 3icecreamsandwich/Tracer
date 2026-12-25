import { test, expect } from '@playwright/test'

test('public guide opens without signing in and renders content after a code example', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000099'
  await context.route('**/rest/v1/published_sets?**', route => route.fulfill({ json: {
    id, title: 'Java guide fixture', description: null, publisher_name: 'Teacher',
    publisher_username: null, publisher_is_dev: false, tags: [], allow_copying: true,
    card_count: 1, terms: [{ id: 'card', front: 'Class', back: 'Blueprint' }],
    created_at: '2026-01-01', updated_at: '2026-01-01', icon_key: null, icon_tone: null,
    study_guide_markdown: '# Complete guide\n\n```java\nSystem.out.println("Hello");\n```\n\n## Final summary\nThis content must remain visible.',
  } }))
  await page.goto(`/study-guide/${id}?published=1`)
  await expect(page).toHaveURL(new RegExp(`/study-guide/${id}\\?published=1`))
  await expect(page.getByRole('heading', { name: 'Final summary' })).toBeVisible()
  await expect(page.locator('pre code')).toContainText('System.out.println')
  await expect(page.getByTestId('linked-set-link')).toHaveAttribute('href', `/public-sets/${id}`)
  await page.setViewportSize({ width: 320, height: 844 })
  const goToSet = page.getByRole('link', { name: 'Go to set' })
  await expect(goToSet).toBeVisible()
  await expect(goToSet.locator('span')).toBeHidden()
  await expect(goToSet.locator('svg')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Final summary' })).toBeVisible()
})

test('a public set without a guide still offers the generate screen', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000098'
  await context.route('**/rest/v1/published_sets?**', route => route.fulfill({ json: {
    id, title: 'No guide fixture', description: null, publisher_name: 'Teacher', publisher_username: null,
    publisher_is_dev: false, tags: [], allow_copying: true, card_count: 1,
    terms: [{ id: 'card', front: 'Term', back: 'Definition' }], created_at: '2026-01-01', updated_at: '2026-01-01',
    icon_key: null, icon_tone: null, study_guide_markdown: null,
  } }))
  await page.goto(`/study-guide/${id}?published=1`)
  await expect(page.getByRole('heading', { name: 'No study guide yet' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Generate one' })).toBeVisible()
})

test('a generated public guide is reused only for the same published revision', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000097'
  const user = { id: '00000000-0000-4000-8000-000000000001', email: 'guide-test@example.invalid', app_metadata: {}, user_metadata: {} }
  const expires = Math.floor(Date.now() / 1000) + 3600
  const token = `${Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')}.${Buffer.from(JSON.stringify({ sub: user.id, exp: expires, role: 'authenticated' })).toString('base64url')}.fixture`
  const basePath = process.env.TRACER_TEST_BASE_PATH || '/'
  await context.addInitScript(({ user, token, expires, basePath }) => {
    localStorage.setItem(`tracer:${basePath}:auth`, JSON.stringify({
      access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer',
      expires_at: expires, expires_in: 3600, user,
    }))
  }, { user, token, expires, basePath })
  await context.route('**/auth/v1/**', route => route.fulfill({ json: user }))
  await context.route('**/rest/v1/**', route => route.fulfill({ json: [] }))

  let updatedAt = '2026-01-01'
  let term = 'Mercury'
  let publisherGuide: string | null = null
  await context.route('**/rest/v1/published_sets?**', route => route.fulfill({ json: {
    id, title: 'Changing set', description: null, publisher_name: 'Teacher',
    publisher_username: null, publisher_is_dev: false, tags: [], allow_copying: true,
    card_count: 1, terms: [{ id: 'card', front: term, back: 'A planet' }],
    created_at: '2026-01-01', updated_at: updatedAt, icon_key: null, icon_tone: null,
    study_guide_markdown: publisherGuide,
  } }))

  const prompts: string[] = []
  await context.route('**/api/ai/requests', route => {
    const request = route.request().postDataJSON()
    prompts.push(request.input.messages[0].content)
    return route.fulfill({
      contentType: 'text/event-stream',
      body: `data: ${JSON.stringify({ type: 'result', text: `# Generated guide for ${term}` })}\n\ndata: {"type":"done"}\n\n`,
    })
  })

  await page.goto(`study-guide/${id}?published=1`)
  const generate = page.getByRole('button', { name: 'Generate one' })
  const originalGuide = page.getByRole('heading', { name: 'Generated guide for Mercury' })
  await generate.click()
  await expect(originalGuide).toBeVisible()
  await page.reload()
  await expect(originalGuide).toBeVisible()
  expect(prompts).toHaveLength(1)
  expect(prompts[0]).toContain('Mercury')

  publisherGuide = '# Guide from the publisher'
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Guide from the publisher' })).toBeVisible()
  await expect(originalGuide).toHaveCount(0)

  publisherGuide = null
  updatedAt = '2026-01-02'
  term = 'Venus'
  await page.reload()
  await expect(generate).toBeVisible()
  await expect(originalGuide).toHaveCount(0)
  await generate.click()
  await expect(page.getByRole('heading', { name: 'Generated guide for Venus' })).toBeVisible()
  expect(prompts).toHaveLength(2)
  expect(prompts[1]).toContain('Venus')
  expect(prompts[1]).not.toContain('Mercury')

  // Legacy plain Markdown cannot be matched to a published revision.
  await page.evaluate(({ basePath, id, userId }) => {
    localStorage.setItem(`tracer:${basePath}:public-guide:${userId}:${id}`, '# Unversioned guide')
  }, { basePath, id, userId: user.id })
  await page.reload()
  await expect(generate).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Unversioned guide' })).toHaveCount(0)
})

import { test, expect } from '@playwright/test'
import { installCloudLibraryFixture } from '../fixtures/cloud-library'

for (const method of ['email', '@handle', 'handle', 'signup', 'recovery'] as const) {
  test(method === 'recovery' ? 'recovery sign-in resets the password and signs out' : `${method} sign-in completes account setup without a reload loop`, async ({ context, page }) => {
    await context.addInitScript(() => { (window as any).turnstile = { render: (_element: unknown, options: any) => { queueMicrotask(() => options.callback('fixture-captcha')); return 'fixture' }, remove: () => {}, reset: () => {} } })
    const id = '00000000-0000-4000-8000-000000000001'
    const user = { id, email: 'fixture@example.invalid', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'email' }, user_metadata: { full_name: 'Fixture User' }, created_at: '2026-01-01T00:00:00Z' }
    const expires = Math.floor(Date.now() / 1000) + 3600
    const access_token = `${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: id, exp: expires, role: 'authenticated' })).toString('base64url')}.fixture`
    const session = { access_token, refresh_token: 'fixture-refresh', expires_in: 3600, expires_at: expires, token_type: 'bearer', user }
    await context.route('**/auth/v1/**', route => route.fulfill({ json: route.request().url().includes('/user') ? user : session }))
    const submittedHandles: string[] = []
    await context.route('**/functions/v1/username-sign-in', route => {
      submittedHandles.push(route.request().postDataJSON().username)
      return route.fulfill({ json: { session } })
    })
    await context.route('**/rest/v1/**', route => {
      const url = route.request().url()
      if (url.includes('/profiles')) return route.fulfill({ json: route.request().method() === 'GET' ? { display_name: 'Fixture User', username: 'fixture_user' } : null })
      if (url.includes('initialize_user_role')) return route.fulfill({ json: 'student' })
      return route.fulfill({ json: [] })
    })
    await context.route('**/api/web/credentials', route => route.fulfill({ json: {} }))
    await context.route('**/api/ai/**', route => route.fulfill({ json: { limit: 65, used: 0, reserved: 0, remaining: 65, resetsAt: '2026-12-01T00:00:00Z', available: true, throttled: false, retryAfter: 0 } }))
    await installCloudLibraryFixture(context, id, new Map())
    await page.goto('/first-run')
    if (method === 'recovery') {
      await page.getByRole('button', { name: 'Forgot password?' }).click()
      await page.locator('#reset-email').fill(user.email)
      const request = page.waitForRequest('**/auth/v1/recover*')
      await page.getByRole('button', { name: 'Send reset link' }).click()
      expect((await request).postDataJSON().gotrue_meta_security.captcha_token).toBe('fixture-captcha')
      await expect(page.getByText(/Open it in this browser/)).toBeVisible()
      await page.goto('/auth/callback?code=fixture')
      await expect(page.getByRole('heading', { name: 'Reset password' })).toBeVisible()
    } else {
      if (method === 'signup') {
        await page.getByRole('button', { name: 'Need an account? Sign up' }).click()
        await page.getByRole('checkbox').nth(0).click()
        await page.getByRole('checkbox').nth(1).click()
        await page.getByLabel('Name', { exact: true }).fill('Fixture User')
      }
      const identifier = method === '@handle' ? '@fixture_user' : method === 'handle' ? 'fixture_user' : user.email
      await page.getByLabel(method === 'signup' ? 'Email' : 'Email or handle', { exact: true }).fill(identifier)
      await page.getByLabel('Password', { exact: true }).fill('fixture-password')
      await page.getByRole('button', { name: method === 'signup' ? 'Let’s go!' : 'Sign in', exact: true }).click()
    }
    async function changePassword() {
      const current = page.getByLabel('Current password', { exact: true })
      if (method === 'recovery') await expect(current).toHaveCount(0)
      else await current.fill('fixture-password')
      await page.getByLabel('New password', { exact: true }).fill('fixture-password-new')
      await page.getByLabel('Confirm new password').fill('fixture-password-other')
      await page.getByRole('button', { name: 'Save password' }).click()
      await expect(page.getByText('Passwords do not match.')).toBeVisible()
      await page.getByLabel('Confirm new password').fill('fixture-password-new')
      const request = page.waitForRequest(r => r.method() === 'PUT' && r.url().includes('/auth/v1/user'))
      await page.getByRole('button', { name: 'Save password' }).click()
      const payload = (await request).postDataJSON()
      expect(payload.password).toBe('fixture-password-new')
      expect(payload.current_password).toBe(method === 'recovery' ? undefined : 'fixture-password')
    }
    if (method === 'recovery') {
      await changePassword()
      await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
      return
    }
    await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible({ timeout: 20000 })
    expect(submittedHandles).toEqual(method === '@handle' || method === 'handle' ? [identifier] : [])
    await page.goto('/settings')
    await expect(page.getByText('@fixture_user', { exact: true })).toBeVisible()
    if (method === 'email') {
      await page.getByRole('button', { name: 'Change password' }).click()
      await changePassword()
      await expect(page.getByText('Password updated.')).toBeVisible()
    }
  })
}

// Simulate the callback for a newly created Google account; no live account or terms are submitted.
test('new Google signup shows consent before completing setup', async ({ context, page }) => {
  const id = '00000000-0000-4000-8000-000000000001'
  const user = { id, email: 'new-google@example.invalid', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'google' }, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' }
  const expires = Math.floor(Date.now() / 1000) + 3600
  const access_token = `${Buffer.from('{}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: id, exp: expires, role: 'authenticated' })).toString('base64url')}.fixture`
  const session = { access_token, refresh_token: 'fixture-refresh', expires_in: 3600, expires_at: expires, token_type: 'bearer', user }
  await context.addInitScript(session => { localStorage.setItem('tracer:/:auth', JSON.stringify(session)); localStorage.setItem('tracer:/:signup-role', 'student') }, session)
  await context.route('**/auth/v1/**', route => route.fulfill({ json: user }))
  await context.route('**/rest/v1/**', route => {
    const url = route.request().url()
    if (url.includes('initialize_user_role')) return route.fulfill({ json: 'student' })
    if (url.includes('/profiles')) return route.fulfill({ json: route.request().method() === 'GET' ? { display_name: 'New User', username: 'new_user' } : null })
    return route.fulfill({ json: [] })
  })
  await context.route('**/api/web/credentials', route => route.fulfill({ json: {} }))
  await context.route('**/api/ai/**', route => route.fulfill({ json: { limit: 65, used: 0, reserved: 0, remaining: 65, resetsAt: '2026-12-01T00:00:00Z', available: true, throttled: false, retryAfter: 0 } }))
  await installCloudLibraryFixture(context, id, new Map())
  await page.goto('/first-run')
  await expect(page.getByRole('checkbox')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toHaveCount(0)
  await page.getByRole('checkbox').click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible({ timeout: 20000 })
})

for (const path of ['/set/00000000-0000-4000-8000-000000000001', '/set/00000000-0000-4000-8000-000000000001-flashcards', '/set/00000000-0000-4000-8000-000000000001/edit', '/public-sets/00000000-0000-4000-8000-000000000001']) {
  test(`signed-out visitors are redirected from ${path}`, async ({ page }) => {
    await page.goto(path)
    await expect(page).toHaveURL(/\/first-run$/)
    await expect(page.getByLabel('Email or handle', { exact: true })).toBeVisible()
  })
}

test('a blocked security check can be retried without leaving email sign-in', async ({ page }) => {
  let scriptLoads = 0
  await page.route('https://challenges.cloudflare.com/turnstile/v0/api.js*', async route => {
    if (++scriptLoads === 1) return route.abort()
    return route.fulfill({
      contentType: 'application/javascript',
      body: `window.turnstile = {
        render(element, options) {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = 'Verify';
          button.onclick = () => options.callback('fixture-captcha');
          element.append(button);
          return 'fixture';
        },
        remove() {}
      }`,
    })
  })
  await page.goto('/first-run')
  const signIn = page.getByRole('button', { name: 'Sign in', exact: true })
  await expect(page.getByText('The security check could not load or finish', { exact: false })).toBeVisible()
  await expect(signIn).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeEnabled()

  await page.getByRole('button', { name: 'Retry', exact: true }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Waiting for the security check' })).toBeVisible()
  await expect(signIn).toBeDisabled()
  await page.getByRole('button', { name: 'Verify', exact: true }).click()
  await expect(signIn).toBeEnabled()
})

test('email sign-in shows distinct errors and refreshes rejected security checks', async ({ context, page }) => {
  await context.addInitScript(() => {
    type WidgetOptions = { callback: (token: string) => void }
    const turnstileWindow = window as Window & { turnstile?: unknown }
    let options: WidgetOptions
    let token = 0
    const verify = () => queueMicrotask(() => options.callback(`fixture-${++token}`))
    turnstileWindow.turnstile = {
      render(_element: HTMLElement, next: WidgetOptions) {
        options = next
        verify()
        return 'fixture'
      },
      reset: verify,
      remove() {},
    }
  })

  const failures = [
    [400, 'captcha_failed'],
    [400, 'invalid_credentials'],
    [400, 'email_not_confirmed'],
    [429, 'over_request_rate_limit'],
    [503, 'unexpected_failure'],
  ] as const
  const tokens: string[] = []
  await page.route('**/auth/v1/token?grant_type=password', route => {
    const request = route.request().postDataJSON()
    const [status, code] = failures[tokens.length]!
    tokens.push(request.gotrue_meta_security.captcha_token)
    return route.fulfill({
      status,
      headers: {
        'x-supabase-api-version': '2024-01-01',
        'access-control-expose-headers': 'x-supabase-api-version',
      },
      json: { code, message: 'Fixture response' },
    })
  })

  await page.goto('/first-run')
  await page.getByLabel('Email or handle').fill('fixture@example.invalid')
  const password = page.getByLabel('Password', { exact: true })
  const signIn = page.getByRole('button', { name: 'Sign in', exact: true })

  await password.fill('short')
  await signIn.click()
  await expect(page.getByText('The security check was rejected.', { exact: false })).toBeVisible()
  await expect(password).toHaveValue('short')

  for (const message of [
    'The email or password is incorrect.',
    'Verify your email before signing in.',
    'Too many attempts. Wait a few minutes and try again.',
    'Tracer could not reach the account service.',
  ]) {
    await password.fill('short')
    await signIn.click()
    await expect(page.getByText(message, { exact: false })).toBeVisible()
  }
  expect(tokens).toEqual(['fixture-1', 'fixture-2', 'fixture-3', 'fixture-4', 'fixture-5'])
})

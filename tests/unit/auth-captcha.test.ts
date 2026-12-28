import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../..')
const read = (path: string) => readFileSync(resolve(root, path), 'utf8')

describe('authentication CAPTCHA hardening', () => {
  it('passes CAPTCHA tokens to every protected Supabase email-auth request', () => {
    const account = read('app/composables/auth/account.ts')

    expect(account).toMatch(/signUpWithEmail[\s\S]*captchaToken: input\.captchaToken/)
    expect(account).toMatch(/resendVerification[\s\S]*emailRedirectTo:[\s\S]*captchaToken/)
    expect(account).toMatch(/signInWithEmail[\s\S]*signInWithPassword\([\s\S]*options: \{ captchaToken \}/)
  })

  it('keeps the private Turnstile secret out of all client configuration', () => {
    const clientFiles = [
      '.env.example',
      'README.md',
      'app/pages/first-run.vue',
      'app/components/account/TurnstileWidget.vue',
    ].map(read).join('\n')

    expect(clientFiles).toContain('VITE_TURNSTILE_SITE_KEY')
    expect(clientFiles).not.toMatch(/VITE_TURNSTILE_SECRET|TURNSTILE_SECRET_KEY\s*[:=]/)
  })
})

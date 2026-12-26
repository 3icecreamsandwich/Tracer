import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('../../src/composables/app-settings-cache', () => ({ loadAppSettingsOnce: async () => ({ language: 'en' }) }))

import { applyAppLanguage, languageInit, useAppLanguage } from '../../src/composables/language'
import { messages } from '../../src/i18n/messages'
import { languageOptions, normalizeAppLanguage } from '../../src/i18n/locales'

describe('app language', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    applyAppLanguage('en')
  })

  it('offers the requested locales with native names', () => {
    expect(languageOptions.map((option) => option.code)).toEqual([
      'en', 'es', 'fr', 'zh-CN', 'hi'
    ])
    expect(languageOptions.every((option) => option.nativeName.trim().length > 0)).toBe(true)
  })

  it('preserves the Tracer brand and translates system labels', () => {
    applyAppLanguage('es')
    const { t } = useAppLanguage()
    expect(t('app.name')).toBe('Tracer')
    expect(t('settings.language')).toBe('Idioma')

    applyAppLanguage('zh-CN')
    expect(t('settings.language')).toBe('语言')
  })

  it('translates screenshot-visible Hindi controls and generated metadata', () => {
    applyAppLanguage('hi')
    const { t, translateAppGeneratedText } = useAppLanguage()

    for (const key of [
      'set.flashcardInstructions',
      'set.matchInstructions',
      'set.fullscreen',
      'common.restart',
      'set.termLabel',
      'set.definitionLabel',
      'create.themeHint',
      'create.generatedSetPlaceholder',
      'create.chooseFiles',
      'settings.advanced',
      'settings.apiKeySet',
    ]) {
      expect(t(key)).not.toBe(messages.en[key])
    }

    expect(translateAppGeneratedText('Synthesized from: MATH 400 2.4, MATH 400 3.2'))
      .toBe('इनसे सिंथेसाइज़ किया गया: MATH 400 2.4, MATH 400 3.2')
    expect(translateAppGeneratedText('User-written description')).toBe('User-written description')
  })

  it('updates document metadata when the language changes', () => {
    const documentElement = { lang: '', dir: '' }
    vi.stubGlobal('document', { documentElement })

    applyAppLanguage('hi')
    expect(documentElement).toEqual({ lang: 'hi', dir: 'ltr' })
  })

  it.each(['ar', 'de', 'ru', 'ja', 'ko'])('falls back to English for a saved %s locale', async (locale) => {
    expect(normalizeAppLanguage(locale)).toBe('en')
    const setItem = vi.fn()
    vi.stubGlobal('window', { localStorage: { getItem: () => locale, setItem } })

    applyAppLanguage('fr')
    expect(await languageInit()).toBe('en')
    expect(setItem).toHaveBeenCalledWith('tracer:language', 'en')
    expect(useAppLanguage().t('common.back')).toBe('Back')
  })

  it('applies English document metadata for a fresh session', async () => {
    const documentElement = { lang: '', dir: '' }
    vi.stubGlobal('document', { documentElement })
    vi.stubGlobal('window', {
      localStorage: {
        getItem: vi.fn(() => null),
        setItem: vi.fn(),
      },
    })

    await languageInit()

    expect(documentElement).toEqual({ lang: 'en', dir: 'ltr' })
  })

  it('keeps every locale aligned with the English message catalog', () => {
    const requiredKeys = Object.keys(messages.en).filter((key) => key !== 'app.name')
    for (const option of languageOptions) {
      if (option.code === 'en') continue
      expect(Object.keys(messages[option.code])).toEqual(expect.arrayContaining(requiredKeys))
    }
  })

  it('translates AI settings and preserves allowance placeholders in every locale', () => {
    for (const option of languageOptions) {
      const locale = messages[option.code]
      for (const key of ['ai.configure', 'ai.builtin', 'ai.myKeys', 'ai.service', 'ai.monthlyAllowance', 'ai.description', 'ai.remaining', 'ai.used']) {
        expect(locale[key], `${option.code}: ${key}`).toBeTruthy()
        if (option.code !== 'en') expect(locale[key]).not.toBe(messages.en[key])
      }
      expect(locale['ai.remaining']).toContain('{remaining}')
      expect(locale['ai.remaining']).toContain('{limit}')
      expect(locale['ai.remaining']).toContain('{date}')
    }
  })

  it('distinguishes the global set-and-guide search from set-only search', () => {
    for (const option of languageOptions) {
      const localeMessages = messages[option.code]
      expect(localeMessages['nav.searchPlaceholder']).toBeTruthy()
      expect(localeMessages['create.searchSetsPlaceholder']).toBeTruthy()
      expect(localeMessages['nav.searchPlaceholder']).not.toBe(
        localeMessages['create.searchSetsPlaceholder']
      )
    }
  })

  it('resolves the already-assigned classroom label in every locale', () => {
    const expected = {
      en: 'Already assigned', es: 'Ya asignado', fr: 'Déjà attribué', 'zh-CN': '已分配',
      hi: 'पहले से असाइन किया गया',
    } as const
    const { t } = useAppLanguage()
    for (const option of languageOptions) {
      applyAppLanguage(option.code)
      expect(t('classroom.alreadyAssigned')).toBe(expected[option.code])
    }
  })
})

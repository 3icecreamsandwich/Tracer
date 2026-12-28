export const languageOptions = [
  { code: 'en', englishName: 'English', nativeName: 'English' },
  { code: 'es', englishName: 'Spanish', nativeName: 'Español' },
  { code: 'fr', englishName: 'French', nativeName: 'Français' },
  { code: 'zh-CN', englishName: 'Chinese (Simplified)', nativeName: '简体中文' },
  { code: 'hi', englishName: 'Hindi', nativeName: 'हिन्दी' },
] as const

export type AppLanguage = typeof languageOptions[number]['code']

export const defaultLanguage = languageOptions[0].code

export function normalizeAppLanguage(value: unknown): AppLanguage {
  return languageOptions.find(option => option.code === value)?.code ?? defaultLanguage
}

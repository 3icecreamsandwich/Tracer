<template>
  <section
      :aria-label="t('settings.language')"
  >
      <div class="flex items-center justify-between gap-4">
          <h2 class="text-sm font-medium">
              {{ t("settings.language") }}
          </h2>

          <div ref="languageMenuRoot" class="relative shrink-0">
              <AppButton ui
                  type="button"
                  class="settings-language-trigger min-w-40 gap-3"
                  :aria-expanded="languageMenuOpen"
                  aria-haspopup="menu"
                  @click="languageMenuOpen = !languageMenuOpen"
              >
                  <span :lang="currentLanguageOption.code" dir="auto">{{
                      currentLanguageOption.nativeName
                  }}</span>
                  <AppIcon name="chevron-down" :size="20" />
              </AppButton>

              <div
                  v-if="languageMenuOpen"
                  class="absolute end-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-white py-1 shadow-lg shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/30"
                  role="menu"
                  :aria-label="t('settings.chooseLanguage')"
              >
                  <AppButton native
                      v-for="option in languageOptions"
                      :key="option.code"
                      type="button"
                      role="menuitemradio"
                      :aria-checked="language === option.code"
                      class="flex w-full items-center justify-between gap-3 px-3 py-2 text-start text-sm text-slate-900 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-400 dark:text-slate-50 dark:hover:bg-slate-900 dark:focus-visible:ring-slate-500"
                      @click="selectLanguage(option.code)"
                  >
                      <span dir="auto">
                          {{ option.englishName
                          }}<template
                              v-if="
                                  option.nativeName !==
                                  option.englishName
                              "
                          >
                              · <span :lang="option.code">{{ option.nativeName }}</span></template
                          >
                      </span>
                      <AppIcon v-if="language === option.code" name="check" :size="16" aria-hidden="true" />
                  </AppButton>
              </div>
          </div>
      </div>
  </section>
</template>

<script setup lang="ts">
import { useAppLanguage } from "~/src/composables/language"
import { languageOptions, type AppLanguage } from "~/src/i18n/locales"

const emit = defineEmits<{ select: [language: AppLanguage] }>()
const { language, currentLanguageOption, t } = useAppLanguage()
const languageMenuOpen = ref(false)
const languageMenuRoot = ref<HTMLElement | null>(null)

function onLanguageMenuPointerDown(event: PointerEvent) {
  const target = event.target
  if (target instanceof Node && languageMenuRoot.value?.contains(target)) return
  languageMenuOpen.value = false
}

function selectLanguage(language: AppLanguage) {
  languageMenuOpen.value = false
  emit("select", language)
}

onMounted(() => document.addEventListener("pointerdown", onLanguageMenuPointerDown))
onBeforeUnmount(() => document.removeEventListener("pointerdown", onLanguageMenuPointerDown))
</script>

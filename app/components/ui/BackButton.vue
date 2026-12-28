<template>
  <AppButton ui
    type="button"
    :disabled="isDisabled"
    :aria-label="props.label ?? t('common.back')"
    class="inline-flex items-center gap-2 border border-slate-200 bg-white/90 px-3 py-2 text-sm font-medium text-slate-900 shadow-lg shadow-slate-900/5 backdrop-blur transition-[margin,background-color] hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950/85 dark:text-slate-50 dark:shadow-black/25 dark:hover:bg-slate-950"
    @click="onBack"
  >
    <CreateChevron class="-ml-1" direction="left" />
    <span :class="compactOnMobile ? 'hidden sm:inline' : ''">{{ props.label ?? t('common.back') }}</span>
  </AppButton>
</template>

<script setup lang="ts">
import { navigateBack } from '~/composables/navigation/app-navigation'
import { useAppLanguage } from '~/composables/language'

const props = withDefaults(
  defineProps<{
    label?: string
    preventNavigation?: boolean
    compactOnMobile?: boolean
  }>(),
  {
    label: undefined,
    preventNavigation: false,
    compactOnMobile: false,
  },
)

const emit = defineEmits<{
  activate: []
}>()

const router = useRouter()
const route = useRoute()
const { t } = useAppLanguage()

const isDisabled = computed(() => {
  const path = route.path
  // Disable back button on homepage
  return path === '/'
})

function onBack() {
  if (props.preventNavigation) {
    emit('activate')
    return
  }
  navigateBack(router, route.path, window.history.state, { published: route.query.published === '1' })
}

</script>

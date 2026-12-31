<template>
  <AppDialog
    :open="open"
    :title="t('classroom.addClass')"
    title-class="text-3xl font-semibold"
    :close-label="t('common.close')"
    :busy="working"
    @close="emit('close')"
  >
    <p v-if="confirmation" role="status">{{ confirmation }}</p>
    <form v-else @submit.prevent="submit">
      <p v-if="teacher" class="mb-3 text-sm text-muted">Enter the class code to request teacher access. The class owner will see your verified email and can approve your request.</p>
      <label class="block">
        <span class="text-sm font-medium">{{ t('classroom.classCode') }}</span>
        <UInput
          v-model="code"
          data-autofocus
          required
          maxlength="20"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          class="w-full mt-1.5"
          :placeholder="t('classroom.codePlaceholder')"
        />
      </label>
      <p v-if="error || requestError" class="mt-3 text-sm text-red-700 dark:text-red-300" role="alert">
        {{ error || requestError }}
      </p>
      <div class="mt-5 flex flex-wrap justify-end gap-2">
        <AppButton variant="white" :disabled="working" @click="emit('close')">
          {{ t('common.cancel') }}
        </AppButton>
        <AppButton type="submit" :busy="working">
          {{ teacher ? 'Request access' : t('classroom.joinClass') }}
        </AppButton>
      </div>
    </form>
  </AppDialog>
</template>

<script setup lang="ts">
import { ClassroomError, classroomErrorKey, requestTeacherAccess } from '~/composables/classrooms'
import { useAppLanguage } from '~/composables/language'

const props = defineProps<{
  teacher?: boolean
  open: boolean
  busy?: boolean
  error?: string | null
}>()
const emit = defineEmits<{
  close: []
  submit: [code: string]
}>()
const { t } = useAppLanguage()
const code = ref('')
const sending = ref(false)
const working = computed(() => props.busy || sending.value)
const confirmation = ref('')
const requestError = ref('')

watch(() => props.open, (open) => {
  if (open) code.value = confirmation.value = requestError.value = ''
})

async function submit() {
  if (working.value || !code.value.trim()) return
  if (!props.teacher) return emit('submit', code.value)
  sending.value = true
  requestError.value = ''
  try {
    confirmation.value = await requestTeacherAccess(code.value)
      ? 'You already teach this class.'
      : 'Request sent. Refresh your dashboard after the owner approves you.'
  } catch (error) {
    requestError.value = error instanceof ClassroomError ? t(classroomErrorKey(error))
      : error instanceof Error ? error.message : t('classroom.errorUnknown')
  } finally { sending.value = false }
}
</script>

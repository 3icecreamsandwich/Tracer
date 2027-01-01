<template>
  <AppButton variant="white" aria-label="Schedule availability" title="Schedule availability"
    :disabled="disabled" :aria-pressed="!!schedule" @click="show()"><AppIcon name="clock" /></AppButton>
  <AppDialog :open="open" title="Material availability" close-label="Close" :busy="busy" @close="open = false">
    <form class="grid min-w-0 gap-4 text-sm" @submit.prevent="save">
      <p><strong v-if="editing">{{ editing.title }}. </strong><span v-else>Applies to all materials in the next assignment. </span> Times are shown in {{ zone }}. Leave the start blank for immediate access.</p>
      <label>Available from
        <input v-model="start" class="mt-1 block w-full min-w-0 rounded-xl bg-muted p-3" type="datetime-local">
      </label>
      <label class="flex items-center gap-2"><input v-model="indefinite" type="checkbox"> Available indefinitely</label>
      <label v-if="!indefinite">Available until
        <input v-model="end" required class="mt-1 block w-full min-w-0 rounded-xl bg-muted p-3" type="datetime-local">
      </label>
      <p v-if="error" role="alert" class="text-error">{{ error }}</p>
      <AppButton class="justify-self-end" type="submit" :busy="busy">Save availability</AppButton>
    </form>
  </AppDialog>
</template>

<script setup lang="ts">
import { scheduleMaterial, type MaterialWindow } from '~/composables/classrooms'
const props = defineProps<{ disabled: boolean, classId: string }>()
const editing = ref<{ id: string, title: string, window: MaterialWindow } | null>(null)
const emit = defineEmits<{ changed: [id: string, window: MaterialWindow] }>()
const schedule = defineModel<MaterialWindow | null>({ required: true })
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
const open = ref(false)
const busy = ref(false)
const start = ref('')
const end = ref('')
const indefinite = ref(true)
const error = ref('')
function localTime(iso?: string | null) {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
defineExpose({ show })
function show(existing: typeof editing.value = null) {
  editing.value = existing
  open.value = true
  const item = existing?.window ?? schedule.value
  start.value = localTime(item?.availableAt)
  end.value = localTime(item?.closesAt)
  indefinite.value = !end.value
  error.value = ''
}
async function save() {
  if (busy.value) return
  busy.value = true
  try {
    const from = start.value ? new Date(start.value).toISOString() : null
    const until = indefinite.value ? null : new Date(end.value).toISOString()
    if (localTime(from) !== start.value || (until && localTime(until) !== end.value)) {
      error.value = 'Choose a valid local time.'
      return
    }
    if (from && until && until <= from) {
      error.value = 'Choose an end after the start.'
      return
    }
    const window = { availableAt: from, closesAt: until }
    if (editing.value) {
      const { id } = editing.value
      await scheduleMaterial(props.classId, id, window)
      emit('changed', id, window)
    } else {
      schedule.value = from || until ? window : null
    }
    open.value = false
  } catch { error.value = 'Could not save availability. Check the dates and try again.' }
  finally { busy.value = false }
}
</script>

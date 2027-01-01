<template>
  <p v-if="loading" role="status" class="text-muted">Loading attempts…</p>
  <p v-else-if="error" role="alert">Could not load attempt history.</p>
  <p v-else-if="!points.length" class="text-muted">No attempt history available.</p>
  <figure v-else class="min-w-0 rounded-xl bg-muted p-3">
    <figcaption class="text-xs font-semibold">{{ rated ? 'Accuracy by attempt' : 'Study time by attempt' }} · {{ points.length }} most recent</figcaption>
    <div class="mt-3 flex gap-2 text-xs text-muted">
      <div class="flex h-28 flex-col justify-between"><span>{{ maximum }}{{ unit }}</span><span>{{ Math.round(maximum / 2) }}{{ unit }}</span><span>0{{ unit }}</span></div>
      <ol class="flex min-w-0 flex-1 gap-1 overflow-x-auto">
        <li v-for="(point, index) in bars" :key="index" class="min-w-8 flex-1 text-center" :title="point.label">
          <div class="flex h-28 items-end justify-center border-y border-default bg-default">
            <span class="w-3/5 max-w-10 rounded-t" :class="point.value == null ? 'bg-slate-400' : 'bg-emerald-600'"
              :style="{ height: Math.min(100, Math.max(3, 100 * (point.value ?? 0) / maximum)) + '%' }" />
          </div>
          <span class="sr-only">{{ point.label }}</span>{{ point.value == null ? '—' : point.value + unit }}
        </li>
      </ol>
    </div>
    <p class="mt-2 text-xs text-muted">Oldest to newest · — {{ rated ? 'Unrated' : 'Time unavailable' }}</p>
  </figure>
</template>

<script setup lang="ts">
import { getSupabaseClient } from '~/composables/auth/client'
import type { ClassroomProgressRow } from '~/composables/classrooms'
const props = defineProps<{ row: ClassroomProgressRow }>()
const points = ref<{ score: number | null, duration: number | null, label: string }[]>([])
const rated = computed(() => points.value.some(point => point.score != null))
const unit = computed(() => rated.value ? '%' : 's')
const maximum = computed(() => rated.value ? 100 : Math.max(2, ...points.value.map(point => point.duration ?? 0)))
const bars = computed(() => points.value.map(point => ({
  label: point.label, value: rated.value ? point.score : point.duration,
})))
const loading = ref(true)
const error = ref(false)
onMounted(async () => {
  try {
    const { data, error: failure } = await getSupabaseClient().from('attempts')
      .select('submitted_at,score_earned,score_possible,duration_seconds')
      .eq('assignment_id', props.row.assignmentId).eq('student_id', props.row.studentId)
      .in('status', ['submitted', 'graded']).order('submitted_at', { ascending: false }).limit(30)
    if (failure) throw failure
    points.value = data.reverse().map(a => ({
      score: a.score_earned != null && Number(a.score_possible) > 0 ? Math.round(100 * a.score_earned / a.score_possible) : null,
      duration: a.duration_seconds,
      label: new Date(a.submitted_at).toLocaleString(),
    }))
  } catch { error.value = true }
  finally { loading.value = false }
})
</script>

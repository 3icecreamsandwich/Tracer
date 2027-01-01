<template>
  <div class="practice-settings">
    <HorizontalSwitcher
      label="Session mode"
      class="mx-2 mt-1 w-auto!"
      :options="sessionModes"
      :selected="sessionMode"
      @select="$emit('update:sessionMode', $event)"
    />
    <div class="mt-2 border-t border-slate-200 py-1 dark:border-slate-800">
      <p class="px-2 py-1 text-xs uppercase tracking-wide text-slate-500">Question types</p>
      <AppButton native v-for="item in choices" :key="item.kind" type="button" class="settings-row" :aria-pressed="questionTypes[item.kind]" @click="$emit('toggleType', item.kind)"><span>{{ item.label }}</span><Check v-if="questionTypes[item.kind]" :size="16" aria-hidden="true" /></AppButton>
    </div>
    <div class="border-t border-slate-200 py-1 dark:border-slate-800">
      <label class="settings-row"><span>Questions</span><input :value="questionCount" type="number" min="1" :max="questionLimit" class="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-right dark:border-slate-700 dark:bg-slate-950" @input="$emit('update:questionCount', Number(($event.target as HTMLInputElement).value))" @change="$emit('clampCount')" /></label>
      <AppButton native type="button" class="settings-row" :aria-pressed="shuffle" @click="$emit('update:shuffle', !shuffle)"><span>Shuffle questions</span><Check v-if="shuffle" :size="16" aria-hidden="true" /></AppButton>
      <AppButton native type="button" class="settings-row" :aria-pressed="timed" @click="$emit('update:timed', !timed)"><span>Time limit</span><Check v-if="timed" :size="16" aria-hidden="true" /></AppButton>
      <label v-if="timed" class="settings-row"><span>Minutes</span><input :value="minutes" type="number" min="1" max="60" class="w-16 rounded-md border border-slate-300 bg-white px-2 py-1 text-right dark:border-slate-700 dark:bg-slate-950" @input="$emit('update:minutes', Math.max(1, Math.min(60, Number(($event.target as HTMLInputElement).value) || 1)))" /></label>
    </div>
    <div class="space-y-2 border-t border-slate-200 px-2 pt-2 pb-1 dark:border-slate-800">
      <AppButton block :disabled="busy" @click="$emit('apply')">Restart {{ sessionMode }}</AppButton>
      <AppButton v-if="canStartBuiltinPractice && sessionMode === 'practice'" block variant="white" :disabled="busy" @click="$emit('applyWithAi')">
        Start AI practice (1 action)
      </AppButton>
    </div>
  </div>
</template>
<script setup lang="ts">
import Check from "@lucide/vue/dist/esm/icons/check.mjs"
const sessionModes = [
  { value: 'practice', label: 'Practice', grow: 1 },
  { value: 'test', label: 'Test', grow: 1 },
] as const
type QuestionKind = 'multiple_choice' | 'true_false' | 'written'
defineProps<{ sessionMode: 'practice' | 'test'; choices: { kind: QuestionKind; label: string }[]; questionTypes: Record<QuestionKind, boolean>; questionCount: number; questionLimit: number; shuffle: boolean; timed: boolean; minutes: number; busy: boolean; canStartBuiltinPractice?: boolean }>()
defineEmits<{ apply: []; applyWithAi: []; clampCount: []; toggleType: [kind: QuestionKind]; 'update:sessionMode': [value: 'practice' | 'test']; 'update:questionCount': [value: number]; 'update:shuffle': [value: boolean]; 'update:timed': [value: boolean]; 'update:minutes': [value: number] }>()
</script>

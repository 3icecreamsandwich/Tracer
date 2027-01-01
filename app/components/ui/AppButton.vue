<template>
  <button v-if="native" ref="buttonEl" class="app-button" :type="type" :disabled="disabled || busy"><slot /></button>
  <UButton
    v-else
    ref="buttonEl"
    class="app-button"
    :to="to"
    :type="type"
    :color="ui ? (color === 'secondary' ? 'neutral' : color || 'primary') : variant === 'danger' ? 'error' : color === 'secondary' ? 'neutral' : 'primary'"
    :variant="buttonVariant"
    :class="appearance && `tracer-button-${appearance}`"
    :size="size"
    :block="block"
    :disabled="disabled"
    :loading="busy"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps"><slot :name="name" v-bind="slotProps || {}" /></template>
  </UButton>
</template>

<script setup lang="ts">
import type { RouteLocationRaw } from "vue-router"
const props = withDefaults(defineProps<{
  native?: boolean
  ui?: boolean
  color?: 'primary' | 'secondary' | 'neutral' | 'error' | 'success' | 'warning' | 'info'
  to?: RouteLocationRaw
  type?: 'button' | 'submit' | 'reset'
  variant?: 'dark' | 'white' | 'danger' | 'solid' | 'soft' | 'ghost' | 'outline' | 'subtle' | 'link'
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'
  block?: boolean
  disabled?: boolean
  busy?: boolean
}>(), {
  type: 'button',
  size: 'md',
})

const buttonVariant = computed(() => {
  const { color, ui, variant } = props
  if (!ui) return !color && (!variant || variant === 'dark') ? 'solid' : 'soft'
  if (variant === 'dark') return 'solid'
  if (!variant || variant === 'white' || variant === 'danger') return 'soft'
  return variant
})

const appearance = computed(() => {
  const { color, ui, variant } = props
  if (color === 'secondary') return 'secondary'
  if (color && color !== 'primary') return
  if (variant === 'white') return 'secondary'
  if ((!variant && (!ui || color === 'primary')) || variant === 'dark' || variant === 'solid') return 'primary'
})

const buttonEl = ref<HTMLElement | { $el: HTMLElement } | null>(null)
const element = () => {
  const target = buttonEl.value
  return target && '$el' in target ? target.$el : target
}
defineExpose({
  focus: () => element()?.focus(),
  contains: (node: Node | null) => element()?.contains(node) ?? false,
})
</script>

<style scoped>
.app-button {
  border-radius: var(--app-button-radius, 12px) !important;
}

.tracer-button-primary[data-slot="base"] {
  background: var(--tracer-button-primary);
  color: var(--tracer-button-primary-text) !important;
}

.tracer-button-primary[data-slot="base"]:hover:not(:disabled) {
  background: var(--tracer-button-primary-hover);
  color: var(--tracer-button-primary-text) !important;
}

.tracer-button-primary[data-slot="base"]:active:not(:disabled) {
  background: var(--tracer-button-primary-active);
}
.tracer-button-secondary[data-slot="base"] {
  background: var(--tracer-button-secondary);
  color: var(--ui-text);
}
.tracer-button-secondary[data-slot="base"]:hover:not(:disabled) {
  background: var(--tracer-button-secondary-hover);
}
.tracer-button-secondary[data-slot="base"]:active:not(:disabled) {
  background: var(--tracer-button-secondary-active);
}
</style>

<template>
  <component
    :is="navigation ? 'nav' : 'div'"
    class="horizontal-switcher flex w-fit max-w-full gap-1 overflow-x-auto rounded-(--tracer-radius-surface) bg-(--tracer-switcher) p-1"
    :role="navigation ? undefined : tabs ? 'tablist' : 'group'"
    :aria-label="label"
  >
    <AppButton
      v-for="option in options"
      :key="option.value"
      ui
      type="button"
      :to="option.to"
      :replace="option.replace"
      :variant="option.value === selected ? 'solid' : 'ghost'"
      :role="tabs ? 'tab' : undefined"
      :aria-current="navigation && option.value === selected ? 'page' : undefined"
      :aria-selected="tabs ? option.value === selected : undefined"
      :aria-pressed="!navigation && !tabs ? option.value === selected : undefined"
      :disabled="option.disabled"
      class="horizontal-switcher-option shrink-0 whitespace-nowrap"
      :class="option.class"
      :style="{ flexGrow: option.grow }"
      @click="!option.to && $emit('select', option.value)"
    >
      <slot name="leading" :value="option.value" />
      {{ option.label }}
    </AppButton>
  </component>
</template>

<script setup lang="ts" generic="Value extends string">
defineProps<{
  options: readonly {
    value: Value
    label: string
    to?: string
    replace?: boolean
    disabled?: boolean
    grow?: number
    class?: string
  }[]
  label: string
  selected?: Value
  navigation?: boolean
  tabs?: boolean
}>()

defineEmits<{ select: [value: Value] }>()
</script>

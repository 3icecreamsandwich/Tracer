<script setup lang="ts">
import type { CardImageSide, DraftCard } from '~/src/composables/cards/draft-cards'
import { useAppLanguage } from '~/src/composables/language'

const card = defineModel<DraftCard>({ required: true })
defineProps<{ cardNumber: number; busy: boolean; editableImages?: boolean }>()
const emit = defineEmits<{
  insertCard: []
  openImagePicker: [cardKey: string, side: CardImageSide]
  imagePicked: [event: Event, cardKey: string, side: CardImageSide]
  removeImage: [cardKey: string, side: CardImageSide]
}>()

const { t } = useAppLanguage()
const cardFields = [
  { id: 'term', label: 'create.term', image: 'frontImage' },
  { id: 'definition', label: 'create.definition', image: 'backImage' },
] as const

function handleEntryKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return
  event.preventDefault()
  emit('insertCard')
}

function updateAltText(side: CardImageSide, altText: string) {
  const image = card.value[side]
  if (image) card.value = { ...card.value, [side]: { ...image, altText } }
}
</script>

<template>
  <div class="grid gap-4 md:grid-cols-2">
    <div v-for="field in cardFields" :key="field.id" class="grid min-w-0 content-start gap-2">
      <label class="text-sm font-bold" :for="`${field.id}-${card.key}`">{{ t(field.label) }}</label>
      <div class="card-entry-tall flex items-start gap-2">
        <UInput
          v-if="field.id === 'term'"
          :id="`${field.id}-${card.key}`"
          :model-value="card.front"
          @update:model-value="card = { ...card, front: $event }"
          type="text"
          autocomplete="off"
          class="min-w-0 flex-1"
          @keydown="handleEntryKeydown"
        />
        <UTextarea
          v-else
          :id="`${field.id}-${card.key}`"
          :model-value="card.back"
          @update:model-value="card = { ...card, back: $event }"
          :rows="2"
          autoresize
          :ui="{ base: 'resize-none [field-sizing:content]' }"
          class="min-w-0 flex-1"
          @keydown="handleEntryKeydown"
        />
        <AppButton
          v-if="!card[field.image]"
          ui
          variant="ghost"
          size="sm"
          class="size-10 shrink-0 justify-center !p-0"
          :disabled="busy"
          :aria-label="`Add image to ${field.id} for card ${cardNumber}`"
          :title="t('create.addImage')"
          @click="$emit('openImagePicker', card.key, field.image)"
        >
          <AppIcon name="image-plus" />
        </AppButton>
        <AppButton
          v-else-if="editableImages"
          ui
          variant="ghost"
          size="sm"
          class="size-10 shrink-0 justify-center !p-0"
          :disabled="busy"
          :aria-label="`Remove image from ${field.id} for card ${cardNumber}`"
          :title="t('common.remove')"
          @click="$emit('removeImage', card.key, field.image)"
        >
          <AppIcon name="trash" />
        </AppButton>
      </div>
      <template v-if="card[field.image]">
        <p class="truncate text-xs text-muted" :title="card[field.image]?.filename">{{ card[field.image]?.filename }}</p>
        <label class="text-xs text-muted" :class="{ 'font-bold': editableImages }" :for="`${field.id}-image-alt-${card.key}`">Image description</label>
        <UInput
          :id="`${field.id}-image-alt-${card.key}`"
          :model-value="card[field.image]?.altText"
          @update:model-value="updateAltText(field.image, $event)"
          type="text"
          maxlength="500"
          placeholder="Describe this image for screen readers"
          class="w-full"
        />
      </template>
      <input
        :id="`${field.image}-${card.key}`"
        class="sr-only"
        type="file"
        accept="image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg"
        @change="$emit('imagePicked', $event, card.key, field.image)"
      />
    </div>
  </div>
</template>

<style scoped>
.card-entry-tall :deep(input),
.card-entry-tall :deep(textarea) {
  min-height: 3.5rem;
}
</style>

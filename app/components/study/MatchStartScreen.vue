<template>
  <div class="match-start" :class="{ 'match-start--fullscreen': fullscreen }">
    <div class="match-demo" aria-hidden="true">
      <div class="match-demo-card match-demo-card--one"><span>Term</span></div>
      <div class="match-demo-card match-demo-card--two">
        <span>Definition</span>
      </div>
      <div class="match-demo-card match-demo-card--three">
        <span>Term</span>
      </div>
      <div class="match-demo-card match-demo-card--four">
        <span>Definition</span>
      </div>
    </div>
    <div class="match-start-copy">
      <h3>{{ t("set.ready") }}</h3>
      <p>{{ t("set.matchInstructions") }}</p>
      <AppButton
        color="primary"
        class="match-start-button"
        :disabled="disabled"
        @click="$emit('start')"
        >{{ t("set.start") }}</AppButton
      >
    </div>
  </div>
</template>
<script setup lang="ts">
import { useAppLanguage } from "~/composables/language"
defineProps<{ disabled?: boolean; fullscreen?: boolean }>()
defineEmits<{ start: [] }>()
const { t } = useAppLanguage()
</script>
<style scoped>
.match-start {
  display: flex;
  flex: 1;
  min-height: 16rem;
  width: 100%;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: clamp(22px, 4vh, 44px);
  padding: 16px;
  border-radius: var(--tracer-radius-control);
  background: var(--ui-bg-muted);
  text-align: center;
}
.match-start--fullscreen {
  background: transparent;
}
.match-demo {
  display: grid;
  grid-template-columns: repeat(2, clamp(88px, 13vw, 168px));
  gap: 8px;
  transform: rotate(-7deg);
}
.match-demo-card {
  display: flex;
  height: clamp(56px, 10vh, 110px);
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--tracer-control-contrast);
  color: var(--ui-text-muted);
  font-size: clamp(12px, 1.1vw, 16px);
  font-weight: 600;
  animation: match-demo 5s ease-in-out infinite;
}
.match-demo-card--one,
.match-demo-card--four {
  animation-delay: 0s;
}
.match-demo-card--two,
.match-demo-card--three {
  animation-delay: 2.5s;
}
.match-start-copy {
  display: grid;
  width: min(100%, 390px);
  gap: 8px;
}
.match-start-copy h3 {
  margin: 0;
  color: var(--ui-text);
  font-size: clamp(22px, 2vw, 32px);
  font-weight: 700;
}
.match-start-copy p {
  margin: 0;
  color: var(--ui-text-muted);
  font-size: 16px;
}
.match-start-button {
  margin-top: 8px;
  width: 88%;
  justify-self: center;
  justify-content: center;
}
@keyframes match-demo {
  0%,
  12%,
  48%,
  100% {
    background: var(--tracer-control-contrast);
    color: var(--ui-text-muted);
    transform: scale(1);
  }
  20%,
  38% {
    background: var(--tracer-correct-bg);
    color: var(--tracer-correct-text);
    transform: scale(0.95);
  }
}
@media (max-height: 600px), (max-width: 639px) {
  .match-start {
    overflow: auto;
    justify-content: safe center;
  }
  .match-demo-card {
    height: 46px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .match-demo-card {
    animation: none;
  }
}
</style>

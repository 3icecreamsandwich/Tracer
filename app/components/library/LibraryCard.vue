<template>
  <article class="library-card">
    <NuxtLink :to="to" :draggable="false" class="library-card__main" :aria-label="title"><h3>{{ title }}</h3></NuxtLink>
    <p v-if="description" class="library-card__description line-clamp-2">{{ description }}</p>
    <footer class="library-card__author truncate">{{ author || 'Tracer' }}</footer>
  </article>
</template>

<script setup lang="ts">
defineProps<{ title: string; to: string; description?: string; author?: string }>()
</script>
<style scoped>
.library-card { position:relative; display:flex; flex-direction:column; min-width:0; height:176px; overflow:hidden; padding:var(--tracer-card-padding); border-radius:var(--tracer-radius-surface); background:var(--ui-bg-muted); transition:background-color 160ms ease,box-shadow 160ms ease; }
.library-card:hover { background:var(--ui-bg-elevated); }
.library-card__main { min-width:0; }
h3 { color:var(--ui-text-highlighted); font-size:1.125rem; line-height:1.4; font-weight:var(--font-weight-semibold); overflow-wrap:anywhere; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.library-card__main::after { content:''; position:absolute; inset:0; border-radius:inherit; }
.library-card__main:focus-visible { outline:none; }
.library-card:has(.library-card__main:focus-visible) { outline:2px solid var(--ui-primary); outline-offset:3px; }
.library-card__description { margin-top:10px; font-size:.9375rem; line-height:1.55; color:var(--ui-text-muted); }
.library-card__author { margin-top:auto; padding-top:8px; font-size:.875rem; color:var(--ui-text-muted); }
</style>

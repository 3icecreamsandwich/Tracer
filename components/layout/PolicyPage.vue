<template>
  <main id="main-content" class="text-default">
    <article class="tracer-content tracer-content-form px-5 sm:px-8">
      <NuxtLink to="/first-run" class="text-sm font-medium underline underline-offset-4 hover:text-slate-700 dark:hover:text-slate-200">Back to sign in</NuxtLink>
      <h1 class="tracer-page-title mt-5">{{ title }}</h1>
      <p v-if="updated" class="mt-3 text-sm text-slate-600 dark:text-slate-300">Last updated: {{ updated }}</p>
      <div class="mt-6 space-y-6 text-base leading-7 text-slate-800 dark:text-slate-200">
        <slot />
      </div>
    </article>
  </main>
</template>

<script setup lang="ts">
defineProps<{ title: string; updated?: string }>()
</script>

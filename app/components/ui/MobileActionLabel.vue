<template>
  <component :is="icons[icon]" class="mobile-action-icon md:hidden" :size="20" aria-hidden="true" />
  <span class="max-md:sr-only"><slot /></span>
</template>

<script setup lang="ts">
import join from '@lucide/vue/dist/esm/icons/log-in.mjs'
import settings from '@lucide/vue/dist/esm/icons/settings.mjs'
import plus from '@lucide/vue/dist/esm/icons/plus.mjs'
import details from '@lucide/vue/dist/esm/icons/chart-column.mjs'
import assign from '@lucide/vue/dist/esm/icons/clipboard-plus.mjs'
import invite from '@lucide/vue/dist/esm/icons/user-plus.mjs'
import refresh from '@lucide/vue/dist/esm/icons/refresh-cw.mjs'
import edit from '@lucide/vue/dist/esm/icons/pencil.mjs'
import share from '@lucide/vue/dist/esm/icons/share.mjs'
import dashboard from '@lucide/vue/dist/esm/icons/layout-dashboard.mjs'
import clear from '@lucide/vue/dist/esm/icons/trash-2.mjs'
import check from '@lucide/vue/dist/esm/icons/check.mjs'
import generate from '@lucide/vue/dist/esm/icons/sparkles.mjs'
import next from '@lucide/vue/dist/esm/icons/arrow-right.mjs'

import password from '@lucide/vue/dist/esm/icons/key-round.mjs'
import signout from '@lucide/vue/dist/esm/icons/log-out.mjs'
import report from '@lucide/vue/dist/esm/icons/flag.mjs'
import folder from '@lucide/vue/dist/esm/icons/folder-symlink.mjs'

const icons = { join, password, signout, report, folder, settings, plus, details, assign, invite, refresh, edit, share, dashboard, clear, check, generate, next }
defineProps<{ icon: keyof typeof icons }>()
</script>

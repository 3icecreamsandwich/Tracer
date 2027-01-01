<template>
  <svg viewBox="0 0 220 150" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="empty-art" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <g transform="rotate(-7 110 75)">
      <g v-if="kind === 'folder'" transform="rotate(4 110 75)">
        <path class="shade" d="M38 116V29q0-10 10-10h38l15 13h71q10 0 10 10v74Z"/>
        <rect class="paper" x="54" y="38" width="112" height="60" rx="6"/>
        <path class="shade" d="M38 119 32 60q-1-9 9-9h138q10 0 9 9l-6 59q-1 11-12 11H50q-11 0-12-11Z"/>
      </g>
      <g v-else-if="kind === 'people'">
        <g v-for="x in [59,161]" :key="x" class="shade">
          <circle :cx="x" cy="57" r="17"/>
          <rect :x="x-29" y="81" width="58" height="31" rx="15"/>
        </g>
        <circle class="paper" cx="110" cy="43" r="23"/>
        <rect class="paper" x="69" y="75" width="82" height="48" rx="23"/>
      </g>
      <g v-else-if="kind === 'activity'">
        <rect class="shade" x="31" y="23" width="158" height="104" rx="12"/>
        <path d="M51 100h117M60 82l31-24 26 13 39-30m-16 0h16v16"/>
      </g>
      <g v-else-if="kind === 'materials'">
        <rect class="shade" x="64" y="23" width="95" height="108" rx="9" transform="rotate(17 111 77)"/>
        <rect class="paper" x="52" y="16" width="95" height="112" rx="9"/>
        <path d="M73 43h39M73 64h54M73 81h54M73 98h30"/>
      </g>
      <g v-else>
        <rect class="shade" x="57" y="32" width="128" height="86" rx="10" transform="rotate(16 121 75)"/>
        <rect class="paper" x="37" y="28" width="128" height="86" rx="10"/>
        <path d="M66 64h69M81 79h39"/>
        <g v-if="kind === 'history'">
          <circle class="paper" cx="163" cy="103" r="28"/>
          <path d="M163 88v15l11 7"/>
        </g>
        <g v-if="kind === 'search'">
          <circle class="paper" cx="155" cy="91" r="23"/>
          <path d="m172 108 21 21" stroke-width="4"/>
        </g>
      </g>
    </g>
  </svg>
</template>
<script setup lang="ts">
defineProps<{ kind: 'cards' | 'history' | 'people' | 'materials' | 'activity' | 'folder' | 'search' }>()
</script>
<style scoped>
.empty-art {
  width: 100%;
  height: 100%;
  filter: grayscale(1);
  color: color-mix(in srgb, var(--ui-text-muted) 27%, var(--ui-bg));
}
.paper { fill: color-mix(in srgb, var(--ui-text-muted) 10%, var(--ui-bg)); }
.shade { fill: color-mix(in srgb, var(--ui-text-muted) 19%, var(--ui-bg)); }
:global(.dark .empty-art) {
  filter: none;
  color: color-mix(in srgb, #9bbcf3 21%, var(--ui-bg));
}
:global(.dark .empty-art .paper) { fill: color-mix(in srgb, #9bbcf3 8%, var(--ui-bg)); }
:global(.dark .empty-art .shade) { fill: color-mix(in srgb, #9bbcf3 15%, var(--ui-bg)); }
</style>

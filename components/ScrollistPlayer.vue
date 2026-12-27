<script setup lang="ts">
import { loadPlayerAPI, type Player } from '~/src/composables/scrollist-player'
import type { Clip } from '~/src/composables/scrollist'

const props = defineProps<{ clip: Clip; active: boolean }>()
const muted = defineModel<boolean>('muted', { required: true })
const frame = ref<HTMLIFrameElement>()
const src = 'https://www.youtube-nocookie.com/embed/' + props.clip.id +
  '?enablejsapi=1&controls=0&playsinline=1&rel=0&origin=' + encodeURIComponent(window.location.origin)
let player: Player | undefined
let ready = false

function togglePlayback() {
  if (!props.active || !ready || !player) return
  const state = player.getPlayerState()
  // YouTube reports 1 while playing and 3 while buffering.
  if (state === 1 || state === 3) player.pauseVideo()
  else player.playVideo()
}

defineExpose({ togglePlayback })

function syncPlayback() {
  if (!ready || !player) return
  if (!props.active) return player.pauseVideo()
  if (muted.value) player.mute()
  else player.unMute()
  player.playVideo()
}

onMounted(async () => {
  const api = await loadPlayerAPI().catch(() => null)
  // The embed still supports manual playback if the API script is blocked.
  if (!frame.value || !api) return
  player = new api.Player(frame.value, {
    events: {
      onAutoplayBlocked() {
        if (!ready || !props.active || muted.value) return
        muted.value = true
      },
      onReady() {
        ready = true
        syncPlayback()
      },
    },
  })
})
watch([() => props.active, muted], syncPlayback)
onBeforeUnmount(() => {
  ready = false
  player?.destroy()
})
</script>

<template>
  <div class="h-full w-full" :inert="!active">
    <iframe ref="frame" class="h-full w-full rounded-[14px] bg-black" :title="clip.title" :src="src"
      referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen />
  </div>
</template>

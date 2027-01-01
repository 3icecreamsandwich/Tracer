<template>
  <div class="tracer-shell flex min-h-screen flex-col bg-default text-default" :class="{ 'set-shell': isSetViewer, 'has-app-nav': !hideNavbar }">
    <AppTopbar v-if="!hideNavbar" />
    <div v-if="!hideNavbar" class="topbar-spacer shrink-0" aria-hidden="true" />

    <div class="tracer-workspace flex flex-1 min-w-0" :class="{ 'workspace-with-nav': !hideNavbar }">
      <AppSidebar v-if="!hideNavbar" class="desktop-sidebar" />
      <div class="tracer-workspace-content flex-1 min-w-0">
      <div v-if="creationNavigationError" role="alert" class="mx-auto mt-4 max-w-3xl rounded-(--tracer-radius-surface) border border-orange-300 bg-orange-50 p-4 text-orange-950 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-50">
        <p class="font-semibold">Could not open the creation page.</p>
        <p class="mt-1 wrap-break-word text-sm">{{ creationNavigationError.message }}</p>
        <a :href="creationNavigationError.path" class="mt-3 inline-block font-semibold underline">Reload this page and try again</a>
      </div>
      <slot />
      </div>
    </div>

    <template v-if="!hideNavbar">
      <div v-if="mobileMenuOpen" id="mobile-navigation" ref="mobileMenu" class="mobile-menu fixed inset-x-4 z-30 rounded-xl bg-muted p-3">
        <AppSidebar mobile class="w-full" @navigate="closeMobileMenu" />
      </div>
      <nav :class="{ 'study-dock': dockStudyModes }" class="mobile-bottom-nav fixed inset-x-0 bottom-0 z-30 justify-between pointer-events-none" aria-label="Mobile navigation">
        <span v-if="!dockStudyModes" aria-hidden="true" class="mobile-nav-spacer" />
        <span ref="mobileMenuToggle">
          <AppButton color="secondary" class="mobile-nav-button" :aria-expanded="mobileMenuOpen" :aria-controls="mobileMenuOpen ? 'mobile-navigation' : undefined" :aria-label="t('nav.openNavigation')" @click="toggleMobileMenu">
            <component :is="mobileMenuOpen ? X : Menu" :size="20" aria-hidden="true" />
          </AppButton>
        </span>
        <div v-if="dockStudyModes" id="mobile-study-modes" />
        <div v-if="dockStudyModes && chatAvailable" id="mobile-study-assistant" />
        <AppButton v-else color="secondary" class="mobile-nav-button" aria-label="Chat unavailable" :class="{ invisible: chatAvailable }" disabled>
          <MessageSquare :size="20" aria-hidden="true" />
        </AppButton>
      </nav>
    </template>
    <LazyFloatingPageChat v-if="!hideFloatingChat" :docked="dockStudyModes && chatAvailable" />
  </div>
</template>

<script setup lang="ts">
 import Menu from '@lucide/vue/dist/esm/icons/menu.mjs'
 import MessageSquare from '@lucide/vue/dist/esm/icons/message-square.mjs'
 import X from '@lucide/vue/dist/esm/icons/x.mjs'
 import { useAppLanguage } from '~/composables/language'
 import { useFloatingChatPreference } from '~/composables/floating-chat'

 import {
   navigateBack,
   resolveAppShortcut,
   shouldPreventFullscreenExit,
 } from '~/composables/navigation/app-navigation'
 import { startStudyStreakTracking } from '~/composables/study-streak'
 import { useTestSessionState } from '~/composables/test-session'
 import { redactSensitiveText } from '~/composables/security/redact'

 import { releaseOrphanedScrollLock } from '~/composables/modal-stack'
 import { useRecentLibrary } from '~/composables/recent-library'

 const { t } = useAppLanguage()
 const { floatingChatEnabled, floatingChatReady } = useFloatingChatPreference()
 const chatAvailable = computed(() => !hideFloatingChat.value && floatingChatReady.value && floatingChatEnabled.value)
 const mobileMenuOpen = ref(false)
 const mobileMenu = ref<HTMLElement | null>(null)
 const mobileMenuToggle = ref<HTMLElement | null>(null)

 function toggleMobileMenu(event: MouseEvent) {
   mobileMenuOpen.value = !mobileMenuOpen.value
   if (mobileMenuOpen.value && event.detail === 0) {
     void nextTick(() => mobileMenu.value?.querySelector('a')?.focus())
   }
 }

 function closeMobileMenu() {
   mobileMenuOpen.value = false
 }

 function dismissMobileMenu(event: PointerEvent) {
   const target = event.target
   if (!mobileMenuOpen.value || !(target instanceof Node)) return
   if (!mobileMenu.value?.contains(target) && !mobileMenuToggle.value?.contains(target)) closeMobileMenu()
 }

 function goBack() {
   navigateBack(router, route.path, window.history.state, { published: route.query.published === '1' })
 }

 const { record } = useRecentLibrary()
 const route = useRoute()
 const router = useRouter()
 const creationNavigationError = useState<{ path: string; message: string } | null>('creation-navigation-error', () => null)
 let removeNavigationErrorHandler: (() => void) | undefined
 let removeNavigationSuccessHandler: (() => void) | undefined
 const { testSessionCompleted } = useTestSessionState()

 const hideNavbar = computed(() => route.meta?.hideNavbar === true)
 const isTestRoute = computed(() => /^\/set\/.+-test\/?$/.test(route.path))
 const hideFloatingChat = computed(() =>
   route.meta?.hideFloatingChat === true ||
   (isTestRoute.value && !testSessionCompleted.value)
 )

 const isSetViewer = computed(() => /^\/(?:set|public-sets)\/[^/]+\/?$/.test(route.path) && !isStudyRoute.value)
 const phone = window.matchMedia('(max-width: 767px)')
 const isPhone = ref(phone.matches)
 const syncPhone = () => { isPhone.value = phone.matches }
 const dockStudyModes = computed(() => isPhone.value && isSetViewer.value && !hideNavbar.value)
 provide('dockStudyModes', dockStudyModes)
 const isStudyRoute = computed(() => /^\/set\/.+-(flashcards|learn|match|test|chat)\/?$/.test(route.path))

 function onGlobalKeydown(event: KeyboardEvent) {
   if (event.key === 'Escape' && mobileMenuOpen.value && !document.querySelector('[data-dismissable-layer]')) {
     event.preventDefault()
     event.stopPropagation()
     closeMobileMenu()
     mobileMenuToggle.value?.querySelector('button')?.focus()
     return
   }
   // Cancel the native window action without stopping propagation so Escape
   // still closes Tracer dialogs, menus, and other transient UI.
   if (shouldPreventFullscreenExit(event) && !document.querySelector('[data-dismissable-layer]')) event.preventDefault()

   const action = resolveAppShortcut(event, route.path, false)
   if (!action) return

   if (action.type === 'focus-search') {
     if (hideNavbar.value || document.querySelector('[data-dismissable-layer]')) return
     if (event.key === '/') {
       const target = event.target
       if (event.isComposing || (target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]'))) return
     }
   }

   event.preventDefault()
   event.stopPropagation()

   if (action.type === 'back') {
     goBack()
     return
   }

   if (action.type === 'forward') {
     router.forward()
     return
   }

   if (action.type === 'focus-search') {
     window.dispatchEvent(new CustomEvent('tracer:focus-search'))
     return
   }

   if (action.type === 'reload') {
     window.location.reload()
     return
   }

   if (action.replace) {
     void router.replace(action.to)
     return
   }

   void router.push(action.to)
 }

 let stopStudyTracking: (() => void) | undefined
 onMounted(() => {
   phone.addEventListener('change', syncPhone)
   releaseOrphanedScrollLock()
   removeNavigationErrorHandler = router.onError((error, to) => {
     if (!/^\/create\/(basic|generate|synthesize)\/?$/.test(to.path)) return
     const message = redactSensitiveText(error instanceof Error ? error.message : String(error))
     console.error('[Tracer] Creation page navigation failed:', redactSensitiveText(error instanceof Error ? error.stack ?? message : message))
     creationNavigationError.value = { path: router.resolve(to.fullPath).href, message }
   })
   removeNavigationSuccessHandler = router.afterEach((to, _from, error) => {
     if (!error) { closeMobileMenu(); creationNavigationError.value = null; record(to.path) }
   })
   record(router.currentRoute.value.path)
   document.addEventListener('pointerdown', dismissMobileMenu)
   window.addEventListener('keydown', onGlobalKeydown, { capture: true })
   stopStudyTracking = startStudyStreakTracking(() =>
     isStudyRoute.value
       ? !/-chat\/?$/.test(route.path)
       : /^\/(?:set|public-sets)\/[^/]+\/?$/.test(route.path) && route.query.mode !== 'chat',
   )
 })

 onBeforeUnmount(() => {
   phone.removeEventListener('change', syncPhone)
   stopStudyTracking?.()
   removeNavigationErrorHandler?.()
   removeNavigationSuccessHandler?.()
   document.removeEventListener('pointerdown', dismissMobileMenu)
   window.removeEventListener('keydown', onGlobalKeydown, { capture: true })
 })
</script>

<style scoped>
.tracer-shell { --tracer-topbar-height: calc(5vh + 24px); }
.topbar-spacer { height: var(--tracer-topbar-height); }
.workspace-with-nav { gap: 40px; padding-inline: 20px; }
.has-app-nav :deep(.tracer-page-toolbar) { top: var(--tracer-topbar-height); }
.mobile-bottom-nav,
.mobile-menu { display: none; }
.mobile-nav-button { width: 48px; min-height: 45px; }
.mobile-nav-spacer { width: 48px; }
.mobile-menu {
  bottom: calc(65px + 1vh + env(safe-area-inset-bottom));
  box-shadow: 0 8px 30px #0005;
}
.mobile-bottom-nav {
  padding: 6px 16px calc(6px + env(safe-area-inset-bottom));
  margin-bottom: 1vh;
}
.mobile-bottom-nav .mobile-nav-button { pointer-events: auto; }
.mobile-bottom-nav > span { display: flex; }
@media (max-width: 1000px) {
  .set-shell .workspace-with-nav { gap: 0; padding-inline: 16px; padding-bottom: calc(64px + env(safe-area-inset-bottom)); }
  .set-shell .desktop-sidebar,
  .set-shell .desktop-back.tracer-back-with-sidebar { display: none; }
  .set-shell .mobile-menu { display: block; }
  .set-shell .mobile-bottom-nav { display: flex; }
  .set-shell.has-app-nav :deep(.tracer-chat-control) {
    right: 16px;
    bottom: calc(6px + 1vh + env(safe-area-inset-bottom));
  }
}
@media (max-width: 767px) {
  .workspace-with-nav { gap: 0; padding-inline: 16px; padding-bottom: calc(64px + env(safe-area-inset-bottom)); }
  .desktop-sidebar,
  .desktop-back.tracer-back-with-sidebar { display: none; }
  .mobile-menu { display: block; }
  .mobile-bottom-nav { display: flex; }
  .has-app-nav :deep(.tracer-chat-control) {
    right: 16px;
    bottom: calc(6px + 1vh + env(safe-area-inset-bottom));
  }
}
.has-app-nav :deep(.tracer-chat-control) {
  width: 48px;
  height: 45px;
  border: 0;
  border-radius: calc(var(--ui-radius) * 1.5);
  background: var(--tracer-button-secondary);
  color: var(--ui-text);
  box-shadow: none;
}
.mobile-bottom-nav.study-dock {
  inset-inline: 8px;
  bottom: calc(10px + env(safe-area-inset-bottom));
  margin: 0 auto;
  max-width: 480px;
  padding: 6px;
  align-items: center;
  gap: 6px;
  background: var(--ui-bg);
  border: 1px solid var(--ui-border);
  border-radius: 20px;
  box-shadow: 0 4px 20px #0002;
  pointer-events: auto;
}
#mobile-study-modes { flex: 1; min-width: 0; }
.study-dock .mobile-nav-button,
.study-dock :deep(.tracer-chat-control) {
  position: static;
  width: 44px;
  min-width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0;
  background: var(--ui-bg-muted);
}
@media (max-width: 767px) {
  .set-shell .workspace-with-nav { padding-bottom: calc(88px + env(safe-area-inset-bottom)); }
  .set-shell .mobile-menu { bottom: calc(78px + env(safe-area-inset-bottom)); }
  .set-shell :deep(.tracer-chat-panel) { bottom: calc(78px + env(safe-area-inset-bottom)); }
}
@media (max-width: 359px) {
  .mobile-bottom-nav.study-dock { inset-inline: 3px; padding: 3px; gap: 3px; }
  .study-dock .mobile-nav-button, .study-dock :deep(.tracer-chat-control) { width: 40px; min-width: 40px; }
}
</style>

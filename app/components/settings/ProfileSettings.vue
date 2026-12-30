<template>
  <section
      :aria-label="t('settings.profile')"
  >
      <div class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 sm:flex sm:gap-4">
          <AvatarPicker :name="profile?.name || t('common.user')" />

          <LoadingSpinner v-if="localSettingsPending" size="sm" class="col-span-2 row-start-2" />
          <div v-else class="col-span-2 row-start-2 min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                  <p
                      class="wrap-anywhere sm:truncate text-base font-semibold text-slate-900 dark:text-slate-50"
                  >
                      {{ profile?.name ?? t("common.user") }}
                  </p>
                  <span
                      v-if="superAccount"
                      class="relative sm:top-0.5 inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-900 dark:border-amber-500/50 dark:bg-amber-400/20 dark:text-amber-200"
                      title="Tracer developer"
                  >
                      <AppIcon
                          name="crown"
                          :size="15"
                          :stroke-width="2.4"
                      />
                      DEV
                  </span>
              </div>
              <p
                  class="wrap-anywhere sm:truncate text-sm text-slate-600 dark:text-slate-300"
              >
                  {{ accountIdentity?.email || profile?.email || "" }}
              </p>
              <p
                  v-if="savedUsername"
                  class="wrap-anywhere sm:truncate text-sm text-slate-500 dark:text-slate-400"
              >
                  @{{ savedUsername }}
              </p>
          </div>
          <AppButton ui
              v-if="!isWebPreview && accountOnline && profileIdentityReady"
              type="button"
              class="col-start-2 row-start-1 ms-auto inline-flex h-9 w-9 shrink-0 items-center justify-center border border-slate-200 text-slate-700 shadow-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
              aria-label="Edit profile"
              title="Edit profile"
              :aria-expanded="profileEditing"
              aria-controls="profile-details-form"
              :disabled="profileIdentityPending"
              @click="profileEditing ? cancelProfileEditing() : startProfileEditing()"
          >
              <AppIcon name="edit" :size="17" />
          </AppButton>
      </div>

      <form
          v-if="
              !isWebPreview && accountOnline && profileIdentityReady && profileEditing
          "
          id="profile-details-form"
          class="mt-4 grid gap-4 rounded-(--tracer-radius-surface) bg-default p-4 sm:grid-cols-2"
          @submit.prevent="onSaveProfileIdentity"
      >
          <div
              class="flex items-center justify-between sm:col-span-2"
          >
              <p class="text-sm font-semibold">Profile details</p>
          </div>
          <label class="text-sm font-medium">
              Display name
              <UInput
                  v-model="displayNameDraft"
                  maxlength="80"
                  autocomplete="name"
                  :readonly="!profileEditing"
                  class="w-full mt-1"
              />
              <span
                  class="mt-1 block text-xs font-normal text-slate-500"
                  >Shown to other people. It does not have to be
                  unique.</span
              >
          </label>
          <label class="text-sm font-medium">
              Username
              <div
                  class="mt-1 flex rounded-[var(--tracer-radius-surface)] border border-slate-300 shadow-sm focus-within:ring-2 focus-within:ring-orange-500"
                  :class="
                      profileEditing
                          ? 'bg-white dark:bg-slate-950'
                          : 'bg-slate-50 text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                  "
              >
                  <span class="px-3 py-2 text-slate-500">@</span>
                  <UInput
                      v-model="usernameDraft"
                      maxlength="30"
                      autocomplete="username"
                      autocapitalize="none"
                      spellcheck="false"
                      :readonly="!profileEditing"
                      class="w-full min-w-0 flex-1"
                      @input="
                          usernameDraft =
                              normalizeUsername(usernameDraft)
                      "
                  />
              </div>
              <span
                  class="mt-1 block text-xs font-normal text-slate-500"
                  >Unique, lowercase, 3–30 characters. Letters,
                  numbers, and underscores only.</span
              >
          </label>
          <div
              class="sm:col-span-2 flex flex-wrap items-center gap-3"
          >
              <AppButton ui
                  type="submit"
                  class="px-4 py-2 text-sm font-semibold transition-colors"
                  :class="
                      profileCanSave
                          ? 'bg-slate-950 text-white shadow-sm hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200'
                          : 'cursor-not-allowed bg-slate-200 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                  "
                  :disabled="!profileCanSave"
              >
                  {{
                      profileIdentityPending
                          ? "Saving…"
                          : t("common.save")
                  }}
              </AppButton>
              <AppButton ui
                  type="button"
                  class="border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-900"
                  :disabled="profileIdentityPending"
                  @click="cancelProfileEditing"
              >
                  {{ t('common.cancel') }}
              </AppButton>
              <p
                  v-if="profileIdentityError"
                  role="alert"
                  class="text-sm text-red-600 dark:text-red-300"
              >
                  {{ profileIdentityError }}
              </p>
          </div>
      </form>
      <div
          v-else-if="!isWebPreview && accountOnline && !profileIdentityReady"
          class="mt-4 flex items-center gap-2 text-sm text-muted"
      >
          <LoadingSpinner size="sm" />
          <span>Loading profile…</span>
      </div>
      <p v-if="profileIdentityError && !profileEditing" role="alert" class="mt-3 text-sm text-red-600 dark:text-red-300">
          {{ profileIdentityError }}
          <AppButton ui type="button" class="ml-2 underline" :disabled="profileIdentityPending" @click="refreshProfileIdentity">Retry</AppButton>
      </p>
  </section>
</template>

<script setup lang="ts">
import { accountName } from "~/composables/avatars"
import {
  loadAccountProfileIdentity,
  normalizeUsername,
  updateAccountProfileIdentity,
  validateUsername,
  type AccountRole,
} from "~/composables/auth/account"
import { getAccountRole } from "~/composables/classrooms"
import { useConnectionStatus } from "~/composables/connection-status"
import type { Profile } from "~/composables/db/types"
import { useAppLanguage } from "~/composables/language"
import { redactSensitiveText } from "~/composables/security/redact"
import { toErrorMessage } from "~/utils/error-message"

defineProps<{
  localSettingsPending: boolean
  isWebPreview: boolean
}>()
const profile = defineModel<Profile | null>("profile", { required: true })
const accountRole = defineModel<AccountRole | null>("accountRole", { required: true })
const { accountConnectionStatus, accountIdentity } = useConnectionStatus()
const accountOnline = computed(() => accountConnectionStatus.value === 'online')
const { t } = useAppLanguage()

function toSafeErrorMessage(error: unknown, fallback: string) {
  return redactSensitiveText(toErrorMessage(error, fallback))
}

const superAccount = computed(() => accountRole.value === 'super')
const displayNameDraft = ref('')
const usernameDraft = ref('')
const savedDisplayName = ref('')
const savedUsername = ref('')
const profileEditing = ref(false)
const profileIdentityPending = ref(false)
const profileIdentityReady = ref(false)
const profileIdentityError = ref<string | null>(null)
const profileIdentityDirty = computed(() => displayNameDraft.value.trim() !== savedDisplayName.value || usernameDraft.value !== savedUsername.value)
const profileCanSave = computed(() => profileEditing.value && profileIdentityDirty.value && !profileIdentityPending.value && !!displayNameDraft.value.trim() && !validateUsername(usernameDraft.value))
function startProfileEditing() {
  profileIdentityError.value = null
  profileEditing.value = true
}
function cancelProfileEditing() {
  displayNameDraft.value = savedDisplayName.value
  usernameDraft.value = savedUsername.value
  profileIdentityError.value = null
  profileEditing.value = false
}
async function refreshProfileIdentity() {
  if (accountConnectionStatus.value !== 'online') return
  const owner = accountIdentity.value?.id
  profileIdentityPending.value = true
  profileIdentityError.value = null
  try {
    const identity = await loadAccountProfileIdentity()
    if (accountIdentity.value?.id !== owner || accountConnectionStatus.value !== 'online') return
    if (!identity) return
    displayNameDraft.value = identity.displayName
    usernameDraft.value = identity.username
    savedDisplayName.value = identity.displayName
    savedUsername.value = identity.username
  } catch (e: unknown) {
    if (accountIdentity.value?.id === owner) profileIdentityError.value = toSafeErrorMessage(e, 'Could not load your profile.')
  } finally {
    if (accountIdentity.value?.id === owner) profileIdentityPending.value = false
  }
}
async function onSaveProfileIdentity() {
  profileIdentityError.value = null
  profileIdentityPending.value = true
  try {
    const identity = await updateAccountProfileIdentity({ displayName: displayNameDraft.value, username: usernameDraft.value })
    displayNameDraft.value = identity.displayName
    usernameDraft.value = identity.username
    savedDisplayName.value = identity.displayName
    savedUsername.value = identity.username
    accountName.value = identity.displayName
    if (profile.value) profile.value = { ...profile.value, name: identity.displayName }
    profileEditing.value = false
  } catch (e: unknown) {
    profileIdentityError.value = toSafeErrorMessage(e, 'Could not save your profile.')
  } finally {
    profileIdentityPending.value = false
  }
}
watch(() => [accountIdentity.value?.id, accountConnectionStatus.value], async (_, __, onCleanup) => {
  let cancelled = false
  onCleanup(() => { cancelled = true })
  accountRole.value = null
  profileIdentityReady.value = false
  if (accountConnectionStatus.value !== 'online') return
  const roleRequest = getAccountRole().catch(() => null)
  await refreshProfileIdentity()
  if (cancelled) return
  profileIdentityReady.value = true
  const role = await roleRequest
  if (cancelled) return
  accountRole.value = role
}, { immediate: true })
</script>

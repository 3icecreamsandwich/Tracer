<template>
    <main>
        <div class="tracer-content tracer-content-form">
            <h1 class="tracer-page-title">{{ t("settings.title") }}</h1>

            <div
                v-if="gateMessage"
                class="mt-4 flex items-start justify-between gap-4 rounded-[var(--tracer-radius-surface)] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100"
                role="status"
                aria-live="polite"
            >
                <div>
                    <p class="font-medium">
                        {{ t("settings.actionRequired") }}
                    </p>
                    <p class="mt-1 text-amber-800 dark:text-amber-200">
                        {{ gateMessage }}
                    </p>
                </div>

                <AppButton ui
                    type="button"
                    class="shrink-0 border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-900 dark:focus-visible:ring-offset-slate-950"
                    @click="dismissGateMessage"
                >
                    {{ t("common.dismiss") }}
                </AppButton>
            </div>

            <div class="settings-card tracer-panel">
                <h2>{{ t("settings.account") }}</h2>
                <ProfileSettings
                    v-model:profile="profile"
                    v-model:account-role="accountRole"
                    :local-settings-pending="localSettingsPending"
                    :is-web-preview="isWebPreview"
                />

                <section
                    :aria-label="t('settings.account')"
                >
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p v-if="accountRole" class="text-sm font-semibold">
                                {{ t("settings.accountType") }}:
                                {{ accountRoleLabel }}
                            </p>
                            <LoadingSpinner
                                v-if="accountConnectionPending"
                                class="mt-1"
                                size="sm"
                                :show-label="false"
                            />
                            <p
                                v-else
                                class="mt-1 text-xs"
                                :class="
                                    accountOnline
                                        ? 'text-emerald-700 dark:text-emerald-300'
                                        : 'text-slate-500 dark:text-slate-400'
                                "
                            >
                                {{
                                    accountSignedOut
                                        ? t("settings.accountSignedOut")
                                        : accountOnline
                                          ? t("settings.accountOnline")
                                          : t("settings.accountOffline")
                                }}
                            </p>
                        </div>
                        <div class="flex gap-2">
                            <AppButton v-if="accountOnline && !isWebPreview" color="secondary" type="button"
                                :aria-expanded="changingPassword" @click="changingPassword = !changingPassword">
                                <MobileActionLabel icon="password">Change password</MobileActionLabel>
                            </AppButton>
                            <AppButton v-if="accountSignedOut && !isWebPreview" to="/first-run">
                                {{ t("auth.signInEmail") }}
                            </AppButton>
                            <AppButton v-else
                                type="button"
                                :disabled="
                                    busy ||
                                    accountConnectionPending ||
                                    isWebPreview ||
                                    accountSignedOut
                                "
                                @click="onAccountSignOut"
                            >
                                <MobileActionLabel icon="signout">{{ t("common.signOut") }}</MobileActionLabel>
                            </AppButton>
                        </div>
                    </div>
                </section>
                <section v-if="changingPassword && accountOnline && !isWebPreview">
                    <PasswordChangeForm @cancel="changingPassword = false" />
                </section>

            </div>

            <div class="settings-card tracer-panel">
                <h2>{{ t("settings.preferences") }}</h2>
                <section aria-label="Study plans">
                    <div class="flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <h2 class="text-sm font-semibold">Study plans</h2>
                            <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
                                Preview upcoming Tracer subscriptions.
                            </p>
                        </div>
                        <div class="flex flex-wrap gap-2">
                            <NuxtLink
                                to="/pricing"
                                class="inline-flex items-center justify-center rounded-[var(--tracer-radius-control)] border border-slate-200 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-900"
                            >
                                View plans
                            </NuxtLink>
                        </div>
                    </div>
                </section>


                <section
                    :aria-label="t('settings.theme')"
                >
                    <div class="flex items-center justify-between gap-4">
                        <div>
                            <h2 class="text-sm font-medium">
                                {{ t("settings.darkMode") }}
                            </h2>
                        </div>

                        <USwitch :model-value="darkMode" :aria-label="t('settings.darkMode')" :disabled="preferenceSaving.darkMode || localSettingsPending" @update:model-value="onToggleDarkMode" />
                    </div>
                </section>

                <LanguageSettings @select="onLanguageSelect" />

                <BuiltinAiSettings @changed="applyAiServiceSettings">
                    <div class="flex items-start justify-between gap-4">
                        <div>
                            <h2 class="text-sm font-medium">AI models</h2>
                            <p
                                class="mt-1 text-sm text-slate-600 dark:text-slate-300"
                            >
                                Models are tried from top to bottom when a provider
                                is unavailable.
                            </p>
                            <p
                                class="mt-2 text-sm text-slate-600 dark:text-slate-300"
                            >
                                Study content, files, and chat messages used with an
                                AI feature are sent to the provider you choose. Do
                                not send sensitive information unless you accept
                                that provider’s handling of it.
                            </p>
                        </div>

                        <AppButton ui
                            type="button"
                            class="inline-flex shrink-0 items-center bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                            :disabled="busy"
                            @click="isModelPickerOpen = true"
                        >
                            Add model
                        </AppButton>
                    </div>

                    <div
                        v-if="modelRouteIds.length"
                        role="list"
                        aria-label="Model priority"
                        class="mt-4 grid gap-2"
                    >
                        <div
                            v-for="(modelId, index) in modelRouteIds"
                            :key="modelId"
                            role="listitem"
                            class="flex items-center justify-between gap-3 rounded-(--tracer-radius-surface) bg-muted p-3"
                        >
                            <div class="min-w-0">
                                <div class="flex flex-wrap items-center gap-2">
                                    <p
                                        class="truncate text-sm font-medium text-slate-900 dark:text-slate-50"
                                    >
                                        {{ modelLabel(modelId) }}
                                    </p>
                                    <span
                                        class="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                                    >
                                        {{
                                            index === 0
                                                ? "Primary"
                                                : `Fallback ${index}`
                                        }}
                                    </span>
                                </div>
                                <LoadingSpinner
                                    v-if="modelConnectionPending(modelId)"
                                    class="mt-1"
                                    size="sm"
                                    :show-label="false"
                                />
                                <p
                                    v-else
                                    class="mt-1 text-xs"
                                    :class="
                                        modelConnectionReady(modelId)
                                            ? 'text-emerald-700 dark:text-emerald-300'
                                            : 'text-amber-700 dark:text-amber-300'
                                    "
                                >
                                    {{
                                        modelConnectionReady(modelId)
                                            ? "Configured"
                                            : "Connection required"
                                    }}
                                </p>
                                <AiModelConnectionTest
                                    :model-id="modelId"
                                    :label="modelLabel(modelId)"
                                    :configured="modelConnectionReady(modelId) && !modelConnectionPending(modelId)"
                                />
                            </div>
                            <div class="flex shrink-0 items-center gap-1">
                                <AppButton color="secondary"
                                    type="button"
                                    :disabled="busy || index === 0"
                                    aria-label="Move model up"
                                    @click="moveModelRoute(index, -1)"
                                >
                                    ↑
                                </AppButton>
                                <AppButton color="secondary"
                                    type="button"
                                    :disabled="
                                        busy || index === modelRouteIds.length - 1
                                    "
                                    aria-label="Move model down"
                                    @click="moveModelRoute(index, 1)"
                                >
                                    ↓
                                </AppButton>
                                <AppButton
                                    type="button"
                                    :disabled="busy"
                                    @click="removeModelRoute(index)"
                                >
                                    {{ t("common.remove") }}
                                </AppButton>
                            </div>
                        </div>
                    </div>
                    <div
                        v-else
                        class="mt-4 rounded-[var(--tracer-radius-surface)] border border-dashed border-slate-300 px-4 py-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                        Add a model to enable Generate, Synthesize, Chat, and
                        AI-assisted learning.
                    </div>

                    <details
                        class="mt-4 rounded-[var(--tracer-radius-control)] border border-slate-200 dark:border-slate-800"
                    >
                        <summary
                            class="cursor-pointer px-3 py-3 text-sm font-medium"
                        >
                            Manage connections
                        </summary>
                        <div
                            class="grid gap-3 px-3 pb-3"
                        >
                            <div
                                v-for="provider in apiKeyProviderOptions"
                                :key="provider.id"
                                class="rounded-[var(--tracer-radius-surface)] border border-slate-200 p-3 dark:border-slate-800"
                            >
                                <div
                                    class="flex items-center justify-between gap-3"
                                >
                                    <p class="text-sm font-medium">
                                        {{ provider.label }}
                                    </p>
                                    <span
                                        class="text-xs"
                                        :class="
                                            providerApiKeyPresence[provider.id]
                                                ? 'text-emerald-700 dark:text-emerald-300'
                                                : 'text-slate-500 dark:text-slate-400'
                                        "
                                    >
                                        {{
                                            providerApiKeyPresence[provider.id]
                                                ? "Connected"
                                                : "Not connected"
                                        }}
                                    </span>
                                </div>
                                <ProviderApiKeyField class="mt-2"
                                    v-model="providerApiKeyDrafts[provider.id]"
                                    :placeholder="providerApiKeyPlaceholder(provider.id, provider.placeholder)"
                                    :action="providerApiKeyAction(provider.id)"
                                    :disabled="providerApiKeyActionDisabled(provider.id)"
                                    @activate="onProviderApiKeyAction(provider.id)"
                                />
                            </div>

                            <div
                                class="rounded-[var(--tracer-radius-surface)] border border-slate-200 p-3 dark:border-slate-800"
                            >
                                <div
                                    class="flex items-center justify-between gap-3"
                                >
                                    <p class="text-sm font-medium">GitHub Models</p>
                                    <span
                                        class="text-xs text-slate-500 dark:text-slate-400"
                                        >OAuth</span
                                    >
                                </div>
                                <AppButton ui
                                    type="button"
                                    class="mt-2 border border-slate-200 px-3 py-2 text-sm font-medium dark:border-slate-800"
                                    :disabled="busy"
                                    @click="openGithubAuth"
                                >
                                    {{
                                        githubModelsAuthState.status ===
                                        "authenticated"
                                            ? "Reconnect"
                                            : t("common.authenticate")
                                    }}
                                </AppButton>
                            </div>

                            <details
                                class="rounded-[var(--tracer-radius-control)] border border-slate-200 p-3 dark:border-slate-800"
                            >
                                <summary class="cursor-pointer text-sm font-medium">
                                    OpenAI Compatible · Advanced
                                </summary>
                                <div class="mt-3 grid gap-2">
                                    <UInput
                                        v-model="openAiCompatBaseURL"
                                        type="url"
                                        autocomplete="off"
                                        placeholder="https://api.example.com/v1"
                                        class="w-full"
                                    />
                                    <UInput
                                        v-model="openAiCompatModelId"
                                        type="text"
                                        autocomplete="off"
                                        placeholder="model-id"
                                        class="w-full"
                                    />
                                    <ProviderApiKeyField
                                        v-model="providerApiKeyDrafts['openai_compat']"
                                        :placeholder="providerApiKeyPlaceholder('openai_compat', 'api-key')"
                                        :action="providerApiKeyAction('openai_compat')"
                                        :disabled="providerApiKeyActionDisabled('openai_compat')"
                                        @activate="onProviderApiKeyAction('openai_compat')"
                                    />
                                </div>
                            </details>
                        </div>
                    </details>
                    <template #options>
                        <div class="mt-3 space-y-4">
                            <section class="flex items-start justify-between gap-4" :aria-label="t('set.learn')">
                                <div>
                                    <h2 class="text-sm font-medium">{{ t("settings.learnHybrid") }}</h2>
                                    <p class="mt-1 text-sm text-muted">
                                        Adds AI-generated questions when you start practice. Built-in AI uses one action per run.
                                    </p>
                                    <p v-if="!defaultModelId" class="mt-2 text-sm text-muted">
                                        {{ t("settings.chooseModelFirst") }}
                                    </p>
                                </div>
                                <USwitch
                                    :model-value="learnHybridEnabled"
                                    :aria-label="t('settings.learnHybrid')"
                                    :disabled="preferenceSaving.learnHybrid || localSettingsPending || !defaultModelId"
                                    @update:model-value="onToggleLearnHybrid"
                                />
                            </section>

                            <section class="flex items-center justify-between gap-4" aria-label="Page chat button">
                                <h2 class="text-sm font-medium">Page chat button</h2>
                                <USwitch
                                    :model-value="floatingChatEnabled"
                                    aria-label="Page chat button"
                                    :disabled="preferenceSaving.floatingChat || localSettingsPending"
                                    @update:model-value="onToggleFloatingChat"
                                />
                            </section>
                        </div>
                    </template>
                </BuiltinAiSettings>

                <section
                    :aria-label="t('settings.smartReview')"
                >
                    <div class="flex items-start justify-between gap-4">
                        <div>
                            <h2 class="text-sm font-medium">
                                {{ t("settings.smartReview") }}
                            </h2>

                        </div>
                        <USwitch :model-value="smartReviewEnabled" :aria-label="t('settings.smartReview')" :disabled="preferenceSaving.smartReview || localSettingsPending" @update:model-value="onToggleSmartReview" />
                    </div>
                </section>


            </div>

            <div class="settings-card tracer-panel">
                <h2 class="text-red-700 dark:text-red-400">{{ t("settings.dangerZone") }}</h2>
                <section
                    aria-label="Reset and account controls"
                >
                    <p
                        v-if="error"
                        class="mt-3 text-sm text-red-700 dark:text-red-300"
                    >
                        {{ error }}
                    </p>

                    <div
                        class="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center"
                    >
                        <div>
                            <p class="text-sm text-muted">{{ t("settings.resetDescription") }}</p>
                        </div>
                        <AppButton ui
                            type="button"
                            class="inline-flex shrink-0 items-center border border-red-300 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 shadow-sm hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:border-red-800 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950 dark:focus-visible:ring-red-600 dark:focus-visible:ring-offset-slate-950"
                            :disabled="busy"
                            @click="openResetConfirmation"
                        >
                            {{ t("settings.resetTracer") }}
                        </AppButton>
                    </div>

                    <div
                        class="mt-3 flex flex-col items-start justify-between gap-3 border-t border-default pt-3 sm:flex-row sm:items-center"
                    >
                        <div>
                            <p class="text-sm text-muted">{{ t("settings.deleteAccountDescription") }}</p>
                        </div>
                        <AppButton ui
                            type="button"
                            class="inline-flex shrink-0 items-center bg-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-red-700 dark:hover:bg-red-600 dark:focus-visible:ring-offset-slate-950"
                            :disabled="
                                busy ||
                                accountConnectionPending ||
                                !accountOnline ||
                                isWebPreview
                            "
                            @click="openDeleteAccountConfirmation"
                        >
                            {{ t("settings.deleteAccount") }}
                        </AppButton>
                    </div>
                </section>
            </div>

            <ResetTracerDialog
                :open="showResetConfirmation"
                :busy="busy"
                :error="resetError"
                @cancel="closeResetConfirmation"
                @confirm="onConfirmReset"
            />

            <DeleteAccountDialog
                v-model:confirmation="deleteAccountConfirmation"
                :open="showDeleteAccountConfirmation"
                :busy="busy"
                :error="deleteAccountError"
                @cancel="closeDeleteAccountConfirmation"
                @confirm="onConfirmDeleteAccount"
            />

            <AiModelPicker
                :open="isModelPickerOpen"
                :providers="providerOptions"
                :models="modelOptionsByProvider"
                :provider-label="providerLabel"
                @close="isModelPickerOpen = false"
                @select="onModelSelected"
            />

            <BaseModal
                :open="Boolean(providerApiKeyClearTarget)"
                :title="t('settings.clearApiKey')"
                panel-class="max-w-lg"
                :close-label="t('common.close')"
                @close="closeProviderApiKeyClear"
            >
                <div class="min-w-0">
                    <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
                        {{ providerApiKeyClearLabel }} ·
                        {{ t("settings.apiKey") }}
                    </p>
                </div>
                <div class="mt-4 flex flex-wrap justify-end gap-2">
                    <AppButton ui
                        type="button"

                        :disabled="busy"
                        @click="closeProviderApiKeyClear"
                     size="md">
                        {{ t("common.cancel") }}
                    </AppButton>
                    <AppButton ui
                        type="button"
                        class="inline-flex items-center border border-red-600 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 shadow-sm transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-red-500 dark:bg-slate-950 dark:text-red-300 dark:hover:bg-red-950/30 dark:focus-visible:ring-offset-slate-950"
                        :disabled="busy"
                        @click="onConfirmProviderApiKeyClear"
                    >
                        {{ t("common.clear") }} {{ t("settings.apiKey") }}
                    </AppButton>
                </div>
            </BaseModal>

            <BaseModal
                :open="Boolean(isGithubAuthOpen)"
                :title="'GitHub Models'"
                panel-class="max-w-lg"
                :close-label="t('common.close')"
                @close="closeGithubAuth"
            >
                <div class="flex items-start justify-between gap-4">
                    <div>
                        <p
                            class="mt-1 text-sm text-slate-600 dark:text-slate-300"
                        >
                            {{ t("common.authenticate") }} ·
                            <span class="font-mono">models:read</span>
                        </p>
                    </div>
                </div>
                <p
                    v-if="githubAuthError"
                    class="mt-3 text-sm text-red-700 dark:text-red-300"
                >
                    {{ githubAuthError }}
                </p>
                <div
                    v-if="githubModelsAuthState.status === 'authenticated'"
                    class="mt-4 rounded-[var(--tracer-radius-surface)] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-100"
                >
                    <p class="font-medium">{{ t("common.authenticated") }}</p>
                    <p class="mt-1 text-xs">
                        {{ t("settings.defaultModel") }} ·
                        {{ githubModelsAvailableModelIds.length }}
                    </p>
                    <div class="mt-3 flex gap-2">
                        <AppButton ui
                            type="button"
                            class="inline-flex items-center border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-sm hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:hover:bg-slate-900 dark:focus-visible:ring-offset-slate-950"
                            :disabled="githubAuthBusy"
                            @click="onGithubAuthSignOut"
                        >
                            {{ t("common.signOut") }}
                        </AppButton>
                    </div>
                </div>
                <div v-else class="mt-4 space-y-3">
                    <AppButton ui
                        type="button"
                        class="inline-flex items-center bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white dark:focus-visible:ring-slate-500 dark:focus-visible:ring-offset-slate-950"
                        :disabled="githubAuthBusy"
                        @click="onGithubAuthStart"
                    >
                        <LoadingSpinner v-if="githubAuthBusy" size="sm" />
                        <template v-else>{{
                            t("common.authenticate")
                        }}</template>
                    </AppButton>
                    <div
                        v-if="
                            githubAuthStep === 'device_pending' &&
                            githubAuthVerificationUri &&
                            githubAuthUserCode
                        "
                        class="rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                    >
                        <p class="font-medium">
                            {{ t("settings.deviceCode") }}
                        </p>
                        <p class="mt-2">
                            <span class="font-mono">{{
                                githubAuthVerificationUri
                            }}</span>
                        </p>
                        <p class="mt-2 text-lg font-semibold tracking-widest">
                            {{ githubAuthUserCode }}
                        </p>
                        <div class="mt-3 flex flex-wrap gap-2">
                            <AppButton color="secondary"
                                type="button"
                                @click="onGithubAuthCopyUrl"
                            >
                                <AppIcon
                                    name="copy"
                                    class="mr-1 inline-block align-middle"
                                />{{ t("common.copy") }} URL
                            </AppButton>
                            <AppButton
                                type="button"
                                @click="onGithubAuthCopyCode"
                            >
                                <AppIcon
                                    name="copy"
                                    class="mr-1 inline-block align-middle"
                                />{{ t("common.copy") }}
                                {{ t("settings.deviceCode") }}
                            </AppButton>
                        </div>
                    </div>
                </div>
            </BaseModal>
        </div>
    </main>
</template>

<script setup lang="ts">
import { toErrorMessage } from '~/utils/error-message'
import type { AccountRole } from '~/composables/auth/account'
import { studyStorageOwner } from '~/composables/platform/web'

import { isWebPreviewRuntime } from "~/composables/platform/web";
import {
  lockResetTracer,
} from '~/composables/lock'
import {
  createSettingsRepo,
  type Profile,
  useTracerDb
} from '~/composables/db'
import { loadSettingsPageData } from '~/composables/settings-page-data'
import { useLockSession } from '~/composables/lock-session'
import { themeSetDarkMode } from '~/composables/theme'
import {
  type OpenAiCompatConfig
} from '~/composables/ai/credentials'
import type { ProviderApiKeyId } from '~/composables/ai/provider-settings'
import { aiRegistryCatalog } from '~/composables/ai/registry/catalog'
import { useGithubModelsAuth } from '~/composables/ai/github-models-auth'
import { appUrl } from '~/composables/platform/web'
import { redactSensitiveText } from '~/composables/security/redact'
import type { AiProviderId as ProviderId } from "~/composables/ai/ids"
import type { AiProviderCatalogItem as ProviderOption, AiProviderModelCatalogItem as ModelOption } from "~/composables/ai/registry/types"
import {
  languageSet,
  useAppLanguage
} from '~/composables/language'
import type { AppLanguage } from '~/composables/db/types'
import {
  applyGlobalSmartReviewEnabled,
  getGlobalSmartReviewEnabled,
  saveGlobalSmartReviewEnabled,
} from '~/composables/cards/spaced-repetition'
import { clearAppSettingsRequest } from '~/composables/app-settings-cache'
import {
  initializeConnectionStatuses,
  refreshNetworkConnectionStatuses,
  resetConnectionStatusCache,
  installConnectionStatusListeners,
  uninstallConnectionStatusListeners,
  setAccountConnectionSignedOut,
  setOpenAiCompatConnectionConfig,
  setProviderApiKeyPresence,
  useConnectionStatus,
} from '~/composables/connection-status'
import {
  floatingChatSetEnabled,
  useFloatingChatPreference
} from '~/composables/floating-chat'


const router = useRouter()
const route = useRoute()
const { language, t } = useAppLanguage()


const isWebPreview = computed(() => isWebPreviewRuntime())
const { markLocked, markUnlocked } = useLockSession()
const { floatingChatEnabled } = useFloatingChatPreference()
const {
  accountConnectionStatus,
  accountConnectionPending: cachedAccountConnectionPending,
  providerApiKeyPresence,
  providerApiKeyPresencePending,
  providerKeySyncPending,
  openAiCompatConfig: savedOpenAiCompatConfig,
  openAiCompatConfigPending,
  githubConnectionPending,
} = useConnectionStatus()

const profile = ref<Profile | null>(null)
const localSettingsPending = ref(true)
const preferenceSaving = reactive({ darkMode: false, smartReview: false, floatingChat: false, learnHybrid: false })
const accountActionPending = ref(false)
const accountConnectionPending = computed(() => cachedAccountConnectionPending.value || accountActionPending.value)
const accountRole = ref<AccountRole | null>(null)
const accountRoleLabel = computed(() => {
  if (accountRole.value === 'student') return t('settings.accountRoleStudent')
  if (accountRole.value === 'teacher') return t('settings.accountRoleTeacher')
  if (accountRole.value === 'super') return t('settings.accountRoleSuper')
  return ''
})
const changingPassword = ref(false)
const accountOnline = computed(() => accountConnectionStatus.value === 'online')
const accountSignedOut = computed(() => accountConnectionStatus.value === 'signed_out')

const darkMode = ref(import.meta.client && document.documentElement.classList.contains('dark'))
let themeObserver: MutationObserver | undefined
const defaultModelId = ref<string | null>(null)
const fallbackModelIds = ref<string[]>([])
const learnHybridEnabled = ref(false)
const smartReviewEnabled = ref(false)
const busy = ref(false)
const error = ref<string | null>(null)
const resetError = ref<string | null>(null)
const showResetConfirmation = ref(false)
const deleteAccountError = ref<string | null>(null)
const deleteAccountConfirmation = ref('')
const showDeleteAccountConfirmation = ref(false)

const providerApiKeyDrafts = reactive<Record<ProviderApiKeyId, string>>({
  openai: '',
  anthropic: '',
  gemini: '',
  ollama_cloud: '',
  openai_compat: '',
})

const openAiCompatBaseURL = ref('')
const openAiCompatModelId = ref('')
const providerApiKeyClearTarget = ref<ProviderApiKeyId | null>(null)
let openAiCompatDraftInitialized = false

watch(
  [openAiCompatConfigPending, savedOpenAiCompatConfig],
  ([pending, config]) => {
    if (pending || openAiCompatDraftInitialized) return
    openAiCompatBaseURL.value = config.baseURL
    openAiCompatModelId.value = config.modelId
    openAiCompatDraftInitialized = true
  },
  { immediate: true }
)

const {
  isGithubAuthOpen,
  githubAuthBusy,
  githubAuthStep,
  githubAuthError,
  githubAuthVerificationUri,
  githubAuthUserCode,
  githubAuthNextPollIntervalSec,
  githubModelsAuthState,
  githubModelsAvailableModelIds,
  openGithubAuth,
  closeGithubAuth,
  githubAuthReset,
  onGithubAuthCopyCode,
  onGithubAuthCopyUrl,
  onGithubAuthSignOut,
  onGithubAuthStart
} = useGithubModelsAuth({ isWebPreview: () => isWebPreview.value })

const isModelPickerOpen = ref(false)
const catalog = aiRegistryCatalog()

const providerOptions: ProviderOption[] = catalog.providers.map((p) => ({
  id: p.id,
  label: p.label,
  hint: p.hint
}))

const modelOptionsByProvider = reactive<Record<ProviderId, ModelOption[]>>({
  openai: catalog.modelsByProvider.openai,
  anthropic: catalog.modelsByProvider.anthropic,
  gemini: catalog.modelsByProvider.gemini,
  github: [],
  ollama_cloud: catalog.modelsByProvider.ollama_cloud,
  openai_compat: catalog.modelsByProvider.openai_compat
})

const apiKeyProviderOptions: Array<{ id: ProviderApiKeyId; label: string; placeholder: string }> = [
  { id: 'openai', label: 'OpenAI', placeholder: 'sk-...' },
  { id: 'anthropic', label: 'Anthropic', placeholder: 'sk-ant-...' },
  { id: 'gemini', label: 'Gemini', placeholder: 'AIza...' },
  { id: 'ollama_cloud', label: 'Ollama Cloud', placeholder: 'Ollama API key' }
]

watch(
  () => githubModelsAvailableModelIds.value.slice(),
  (ids) => {
    modelOptionsByProvider.github = ids.map((id) => ({ id, label: id }))
  },
  { immediate: true }
)

function toSafeErrorMessage(err: unknown, fallback: string) {
  return redactSensitiveText(toErrorMessage(err, fallback))
}

const providerApiKeyLabels: Record<ProviderApiKeyId, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
  ollama_cloud: 'Ollama Cloud',
  openai_compat: 'OpenAI Compatible'
}

function providerApiKeyPlaceholder(id: ProviderApiKeyId, fallback: string) {
  return providerApiKeyPresence.value[id] ? t('settings.apiKeySet') : fallback
}

function providerApiKeyClearDisabled(id: ProviderApiKeyId) {
  return busy.value || !providerApiKeyPresence.value[id]
}

function providerApiKeyHasPendingSave(id: ProviderApiKeyId) {
  return !!providerApiKeyDrafts[id].trim() || (id === 'openai_compat' && openAiCompatConfigChanged())
}

function providerApiKeyAction(id: ProviderApiKeyId) {
  return !providerApiKeyHasPendingSave(id) && providerApiKeyPresence.value[id] ? 'clear' : 'save'
}

function providerApiKeyActionDisabled(id: ProviderApiKeyId) {
  return busy.value || (!providerApiKeyPresence.value[id] && !providerApiKeyHasPendingSave(id))
}

function normalizedOpenAiCompatConfig(config?: OpenAiCompatConfig | null): OpenAiCompatConfig {
  return {
    baseURL: config?.baseURL.trim() ?? '',
    modelId: config?.modelId.trim() ?? ''
  }
}

function currentOpenAiCompatConfig(): OpenAiCompatConfig {
  return normalizedOpenAiCompatConfig({
    baseURL: openAiCompatBaseURL.value,
    modelId: openAiCompatModelId.value
  })
}

function openAiCompatConfigChanged() {
  const current = currentOpenAiCompatConfig()
  const saved = savedOpenAiCompatConfig.value
  return current.baseURL !== saved.baseURL || current.modelId !== saved.modelId
}

function openProviderApiKeyClear(id: ProviderApiKeyId) {
  if (providerApiKeyClearDisabled(id)) return
  providerApiKeyClearTarget.value = id
}

function closeProviderApiKeyClear() {
  if (busy.value) return
  providerApiKeyClearTarget.value = null
}

const providerApiKeyClearLabel = computed(() => {
  const target = providerApiKeyClearTarget.value
  return target ? providerApiKeyLabels[target] : 'provider'
})

function gateMessageFromQuery(): string | null {
  const reason = typeof route.query.reason === 'string' ? route.query.reason : null
  if (reason === 'missing-default-model') return 'Choose a Default AI Model to use AI features.'
  if (reason === 'missing-credentials') return 'Add provider credentials in Settings to use AI features.'
  if (reason === 'oauth-not-authenticated') return 'Authenticate GitHub Models in Settings to use that provider.'
  return null
}

const gateMessage = computed(() => gateMessageFromQuery())

function dismissGateMessage() {
  const { reason: _reason, from: _from, ...rest } = route.query
  router.replace({ path: route.path, query: rest }).catch(() => {})
}


function providerLabel(providerId: string) {
  if (providerId === 'openai_compat') return `OpenAI ${t('settings.compatible')}`
  return providerOptions.find((p) => p.id === providerId)?.label ?? providerId
}

const defaultModelLabel = computed(() => {
  const raw = defaultModelId.value
  if (!raw) return null
  if (raw === 'builtin:auto') return 'Built-in AI'
  const [provider, model] = raw.split(':')
  if (!provider || !model) return raw
  return `${providerLabel(provider)} · ${model === 'configured' ? t('settings.configured') : model}`
})

function applyAiServiceSettings(settings: { defaultModelId: string | null; fallbackModelIds: string[] }) {
  defaultModelId.value = settings.defaultModelId
  fallbackModelIds.value = settings.fallbackModelIds
}

const modelRouteIds = computed(() => defaultModelId.value && defaultModelId.value !== 'builtin:auto'
  ? [defaultModelId.value, ...fallbackModelIds.value.filter((id) => id !== defaultModelId.value)]
  : [])

function modelLabel(qualifiedId: string) {
  const separator = qualifiedId.indexOf(':')
  if (separator <= 0) return qualifiedId
  const providerId = qualifiedId.slice(0, separator) as ProviderId
  const modelId = qualifiedId.slice(separator + 1)
  const item = modelOptionsByProvider[providerId]?.find((model) => model.id === modelId)
  return `${providerLabel(providerId)} · ${item?.label ?? modelId}`
}

function modelConnectionReady(qualifiedId: string) {
  const providerId = qualifiedId.slice(0, qualifiedId.indexOf(':')) as ProviderId
  if (providerId === 'github') return githubModelsAuthState.value.status === 'authenticated'
  if (providerId === 'openai_compat') {
    return providerApiKeyPresence.value.openai_compat && !!savedOpenAiCompatConfig.value.baseURL && !!savedOpenAiCompatConfig.value.modelId
  }
  if (providerId in providerApiKeyPresence.value) {
    return providerApiKeyPresence.value[providerId as ProviderApiKeyId]
  }
  return false
}

function modelConnectionPending(qualifiedId: string) {
  const providerId = qualifiedId.slice(0, qualifiedId.indexOf(':')) as ProviderId
  if (providerId === 'github') return githubConnectionPending.value
  if (providerId === 'openai_compat' && openAiCompatConfigPending.value) return true
  if (providerApiKeyPresencePending.value) return true
  if (providerId in providerApiKeyPresence.value) {
    const hasLocalCredential = providerApiKeyPresence.value[providerId as ProviderApiKeyId]
    return !hasLocalCredential && providerKeySyncPending.value
  }
  return false
}

async function setModelRoute(nextIds: string[]) {
  const normalized = [...new Set(nextIds.map((id) => id.trim()).filter(Boolean))]
  const nextDefault = normalized[0] ?? null
  const nextFallbacks = normalized.slice(1)
  if (isWebPreview.value) {
    defaultModelId.value = nextDefault
    fallbackModelIds.value = nextFallbacks
    return
  }
  busy.value = true
  error.value = null
  try {
    const db = await useTracerDb()
    const repo = createSettingsRepo(db)
    const updated = await repo.set({ defaultModelId: nextDefault, fallbackModelIds: nextFallbacks })
    defaultModelId.value = updated.defaultModelId
    fallbackModelIds.value = updated.fallbackModelIds
  } catch (e: unknown) {
    error.value = toSafeErrorMessage(e, 'Failed to update default model')
  } finally {
    busy.value = false
  }
}

async function onModelSelected(id: string) {
  if (modelRouteIds.value.includes(id)) {
    error.value = 'That model is already in the route.'
    return
  }
  await setModelRoute([...modelRouteIds.value, id])
  isModelPickerOpen.value = false
}

async function moveModelRoute(index: number, delta: number) {
  const nextIndex = index + delta
  const route = [...modelRouteIds.value]
  if (index < 0 || nextIndex < 0 || index >= route.length || nextIndex >= route.length) return
  const [model] = route.splice(index, 1)
  route.splice(nextIndex, 0, model!)
  await setModelRoute(route)
}

async function removeModelRoute(index: number) {
  const route = [...modelRouteIds.value]
  route.splice(index, 1)
  await setModelRoute(route)
}

async function onSaveProviderSecret(id: ProviderApiKeyId) {
  if (isWebPreview.value) {
    error.value = 'Provider secrets are not available in web preview.'
    return
  }
  if (!providerApiKeyHasPendingSave(id)) return

  error.value = null
  busy.value = true
  try {
    const nextOpenAiCompatConfig = currentOpenAiCompatConfig()
    const shouldSaveOpenAiCompatConfig =
      id === 'openai_compat' && openAiCompatConfigChanged()
    const { saveProviderApiKeyDrafts } = await import('~/composables/ai/provider-settings')
    const result = await saveProviderApiKeyDrafts({ [id]: providerApiKeyDrafts[id] }, {
      openAiCompatConfig: shouldSaveOpenAiCompatConfig
        ? nextOpenAiCompatConfig
        : undefined
    })
    for (const savedId of result.savedApiKeyIds) setProviderApiKeyPresence(savedId, true)
    if (result.savedApiKeyIds.length > 0) {
      const settings = await createSettingsRepo(await useTracerDb()).get()
      defaultModelId.value = settings.defaultModelId
      fallbackModelIds.value = settings.fallbackModelIds
    }
    if (result.savedOpenAiCompatConfig) {
      setOpenAiCompatConnectionConfig(nextOpenAiCompatConfig)
    }
    providerApiKeyDrafts[id] = ''
  } catch (e: any) {
    error.value = toSafeErrorMessage(e, 'Failed to save provider secrets')
  } finally {
    busy.value = false
  }
}

async function onProviderApiKeyAction(id: ProviderApiKeyId) {
  if (providerApiKeyHasPendingSave(id)) {
    await onSaveProviderSecret(id)
    return
  }
  openProviderApiKeyClear(id)
}

async function onConfirmProviderApiKeyClear() {
  if (isWebPreview.value) {
    error.value = 'Provider secrets are not available in web preview.'
    return
  }
  const target = providerApiKeyClearTarget.value
  if (!target) return

  error.value = null
  busy.value = true
  try {
    const { clearProviderApiKey } = await import('~/composables/ai/provider-settings')
    await clearProviderApiKey(target)
    providerApiKeyDrafts[target] = ''
    setProviderApiKeyPresence(target, false)
    providerApiKeyClearTarget.value = null
  } catch (e: any) {
    error.value = toSafeErrorMessage(e, 'Failed to clear provider API key')
  } finally {
    busy.value = false
  }
}

async function onLanguageSelect(next: AppLanguage) {
  error.value = null
  try {
    await languageSet(next)
  } catch (e: unknown) {
    error.value = toSafeErrorMessage(e, 'Failed to update language')
  }
}

onMounted(() => {
  installConnectionStatusListeners()
  // A temporary session refresh failure can occur without a browser online event.
  watch(accountConnectionStatus, (status, _, onCleanup) => {
    if (status !== 'offline' || isWebPreview.value) return
    const retry = window.setInterval(() => {
      if (navigator.onLine && !document.hidden && !busy.value) {
        void refreshNetworkConnectionStatuses({ force: true })
      }
    }, 30_000)
    onCleanup(() => window.clearInterval(retry))
  }, { immediate: true })
  themeObserver = new MutationObserver(() => { if (!preferenceSaving.darkMode) darkMode.value = document.documentElement.classList.contains('dark') })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  ;(async () => {
    if (isWebPreview.value) {
      profile.value = { id: 'web-preview', name: 'Web Preview', email: '', createdAt: '' }
      darkMode.value = document.documentElement.classList.contains('dark')
      defaultModelId.value = null
      fallbackModelIds.value = []
      learnHybridEnabled.value = false
      smartReviewEnabled.value = getGlobalSmartReviewEnabled(studyStorageOwner(profile.value)) ?? false
      floatingChatEnabled.value = true
      void initializeConnectionStatuses()
      localSettingsPending.value = false
      return
    }
    try {
      const { db, profile: p } = await loadSettingsPageData(({ profile: p, settings }) => {
        profile.value = p
        darkMode.value = document.documentElement.classList.contains('dark')
        defaultModelId.value = settings.defaultModelId
        fallbackModelIds.value = settings.fallbackModelIds
        learnHybridEnabled.value = settings.learnHybridEnabled
        smartReviewEnabled.value = settings.smartReviewEnabled
        saveGlobalSmartReviewEnabled(settings.smartReviewEnabled, studyStorageOwner(p))
        floatingChatEnabled.value = settings.floatingChatEnabled
        localSettingsPending.value = false
      })
      if (!p) {
        markLocked()
        await router.replace('/first-run')
        return
      }

      markUnlocked()

      void (async () => {
        try {
          await initializeConnectionStatuses()
          // The network may have changed while Settings was closed.
          void refreshNetworkConnectionStatuses({ force: !accountSignedOut.value && accountOnline.value !== navigator.onLine })
          const syncedSettings = await createSettingsRepo(db).get()
          defaultModelId.value = syncedSettings.defaultModelId
          fallbackModelIds.value = syncedSettings.fallbackModelIds
        } catch (e: unknown) {
          error.value = toSafeErrorMessage(e, 'Failed to load provider key status')
        }
      })()
    } catch {
      markLocked()
      await router.replace('/first-run')
    } finally {
      localSettingsPending.value = false
    }
  })()
})

onBeforeUnmount(() => {
  uninstallConnectionStatusListeners()
  themeObserver?.disconnect()
})

async function onToggleDarkMode() {
  if (preferenceSaving.darkMode) return
  error.value = null
  preferenceSaving.darkMode = true
  const previous = darkMode.value
  const next = !previous
  darkMode.value = next
  try {
    if (isWebPreview.value) {
      document.documentElement.classList.toggle('dark', next)
    } else {
      await themeSetDarkMode(next)
    }
    darkMode.value = next
  } catch (e: unknown) {
    darkMode.value = previous
    error.value = toSafeErrorMessage(e, 'Failed to update dark mode')
  } finally {
    preferenceSaving.darkMode = false
  }
}

async function onToggleLearnHybrid() {
  if (!defaultModelId.value) return
  if (isWebPreview.value) {
    learnHybridEnabled.value = !learnHybridEnabled.value
    return
  }
  if (preferenceSaving.learnHybrid) return
  error.value = null
  preferenceSaving.learnHybrid = true
  const previous = learnHybridEnabled.value
  const next = !previous
  learnHybridEnabled.value = next
  try {
    const db = await useTracerDb()
    const repo = createSettingsRepo(db)
    const updated = await repo.set({ learnHybridEnabled: next })
    learnHybridEnabled.value = updated.learnHybridEnabled
  } catch (e: unknown) {
    learnHybridEnabled.value = previous
    error.value = toSafeErrorMessage(e, 'Failed to update Practice settings')
  } finally {
    preferenceSaving.learnHybrid = false
  }
}

async function onToggleSmartReview() {
  if (preferenceSaving.smartReview) return
  error.value = null
  preferenceSaving.smartReview = true
  const previous = smartReviewEnabled.value
  const next = !previous
  smartReviewEnabled.value = next
  try {
    if (isWebPreview.value) {
      smartReviewEnabled.value = next
      applyGlobalSmartReviewEnabled(next, studyStorageOwner(profile.value))
      return
    }
    const db = await useTracerDb()
    const updated = await createSettingsRepo(db).set({ smartReviewEnabled: next })
    clearAppSettingsRequest()
    smartReviewEnabled.value = updated.smartReviewEnabled
    applyGlobalSmartReviewEnabled(updated.smartReviewEnabled, studyStorageOwner(profile.value))
  } catch (e: unknown) {
    smartReviewEnabled.value = previous
    error.value = toSafeErrorMessage(e, 'Failed to update Smart Review settings')
  } finally {
    preferenceSaving.smartReview = false
  }
}

async function onToggleFloatingChat() {
  if (preferenceSaving.floatingChat) return
  error.value = null
  preferenceSaving.floatingChat = true
  try {
    await floatingChatSetEnabled(!floatingChatEnabled.value)
  } catch (e: unknown) {
    error.value = toSafeErrorMessage(e, 'Failed to update the page chat button setting')
  } finally {
    preferenceSaving.floatingChat = false
  }
}

function openResetConfirmation() {
  if (isWebPreview.value) {
    error.value = 'Reset is not available in web preview.'
    return
  }
  error.value = null
  resetError.value = null
  showResetConfirmation.value = true
}

function closeResetConfirmation() {
  if (busy.value) return
  showResetConfirmation.value = false
  resetError.value = null
}

async function onConfirmReset() {
  resetError.value = null
  busy.value = true
  try {
    await lockResetTracer()
    await import('~/composables/auth/session').then(({ clearAuthSession }) => clearAuthSession())
    resetConnectionStatusCache()
    location.replace(appUrl('first-run'))
  } catch (e: unknown) {
    resetError.value = toSafeErrorMessage(e, 'Failed to reset')
  } finally {
    busy.value = false
  }
}

function openDeleteAccountConfirmation() {
  error.value = null
  deleteAccountError.value = null
  deleteAccountConfirmation.value = ''
  showDeleteAccountConfirmation.value = true
}

function closeDeleteAccountConfirmation() {
  if (busy.value) return
  showDeleteAccountConfirmation.value = false
  deleteAccountError.value = null
  deleteAccountConfirmation.value = ''
}

async function onConfirmDeleteAccount() {
  if (deleteAccountConfirmation.value !== 'DELETE') return
  deleteAccountError.value = null
  busy.value = true
  accountActionPending.value = true
  try {
    const { deleteAuthenticatedAccount } = await import('~/composables/auth/account')
    const { clearAuthSession } = await import('~/composables/auth/session')
    await deleteAuthenticatedAccount(deleteAccountConfirmation.value)

    let localCleanupError: unknown = null
    try {
      await lockResetTracer()
    } catch (cleanupError) {
      localCleanupError = cleanupError
    }
    await clearAuthSession({ remote: false })
    resetConnectionStatusCache()
    setAccountConnectionSignedOut()
    if (localCleanupError) {
      console.error('[Tracer account] Account deleted, but local cleanup failed')
    }
    location.replace(appUrl('first-run'))
  } catch (e: unknown) {
    deleteAccountError.value = toSafeErrorMessage(e, t('settings.deleteAccountError'))
  } finally {
    busy.value = false
    accountActionPending.value = false
  }
}

async function onAccountSignOut() {
  error.value = null
  busy.value = true
  try {
    const { clearAuthSession } = await import('~/composables/auth/session')
    await clearAuthSession()
    setAccountConnectionSignedOut()
    resetConnectionStatusCache()
    location.replace(appUrl('first-run'))
  } catch (e: unknown) {
    error.value = toSafeErrorMessage(e, t('auth.errorUnknown'))
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.settings-card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
  margin-top: 16px;
  padding: clamp(16px, 3vw, 20px);
}
.settings-card > h2 { font-size: 18px; font-weight: 700; }
.settings-card > :deep(section ~ section) {
  border-top: 1px solid var(--ui-border);
  padding-top: 16px;
}
.settings-card > section :deep(h2) { font-weight: 600; }
</style>

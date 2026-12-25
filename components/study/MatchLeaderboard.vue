<template>
    <section
        v-if="assignmentId"
        class="mt-6 rounded-[var(--tracer-radius-surface)] border border-slate-200 bg-white p-4 text-left dark:border-slate-700 dark:bg-slate-950"
        aria-labelledby="assigned-match-leaderboard-title"
    >
        <div class="flex items-center justify-between gap-3">
            <div>
                <h3
                    id="assigned-match-leaderboard-title"
                    class="text-sm font-semibold text-slate-950 dark:text-white"
                >
                    {{ t("matchLeaderboard.title") }}
                </h3>
                <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {{ t("matchLeaderboard.description") }}
                </p>
            </div>
            <span class="text-lg" aria-hidden="true">🏆</span>
        </div>

        <LoadingSpinner
            v-if="loading"
            class="mt-4 text-sm text-slate-500 dark:text-slate-400"
            :label="t('matchLeaderboard.loading')"
        />
        <div
            v-else-if="error"
            class="mt-4 flex items-center justify-between gap-3 rounded-[var(--tracer-radius-surface)] bg-slate-50 px-3 py-2 dark:bg-slate-900"
        >
            <p class="text-xs text-slate-600 dark:text-slate-300">
                {{ t("matchLeaderboard.unavailable") }}
            </p>
            <AppButton ui
                type="button"
                class="text-xs font-semibold text-orange-700 hover:text-orange-600 dark:text-orange-300"
                @click="$emit('retry')"
            >
                {{ t("common.retry") }}
            </AppButton>
        </div>
        <p
            v-else-if="entries.length === 0"
            class="mt-4 text-sm text-slate-500 dark:text-slate-400"
        >
            {{ t("matchLeaderboard.empty") }}
        </p>

        <ol v-else class="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
            <li
                v-for="entry in entries.slice(0, 6)"
                :key="entry.studentId"
                class="flex items-center gap-3 py-2.5"
            >
                <span class="w-5 text-center text-sm font-semibold text-slate-500 dark:text-slate-400">
                    {{ entry.rank }}
                </span>
                <UserAvatar :name="entry.displayName" :path="entry.avatarPath" class="size-9" />
                <span class="min-w-0 flex-1 truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {{ entry.displayName }}
                </span>
                <span class="shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                    {{ formatMatchTime(entry.durationMs) }}
                </span>
            </li>
        </ol>
    </section>
</template>

<script setup lang="ts">
import type { AssignedMatchLeaderboardEntry } from "~/src/composables/classrooms"
import { useAppLanguage } from "~/src/composables/language"
import { formatMatchTime } from "~/src/composables/match/timer"

defineProps<{
    assignmentId: string | null
    entries: AssignedMatchLeaderboardEntry[]
    loading: boolean
    error: boolean
}>()

defineEmits<{ retry: [] }>()

const { t } = useAppLanguage()

</script>

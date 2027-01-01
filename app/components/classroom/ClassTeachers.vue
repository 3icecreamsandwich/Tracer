<template>
  <section class="tracer-panel mt-6 p-4" aria-labelledby="staff-title">
    <h2 id="staff-title" class="text-left text-xl font-semibold">Teachers</h2>
    <template v-if="classroom.isOwner">
      <p class="my-3 text-sm text-muted">
        Add a teacher by verified email or approve a class code request.
        Teachers can manage materials and students and view progress.
      </p>
      <ul
        v-if="requests.length"
        class="mb-3 grid gap-2"
        aria-label="Teacher requests"
      >
        <li
          v-for="request in requests"
          :key="request.user_id"
          class="flex flex-wrap items-center gap-2 rounded-[12px] bg-default p-3"
        >
          <span class="min-w-0 flex-1 wrap-anywhere">{{ request.email }}</span>
          <AppButton
            variant="white"
            :disabled="busy"
            @click="review(request.user_id, false)"
            >Decline</AppButton
          >
          <AppButton :disabled="busy" @click="review(request.user_id, true)"
            >Approve</AppButton
          >
        </li>
      </ul>
      <form class="flex flex-wrap gap-2" @submit.prevent="change()">
        <UInput
          ref="emailInput"
          :aria-invalid="inviteFailed || undefined"
          @update:model-value="inviteFailed = false"
          v-model="email"
          type="email"
          required
          placeholder="Teacher email"
          aria-label="Teacher email"
          class="min-w-0 flex-1"
        />
        <AppButton type="submit" :busy="busy">Add teacher</AppButton>
      </form>
    </template>
    <p v-if="message" class="mt-3 text-sm" role="status">{{ message }}</p>
    <ul class="mt-3 grid gap-2">
      <li
        v-for="teacher in teachers"
        :key="teacher.userId"
        class="flex items-center justify-between gap-2 rounded-[12px] bg-default p-3"
      >
        <span class="truncate">{{ teacher.displayName }}</span>
        <span
          v-if="teacher.userId === classroom.ownerId"
          class="text-sm text-muted"
          >Owner</span
        >
        <AppButton
          v-else-if="classroom.isOwner"
          variant="danger"
          :disabled="busy"
          :aria-label="'Remove teacher: ' + teacher.displayName"
          @click="remove(teacher)"
          ><AppIcon name="trash"
        /></AppButton>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import {
  changeClassTeacher,
  reviewTeacherRequests,
  listClassroomMembers,
  type Classroom,
  type ClassroomMember,
} from "~/composables/classrooms"
const props = defineProps<{ classroom: Classroom }>()
const teachers = ref<ClassroomMember[]>([])
const email = ref("")
const inviteFailed = ref(false)
const emailInput = ref<{ inputRef?: HTMLInputElement }>()
const busy = ref(false)
const message = ref("")
async function refresh() {
  try {
    teachers.value = await listClassroomMembers(props.classroom.id, "teacher")
  } catch {
    // A background roster lookup must not overwrite an invitation confirmation.
  }
}
const requests = ref<Awaited<ReturnType<typeof reviewTeacherRequests>>>([])
async function review(userId?: string, approve = false) {
  if (!props.classroom.isOwner || busy.value) return
  busy.value = true
  try {
    requests.value = await reviewTeacherRequests(
      props.classroom.id,
      userId ? { userId, approve } : undefined,
    )
    if (userId) message.value = approve ? "Teacher added." : "Request declined."
    if (approve) await refresh()
  } catch {
    if (userId) message.value = "Request still pending. Try again."
  } finally {
    busy.value = false
  }
}
onMounted(() => {
  void refresh()
  void review()
})
function remove(teacher: ClassroomMember) {
  if (window.confirm(`Remove ${teacher.displayName} from this class?`))
    void change(teacher.userId)
}
async function change(removeId?: string) {
  if (busy.value) return
  busy.value = true
  message.value = ""
  inviteFailed.value = false
  try {
    await changeClassTeacher(
      props.classroom.id,
      removeId ? { removeId } : { email: email.value.trim() },
    )
    message.value = removeId
      ? "Teacher removed."
      : "Teacher added. They can now refresh their dashboard."
    if (!removeId)
      requests.value = requests.value.filter(
        (r) => r.email.toLowerCase() !== email.value.trim().toLowerCase(),
      )
    email.value = ""
    await refresh()
  } catch {
    message.value = removeId ? "Teacher removal incomplete." : ""
    if (!removeId) {
      inviteFailed.value = true
      emailInput.value?.inputRef?.focus()
    }
  } finally {
    busy.value = false
  }
}
</script>

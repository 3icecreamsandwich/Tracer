import { ref } from "vue"
import { createSetsRepo, useTracerDb } from "../db"
import type { Uuid } from "../db/types"
import { useAppLanguage } from "../language"
import type { AccountRole } from "../auth/account"
import {
  ClassroomError,
  classroomErrorKey,
  getAccountRole,
  joinClassroom,
  listClassroomAssignmentSetVersionIds,
  listClassrooms,
  type Classroom,
} from "../classrooms"

export function useLibraryClassrooms(onAssignmentsHidden: (ids: ReadonlySet<string>) => void) {
  const { t } = useAppLanguage()
  const accountRole = ref<AccountRole | null>(null)
  const classrooms = ref<Classroom[]>([])
  const assignedHiddenSetIds = ref(new Set<string>())
  const classroomBusy = ref(false)
  const classroomError = ref<string | null>(null)
  const joinOpen = ref(false)
  const joinBusy = ref(false)
  const joinError = ref<string | null>(null)

  function classroomSummary(classroom: Classroom) {
    return (
      [classroom.subject, classroom.section, classroom.schoolYear]
        .filter(Boolean)
        .join(" · ") || t("classroom.noClassDetails")
    )
  }

  async function loadClassroomData() {
    classroomBusy.value = true
    classroomError.value = null
    try {
      const [nextRole, nextClassrooms, assignedSetVersionIds] = await Promise.all(
        [
          getAccountRole(),
          listClassrooms(),
          listClassroomAssignmentSetVersionIds(),
        ],
      )
      accountRole.value = nextRole
      classrooms.value = nextClassrooms
      assignedHiddenSetIds.value = new Set(assignedSetVersionIds)
      if (assignedSetVersionIds.length > 0) {
        const hiddenIds = assignedHiddenSetIds.value
        const db = await useTracerDb()
        await createSetsRepo(db).hideManyFromLibrary(
          assignedSetVersionIds as Uuid[],
        )
        onAssignmentsHidden(hiddenIds)
      }
    } catch (error) {
      if (
        error instanceof ClassroomError &&
        ["signed_out", "forbidden", "not_configured"].includes(error.code)
      ) {
        accountRole.value = null
      }
      classrooms.value = []
      classroomError.value = t(classroomErrorKey(error))
    } finally {
      classroomBusy.value = false
    }
  }

  function closeJoin() {
    if (joinBusy.value) return
    joinOpen.value = false
    joinError.value = null
  }

  async function onJoinClass(code: string) {
    joinBusy.value = true
    joinError.value = null
    try {
      const classroom = await joinClassroom(code)
      if (!classrooms.value.some((item) => item.id === classroom.id)) {
        classrooms.value = [classroom, ...classrooms.value]
      }
      joinOpen.value = false
    } catch (error) {
      joinError.value = t(classroomErrorKey(error))
    } finally {
      joinBusy.value = false
    }
  }

  return {
    accountRole,
    classrooms,
    assignedHiddenSetIds,
    classroomBusy,
    classroomError,
    joinOpen,
    joinBusy,
    joinError,
    classroomSummary,
    loadClassroomData,
    closeJoin,
    onJoinClass,
  }
}

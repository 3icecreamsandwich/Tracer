import { browserStorageKey } from '../platform/web'
import { assignLocalItemToClass } from '../classrooms'
import { createSetsRepo, useTracerDb } from '../db'

// Only a creation flow started in the assignment picker can publish a set.
export function useAssignmentCreation() {
  const route = useRoute()
  const router = useRouter()
  const target = computed(() => {
    const id = route.query.assign
    if (!import.meta.client || typeof id !== 'string') return null
    const name = sessionStorage.getItem(browserStorageKey('assign:' + id))
    return name ? { id, name } : null
  })

  async function finishCreation(id: string) {
    const classroom = target.value
    if (!classroom) return router.replace(`/set/${id}`)
    const windowKey = browserStorageKey('window:' + classroom.id)
    let assigned = false
    try {
      const set = await createSetsRepo(await useTracerDb()).get(id)
      if (!set) throw new Error('Set not found')
      await assignLocalItemToClass({
        classId: classroom.id, kind: 'set', set, studyGuide: null,
        schedule: JSON.parse(sessionStorage.getItem(windowKey) ?? 'null'),
        assignmentTitle: set.title, clientRequestId: id,
      })
      assigned = true
    } catch {
      // The local save succeeded. Return to the picker for recovery.
    }
    if (assigned) sessionStorage.removeItem(windowKey)
    sessionStorage.removeItem(browserStorageKey('assign:' + classroom.id))
    return router.replace({
      path: `/teacher/classes/${classroom.id}/assign`,
      query: assigned ? { assigned: id } : { retry: id },
    })
  }
  return { target, finishCreation }
}

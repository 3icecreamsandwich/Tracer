import { createSetsRepo, createStudyGuidesRepo } from '../db'
import type { DbClient, Term, Uuid } from '../db/types'
import { syncPrivateSets } from '../private-set-sync'

export async function saveGeneratedStudyMaterial(
  db: DbClient,
  title: string,
  generated: { terms: Term[]; studyGuideMarkdown: string },
): Promise<Uuid> {
  const id = crypto.randomUUID() as Uuid
  const sets = createSetsRepo(db)
  await sets.create({ id, title, description: null, terms: generated.terms })
  try {
    await createStudyGuidesRepo(db).create({
      id: crypto.randomUUID() as Uuid,
      setId: id,
      markdown: generated.studyGuideMarkdown,
    })
  } catch (error) {
    // A generated set needs its guide. Remove the set if saving the guide fails.
    await sets.delete(id)
    throw error
  }

  void syncPrivateSets().catch(() => false)
  return id
}

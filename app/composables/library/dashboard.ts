import { createFoldersRepo, createSetsRepo, createStudyGuidesRepo } from "../db"
import type { DbClient, Uuid } from "../db/types"
import { toHomeDashboardSetItem, type HomeDashboardItem, type HomeDashboardSnapshot } from "../home-dashboard-cache"

function sortIsoDesc(a: string, b: string) {
  if (a === b) return 0
  return a > b ? -1 : 1
}

export async function fetchHomeDashboard(
  db: DbClient,
): Promise<HomeDashboardSnapshot> {
  const setsRepo = createSetsRepo(db)
  const guidesRepo = createStudyGuidesRepo(db)
  const foldersRepo = createFoldersRepo(db)

  const [sets, guides, nextFolders, nextHomeOrder] = await Promise.all([
    setsRepo.list(),
    guidesRepo.listSummaries(),
    foldersRepo.list(),
    foldersRepo.listHomeOrder(),
  ])
  const next: HomeDashboardItem[] = []

  const setTitleById = new Map<Uuid, string>()
  for (const s of sets) {
    setTitleById.set(s.id, s.title)
  }

  const guideBySetId = new Map(guides.map((guide) => [guide.setId, guide]))
  for (const s of sets) {
    next.push(toHomeDashboardSetItem(s))
    const guide = guideBySetId.get(s.id)
    if (guide) {
      next.push({
        kind: "study-guide",
        kindLabel: "Study guide",
        id: guide.id,
        setId: guide.setId,
        folderId: s.folderId,
        title: `Study guide · ${setTitleById.get(guide.setId) ?? "Untitled set"}`,
        subtitle: null,
        createdAt: guide.createdAt,
        updatedAt: null,
      })
    }
  }

  next.sort((a, b) =>
    sortIsoDesc(a.updatedAt ?? a.createdAt, b.updatedAt ?? b.createdAt),
  )
  return { items: next, folders: nextFolders, homeOrder: nextHomeOrder }
}

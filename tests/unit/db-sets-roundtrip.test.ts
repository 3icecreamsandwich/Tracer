import { describe, expect, it, vi } from 'vitest'

vi.mock('../../app/composables/auth/client', () => ({ isSupabaseConfigured: () => false }))
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'

type DbClient = {
  execute: (sql: string, bindValues?: unknown[]) => Promise<unknown>
  select: <T>(sql: string, bindValues?: unknown[]) => Promise<T[]>
}

function quoteSqlValue(v: unknown) {
  if (v === null || v === undefined) return 'NULL'
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL'
  if (typeof v === 'boolean') return v ? '1' : '0'
  const s = String(v)
  return `'${s.replaceAll("'", "''")}'`
}

function bindIntoSql(sql: string, bindValues?: unknown[]) {
  if (!bindValues || bindValues.length === 0) return sql
  let idx = 0
  return sql.replaceAll('?', () => {
    const v = bindValues[idx++]
    return quoteSqlValue(v)
  })
}

function runSqlite(dbPath: string, script: string) {
  return new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
    const child = spawn('sqlite3', ['-bail', dbPath], { stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d.toString()))
    child.stderr.on('data', (d) => (stderr += d.toString()))
    child.on('exit', (code) => resolve({ code: code ?? 1, stdout, stderr }))
    child.stdin.end(script)
  })
}

async function applyMigrations(dbPath: string) {
  const migrationPath = path.resolve(process.cwd(), 'app/composables/db', 'migrations', '001_core.sql')
  const migrationSql = await readFile(migrationPath, 'utf8')
  const foldersMigrationSql = await readFile(
    path.resolve(process.cwd(), 'app/composables/db', 'migrations', '004_folders.sql'),
    'utf8'
  )
  const iconsMigrationSql = await readFile(
    path.resolve(process.cwd(), 'app/composables/db', 'migrations', '006_set_icons.sql'),
    'utf8'
  )
  const iconToneMigrationSql = await readFile(
    path.resolve(process.cwd(), 'app/composables/db', 'migrations', '008_set_icon_tone.sql'),
    'utf8'
  )
  const assignedCopiesMigrationSql = await readFile(
    path.resolve(process.cwd(), 'app/composables/db', 'migrations', '018_hide_assigned_set_copies.sql'),
    'utf8'
  )
  const res = await runSqlite(dbPath, `${migrationSql}\n${foldersMigrationSql}\n${iconsMigrationSql}\n${iconToneMigrationSql}\n${assignedCopiesMigrationSql}`)
  if (res.code !== 0) throw new Error(`sqlite3 migrations failed: ${res.stderr}`)
}

function createSqliteCliDb(dbPath: string): DbClient {
  return {
    async execute(sql: string, bindValues?: unknown[]) {
      const script = `PRAGMA foreign_keys = ON;\n${bindIntoSql(sql, bindValues)}`
      const res = await runSqlite(dbPath, script)
      if (res.code !== 0) throw new Error(res.stderr || 'sqlite3 execute failed')
      return undefined
    },

    async select<T>(sql: string, bindValues?: unknown[]) {
      const script = ['PRAGMA foreign_keys = ON;', '.mode json', '.headers off', bindIntoSql(sql, bindValues)].join('\n') +
        '\n'
      const res = await runSqlite(dbPath, script)
      if (res.code !== 0) throw new Error(res.stderr || 'sqlite3 select failed')
      const trimmed = res.stdout.trim()
      if (!trimmed) return []
      return JSON.parse(trimmed) as T[]
    }
  }
}

describe('sets repo roundtrip (sqlite:tracer.db)', () => {
  it('creates and lists sets through repository layer', async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'tracer-db-'))
    try {
      const dbPath = path.join(tmpDir, 'test.db')
      await applyMigrations(dbPath)

      const db = createSqliteCliDb(dbPath)

      const { createLocalSetsRepo: createSetsRepo } = await import('../../app/composables/db/repos/sets.repo')
      const { createLocalStudyGuidesRepo: createStudyGuidesRepo } = await import('../../app/composables/db/repos/study-guides.repo')
      const { restoreAssignmentStudyGuide } = await import('../../app/composables/classrooms')
      const repo = createSetsRepo(db)

      const setId = '00000000-0000-4000-8000-000000000123'
      await repo.create({
        id: setId,
        title: 'My Set',
        description: 'desc',
        iconKey: 'biology',
        iconTone: 'blue',
        terms: [
          {
            id: '00000000-0000-4000-8000-000000000001',
            front: 'a',
            back: 'b',
            frontImage: {
              filename: 'front.png',
              mimeType: 'image/png',
              dataUrl: 'data:image/png;base64,AAAA'
            },
            backImage: {
              filename: 'back.svg',
              mimeType: 'image/svg+xml',
              dataUrl: 'data:image/svg+xml;base64,PHN2Zy8+'
            }
          }
        ]
      })

      const list = await repo.list()
      expect(list.map((s) => s.id)).toContain(setId)

      const loaded = await repo.get(setId)
      expect(loaded?.title).toBe('My Set')
      expect(loaded?.iconKey).toBe('biology')
      expect(loaded?.iconTone).toBe('blue')
      expect(loaded?.terms).toEqual([
        {
          id: '00000000-0000-4000-8000-000000000001',
          front: 'a',
          back: 'b',
          frontImage: {
            filename: 'front.png',
            mimeType: 'image/png',
            dataUrl: 'data:image/png;base64,AAAA'
          },
          backImage: {
            filename: 'back.svg',
            mimeType: 'image/svg+xml',
            dataUrl: 'data:image/svg+xml;base64,PHN2Zy8+'
          }
        }
      ])

      await repo.hideFromLibrary(setId)
      expect(await repo.list()).not.toContainEqual(expect.objectContaining({ id: setId }))
      expect(await repo.get(setId)).toMatchObject({ id: setId, title: 'My Set' })

      const secondSetId = '00000000-0000-4000-8000-000000000124'
      await repo.create({ id: secondSetId, title: 'Assigned copy', terms: [] })
      await repo.hideManyFromLibrary([secondSetId])
      expect(await repo.list()).not.toContainEqual(expect.objectContaining({ id: secondSetId }))
      expect(await repo.get(secondSetId)).toMatchObject({ id: secondSetId })

      await db.execute(
        `INSERT INTO starred_terms (set_id, term_id) VALUES (?, ?);`,
        [setId, '00000000-0000-4000-8000-000000000001']
      )
      await restoreAssignmentStudyGuide(db, setId, { markdown: '# Guide' })
      await restoreAssignmentStudyGuide(db, setId, { markdown: '# Updated guide' })
      const studyGuidesRepo = createStudyGuidesRepo(db)
      expect(await studyGuidesRepo.getBySetId(setId)).toMatchObject({
        id: setId,
        setId,
        markdown: '# Updated guide'
      })
      const guideSummaries = await studyGuidesRepo.listSummaries()
      expect(guideSummaries).toEqual([
        expect.objectContaining({ id: setId, setId })
      ])
      expect(guideSummaries[0]).not.toHaveProperty('markdown')

      await repo.delete(setId)

      expect(await repo.get(setId)).toBeNull()
      const stars = await db.select<{ c: number }>(
        `SELECT COUNT(1) as c FROM starred_terms WHERE set_id = ?;`,
        [setId]
      )
      const guides = await db.select<{ c: number }>(
        `SELECT COUNT(1) as c FROM study_guides WHERE set_id = ?;`,
        [setId]
      )
      expect(stars[0]?.c).toBe(0)
      expect(guides[0]?.c).toBe(0)
    } finally {
      await rm(tmpDir, { recursive: true, force: true })
    }
  })
})

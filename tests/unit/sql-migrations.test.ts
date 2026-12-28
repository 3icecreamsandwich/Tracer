import { describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'
import { spawn } from 'node:child_process'

function runSqlite(dbPath: string, sql: string) {
  return new Promise<{ code: number; stdout: string; stderr: string }>((resolve) => {
    const child = spawn('sqlite3', ['-bail', dbPath], {
      stdio: ['pipe', 'pipe', 'pipe']
    })

    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => (stdout += d.toString()))
    child.stderr.on('data', (d) => (stderr += d.toString()))
    child.on('exit', (code) => resolve({ code: code ?? 1, stdout, stderr }))
    child.stdin.end(sql)
  })
}

describe('SQLite migrations (task 3)', () => {
  it('creates required tables, enforces JSON validity, and supports insert/select roundtrip', async () => {
    const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'tracer-sql-'))
    const dbPath = path.join(tmpDir, 'test.db')

    try {
      const migrationPath = path.resolve(
        process.cwd(),
        'app/composables/db',
        'migrations',
        '001_core.sql'
      )
      const migrationSql = await readFile(migrationPath, 'utf8')
      const languageMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '002_language.sql'),
        'utf8'
      )
      const chatsMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '003_chats.sql'),
        'utf8'
      )
      const foldersMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '004_folders.sql'),
        'utf8'
      )
      const linkedFoldersMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '005_linked_folders.sql'),
        'utf8'
      )
      const setIconsMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '006_set_icons.sql'),
        'utf8'
      )
      const folderOrderMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '007_folder_order.sql'),
        'utf8'
      )
      const setIconToneMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '008_set_icon_tone.sql'),
        'utf8'
      )
      const textScaleMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '009_text_scale.sql'),
        'utf8'
      )
      const homeLibraryOrderMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '010_home_library_order.sql'),
        'utf8'
      )
      const expandedTextScaleMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '011_expand_text_scale.sql'),
        'utf8'
      )
      const flashcardAutosaveMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '012_flashcard_autosave.sql'),
        'utf8'
      )
      const flashcardScoreAutosaveMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '013_flashcard_score_autosave.sql'),
        'utf8'
      )
      const practiceAutosaveMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '014_practice_autosave.sql'),
        'utf8'
      )
      const floatingChatMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '015_floating_chat.sql'),
        'utf8'
      )
      const supabaseProfileMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '016_profile_supabase_user.sql'),
        'utf8'
      )
      const aiModelFallbacksMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '017_ai_model_fallbacks.sql'),
        'utf8'
      )
      const assignedCopiesMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '018_hide_assigned_set_copies.sql'),
        'utf8'
      )
      const flashcardMasteryMigrationSql = await readFile(
        path.resolve(process.cwd(), 'app/composables/db', 'migrations', '019_flashcard_mastery.sql'),
        'utf8'
      )

      const migrateRes = await runSqlite(
        dbPath,
        `${migrationSql}\n${languageMigrationSql}\n${chatsMigrationSql}\n${foldersMigrationSql}\n${linkedFoldersMigrationSql}\n${setIconsMigrationSql}\n${folderOrderMigrationSql}\n${setIconToneMigrationSql}\n${textScaleMigrationSql}\n${homeLibraryOrderMigrationSql}\n${expandedTextScaleMigrationSql}\n${flashcardAutosaveMigrationSql}\n${flashcardScoreAutosaveMigrationSql}\n${practiceAutosaveMigrationSql}\n${floatingChatMigrationSql}\n${supabaseProfileMigrationSql}\n${aiModelFallbacksMigrationSql}\n${assignedCopiesMigrationSql}\n${flashcardMasteryMigrationSql}`
      )
      expect(migrateRes.code).toBe(0)
      expect(migrateRes.stderr).toBe('')

      const tableNamesRes = await runSqlite(
        dbPath,
        [
          '.mode list',
          ".headers off",
          "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;"
        ].join('\n') + '\n'
      )
      expect(tableNamesRes.code).toBe(0)
      const tables = tableNamesRes.stdout
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)

      for (const name of [
        'profile',
        'flashcard_sets',
        'starred_terms',
        'study_guides',
        'app_settings',
        'chats',
        'flashcard_progress',
        'practice_progress',
        'home_library_order',
        'folders',
        'linked_folders',
        'linked_folder_files'
      ]) {
        expect(tables).toContain(name)
      }

      const languageRes = await runSqlite(
        dbPath,
        ['.mode list', '.headers off', 'SELECT language FROM app_settings WHERE id = 1;'].join('\n') + '\n'
      )
      expect(languageRes.code).toBe(0)
      expect(languageRes.stdout.trim()).toBe('en')

      const maximumTextScaleRes = await runSqlite(
        dbPath,
        ['UPDATE app_settings SET text_scale = 4 WHERE id = 1;', 'SELECT text_scale FROM app_settings WHERE id = 1;'].join('\n') + '\n'
      )
      expect(maximumTextScaleRes.code).toBe(0)
      expect(maximumTextScaleRes.stdout.trim()).toBe('4')

      const definitionFirstDefaultRes = await runSqlite(
        dbPath,
        ['.mode list', '.headers off', 'SELECT flashcards_definition_first FROM app_settings WHERE id = 1;'].join('\n') + '\n'
      )
      expect(definitionFirstDefaultRes.code).toBe(0)
      expect(definitionFirstDefaultRes.stdout.trim()).toBe('0')

      const floatingChatDefaultRes = await runSqlite(
        dbPath,
        ['.mode list', '.headers off', 'SELECT floating_chat_enabled FROM app_settings WHERE id = 1;'].join('\n') + '\n'
      )
      expect(floatingChatDefaultRes.code).toBe(0)
      expect(floatingChatDefaultRes.stdout.trim()).toBe('1')

      const profileBindingRes = await runSqlite(
        dbPath,
        [
          "INSERT INTO profile (id, name, email, supabase_user_id) VALUES ('profile', 'Tracer User', 'user@example.com', '00000000-0000-4000-8000-000000000001');",
          "SELECT supabase_user_id FROM profile WHERE id = 'profile';"
        ].join('\n') + '\n'
      )
      expect(profileBindingRes.code).toBe(0)
      expect(profileBindingRes.stdout.trim()).toBe('00000000-0000-4000-8000-000000000001')

      const invalidJsonRes = await runSqlite(
        dbPath,
        [
          'BEGIN;',
          "INSERT INTO flashcard_sets (id, title, description, terms_json) VALUES ('set-1', 'Bad', NULL, 'not-json');",
          'COMMIT;'
        ].join('\n') + '\n'
      )
      expect(invalidJsonRes.code).not.toBe(0)
      expect(invalidJsonRes.stderr.toLowerCase()).toContain('constraint')

      const termsJson = JSON.stringify([
        {
          id: '00000000-0000-4000-8000-000000000000',
          front: 'hello',
          back: 'world'
        }
      ])

      const goodInsertRes = await runSqlite(
        dbPath,
        [
          'BEGIN;',
          `INSERT INTO flashcard_sets (id, title, description, terms_json) VALUES ('set-2', 'Good', 'ok', '${termsJson.replaceAll("'", "''")}');`,
          'COMMIT;'
        ].join('\n') + '\n'
      )
      expect(goodInsertRes.code).toBe(0)

      const selectRes = await runSqlite(
        dbPath,
        [
          '.mode json',
          '.headers off',
          "SELECT id, title, terms_json FROM flashcard_sets WHERE id = 'set-2';"
        ].join('\n') + '\n'
      )
      expect(selectRes.code).toBe(0)

      const rows = JSON.parse(selectRes.stdout) as Array<{
        id: string
        title: string
        terms_json: string
      }>
      expect(rows).toHaveLength(1)
      expect(rows[0]?.id).toBe('set-2')
      expect(rows[0]?.title).toBe('Good')
      expect(JSON.parse(rows[0]!.terms_json)).toEqual(JSON.parse(termsJson))

      const invalidChatJsonRes = await runSqlite(
        dbPath,
        [
          'BEGIN;',
          "INSERT INTO chats (id, set_id, title, messages_json) VALUES ('chat-1', 'set-2', 'Bad', 'not-json');",
          'COMMIT;'
        ].join('\n') + '\n'
      )
      expect(invalidChatJsonRes.code).not.toBe(0)
      expect(invalidChatJsonRes.stderr.toLowerCase()).toContain('constraint')
    } finally {
      await rm(tmpDir, { recursive: true, force: true })
    }
  }, 30_000)
})

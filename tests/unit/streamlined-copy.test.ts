import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

function source(path: string) {
  return readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
}

describe('streamlined non-settings copy', () => {
  it('removes explanatory descriptions and enlarges their headings', () => {
    const home = source('../../app/pages/index.vue')
    const basic = source('../../app/pages/create/basic.vue')
    const generate = source('../../app/pages/create/generate.vue')
    const synthesize = source('../../app/pages/create/synthesize.vue')
    const edit = source('../../app/pages/set/[id]/edit/index.vue')
    const destination = source('../../app/components/library/HomeDestinationLink.vue')

    expect(home).not.toMatch(/home\.(?:subtitle|chooseMode|basicHint|synthesizeHint|generateHint)/)
    expect(home).toContain('Recently used')
    expect(home).not.toContain('home-create')
    expect(basic).not.toContain("t('create.basicDescription')")
    expect(generate).not.toContain("t('create.generateDescription')")
    expect(synthesize).not.toMatch(/create\.(?:synthesizeDescription|themeHint)/)
    expect(edit).not.toContain('Update the title, description, and cards in this set.')
    expect(destination).not.toContain('description')
  })

  it('keeps essential destructive confirmations', () => {
    const settings = source('../../app/components/account/DeleteAccountDialog.vue')
    const manage = source('../../app/pages/teacher/classes/[id]/manage.vue')
    const edit = source('../../app/pages/set/[id]/edit/index.vue')

    expect(settings).toMatch(/t\(\s*(['"])settings\.deleteAccountDescription\1\s*\)/)
    expect(manage).toContain("t('classroom.removeStudentConfirmation'")
    expect(manage).toContain("t('classroom.removeMaterialConfirmation'")
    expect(edit).toContain('This deletes the set and its study guide from your account on all devices.')
  })
})

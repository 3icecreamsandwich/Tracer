import { expect, it } from 'vitest'
import { avatarImage, colors, parseAvatar } from '../../app/utils/avatar'
import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'

it('renders name initials by default and rejects malformed choices', () => {
  const image = avatarImage('Ada Lovelace')
  expect(decodeURIComponent(image)).toContain('>AL</text>')
  for (const invalid of ['dicebear:13:1', 'dicebear:2:6', 'https://example.com']) {
    expect(avatarImage('Ada Lovelace', invalid)).toBe(image)
  }
})

it('renders all choices distinctly and keeps abstract designs stable across name changes', () => {
  const images = new Set()
  for (let design = 0; design <= 12; design++) {
    for (let color = 0; color < 6; color++) {
      const path = `dicebear:${design}:${color}`
      expect(parseAvatar(path)).toEqual({ design, color })
      const image = avatarImage('Ada', path)
      if (design) expect(avatarImage('Grace', path)).toBe(image)
      expect(decodeURIComponent(image)).toContain('#' + colors[color]![1])
      images.add(image)
    }
  }
  expect(images.size).toBe(78)
})

it('only returns valid public publisher avatars to anonymous readers', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create table profiles(id int, avatar_path text);
      create table published_sets(id uuid, publisher_id int);
      insert into profiles values (1, 'dicebear:12:5'), (2, 'private/path');
      insert into published_sets values (gen_random_uuid(), 1), (gen_random_uuid(), 2);
      grant select on published_sets to anon;
    `)
    await db.exec(readFileSync('supabase/migrations/20261225010000_published_set_avatars.sql', 'utf8'))
    await db.exec('set role anon')
    const result = await db.query('select avatar_path from published_set_avatars(array(select id from published_sets))')
    expect(result.rows).toEqual([{ avatar_path: 'dicebear:12:5' }])
  } finally {
    await db.close()
  }
}, 20000)

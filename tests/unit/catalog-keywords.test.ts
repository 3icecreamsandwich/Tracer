import { PGlite } from '@electric-sql/pglite'
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

it('matches unordered partial catalog keywords before filtering and paging', async () => {
  const db = new PGlite()
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create table published_sets (
        id uuid default gen_random_uuid(), title text, description text,
        publisher_name text, publisher_username text, publisher_is_dev boolean,
        tags text[], allow_copying boolean, card_count integer, created_at timestamptz,
        search_document tsvector generated always as (to_tsvector('simple', title)) stored
      );
      insert into published_sets(title, tags, created_at) values
        ('Color Theory', '{art}', '2026-01-01'),
        ('Advanced Color Theory', '{design}', '2026-01-02'),
        ('Color Wheel', '{art}', '2026-01-03');
    `)
    await db.exec(readFileSync(new URL('../../supabase/migrations/20261224014930_catalog_keyword_search.sql', import.meta.url), 'utf8'))
    const search = async (query: string, tags: string[] = [], before: string | null = null) =>
      (await db.query('select title from search_published_sets($1, $2, $3, null, 1)', [query, tags, before])).rows
    expect(await search('THEO, col')).toEqual([{ title: 'Advanced Color Theory' }])
    expect(await search('theory color', ['art'])).toEqual([{ title: 'Color Theory' }])
    expect(await search('theo col', [], '2026-01-01T12:00Z')).toEqual([{ title: 'Color Theory' }])
    expect(await search('theo green')).toEqual([])
    expect(await search('color -wheel')).toEqual([{ title: 'Advanced Color Theory' }])
    expect(await search('')).toEqual([{ title: 'Color Wheel' }])
  } finally {
    await db.close()
  }
}, 30000)

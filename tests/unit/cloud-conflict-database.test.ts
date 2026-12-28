import {PGlite} from '@electric-sql/pglite'
import {it,expect} from 'vitest'
import {readFileSync} from 'node:fs'
it('returns a non-retryable HTTP conflict and preserves the newer library row',async()=>{
 const db=new PGlite()
 try {
 await db.exec("create schema auth; create table auth.users(id uuid primary key); create function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000001'::uuid$$; create role anon;create role authenticated;insert into auth.users values(auth.uid());")
 const base=readFileSync(new URL('../../supabase/migrations/20261018232117_cloud_authoritative_library.sql',import.meta.url),'utf8')
 await db.exec(base.slice(0,base.indexOf('create function public.save_cloud_library_item')))
 await db.exec(readFileSync(new URL('../../supabase/migrations/20261101044158_cloud_conflict_status.sql',import.meta.url),'utf8'))
 await db.query("select public.save_cloud_library_item('preferences','app','{}',0)")
 await db.exec(readFileSync(new URL('../../supabase/migrations/20261228231000_library_summary_reads.sql',import.meta.url),'utf8'))
 await expect(db.query("select public.save_cloud_library_item('preferences','app','{}',0)")).rejects.toMatchObject({code:'PT409'})
 expect((await db.query('select revision from public.cloud_library_items')).rows).toEqual([{revision:1}])
 await db.exec(`
   select public.save_cloud_library_item('set','a','{"title":"A","terms":[{}]}',0);
   select public.save_cloud_library_item('guide','a','{"setId":"a","markdown":"private"}',0);
 `)
 const saved = await db.query(`select public.save_cloud_library_item('set','a','{"title":"B","terms":[{},{}]}',1) as item`)
 expect(saved.rows[0]).not.toHaveProperty('item.summary_payload')
 expect((await db.query('select kind,payload from public.cloud_library_summaries order by kind')).rows).toEqual([
   {kind:'guide',payload:{setId:'a'}},
   {kind:'preferences',payload:{}},
   {kind:'set',payload:{title:'B',cardCount:2}},
 ])
 }finally{await db.close()}
},30000)

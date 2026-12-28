// Run with Node; uses Wrangler's existing local Workers runtime, no remote calls.
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const wranglerRequire = createRequire(require.resolve('wrangler/package.json'))
const { Miniflare, convertV4MiniflareOptions } = wranglerRequire('miniflare')
const { build } = wranglerRequire('esbuild')
const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('../../cloudflare/scrollist-quota.ts', import.meta.url))],
  bundle: true, write: false, format: 'esm', platform: 'neutral', external: ['cloudflare:workers'],
})
const persist = await mkdtemp(join(tmpdir(), 'tracer-scrollist-quota-'))
const script = outputFiles[0].text + `
export default {
  async fetch(request, env) {
    const user = new URL(request.url).searchParams.get('user');
    return Response.json(await env.SCROLLIST_QUOTA.getByName('youtube-search').reserve(user));
  }
};
`
const create = () => new Miniflare(convertV4MiniflareOptions({
  workers: [{
    name: 'scrollist-quota-test', modules: true, script, compatibilityDate: '2026-09-10',
    durableObjects: { SCROLLIST_QUOTA: { className: 'ScrollistQuota', useSQLite: true } },
    bindings: { SCROLLIST_DAILY_SEARCH_LIMIT: '7', SCROLLIST_ACCOUNT_DAILY_SEARCH_LIMIT: '3' },
  }],
  resourcePersistencePath: persist,
}))
let mf
const reserve = async user => {
  const response = await mf.dispatchFetch('http://quota.test/?user=' + encodeURIComponent(user))
  assert.equal(response.status, 200, await response.clone().text())
  return response.json()
}
try {
  mf = create()
  const sameAccount = await Promise.all(Array.from({ length: 12 }, () => reserve('alice')))
  assert.equal(sameAccount.filter(value => value === 'allowed').length, 3)
  assert.equal(sameAccount.filter(value => value === 'account').length, 9)
  const otherAccounts = await Promise.all(Array.from({ length: 12 }, (_, i) => reserve('other-' + i)))
  assert.equal(otherAccounts.filter(value => value === 'allowed').length, 4)
  assert.equal(otherAccounts.filter(value => value === 'shared').length, 8)
  await mf.dispose()
  mf = create()
  assert.equal(await reserve('alice'), 'account')
  assert.equal(await reserve('new-account'), 'shared')
  console.log('Scrollist quota: concurrent per-account/shared limits and persistence passed in local Workers runtime.')
} finally {
  await mf?.dispose()
  await rm(persist, { recursive: true, force: true })
}

import { DurableObject } from 'cloudflare:workers'
import { reserveSearch, scrollistQuotaLimits, type QuotaDecision } from './scrollist-quota-policy'

/** One persistent coordination object per deployment's shared YouTube project budget. */
export class ScrollistQuota extends DurableObject<Cloudflare.Env> {
  constructor(ctx: DurableObjectState, env: Cloudflare.Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS quota (id TEXT PRIMARY KEY, day TEXT NOT NULL, count INTEGER NOT NULL)')
  }

  reserve(userId: string): QuotaDecision {
    const limits = scrollistQuotaLimits(this.env)
    const storage = this.ctx.storage
    const sql = storage.sql
    let day = ''
    return storage.transactionSync(() => reserveSearch({
      beginDay(nextDay) {
        day = nextDay
        sql.exec('DELETE FROM quota WHERE day <> ?', day)
      },
      get(key) {
        return sql.exec<{ count: number }>('SELECT count FROM quota WHERE id = ?', key).toArray()[0]?.count ?? 0
      },
      set(key, count) {
        sql.exec('INSERT INTO quota (id, day, count) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET day = excluded.day, count = excluded.count', key, day, count)
      },
    }, userId, limits))
  }
}

import { clearCachedHomeDashboard } from './home-dashboard-cache'

export async function lockResetTracer(): Promise<void> {
  await import('./db/browser').then(({ resetBrowserDb }) => resetBrowserDb())
  clearCachedHomeDashboard()
}

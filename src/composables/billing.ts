import { webApiJson } from './platform/web-api'

export async function openBillingPortal(): Promise<void> {
  const { url } = await webApiJson<{ url: string }>('billing/portal', {})
  window.location.assign(url)
}

import { getSettings } from './settings'

export function resetHome(): void {
  const pages = getCurrentPages()
  const home = pages.find(p => p.route === 'pages/index/index') as unknown as {
    setData?: (data: Record<string, unknown>) => void
  } | undefined
  const s = getSettings()
  if (home && home.setData) {
    home.setData({
      submitUnit: s.submit_unit,
      visitor: s.visitor,
      visitAddress: s.visitAddress,
      addressTags: s.addressTags,
    })
  }
}

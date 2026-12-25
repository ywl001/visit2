import { Settings } from './types'

const KEY = 'visit_settings'

const DEFAULT_SETTINGS: Settings = {
  submit_unit: '',
  visitor: '',
  visitAddress: '',
  addressTags: [],
  occupationTags: ['务农', '经商', '学生', '上班', '无业'],
}

export function getSettings(): Settings {
  try {
    const raw = wx.getStorageSync(KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...raw }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export function saveSettings(settings: Settings): void {
  wx.setStorageSync(KEY, settings)
}

export function formatVisitTime(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

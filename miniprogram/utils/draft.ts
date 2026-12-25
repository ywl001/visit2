import { VisitRecord, VisitType } from './types'

export interface Draft {
  mode: 'existing' | 'new'
  visitType?: VisitType
  record?: VisitRecord
  previewRecord?: VisitRecord
  visitAddress?: string
}

let current: Draft | null = null

export function setDraft(draft: Draft): void {
  current = draft
}

export function getDraft(): Draft | null {
  return current
}

import { VisitType } from './types'

export interface OptionItem {
  label: string
  checked: boolean
}

export type OptionKey = 'visit_types' | 'issues' | 'handling' | 'risk'

export interface OptionGroup {
  key: OptionKey
  title: string
  options: OptionItem[]
}

export interface Selections {
  visit_types: string[]
  issues: string[]
  handling: string[]
  risk: string[]
}

export const OPTION_DEFS: { key: OptionKey; title: string; labels: string[] }[] = [
  { key: 'visit_types', title: '走访类型', labels: ['涉警情', '涉信访', '独居', '返乡人员', '普通住户', '企业商户', '其他'] },
  { key: 'issues', title: '排查问题', labels: ['无异常', '矛盾纠纷', '安全隐患', '违法线索', '酗酒滋事风险', '其他'] },
  { key: 'handling', title: '处置情况', labels: ['当场化解', '现场整改', '登记管控', '跟踪跟进', '移交处置', '无需处置'] },
  { key: 'risk', title: '管控意见', labels: ['无风险', '一般风险', '重点风险'] },
]

export function defaultSelections(visitType: VisitType = 'household'): Selections {
  return {
    visit_types: [visitType === 'merchant' ? '企业商户' : '普通住户'],
    issues: ['无异常'],
    handling: ['无需处置'],
    risk: ['无风险'],
  }
}

export function selectionsFromRecord(record: Partial<Selections> & { visit_type?: VisitType }): Selections {
  const d = defaultSelections(record.visit_type)
  return {
    visit_types: record.visit_types || d.visit_types,
    issues: record.issues || d.issues,
    handling: record.handling || d.handling,
    risk: record.risk || d.risk,
  }
}

export function buildOptionGroups(sel: Selections): OptionGroup[] {
  return OPTION_DEFS.map(def => ({
    key: def.key,
    title: def.title,
    options: def.labels.map(label => ({ label, checked: sel[def.key].includes(label) })),
  }))
}

export function extractSelections(groups: OptionGroup[]): Selections {
  const result = defaultSelections()
  groups.forEach(g => {
    result[g.key] = g.options.filter(o => o.checked).map(o => o.label)
  })
  return result
}

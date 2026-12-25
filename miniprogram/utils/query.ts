import { Person } from './types'

const db = wx.cloud.database()
const PAGE_SIZE = 20
const MAX_RESULTS = 500

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export interface ParsedQuery {
  tokens: string[]
  nameReg?: ReturnType<typeof db.RegExp>
  pidReg?: ReturnType<typeof db.RegExp>
  telReg?: ReturnType<typeof db.RegExp>
}

export function parseQuery(input: string): ParsedQuery {
  const tokens = input.trim().split(/[\s\u3000]+/).filter(Boolean)
  const nameToken = tokens.find(t => !/^\d+$/.test(t))
  const phoneToken = tokens.find(t => /^1\d{10}$/.test(t))
  const birthYear = tokens.find(t => /^(19|20)\d{2}$/.test(t))
  const otherDigit = tokens.find(t => /^\d{4,}$/.test(t) && t !== birthYear && t !== phoneToken)

  const q: ParsedQuery = { tokens }
  if (nameToken) q.nameReg = db.RegExp({ regexp: `^${escapeRegExp(nameToken)}` })
  if (phoneToken) q.telReg = db.RegExp({ regexp: `^${escapeRegExp(phoneToken)}` })
  if (birthYear) {
    q.pidReg = db.RegExp({ regexp: `^\\d{6}${birthYear}` })
  } else if (!nameToken && !phoneToken && otherDigit) {
    q.pidReg = db.RegExp({ regexp: `^${escapeRegExp(otherDigit)}` })
  }
  return q
}

function matchTokens(p: Person, q: ParsedQuery): boolean {
  const tel = Array.isArray(p.tel) ? p.tel.join(' ') : ''
  return q.tokens.every(t => {
    if (/^(19|20)\d{2}$/.test(t)) {
      return typeof p.pid === 'string' && p.pid.slice(6, 10) === t
    }
    return (p.name && p.name.includes(t)) || (p.pid && p.pid.includes(t)) || tel.includes(t)
  })
}

export async function queryPeople(input: string): Promise<Person[]> {
  const q = parseQuery(input)
  if (q.tokens.length === 0) return []

  const where: Record<string, unknown> = {}
  if (q.nameReg) where.name = q.nameReg
  if (q.telReg) where.tel = q.telReg
  if (q.pidReg) where.pid = q.pidReg
  if (Object.keys(where).length === 0) return []

  const result: Person[] = []
  let skip = 0
  while (result.length < MAX_RESULTS) {
    let query = db.collection('people').where(where)
    if (skip > 0) query = query.skip(skip)
    const res = await query.limit(PAGE_SIZE).get()
    const data = res.data as Person[]
    data.forEach(p => {
      if (matchTokens(p, q)) result.push(p)
    })
    if (data.length < PAGE_SIZE) break
    skip += PAGE_SIZE
  }
  return result
}

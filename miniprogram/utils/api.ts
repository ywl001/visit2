import { Person, VisitRecord } from './types'

const db = wx.cloud.database()
const OPENID_STORAGE_KEY = 'visit_current_openid'
let openidTask: Promise<string> | null = null

export function getCurrentOpenId(): Promise<string> {
  const cached = wx.getStorageSync(OPENID_STORAGE_KEY)
  if (typeof cached === 'string' && cached) return Promise.resolve(cached)
  if (!openidTask) {
    openidTask = (async () => {
      const res = await wx.cloud.callFunction({ name: 'getOpenId' })
      const result = res.result as
        | string
        | { _openid?: string; openid?: string; OPENID?: string }
        | undefined
      const openid = typeof result === 'string'
        ? result
        : result?._openid || result?.openid || result?.OPENID || ''
      if (!openid) throw new Error('无法获取当前用户标识')
      wx.setStorageSync(OPENID_STORAGE_KEY, openid)
      return openid
    })().catch(e => {
      openidTask = null
      throw e
    })
  }
  return openidTask
}

function fail(e: unknown, fallback: string): Error {
  const msg = (e as { errMsg?: string })?.errMsg || ''
  if (msg.includes('permission') || msg.includes('502003') || msg.includes('denied')) {
    return new Error('没有权限操作该记录（只能修改自己创建的）')
  }
  return new Error(msg || fallback)
}

export async function searchPeople(keyword: string): Promise<Person[]> {
  const kw = keyword.trim()
  if (!kw) return []
  const reg = db.RegExp({ regexp: kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), options: 'i' })
  const isDigit = /^\d+$/.test(kw)

  const map = new Map<string, Person>()
  try {
    const byPid = await db.collection('people').where({ pid: reg }).limit(20).get()
    byPid.data.forEach(p => map.set(String(p._id), p as Person))
  } catch (e) {
    throw fail(e, '查询失败')
  }
  if (!isDigit) {
    try {
      const byName = await db.collection('people').where({ name: reg }).limit(20).get()
      byName.data.forEach(p => map.set(String(p._id), p as Person))
    } catch (e) {
      throw fail(e, '查询失败')
    }
  }
  return Array.from(map.values())
}

export async function getHousehold(station: string, homeNumber: string): Promise<Person[]> {
  try {
    const res = await db.collection('people')
      .where({ station, home_number: homeNumber })
      .limit(20)
      .get()
    return res.data as Person[]
  } catch (e) {
    throw fail(e, '查询同户失败')
  }
}

export async function saveVisit(record: VisitRecord): Promise<void> {
  const payload: Record<string, unknown> = {
    visit_type: record.visit_type || 'household',
    station: record.station,
    home_number: record.home_number,
    visit_time: record.visit_time,
    updated_at: Date.now(),
    visit_address: record.visit_address || '',
    submit_unit: record.submit_unit || '',
    visitor: record.visitor || '',
    owner: record.owner,
    residents: record.residents,
    house_usage: record.house_usage || (record.visit_type === 'merchant' ? '商用（门面房）' : '自住'),
    remark: record.remark || '',
    visit_types: record.visit_types || [],
    issues: record.issues || [],
    handling: record.handling || [],
    risk: record.risk || [],
  }
  if (record.visit_type === 'merchant' && record.business) {
    payload.business = record.business
  }
  try {
    await db.collection('visits').doc(record._id).set({ data: payload })
  } catch (e) {
    throw fail(e, '保存失败')
  }
}

export async function listVisits(): Promise<VisitRecord[]> {
  const PAGE_SIZE = 20
  const result: VisitRecord[] = []
  let skip = 0
  try {
    const openid = await getCurrentOpenId()
    while (true) {
      let query = db.collection('visits')
        .where({ _openid: openid })
        .orderBy('updated_at', 'desc')
      if (skip > 0) query = query.skip(skip)
      const res = await query.limit(PAGE_SIZE).get()
      const data = res.data as VisitRecord[]
      result.push(...data)
      if (data.length < PAGE_SIZE) break
      skip += PAGE_SIZE
    }
    return result
  } catch (e) {
    throw fail(e, '读取走访记录失败')
  }
}

export async function deleteVisit(id: string): Promise<void> {
  try {
    await db.collection('visits').doc(id).remove()
  } catch (e) {
    throw new Error('只能删除自己创建的走访记录')
  }
}

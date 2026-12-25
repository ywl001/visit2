import { Person, VisitRecord } from './types'

const db = wx.cloud.database()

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
  try {
    const res = await db.collection('visits')
      .orderBy('updated_at', 'desc')
      .limit(20)
      .get()
    return res.data as VisitRecord[]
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

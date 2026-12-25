const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function searchPeople(event) {
  const keyword = String(event.keyword || '').trim()
  if (!keyword) return { code: 0, list: [] }

  const reg = db.RegExp({ regexp: escapeRegExp(keyword), options: 'i' })
  const queries = [db.collection('people').where({ pid: reg }).limit(30).get()]
  if (!/^\d+$/.test(keyword)) {
    queries.push(db.collection('people').where({ name: reg }).limit(30).get())
  }

  const results = await Promise.all(queries)
  const map = new Map()
  results.forEach(res => {
    res.data.forEach(p => map.set(p._id, p))
  })
  return { code: 0, list: Array.from(map.values()) }
}

async function getHousehold(event) {
  const station = String(event.station || '')
  const homeNumber = String(event.home_number || '')
  if (!station || !homeNumber) return { code: 1, msg: '缺少户信息', list: [] }

  const res = await db.collection('people')
    .where({ station, home_number: homeNumber })
    .limit(100)
    .get()
  return { code: 0, list: res.data }
}

async function saveVisit(event) {
  const { OPENID } = cloud.getWXContext()
  const data = event.data || {}
  const _id = String(data._id || '')
  if (!_id || !data.station || !data.home_number) {
    return { code: 1, msg: '缺少户标识' }
  }

  let exist = null
  try {
    const res = await db.collection('visits').doc(_id).get()
    exist = res.data
  } catch (e) {
    exist = null
  }

  if (exist && exist._openid && exist._openid !== OPENID) {
    return { code: 403, msg: '该户走访记录由他人创建，不能修改' }
  }

  const payload = {
    station: data.station,
    home_number: data.home_number,
    visit_time: data.visit_time || '',
    updated_at: Date.now(),
    owner: data.owner,
    residents: data.residents || [],
  }

  if (exist) {
    await db.collection('visits').doc(_id).update({ data: payload })
  } else {
    await db.collection('visits').add({
      data: { _id, _openid: OPENID, ...payload },
    })
  }
  return { code: 0, msg: '已保存', _id }
}

async function listVisits() {
  const res = await db.collection('visits')
    .orderBy('updated_at', 'desc')
    .limit(30)
    .get()
  return { code: 0, list: res.data }
}

async function checkDb() {
  const peopleCount = await db.collection('people').count()
  const visitsCount = await db.collection('visits').count()
  const sample = await db.collection('people').limit(1).get()
  const first = sample.data[0] || null
  return {
    code: 0,
    peopleCount: peopleCount.total,
    visitsCount: visitsCount.total,
    sampleName: first ? first.name : null,
    peopleFields: first ? Object.keys(first) : [],
  }
}

exports.main = async (event) => {
  try {
    switch (event.action) {
      case 'ping':
        return { code: 0, msg: 'pong', openid: cloud.getWXContext().OPENID }
      case 'checkDb':
        return await checkDb()
      case 'whoami': {
        const { OPENID } = cloud.getWXContext()
        return { code: 0, openid: OPENID }
      }
      case 'searchPeople':
        return await searchPeople(event)
      case 'getHousehold':
        return await getHousehold(event)
      case 'saveVisit':
        return await saveVisit(event)
      case 'listVisits':
        return await listVisits()
      default:
        return { code: 1, msg: '未知操作' }
    }
  } catch (e) {
    return { code: 500, msg: e.message || '服务异常' }
  }
}

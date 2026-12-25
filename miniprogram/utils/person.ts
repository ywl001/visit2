import { Owner, Person, Resident } from './types'

export function toOwner(p: Person): Owner {
  return {
    source_id: p._id,
    name: p.name,
    pid: p.pid,
    tel: (p.tel && p.tel[0]) || '',
  }
}

export function toResident(p: Person): Resident {
  return {
    source_id: p._id,
    name: p.name,
    pid: p.pid,
    hukou: '',
    tel: (p.tel && p.tel[0]) || '',
    occupation: '',
  }
}

export function pickDefaultOwner(persons: Person[], hit: Person): Person {
  const head = persons.find(p => p.relation === '户主')
  return head || hit
}

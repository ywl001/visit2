export interface Person {
  _id: string
  address: string
  home_number: string
  name: string
  pid: string
  relation: string
  station: string
  tel: string[]
  work_place: string
}

export interface Owner {
  source_id: string | null
  name: string
  pid: string
  tel: string
}

export interface Resident {
  source_id: string | null
  name: string
  pid: string
  hukou: string
  tel: string
  occupation: string
}

export type VisitType = 'household' | 'merchant'

export interface BusinessInfo {
  license_name: string
  license_no: string
  legal_person_name: string
  legal_person_pid: string
  legal_person_tel: string
}

export interface VisitRecord {
  _id: string
  _openid?: string
  visit_type?: VisitType
  station: string
  home_number: string
  visit_time: string
  updated_at: number
  visit_address: string
  submit_unit?: string
  visitor?: string
  owner: Owner
  residents: Resident[]
  house_usage?: string
  business?: BusinessInfo
  remark?: string
  visit_types?: string[]
  issues?: string[]
  handling?: string[]
  risk?: string[]
}

export interface Settings {
  submit_unit: string
  visitor: string
  visitAddress: string
  addressTags: string[]
  occupationTags: string[]
}

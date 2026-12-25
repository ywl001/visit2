import { getHousehold, saveVisit } from '../../utils/api'
import { getDraft, setDraft } from '../../utils/draft'
import { queryPeople } from '../../utils/query'
import { resetHome } from '../../utils/nav'
import { buildOptionGroups, defaultSelections, extractSelections, selectionsFromRecord } from '../../utils/options'
import { formatVisitTime, getSettings, saveSettings } from '../../utils/settings'
import { BusinessInfo, Owner, Person, Resident, Settings, VisitRecord, VisitType } from '../../utils/types'

const DEFAULT_HUKOU = '洛阳市孟津区'

const EMPTY_RESIDENT: Resident = {
  source_id: null,
  name: '',
  pid: '',
  hukou: DEFAULT_HUKOU,
  tel: '',
  occupation: '',
}

const EMPTY_BUSINESS: BusinessInfo = {
  license_name: '',
  license_no: '',
  legal_person_name: '',
  legal_person_pid: '',
  legal_person_tel: '',
}

Page({
  data: {
    settings: getSettings(),
    visitType: 'household' as VisitType,
    recordId: '',
    visit_time: formatVisitTime(),
    visitAddress: '',
    station: '',
    home_number: '',
    owner: { source_id: null, name: '', pid: '', tel: '' } as Owner,
    residents: [] as Resident[],
    business: { ...EMPTY_BUSINESS } as BusinessInfo,
    remark: '',
    optionGroups: buildOptionGroups(defaultSelections()),
    showPersonPicker: false,
    pickerTarget: 'resident' as 'owner' | 'legal_person' | 'resident',
    pickerKeyword: '',
    pickerSearched: false,
    pickerResults: [] as Person[],
    showResidentEdit: false,
    editPurpose: 'resident' as 'owner' | 'legal_person' | 'resident',
    editIndex: -1,
    editResident: { ...EMPTY_RESIDENT } as Resident,
    editTitle: '添加人员',
    occupationTags: getSettings().occupationTags,
    showOccTagModal: false,
    newOccTag: '',
  },

  onLoad() {
    const draft = getDraft()
    if (!draft) {
      wx.showToast({ title: '数据已失效，请重新进入', icon: 'none' })
      return
    }

    if (draft.mode === 'existing' && draft.record) {
      const r = draft.record
      const cached = getSettings()
      const visitType = r.visit_type || 'household'
      this.setData({
        visitType,
        recordId: r._id,
        settings: {
          ...cached,
          submit_unit: r.submit_unit || cached.submit_unit,
          visitor: r.visitor || cached.visitor,
        },
        station: r.station,
        home_number: r.home_number,
        visit_time: r.visit_time || formatVisitTime(),
        visitAddress: r.visit_address || '',
        owner: r.owner,
        residents: r.residents || [],
        business: r.business || { ...EMPTY_BUSINESS },
        remark: r.remark || '',
        optionGroups: buildOptionGroups(selectionsFromRecord(r)),
      })
    } else {
      const visitType = draft.visitType || 'household'
      this.setData({
        visitType,
        visitAddress: draft.visitAddress || '',
        optionGroups: buildOptionGroups(defaultSelections(visitType)),
      })
    }
  },

  onVisitTypeChange(e: WechatMiniprogram.RadioGroupChange) {
    const visitType = e.detail.value as VisitType
    const groups = this.data.optionGroups.map(g => {
      if (g.key !== 'visit_types') return g
      return {
        ...g,
        options: g.options.map(o => {
          if (o.label === '普通住户') return { ...o, checked: visitType === 'household' }
          if (o.label === '企业商户') return { ...o, checked: visitType === 'merchant' }
          return o
        }),
      }
    })
    this.setData({ visitType, optionGroups: groups })
  },

  onSettingInput(e: WechatMiniprogram.Input) {
    const field = e.currentTarget.dataset.field as keyof Settings
    const settings = { ...this.data.settings, [field]: e.detail.value }
    this.setData({ settings })
    saveSettings(settings)
  },

  onRemarkInput(e: WechatMiniprogram.TextareaInput) {
    this.setData({ remark: e.detail.value })
  },

  onBusinessInput(e: WechatMiniprogram.Input) {
    const field = e.currentTarget.dataset.field as keyof BusinessInfo
    this.setData({ [`business.${field}`]: e.detail.value })
  },

  onAddressInput(e: WechatMiniprogram.Input) {
    this.setData({ visitAddress: e.detail.value })
  },

  onToggleOption(e: WechatMiniprogram.TouchEvent) {
    const gi = Number(e.currentTarget.dataset.gi)
    const oi = Number(e.currentTarget.dataset.oi)
    const groups = this.data.optionGroups.map((g, i) => ({
      ...g,
      options: i === gi
        ? g.options.map((o, j) => (j === oi ? { ...o, checked: !o.checked } : o))
        : g.options,
    }))
    this.setData({ optionGroups: groups })
  },

  noop() {},

  onPickOwner() {
    this.setData({
      showPersonPicker: true,
      pickerTarget: 'owner',
      pickerKeyword: '',
      pickerSearched: false,
      pickerResults: [],
    })
  },

  onPickLegalPerson() {
    this.setData({
      showPersonPicker: true,
      pickerTarget: 'legal_person',
      pickerKeyword: '',
      pickerSearched: false,
      pickerResults: [],
    })
  },

  onAddResident() {
    this.setData({
      showPersonPicker: true,
      pickerTarget: 'resident',
      pickerKeyword: '',
      pickerSearched: false,
      pickerResults: [],
    })
  },

  onClosePersonPicker() {
    this.setData({ showPersonPicker: false })
  },

  onPickerInput(e: WechatMiniprogram.Input) {
    this.setData({ pickerKeyword: e.detail.value })
  },

  async onPickerSearch() {
    const keyword = this.data.pickerKeyword.trim()
    if (!keyword) {
      wx.showToast({ title: '请输入姓名或身份证号', icon: 'none' })
      return
    }
    wx.showLoading({ title: '查询中' })
    try {
      const results = await queryPeople(keyword)
      this.setData({ pickerResults: results, pickerSearched: true })
    } catch (e) {
      wx.showToast({ title: (e as Error).message, icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  onPickPerson(e: WechatMiniprogram.TouchEvent) {
    const idx = Number(e.currentTarget.dataset.index)
    const p = this.data.pickerResults[idx]
    const tel = (p.tel && p.tel[0]) || ''
    if (this.data.pickerTarget === 'owner') {
      this.setData({
        owner: { source_id: p._id, name: p.name, pid: p.pid, tel },
        showPersonPicker: false,
      })
      if (this.data.visitType === 'household') {
        this.checkHouseholdMembers(p)
      } else {
        wx.showToast({ title: '已设置房主' })
      }
      return
    }
    if (this.data.pickerTarget === 'legal_person') {
      this.setData({
        'business.legal_person_name': p.name,
        'business.legal_person_pid': p.pid,
        'business.legal_person_tel': tel,
        showPersonPicker: false,
      })
      wx.showToast({ title: '已设置法人' })
      return
    }
    const residents = this.data.residents.slice()
    if (residents.some(r => r.source_id === p._id || (r.pid && r.pid === p.pid))) {
      wx.showToast({ title: '该人员已在列表中', icon: 'none' })
      return
    }
    residents.push({
      source_id: p._id,
      name: p.name,
      pid: p.pid,
      hukou: DEFAULT_HUKOU,
      tel,
      occupation: '',
    })
    this.setData({ residents, showPersonPicker: false })
    wx.showToast({ title: '已添加' })
  },

  async checkHouseholdMembers(owner: Person) {
    if (!owner.station || !owner.home_number) {
      wx.showToast({ title: '已设置房主' })
      return
    }
    wx.showLoading({ title: '查询同户' })
    let others: Person[] = []
    try {
      const persons = await getHousehold(owner.station, owner.home_number)
      const existing = this.data.residents
      others = persons.filter(p =>
        p._id !== owner._id &&
        !(owner.pid && p.pid === owner.pid) &&
        !existing.some(r => r.source_id === p._id || (r.pid && p.pid === r.pid))
      )
    } catch (e) {
      wx.hideLoading()
      wx.showToast({ title: (e as Error).message, icon: 'none' })
      return
    }
    wx.hideLoading()
    if (others.length === 0) {
      wx.showToast({ title: '已设置房主' })
      return
    }
    wx.showModal({
      title: '同户人员',
      content: `查询到还有 ${others.length} 名同户人员，是否把同户人员添加到居住人员？`,
      confirmText: '添加',
      cancelText: '不添加',
      success: res => {
        if (!res.confirm) return
        const residents = this.data.residents.slice()
        others.forEach(p => residents.push({
          source_id: p._id,
          name: p.name,
          pid: p.pid,
          hukou: DEFAULT_HUKOU,
          tel: (p.tel && p.tel[0]) || '',
          occupation: '',
        }))
        this.setData({ residents })
      },
    })
  },

  onManualAddResident() {
    const target = this.data.pickerTarget
    const editTitle = target === 'owner' ? '添加房主' : (target === 'legal_person' ? '添加法人' : '添加人员')
    this.setData({
      showPersonPicker: false,
      editPurpose: target,
      editIndex: -1,
      editResident: { ...EMPTY_RESIDENT },
      editTitle,
      showResidentEdit: true,
    })
  },

  onEditOwner() {
    const owner = this.data.owner
    this.setData({
      editPurpose: 'owner',
      editIndex: -1,
      editResident: {
        source_id: owner.source_id,
        name: owner.name,
        pid: owner.pid,
        hukou: DEFAULT_HUKOU,
        tel: owner.tel,
        occupation: '',
      },
      editTitle: '编辑房主',
      showResidentEdit: true,
    })
  },

  onEditResident(e: WechatMiniprogram.TouchEvent) {
    const idx = Number(e.currentTarget.dataset.index)
    const resident = this.data.residents[idx]
    this.setData({
      editPurpose: 'resident',
      editIndex: idx,
      editResident: { ...resident, hukou: resident.hukou || DEFAULT_HUKOU },
      editTitle: '编辑人员',
      showResidentEdit: true,
    })
  },

  onCloseResidentEdit() {
    this.setData({ showResidentEdit: false })
  },

  onEditInput(e: WechatMiniprogram.Input) {
    const field = e.currentTarget.dataset.field as keyof Resident
    this.setData({ [`editResident.${field}`]: e.detail.value })
  },

  onClearHukou() {
    this.setData({ 'editResident.hukou': '' })
  },

  onPickOccupation(e: WechatMiniprogram.TouchEvent) {
    const tag = String(e.currentTarget.dataset.tag || '')
    this.setData({ 'editResident.occupation': tag })
  },

  onAddOccTag() {
    this.setData({ showOccTagModal: true, newOccTag: '' })
  },

  onCloseOccTagModal() {
    this.setData({ showOccTagModal: false })
  },

  onNewOccTagInput(e: WechatMiniprogram.Input) {
    this.setData({ newOccTag: e.detail.value })
  },

  onConfirmOccTag() {
    const tag = this.data.newOccTag.trim()
    if (!tag) {
      wx.showToast({ title: '请输入职业贴纸内容', icon: 'none' })
      return
    }
    const occupationTags = getSettings().occupationTags.slice()
    if (occupationTags.includes(tag)) {
      wx.showToast({ title: '该贴纸已存在', icon: 'none' })
      return
    }
    occupationTags.push(tag)
    saveSettings({ ...getSettings(), occupationTags })
    this.setData({ occupationTags, showOccTagModal: false })
    wx.showToast({ title: '已添加贴纸' })
  },

  onDeleteOccTag(e: WechatMiniprogram.TouchEvent) {
    const tag = String(e.currentTarget.dataset.tag || '')
    const occupationTags = getSettings().occupationTags.filter(t => t !== tag)
    saveSettings({ ...getSettings(), occupationTags })
    this.setData({ occupationTags })
  },

  onConfirmResident() {
    const r = this.data.editResident
    if (!r.name.trim()) {
      wx.showToast({ title: '请填写姓名', icon: 'none' })
      return
    }
    if (this.data.editPurpose === 'owner') {
      this.setData({
        owner: { source_id: r.source_id, name: r.name, pid: r.pid, tel: r.tel },
        showResidentEdit: false,
      })
      return
    }
    if (this.data.editPurpose === 'legal_person') {
      this.setData({
        'business.legal_person_name': r.name,
        'business.legal_person_pid': r.pid,
        'business.legal_person_tel': r.tel,
        showResidentEdit: false,
      })
      return
    }
    const residents = this.data.residents.slice()
    if (this.data.editIndex < 0) {
      if (r.pid && residents.some(x => x.pid === r.pid)) {
        wx.showToast({ title: '该身份证号已在列表中', icon: 'none' })
        return
      }
      residents.push(r)
    } else {
      residents[this.data.editIndex] = r
    }
    this.setData({ residents, showResidentEdit: false })
  },

  onDeleteResident() {
    const residents = this.data.residents.slice()
    residents.splice(this.data.editIndex, 1)
    this.setData({ residents, showResidentEdit: false })
  },

  buildRecord(): VisitRecord | null {
    if (!this.data.settings.submit_unit.trim()) {
      wx.showToast({ title: '请填写填报单位', icon: 'none' })
      return null
    }
    if (!this.data.settings.visitor.trim()) {
      wx.showToast({ title: '请填写走访人', icon: 'none' })
      return null
    }
    if (!this.data.visitAddress.trim()) {
      wx.showToast({ title: '请填写走访地址', icon: 'none' })
      return null
    }
    if (!this.data.owner.name.trim()) {
      wx.showToast({ title: '请填写被走访对象姓名', icon: 'none' })
      return null
    }
    const isMerchant = this.data.visitType === 'merchant'
    const sel = extractSelections(this.data.optionGroups)
    const base = this.data.station && this.data.home_number
      ? `${this.data.station}_${this.data.home_number}`
      : `manual_${Date.now()}`
    const id = this.data.recordId || (isMerchant ? `merchant_${base}` : base)
    return {
      _id: id,
      visit_type: this.data.visitType,
      station: this.data.station,
      home_number: this.data.home_number,
      visit_time: formatVisitTime(),
      updated_at: Date.now(),
      visit_address: this.data.visitAddress.trim(),
      submit_unit: this.data.settings.submit_unit.trim(),
      visitor: this.data.settings.visitor.trim(),
      owner: this.data.owner,
      residents: this.data.residents,
      house_usage: isMerchant ? '商用（门面房）' : '自住',
      business: isMerchant ? this.data.business : undefined,
      remark: this.data.remark,
      ...sel,
    }
  },

  async saveRecord(record: VisitRecord): Promise<boolean> {
    wx.showLoading({ title: '保存中' })
    try {
      await saveVisit(record)
      return true
    } catch (e) {
      wx.showToast({ title: (e as Error).message, icon: 'none' })
      return false
    } finally {
      wx.hideLoading()
    }
  },

  async onSave() {
    const record = this.buildRecord()
    if (!record) return
    if (await this.saveRecord(record)) {
      resetHome()
      wx.navigateBack()
    }
  },

  async onGenerate() {
    const record = this.buildRecord()
    if (!record) return
    if (!(await this.saveRecord(record))) return
    setDraft({ mode: 'existing', record, previewRecord: record })
    wx.navigateTo({ url: '/pages/preview/preview' })
  },
})

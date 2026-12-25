import { setDraft } from '../../utils/draft'
import { getSettings, saveSettings } from '../../utils/settings'

Page({
  data: {
    submitUnit: getSettings().submit_unit,
    visitor: getSettings().visitor,
    visitAddress: getSettings().visitAddress,
    addressTags: getSettings().addressTags,
    showTagModal: false,
    newTag: '',
  },

  onSubmitUnitInput(e: WechatMiniprogram.Input) {
    const submitUnit = e.detail.value
    this.setData({ submitUnit })
    saveSettings({ ...getSettings(), submit_unit: submitUnit })
  },

  onVisitorInput(e: WechatMiniprogram.Input) {
    const visitor = e.detail.value
    this.setData({ visitor })
    saveSettings({ ...getSettings(), visitor })
  },

  onAddressInput(e: WechatMiniprogram.Input) {
    const visitAddress = e.detail.value
    this.setData({ visitAddress })
    saveSettings({ ...getSettings(), visitAddress })
  },

  onClearAddress() {
    this.setData({ visitAddress: '' })
    saveSettings({ ...getSettings(), visitAddress: '' })
  },

  onPickTag(e: WechatMiniprogram.TouchEvent) {
    const tag = String(e.currentTarget.dataset.tag || '')
    const visitAddress = this.data.visitAddress + tag
    this.setData({ visitAddress })
    saveSettings({ ...getSettings(), visitAddress })
  },

  onAddTag() {
    this.setData({ showTagModal: true, newTag: '' })
  },

  onCloseTagModal() {
    this.setData({ showTagModal: false })
  },

  noop() {},

  onNewTagInput(e: WechatMiniprogram.Input) {
    this.setData({ newTag: e.detail.value })
  },

  onConfirmTag() {
    const tag = this.data.newTag.trim()
    if (!tag) {
      wx.showToast({ title: '请输入贴纸内容', icon: 'none' })
      return
    }
    const addressTags = getSettings().addressTags.slice()
    if (addressTags.includes(tag)) {
      wx.showToast({ title: '该贴纸已存在', icon: 'none' })
      return
    }
    addressTags.push(tag)
    saveSettings({ ...getSettings(), addressTags })
    this.setData({ addressTags, showTagModal: false })
    wx.showToast({ title: '已添加贴纸' })
  },

  onDeleteTag(e: WechatMiniprogram.TouchEvent) {
    const tag = String(e.currentTarget.dataset.tag || '')
    const addressTags = getSettings().addressTags.filter(t => t !== tag)
    saveSettings({ ...getSettings(), addressTags })
    this.setData({ addressTags })
  },

  onStartVisit() {
    const { submitUnit, visitor, visitAddress } = this.data
    if (!submitUnit.trim()) {
      wx.showToast({ title: '请先填写走访单位', icon: 'none' })
      return
    }
    if (!visitor.trim()) {
      wx.showToast({ title: '请先填写走访人', icon: 'none' })
      return
    }
    if (!visitAddress.trim()) {
      wx.showToast({ title: '请先填写走访地址', icon: 'none' })
      return
    }
    setDraft({ mode: 'new', visitAddress: visitAddress.trim() })
    wx.navigateTo({ url: '/pages/visit/visit' })
  },

  onOpenRecords() {
    wx.navigateTo({ url: '/pages/records/records' })
  },
})

import { deleteVisit, listVisits } from '../../utils/api'
import { setDraft } from '../../utils/draft'
import { VisitRecord } from '../../utils/types'

Page({
  data: {
    records: [] as VisitRecord[],
  },

  onShow() {
    this.load()
  },

  async load() {
    wx.showLoading({ title: '加载中' })
    try {
      const records = await listVisits()
      this.setData({ records })
    } catch (e) {
      wx.showToast({ title: (e as Error).message, icon: 'none' })
    } finally {
      wx.hideLoading()
    }
  },

  onOpenRecord(e: WechatMiniprogram.TouchEvent) {
    const idx = Number(e.currentTarget.dataset.index)
    const record = this.data.records[idx]
    setDraft({ mode: 'existing', record })
    wx.navigateTo({ url: '/pages/visit/visit' })
  },

  onDelete(e: WechatMiniprogram.TouchEvent) {
    const idx = Number(e.currentTarget.dataset.index)
    const record = this.data.records[idx]
    wx.showModal({
      title: '删除走访记录',
      content: `确定删除 ${record.owner.name} 在 ${record.visit_address} 的走访记录？`,
      confirmText: '删除',
      confirmColor: '#ff4d4f',
      success: async res => {
        if (!res.confirm) return
        wx.showLoading({ title: '删除中' })
        try {
          await deleteVisit(record._id)
          await this.load()
          wx.showToast({ title: '已删除' })
        } catch (err) {
          wx.showToast({ title: (err as Error).message, icon: 'none' })
        } finally {
          wx.hideLoading()
        }
      },
    })
  },
})

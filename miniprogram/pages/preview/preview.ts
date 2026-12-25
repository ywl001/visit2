import { getDraft } from '../../utils/draft'
import { resetHome } from '../../utils/nav'
import { renderForm } from '../../utils/renderForm'
import { getSettings } from '../../utils/settings'

Page({
  data: {
    imgPath: '',
  },

  onLoad() {
    const draft = getDraft()
    const record = draft && draft.previewRecord
    if (!record) {
      wx.showToast({ title: '数据已失效', icon: 'none' })
      return
    }
    this.createSelectorQuery()
      .select('#a4')
      .fields({ node: true })
      .exec(res => {
        const canvas = res[0] && res[0].node
        if (!canvas) return
        renderForm(canvas, record, getSettings())
          .then(imgPath => this.setData({ imgPath }))
          .catch(e => wx.showToast({ title: e.message, icon: 'none' }))
      })
  },

  onPreviewImage() {
    if (this.data.imgPath) {
      wx.previewImage({ urls: [this.data.imgPath], current: this.data.imgPath })
    }
  },

  onBack() {
    wx.navigateBack()
  },

  onDone() {
    resetHome()
    wx.navigateBack({ delta: 2 })
  },

  onSave() {
    const path = this.data.imgPath
    if (!path) return
    wx.saveImageToPhotosAlbum({
      filePath: path,
      success: () => wx.showToast({ title: '已保存到相册' }),
      fail: err => {
        if (err.errMsg.includes('auth')) {
          wx.showModal({
            title: '需要相册权限',
            content: '请在设置中允许保存到相册',
            success: res => {
              if (res.confirm) wx.openSetting()
            },
          })
        } else {
          wx.showToast({ title: '保存失败', icon: 'none' })
        }
      },
    })
  },
})

import { selectionsFromRecord } from './options'
import { Settings, VisitRecord } from './types'

const W = 1240
const M = 64
const CW = W - M * 2
const L = 150
const CX = M + L
const RW = CW - L

const H_TITLE = 80
const H_BASE = 56
const H_ADDR = 56
const H_HOUSE = 52
const H_BIZ = 52
const H_RES_HEAD = 46
const H_RES_ROW = 72
const RES_MIN = 6
const H_OPT = 56
const H_FOLLOW = 280
const H_REMARK = 180

const FONT = 'sans-serif'

interface Ctx {
  fillStyle: string
  strokeStyle: string
  lineWidth: number
  font: string
  textAlign: string
  textBaseline: string
  fillRect(x: number, y: number, w: number, h: number): void
  strokeRect(x: number, y: number, w: number, h: number): void
  fillText(text: string, x: number, y: number, maxWidth?: number): void
  measureText(text: string): { width: number }
  beginPath(): void
  moveTo(x: number, y: number): void
  lineTo(x: number, y: number): void
  stroke(): void
}

function text(ctx: Ctx, value: string, x: number, y: number, size: number, bold = false, align = 'left', maxWidth?: number, color = '#000') {
  ctx.fillStyle = color
  ctx.font = `${bold ? 'bold ' : ''}${size}px ${FONT}`
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.fillText(value || '', x, y, maxWidth)
}

function line(ctx: Ctx, x1: number, y1: number, x2: number, y2: number) {
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number) {
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 1.5
  ctx.strokeRect(x, y, w, h)
}

function hline(ctx: Ctx, y: number) {
  line(ctx, M, y, M + CW, y)
}

function divider(ctx: Ctx, y: number) {
  line(ctx, CX, y, M + CW, y)
}

function label(ctx: Ctx, value: string, y: number, h: number, mode: 'single' | 'vertical' | 'rows' = 'single') {
  const cx = M + L / 2
  const cy = y + h / 2
  if (mode === 'vertical') {
    const chars = value.split('')
    const size = 26
    const step = 34
    const start = cy - ((chars.length - 1) * step) / 2
    chars.forEach((ch, i) => text(ctx, ch, cx, start + i * step, size, true, 'center'))
  } else if (mode === 'rows') {
    const rows = value.split('\n')
    const size = 24
    const step = 34
    const start = cy - ((rows.length - 1) * step) / 2
    rows.forEach((r, i) => text(ctx, r, cx, start + i * step, size, true, 'center'))
  } else {
    text(ctx, value, cx, cy, 24, true, 'center')
  }
}

function wrapText(ctx: Ctx, value: string, x: number, y: number, maxWidth: number, size: number, lineHeight: number, maxLines: number): void {
  ctx.font = `${size}px ${FONT}`
  const lines: string[] = []
  const paragraphs = (value || '').split('\n')
  for (const para of paragraphs) {
    let current = ''
    for (const ch of para) {
      if (ctx.measureText(current + ch).width > maxWidth && current) {
        lines.push(current)
        current = ch
      } else {
        current += ch
      }
    }
    lines.push(current)
  }
  const shown = lines.slice(0, maxLines)
  shown.forEach((l, i) => text(ctx, l, x, y + i * lineHeight, size))
}

function checkboxLine(ctx: Ctx, options: string[], checked: string[], y: number, prefix = '', size = 21): void {
  const parts = options.map(opt => `${checked.includes(opt) ? '☑' : '□'}${opt}`)
  text(ctx, prefix + parts.join('  '), CX + 16, y, size, false, 'left', RW - 32)
}

function calcHeight(record: VisitRecord): number {
  const resRows = Math.max(RES_MIN, record.residents.length)
  return M + H_TITLE + H_BASE + H_ADDR + H_HOUSE * 2 + H_BIZ * 2 +
    (H_RES_HEAD + resRows * H_RES_ROW) + H_OPT * 4 + H_FOLLOW + H_REMARK + M
}

function drawForm(ctx: Ctx, record: VisitRecord, settings: Settings, H: number): void {
  const resRows = Math.max(RES_MIN, record.residents.length)
  let y = M

  const yTitle = y; y += H_TITLE
  const yBase = y; y += H_BASE
  const yAddr = y; y += H_ADDR
  const yHouse = y; y += H_HOUSE * 2
  const yBiz = y; y += H_BIZ * 2
  const yRes = y; y += H_RES_HEAD + resRows * H_RES_ROW
  const yType = y; y += H_OPT
  const yIssue = y; y += H_OPT
  const yHandle = y; y += H_OPT
  const yRisk = y; y += H_OPT
  const yFollow = y; y += H_FOLLOW
  const yRemark = y; y += H_REMARK
  const bottom = y

  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, W, H)
  box(ctx, M, M, CW, bottom - M)

  text(ctx, '入户走访信息采集登记表（一户一表）', W / 2, yTitle + H_TITLE / 2, 38, true, 'center')

  hline(ctx, yBase)
  const d = (record.visit_time || '').slice(0, 10).split('-')
  const dateText = d.length === 3 ? `${d[0]} 年 ${d[1]} 月 ${d[2]} 日` : record.visit_time
  text(ctx, `填报单位：${record.submit_unit || settings.submit_unit}`, M + 16, yBase + H_BASE / 2, 21, false, 'left', 290)
  text(ctx, `走访时间：${dateText}`, M + 320, yBase + H_BASE / 2, 21, false, 'left', 340)
  text(ctx, `走访人：${record.visitor || settings.visitor}`, M + 680, yBase + H_BASE / 2, 21, false, 'left', 170)
  text(ctx, `被走访对象：${record.owner.name}`, M + 860, yBase + H_BASE / 2, 21, false, 'left', 300)

  hline(ctx, yAddr)
  line(ctx, CX, yAddr, CX, bottom)
  text(ctx, '走访地址', M + L / 2, yAddr + H_ADDR / 2, 24, true, 'center')
  text(ctx, record.visit_address || '', CX + 16, yAddr + H_ADDR / 2, 23, false, 'left', RW - 32)

  hline(ctx, yHouse)
  divider(ctx, yHouse + H_HOUSE)
  label(ctx, '房屋\n信息', yHouse, H_HOUSE * 2, 'rows')
  const usage = record.house_usage || (record.visit_type === 'merchant' ? '商用（门面房）' : '自住')
  const mark = (label: string) => `${usage === label ? '☑' : '□'}${label}`
  const usageLine = `使用途径：${mark('商用（门面房）')}  ${mark('公房')}  ${mark('自住')}（□出租  □网约房  向公安机关备案  □是  □否）`
  text(ctx, usageLine, CX + 16, yHouse + H_HOUSE / 2, 21, false, 'left', RW - 32)
  divider(ctx, yHouse + H_HOUSE * 2)
  text(ctx, `房主姓名：${record.owner.name}`, CX + 16, yHouse + H_HOUSE * 1.5, 22, false, 'left', 310)
  text(ctx, `身份证号：${record.owner.pid}`, CX + 340, yHouse + H_HOUSE * 1.5, 22, false, 'left', 360)
  text(ctx, `电话：${record.owner.tel}`, CX + 720, yHouse + H_HOUSE * 1.5, 22, false, 'left', RW - 736)

  hline(ctx, yBiz)
  divider(ctx, yBiz + H_BIZ)
  label(ctx, '经营\n信息', yBiz, H_BIZ * 2, 'rows')
  const biz = record.business
  text(ctx, `营业执照名称：${biz ? biz.license_name : ''}`, CX + 16, yBiz + H_BIZ / 2, 21, false, 'left', 480)
  text(ctx, `营业执照编号：${biz ? biz.license_no : ''}`, CX + 520, yBiz + H_BIZ / 2, 21, false, 'left', RW - 536)
  divider(ctx, yBiz + H_BIZ * 2)
  text(ctx, `法人姓名：${biz ? biz.legal_person_name : ''}`, CX + 16, yBiz + H_BIZ * 1.5, 21, false, 'left', 230)
  text(ctx, `法人身份证号：${biz ? biz.legal_person_pid : ''}`, CX + 260, yBiz + H_BIZ * 1.5, 21, false, 'left', 430)
  text(ctx, `电话：${biz ? biz.legal_person_tel : ''}`, CX + 710, yBiz + H_BIZ * 1.5, 21, false, 'left', RW - 726)

  hline(ctx, yRes)
  line(ctx, CX, yRes, CX, yType)
  label(ctx, '居住人员从业信息', yRes, H_RES_HEAD + resRows * H_RES_ROW, 'vertical')
  const cols = [150, 280, 190, 180, RW - 800]
  const heads = ['姓名', '身份证号', '户籍所在地', '联系电话', '职业']
  let hx = CX
  heads.forEach((head, i) => {
    text(ctx, head, hx + cols[i] / 2, yRes + H_RES_HEAD / 2, 22, true, 'center')
    hx += cols[i]
    if (i < heads.length - 1) line(ctx, hx, yRes, hx, yRes + H_RES_HEAD + resRows * H_RES_ROW)
  })
  divider(ctx, yRes + H_RES_HEAD)
  for (let i = 0; i < resRows; i++) {
    const r = record.residents[i]
    const vals = r ? [r.name, r.pid, r.hukou, r.tel, r.occupation] : ['', '', '', '', '']
    let cx = CX
    vals.forEach((v, ci) => {
      text(ctx, v, cx + 10, yRes + H_RES_HEAD + i * H_RES_ROW + H_RES_ROW / 2, 21, false, 'left', cols[ci] - 20)
      cx += cols[ci]
    })
    if (i < resRows - 1) divider(ctx, yRes + H_RES_HEAD + (i + 1) * H_RES_ROW)
  }

  const sel = selectionsFromRecord(record)

  hline(ctx, yType)
  label(ctx, '走访类型', yType, H_OPT)
  checkboxLine(ctx, ['涉警情', '涉信访', '独居', '返乡人员', '普通住户', '企业商户', '其他'], sel.visit_types, yType + H_OPT / 2)

  hline(ctx, yIssue)
  label(ctx, '排查问题', yIssue, H_OPT)
  checkboxLine(ctx, ['无异常', '矛盾纠纷', '安全隐患', '违法线索', '酗酒滋事风险', '其他'], sel.issues, yIssue + H_OPT / 2, '', 20)

  hline(ctx, yHandle)
  label(ctx, '处置情况', yHandle, H_OPT)
  checkboxLine(ctx, ['当场化解', '现场整改', '登记管控', '跟踪跟进', '移交处置', '无需处置'], sel.handling, yHandle + H_OPT / 2, '', 20)

  hline(ctx, yRisk)
  label(ctx, '管控意见', yRisk, H_OPT)
  checkboxLine(ctx, ['无风险', '一般风险', '重点风险'], sel.risk, yRisk + H_OPT / 2)
  text(ctx, '跟进时限：', CX + 620, yRisk + H_OPT / 2, 21)

  hline(ctx, yFollow)
  label(ctx, '跟进事项\n及办理时限', yFollow, H_FOLLOW, 'rows')

  hline(ctx, yRemark)
  label(ctx, '备注/隐患', yRemark, H_REMARK)
  wrapText(ctx, record.remark || '', CX + 16, yRemark + 34, RW - 32, 21, 34, Math.floor((H_REMARK - 40) / 34))
}

export function renderForm(canvas: any, record: VisitRecord, settings: Settings): Promise<string> {
  const H = calcHeight(record)
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d') as Ctx
  drawForm(ctx, record, settings, H)

  return new Promise((resolve, reject) => {
    wx.canvasToTempFilePath({
      canvas,
      fileType: 'png',
      success: res => resolve(res.tempFilePath),
      fail: err => reject(new Error(err.errMsg || '生成图片失败')),
    })
  })
}

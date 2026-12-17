import { formatRupiah } from "@/data/ticzy-data"

export interface ShareCategoryItem {
  label: string
  amount: number
  percent: number
}

export type ShareCardTheme = "accent" | "light" | "dark"

export interface ShareReceiptPayload {
  bookLabel: string
  periodLabel: string
  totalIncome: number
  totalExpense: number
  netBalance: number
  transactionCount: number
  topCategories: ShareCategoryItem[]
  showCategories: boolean
  theme: ShareCardTheme
  accentHex: string
  accentFg: string
  generatedAtLabel: string
}

const FONT_STACK =
  '"Space Grotesk Variable", "Space Grotesk", system-ui, -apple-system, sans-serif'

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function drawDashedLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y: number,
  x2: number,
  color: string
) {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 2.5
  ctx.setLineDash([10, 10])
  ctx.beginPath()
  ctx.moveTo(x1, y)
  ctx.lineTo(x2, y)
  ctx.stroke()
  ctx.restore()
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 1 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1)
  }
  return `${out}…`
}

export function renderShareReceiptCanvas(
  payload: ShareReceiptPayload
): HTMLCanvasElement {
  const width = 1080
  const outerPad = 56
  const cardX = outerPad
  const cardW = width - outerPad * 2
  const innerPad = 52

  const categories = payload.showCategories
    ? payload.topCategories.slice(0, 5)
    : []
  const hasCategories = categories.length > 0

  // Compute dynamic height so card fits snugly
  const headerH = 220
  const heroH = 240
  const dividerH = 56
  const summaryH = 196
  const categorySectionH = hasCategories ? 104 + categories.length * 86 : 0
  const footerH = 136
  const cardH =
    headerH + heroH + dividerH + summaryH + categorySectionH + footerH
  const height = outerPad * 2 + cardH

  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext("2d")
  if (!ctx) return canvas

  const isDark = payload.theme === "dark"
  const isAccent = payload.theme === "accent"

  // Palette
  const bgTop = isDark
    ? "#14110E"
    : isAccent
      ? payload.accentHex
      : "#EFECE4"
  const bgBottom = isDark
    ? "#221C16"
    : isAccent
      ? "#0F172A"
      : "#E3DFD3"
  const cardBg = isDark ? "#231E18" : "#FFFFFF"
  const textPrimary = isDark ? "#F5F2EB" : "#161412"
  const textMuted = isDark ? "#A99F92" : "#6E675E"
  const borderCol = isDark ? "rgba(255,255,255,0.10)" : "rgba(22,20,18,0.10)"
  const subtleBoxBg = isDark ? "#2B241D" : "#F7F5F0"
  const headerBg = isDark
    ? "#2B241D"
    : isAccent
      ? payload.accentHex
      : "#005361"
  const headerFg = isDark
    ? "#F5F2EB"
    : isAccent
      ? payload.accentFg
      : "#FFFFFF"

  // Outer backdrop gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height)
  bgGrad.addColorStop(0, bgTop)
  bgGrad.addColorStop(1, bgBottom)
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, width, height)

  // Subtle decorative circles in backdrop
  ctx.save()
  ctx.fillStyle = isDark
    ? "rgba(255,255,255,0.03)"
    : "rgba(255,255,255,0.16)"
  ctx.beginPath()
  ctx.arc(width - 90, 120, 220, 0, Math.PI * 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(100, height - 100, 260, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Card shadow & body
  ctx.save()
  ctx.shadowColor = "rgba(0, 0, 0, 0.22)"
  ctx.shadowBlur = 42
  ctx.shadowOffsetY = 18
  drawRoundedRect(ctx, cardX, outerPad, cardW, cardH, 44)
  ctx.fillStyle = cardBg
  ctx.fill()
  ctx.restore()

  // Clip card for clean top header band
  ctx.save()
  drawRoundedRect(ctx, cardX, outerPad, cardW, cardH, 44)
  ctx.clip()

  // Header band
  ctx.fillStyle = headerBg
  ctx.fillRect(cardX, outerPad, cardW, headerH)

  // Brand badge + Title
  ctx.fillStyle = headerFg
  ctx.font = `800 38px ${FONT_STACK}`
  ctx.textBaseline = "top"
  ctx.fillText("TICZY", cardX + innerPad, outerPad + 46)

  ctx.globalAlpha = 0.82
  ctx.font = `600 20px ${FONT_STACK}`
  ctx.fillText("RINGKASAN KEUANGAN", cardX + innerPad, outerPad + 98)
  ctx.globalAlpha = 1

  // Book pill on right
  ctx.font = `600 22px ${FONT_STACK}`
  const bookText = truncateText(ctx, payload.bookLabel, 320)
  const bookPillW = ctx.measureText(bookText).width + 44
  const bookPillX = cardX + cardW - innerPad - bookPillW
  const bookPillY = outerPad + 46
  ctx.fillStyle = isDark ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.20)"
  drawRoundedRect(ctx, bookPillX, bookPillY, bookPillW, 48, 24)
  ctx.fill()
  ctx.fillStyle = headerFg
  ctx.fillText(bookText, bookPillX + 22, bookPillY + 12)

  // Period label at bottom of header
  ctx.globalAlpha = 0.92
  ctx.font = `600 24px ${FONT_STACK}`
  const periodText = truncateText(
    ctx,
    `Periode: ${payload.periodLabel}`,
    cardW - innerPad * 2
  )
  ctx.fillText(periodText, cardX + innerPad, outerPad + 154)
  ctx.globalAlpha = 1

  ctx.restore()

  // Hero Net Balance
  let cursorY = outerPad + headerH + 44
  ctx.textBaseline = "top"
  ctx.fillStyle = textMuted
  ctx.font = `700 21px ${FONT_STACK}`
  ctx.fillText("SELISIH BERSIH (NET CASHFLOW)", cardX + innerPad, cursorY)

  cursorY += 38
  const isPositive = payload.netBalance >= 0
  const sign = payload.netBalance > 0 ? "+" : payload.netBalance < 0 ? "-" : ""
  const netLabel = `${sign}${formatRupiah(Math.abs(payload.netBalance))}`
  ctx.fillStyle = isPositive
    ? isDark
      ? "#34D399"
      : "#059669"
    : isDark
      ? "#FB7185"
      : "#E11D48"
  ctx.font = `800 58px ${FONT_STACK}`
  ctx.fillText(
    truncateText(ctx, netLabel, cardW - innerPad * 2),
    cardX + innerPad,
    cursorY
  )

  cursorY += 80
  // Transaction count pill
  const countText = `${payload.transactionCount} Transaksi Tercatat`
  ctx.font = `600 22px ${FONT_STACK}`
  const countW = ctx.measureText(countText).width + 36
  ctx.fillStyle = subtleBoxBg
  drawRoundedRect(ctx, cardX + innerPad, cursorY, countW, 44, 22)
  ctx.fill()
  ctx.fillStyle = textMuted
  ctx.fillText(countText, cardX + innerPad + 18, cursorY + 10)

  // Receipt-style dashed divider with side notches
  const dividerY = outerPad + headerH + heroH + dividerH / 2
  drawDashedLine(
    ctx,
    cardX + 36,
    dividerY,
    cardX + cardW - 36,
    borderCol
  )

  // Left & right notches
  ctx.fillStyle = bgTop
  ctx.beginPath()
  ctx.arc(cardX, dividerY, 20, -Math.PI / 2, Math.PI / 2)
  ctx.fill()
  ctx.beginPath()
  ctx.arc(cardX + cardW, dividerY, 20, Math.PI / 2, (Math.PI * 3) / 2)
  ctx.fill()

  // 2-column Income & Expense Summary Boxes
  const boxTop = outerPad + headerH + heroH + dividerH + 12
  const gap = 24
  const boxW = (cardW - innerPad * 2 - gap) / 2
  const boxH = 152

  // Income box
  const incX = cardX + innerPad
  ctx.fillStyle = isDark ? "rgba(16, 185, 129, 0.12)" : "#ECFDF5"
  drawRoundedRect(ctx, incX, boxTop, boxW, boxH, 28)
  ctx.fill()

  ctx.fillStyle = isDark ? "#34D399" : "#059669"
  ctx.font = `700 21px ${FONT_STACK}`
  ctx.fillText("PEMASUKAN", incX + 28, boxTop + 32)
  ctx.font = `800 34px ${FONT_STACK}`
  ctx.fillStyle = textPrimary
  ctx.fillText(
    truncateText(ctx, formatRupiah(payload.totalIncome), boxW - 56),
    incX + 28,
    boxTop + 76
  )

  // Expense box
  const expX = incX + boxW + gap
  ctx.fillStyle = isDark ? "rgba(244, 63, 94, 0.12)" : "#FFF1F2"
  drawRoundedRect(ctx, expX, boxTop, boxW, boxH, 28)
  ctx.fill()

  ctx.fillStyle = isDark ? "#FB7185" : "#E11D48"
  ctx.font = `700 21px ${FONT_STACK}`
  ctx.fillText("PENGELUARAN", expX + 28, boxTop + 32)
  ctx.font = `800 34px ${FONT_STACK}`
  ctx.fillStyle = textPrimary
  ctx.fillText(
    truncateText(ctx, formatRupiah(payload.totalExpense), boxW - 56),
    expX + 28,
    boxTop + 76
  )

  // Top Categories Breakdown
  let catY = boxTop + boxH + 42
  if (hasCategories) {
    ctx.fillStyle = textMuted
    ctx.font = `700 21px ${FONT_STACK}`
    ctx.fillText("PENGELUARAN TERBESAR", cardX + innerPad, catY)
    catY += 46

    const barTrackW = cardW - innerPad * 2
    const barFillColor = isAccent ? payload.accentHex : "#005361"

    for (const item of categories) {
      ctx.fillStyle = textPrimary
      ctx.font = `600 24px ${FONT_STACK}`
      const leftLabel = truncateText(ctx, item.label, barTrackW * 0.56)
      ctx.fillText(leftLabel, cardX + innerPad, catY)

      const rightLabel = `${formatRupiah(item.amount)} (${Math.round(item.percent)}%)`
      ctx.font = `700 23px ${FONT_STACK}`
      const rightW = ctx.measureText(rightLabel).width
      ctx.fillText(rightLabel, cardX + cardW - innerPad - rightW, catY)

      // Progress track
      const trackY = catY + 38
      ctx.fillStyle = subtleBoxBg
      drawRoundedRect(ctx, cardX + innerPad, trackY, barTrackW, 14, 7)
      ctx.fill()

      const fillW = Math.max(14, (barTrackW * Math.min(100, item.percent)) / 100)
      ctx.fillStyle = barFillColor
      drawRoundedRect(ctx, cardX + innerPad, trackY, fillW, 14, 7)
      ctx.fill()

      catY += 86
    }
  }

  // Footer
  const footerLineY = outerPad + cardH - footerH + 14
  drawDashedLine(
    ctx,
    cardX + innerPad,
    footerLineY,
    cardX + cardW - innerPad,
    borderCol
  )

  const footerTextY = footerLineY + 34
  ctx.fillStyle = textMuted
  ctx.font = `600 21px ${FONT_STACK}`
  ctx.fillText("Dibuat dengan Ticzy", cardX + innerPad, footerTextY)

  ctx.font = `500 20px ${FONT_STACK}`
  const timeW = ctx.measureText(payload.generatedAtLabel).width
  ctx.fillText(
    payload.generatedAtLabel,
    cardX + cardW - innerPad - timeW,
    footerTextY
  )

  return canvas
}

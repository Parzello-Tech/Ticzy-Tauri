export interface AccentColor {
  id: string
  hex: string
  fg: string
  isLight: boolean
  label: string
}

export const ACCENT_COLORS: AccentColor[] = [
  { id: "teal", hex: "#005361", fg: "#FFFFFF", isLight: false, label: "Teal (Default)" },
  { id: "lime", hex: "#A3E635", fg: "#1A1612", isLight: true, label: "Lime" },
  { id: "yellow", hex: "#FACC15", fg: "#1A1612", isLight: true, label: "Kuning" },
  { id: "blue", hex: "#2563EB", fg: "#FFFFFF", isLight: false, label: "Biru" },
  { id: "pink", hex: "#EC4899", fg: "#FFFFFF", isLight: false, label: "Pink" },
  { id: "orange", hex: "#EA580C", fg: "#FFFFFF", isLight: false, label: "Oranye" },
  { id: "red", hex: "#EF4444", fg: "#FFFFFF", isLight: false, label: "Merah" },
  { id: "purple", hex: "#A855F7", fg: "#FFFFFF", isLight: false, label: "Ungu" },
  { id: "emerald", hex: "#10B981", fg: "#052E16", isLight: true, label: "Emerald" },
  { id: "amber", hex: "#F59E0B", fg: "#1A1612", isLight: true, label: "Amber" },
]

export const DEFAULT_ACCENT_COLOR = ACCENT_COLORS[0]

const ACCENT_STORAGE_KEY = "ticzy_accent_color"

const ACCENT_CSS_PROPS = [
  "--primary",
  "--primary-foreground",
  "--sidebar-primary",
  "--sidebar-primary-foreground",
  "--ring",
] as const

export function getSavedAccentColor(): AccentColor {
  try {
    const saved = localStorage.getItem(ACCENT_STORAGE_KEY)
    if (!saved) return DEFAULT_ACCENT_COLOR
    const normalized = saved.trim().toLowerCase()
    return (
      ACCENT_COLORS.find(
        (c) => c.id === normalized || c.hex.toLowerCase() === normalized
      ) ?? DEFAULT_ACCENT_COLOR
    )
  } catch {
    return DEFAULT_ACCENT_COLOR
  }
}

export function applyAccentColor(color: AccentColor): void {
  const root = document.documentElement
  if (color.id === DEFAULT_ACCENT_COLOR.id) {
    for (const prop of ACCENT_CSS_PROPS) {
      root.style.removeProperty(prop)
    }
    return
  }

  root.style.setProperty("--primary", color.hex)
  root.style.setProperty("--primary-foreground", color.fg)
  root.style.setProperty("--sidebar-primary", color.hex)
  root.style.setProperty("--sidebar-primary-foreground", color.fg)
  root.style.setProperty("--ring", color.hex)
}

export function saveAccentColor(color: AccentColor): void {
  try {
    localStorage.setItem(ACCENT_STORAGE_KEY, color.id)
  } catch {
    // Ignore storage errors (e.g. private browsing / quota exceeded)
  }
}

export function initAccentColor(): AccentColor {
  const color = getSavedAccentColor()
  applyAccentColor(color)
  return color
}

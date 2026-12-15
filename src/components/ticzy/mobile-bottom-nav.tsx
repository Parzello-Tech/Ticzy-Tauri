import {
  IconHome,
  IconLayoutGrid,
  IconReportAnalytics,
  IconUser,
} from "@tabler/icons-react"
import type { TiczyTab } from "@/components/nav-main"

interface MobileBottomNavProps {
  activeTab: TiczyTab
  onSelectTab: (tab: TiczyTab) => void
}

const NAV_ITEMS: { id: TiczyTab; label: string; icon: React.ReactNode }[] = [
  { id: "beranda", label: "Beranda", icon: <IconHome className="size-5" /> },
  {
    id: "kategori",
    label: "Kategori",
    icon: <IconLayoutGrid className="size-5" />,
  },
  {
    id: "insight",
    label: "Recap",
    icon: <IconReportAnalytics className="size-5" />,
  },
  { id: "profil", label: "Profil", icon: <IconUser className="size-5" /> },
]

export function MobileBottomNav({
  activeTab,
  onSelectTab,
}: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-3 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-md items-center justify-between rounded-full border border-foreground/15 bg-card/95 p-1.5 shadow-lg backdrop-blur-md md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const active = activeTab === item.id
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectTab(item.id)}
            className={`flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold transition-all ${
              active
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {item.icon}
            {active && <span>{item.label}</span>}
          </button>
        )
      })}
    </nav>
  )
}

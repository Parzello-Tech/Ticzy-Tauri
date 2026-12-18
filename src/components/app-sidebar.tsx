import * as React from "react"
import {
  IconArrowsTransferUpDown,
  IconChevronRight,
  IconCloud,
  IconHome,
  IconLayoutGrid,
  IconLogout,
  IconReportAnalytics,
  IconSelector,
  IconSettings,
  IconShare,
  IconSun,
  IconTrash,
  IconUser,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"

import type { TiczyTab } from "@/components/nav-main"
import type { AuthUser } from "@/components/ticzy/auth-view"
import { BookIcon } from "@/components/ticzy/book-icon"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  useSidebar,
} from "@/components/ui/sidebar"
import {
  ACCOUNTS,
  DEFAULT_BOOK_ID,
  type AccountBook,
  type AccountId,
} from "@/data/ticzy-data"

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activeTab?: TiczyTab
  onSelectTab?: (tab: TiczyTab) => void
  onOpenSettings?: () => void
  onOpenManageBooks?: () => void
  onOpenImportExport?: () => void
  onOpenSupabaseSync?: () => void
  onOpenTrash?: () => void
  onOpenShare?: () => void
  onAddTransaction?: () => void
  books?: AccountBook[]
  selectedAccount?: AccountId
  onSelectAccount?: (account: AccountId) => void
  authUser?: AuthUser | null
  onLogout?: () => void
}

export function AppSidebar({
  activeTab = "beranda",
  onSelectTab,
  onOpenSettings,
  onOpenManageBooks,
  onOpenImportExport,
  onOpenSupabaseSync,
  onOpenTrash,
  onOpenShare,
  books = ACCOUNTS,
  selectedAccount = DEFAULT_BOOK_ID,
  onSelectAccount,
  authUser,
  onLogout,
  ...props
}: AppSidebarProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const { setOpenMobile } = useSidebar()
  const isDark = resolvedTheme === "dark"

  const currentAccount =
    books.find((a) => a.id === selectedAccount) ?? books[0]

  const navigateTo = (tab: TiczyTab) => {
    onSelectTab?.(tab)
    setOpenMobile(false)
  }

  const pageItems: {
    id: TiczyTab
    label: string
    icon: React.ReactNode
  }[] = [
    { id: "beranda", label: "Beranda", icon: <IconHome className="size-4" /> },
    {
      id: "kategori",
      label: "Kategori",
      icon: <IconLayoutGrid className="size-4" />,
    },
    {
      id: "insight",
      label: "Recap Keuangan",
      icon: <IconReportAnalytics className="size-4" />,
    },
    { id: "profil", label: "Profil", icon: <IconUser className="size-4" /> },
  ]

  const dataMenuItems: {
    id: string
    label: string
    icon: React.ReactNode
    onClick: () => void
  }[] = [
    {
      id: "share",
      label: "Bagikan Keuangan",
      icon: <IconShare className="size-4" />,
      onClick: () => {
        onOpenShare?.()
        setOpenMobile(false)
      },
    },
    {
      id: "import-export",
      label: "Import & Export",
      icon: <IconArrowsTransferUpDown className="size-4" />,
      onClick: () => {
        onOpenImportExport?.()
        setOpenMobile(false)
      },
    },
    {
      id: "supabase-sync",
      label: "Sinkronisasi Data",
      icon: <IconCloud className="size-4" />,
      onClick: () => {
        onOpenSupabaseSync?.()
        setOpenMobile(false)
      },
    },
    {
      id: "trash",
      label: "Sampah",
      icon: <IconTrash className="size-4" />,
      onClick: () => {
        onOpenTrash?.()
        setOpenMobile(false)
      },
    },
  ]

  const menuItems: {
    id: string
    label: string
    icon: React.ReactNode
    onClick: () => void
  }[] = [
    {
      id: "pengaturan",
      label: "Pengaturan",
      icon: <IconSettings className="size-4" />,
      onClick: () => {
        onOpenSettings?.()
        setOpenMobile(false)
      },
    },
  ]

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="gap-3 p-3 pb-2">
        {/* BUKU AKTIF Card */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-card p-2.5 text-left shadow-xs transition-colors hover:bg-accent/40"
              />
            }
          >
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: currentAccount.color ?? "#1E88E5" }}
              >
                <BookIcon icon={currentAccount.icon} className="size-4.5" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                  BUKU AKTIF
                </span>
                <span
                  className="truncate text-sm font-bold leading-tight text-foreground"
                  title={currentAccount.label}
                >
                  {currentAccount.label}
                </span>
              </div>
            </div>

            <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <IconSelector className="size-3.5" />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            {books.map((acc) => (
              <DropdownMenuItem
                key={acc.id}
                onClick={() => onSelectAccount?.(acc.id)}
                className="flex items-center gap-2.5"
              >
                <span
                  className="flex size-6 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: acc.color ?? "#1E88E5" }}
                >
                  <BookIcon icon={acc.icon} className="size-3.5" />
                </span>
                <span className="truncate font-medium">{acc.label}</span>
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                onOpenManageBooks?.()
                setOpenMobile(false)
              }}
              className="font-semibold text-foreground"
            >
              <IconSettings className="size-4" />
              <span>Kelola Buku</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Info */}
        <div className="flex flex-col px-1">
          <span className="text-sm font-bold tracking-wide text-foreground uppercase">
            {authUser?.name ?? "Tamu (Guest)"}
          </span>
          <span className="text-xs text-muted-foreground">
            {authUser?.email ?? "Mode Lokal"}
          </span>
        </div>
      </SidebarHeader>

      <SidebarContent className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 pb-4">
        {/* 4 Main Pages (matching floating bottom bar) */}
        <div className="shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
          {pageItems.map((item) => {
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors ${
                  active
                    ? "bg-primary/10 text-primary dark:bg-primary/20 dark:text-foreground"
                    : "hover:bg-accent/40"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary/15 text-primary dark:bg-primary/25 dark:text-primary-foreground"
                    }`}
                  >
                    {item.icon}
                  </div>
                  <span className="text-[13px] font-semibold">{item.label}</span>
                </div>

                <IconChevronRight className="size-4 text-muted-foreground" />
              </button>
            )
          })}
        </div>

        {/* Data & Share Group Card */}
        <div className="shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
          {dataMenuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  {item.icon}
                </div>
                <span className="text-[13px] font-medium text-foreground">
                  {item.label}
                </span>
              </div>

              <IconChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}
        </div>

        {/* Settings & Other Group Card */}
        <div className="shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-card divide-y divide-border/60">
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left transition-colors hover:bg-accent/40"
            >
              <div className="flex items-center gap-3">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  {item.icon}
                </div>
                <span className="text-[13px] font-medium text-foreground">
                  {item.label}
                </span>
              </div>

              <IconChevronRight className="size-4 text-muted-foreground" />
            </button>
          ))}

          {/* Mode Gelap Switch Row */}
          <div
            role="switch"
            aria-checked={isDark}
            tabIndex={0}
            onClick={() => setTheme(isDark ? "light" : "dark")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                setTheme(isDark ? "light" : "dark")
              }
            }}
            className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 transition-colors hover:bg-accent/40"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <IconSun className="size-4" />
              </div>
              <span className="text-[13px] font-medium text-foreground">
                Mode Gelap
              </span>
            </div>

            <div
              className={`relative flex h-6 w-11 items-center rounded-full border border-border transition-colors ${
                isDark ? "bg-primary" : "bg-background"
              }`}
            >
              <span
                className={`size-4 rounded-full transition-transform ${
                  isDark
                    ? "translate-x-5.5 bg-primary-foreground"
                    : "translate-x-1 bg-primary"
                }`}
              />
            </div>
          </div>
        </div>
      </SidebarContent>

      <SidebarFooter className="p-3 pt-1">
        <Button
          type="button"
          variant={authUser?.isGuest ? "outline" : "destructive"}
          onClick={() => {
            setOpenMobile(false)
            onLogout?.()
          }}
          className="h-10 w-full rounded-full font-semibold"
        >
          <IconLogout className="size-4" />
          <span>{authUser?.isGuest ? "Masuk / Daftar Akun" : "Keluar"}</span>
        </Button>
      </SidebarFooter>
    </Sidebar>
  )
}

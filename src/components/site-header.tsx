import {
  IconCloud,
  IconLogin,
  IconLogout,
  IconMoon,
  IconRefresh,
  IconSun,
  IconUser,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"

import type { AuthUser } from "@/components/ticzy/auth-view"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"

interface SiteHeaderProps {
  authUser?: AuthUser | null
  onLogout?: () => void
  onOpenProfile?: () => void
  syncing?: boolean
  isCloudUser?: boolean
  isOnline?: boolean
  autoSyncEnabled?: boolean
  unsyncedCount?: number
  onManualSync?: () => void
  onToggleAutoSync?: () => void
}

export function SiteHeader({
  authUser,
  onLogout,
  onOpenProfile,
  syncing = false,
  isCloudUser = false,
  isOnline = true,
  autoSyncEnabled = true,
  unsyncedCount = 0,
  onManualSync,
  onToggleAutoSync,
}: SiteHeaderProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const displayName = authUser?.name ?? "Tamu (Guest)"
  const displayEmail = authUser?.email ?? "Mode Lokal"
  const isGuest = authUser?.isGuest ?? true
  const initials = authUser
    ? authUser.isGuest
      ? "G"
      : authUser.name
          .split(" ")
          .filter(Boolean)
          .slice(0, 2)
          .map((w) => w[0]?.toUpperCase() ?? "")
          .join("") || "U"
    : "?"

  return (
    <header className="sticky top-3 z-40 mx-auto mt-3 w-full max-w-6xl shrink-0 px-4 lg:px-6">
      <div className="flex h-14 w-full items-center justify-between rounded-full border border-border/80 bg-white/95 px-2.5 shadow-md backdrop-blur-md transition-all sm:px-3 dark:bg-card/95">
        <div className="flex items-center gap-1 lg:gap-2">
          <SidebarTrigger className="size-10 rounded-full border border-border/80 md:size-9" />
          <Separator
            orientation="vertical"
            className="mx-2 hidden h-4 sm:block data-vertical:self-auto"
          />
        </div>

        <h1 className="text-lg font-bold tracking-[0.18em] text-foreground md:text-base">
          TICZY
        </h1>

        <div className="flex items-center gap-2">
          {isCloudUser && (
            <Button
              type="button"
              size="icon"
              variant="outline"
              disabled={syncing || !isOnline}
              onClick={() => onManualSync?.()}
              aria-label="Sinkronkan data cloud"
              title={
                !isOnline
                  ? "Offline • menunggu koneksi"
                  : unsyncedCount > 0
                    ? `${unsyncedCount} perubahan belum tersinkron • Klik untuk sinkron`
                    : "Sinkronkan data cloud"
              }
              className="relative hidden size-10 rounded-full border-border/80 md:inline-flex md:size-9"
            >
              <IconRefresh
                className={cn(
                  "size-4.5 md:size-4",
                  syncing && "animate-spin text-primary"
                )}
              />
              {(!isOnline || unsyncedCount > 0) && !syncing && (
                <span
                  className={cn(
                    "absolute top-1.5 right-1.5 size-2 rounded-full ring-2 ring-background",
                    !isOnline ? "bg-muted-foreground" : "bg-amber-500"
                  )}
                />
              )}
            </Button>
          )}

          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            className="size-10 rounded-full border-border/80 md:size-9"
          >
            <IconSun className="size-4.5 scale-100 rotate-0 transition-all md:size-4 dark:scale-0 dark:-rotate-90" />
            <IconMoon className="absolute size-4.5 scale-0 rotate-90 transition-all md:size-4 dark:scale-100 dark:rotate-0" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label="Menu akun pengguna"
                  className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              }
            >
              <Avatar className="size-10 border border-border md:size-9">
                <AvatarImage src="/avatars/shadcn.jpg" alt="Pengguna Ticzy" />
                <AvatarFallback className="bg-muted text-xs font-semibold">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                  <span className="text-xs font-bold text-foreground">
                    {displayName}
                  </span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {displayEmail}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onOpenProfile?.()}>
                  <IconUser className="size-4" />
                  <span>Profil</span>
                </DropdownMenuItem>
                {isCloudUser && (
                  <DropdownMenuItem onClick={() => onToggleAutoSync?.()}>
                    <IconCloud className="size-4" />
                    <span>
                      Auto-sinkron: {autoSyncEnabled ? "ON" : "OFF"}
                    </span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant={isGuest ? "default" : "destructive"}
                  onClick={() => onLogout?.()}
                >
                  {isGuest ? (
                    <>
                      <IconLogin className="size-4" />
                      <span>Masuk / Daftar Akun</span>
                    </>
                  ) : (
                    <>
                      <IconLogout className="size-4" />
                      <span>Logout</span>
                    </>
                  )}
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

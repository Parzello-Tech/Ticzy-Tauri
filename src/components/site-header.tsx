import * as React from "react"
import {
  IconLogin,
  IconLogout,
  IconMoon,
  IconSun,
  IconUser,
} from "@tabler/icons-react"
import { useTheme } from "next-themes"
import { toast } from "sonner"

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

interface SiteHeaderProps {
  onOpenProfile?: () => void
}

export function SiteHeader({ onOpenProfile }: SiteHeaderProps) {
  const { resolvedTheme, setTheme } = useTheme()
  const isDark = resolvedTheme === "dark"
  const [isLoggedIn, setIsLoggedIn] = React.useState(true)

  const handleAuthToggle = () => {
    if (isLoggedIn) {
      setIsLoggedIn(false)
      toast.info("Berhasil keluar dari akun.")
    } else {
      setIsLoggedIn(true)
      toast.success("Berhasil masuk sebagai MUHAMMAD KHOLIS.")
    }
  }

  return (
    <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center gap-2 border-b bg-background/95 backdrop-blur-md transition-[width,height] ease-linear md:static md:h-(--header-height) group-has-data-[collapsible=icon]/sidebar-wrapper:md:h-(--header-height)">
      <div className="flex w-full items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-1 lg:gap-2">
          <SidebarTrigger className="-ml-1 size-10 rounded-full border border-border/80 md:size-9" />
          <Separator
            orientation="vertical"
            className="mx-2 hidden h-4 sm:block data-vertical:self-auto"
          />
        </div>

        <h1 className="text-lg font-bold tracking-[0.18em] text-foreground md:text-base">
          TICZY
        </h1>

        <div className="flex items-center gap-2">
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
                  {isLoggedIn ? "MK" : "?"}
                </AvatarFallback>
              </Avatar>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuGroup>
                <DropdownMenuLabel className="flex flex-col gap-0.5 py-1.5">
                  <span className="text-xs font-bold text-foreground">
                    {isLoggedIn ? "MUHAMMAD KHOLIS" : "Mode Tamu"}
                  </span>
                  <span className="text-[11px] font-normal text-muted-foreground">
                    {isLoggedIn ? "parzivalxdd@gmail.com" : "Belum masuk"}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => onOpenProfile?.()}>
                  <IconUser className="size-4" />
                  <span>Profil</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  variant={isLoggedIn ? "destructive" : "default"}
                  onClick={handleAuthToggle}
                >
                  {isLoggedIn ? (
                    <>
                      <IconLogout className="size-4" />
                      <span>Logout</span>
                    </>
                  ) : (
                    <>
                      <IconLogin className="size-4" />
                      <span>Login</span>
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

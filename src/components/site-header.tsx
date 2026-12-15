import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { IconPlus } from "@tabler/icons-react"

export function SiteHeader({
  onAddTransaction,
}: {
  onAddTransaction?: () => void
}) {
  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b bg-background/95 backdrop-blur-sm transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-1 lg:gap-2">
          <SidebarTrigger className="-ml-1 rounded-full border border-border/80 size-9" />
          <Separator
            orientation="vertical"
            className="mx-2 hidden h-4 sm:block data-vertical:self-auto"
          />
        </div>

        <h1 className="text-base font-bold tracking-[0.18em] text-foreground">
          TICZY
        </h1>

        <div className="flex items-center gap-2">
          {onAddTransaction && (
            <Button
              size="sm"
              onClick={onAddTransaction}
              className="hidden sm:inline-flex rounded-full"
            >
              <IconPlus className="size-4" />
              <span>Catat</span>
            </Button>
          )}
          <Avatar className="size-9 border border-border">
            <AvatarImage src="/avatars/shadcn.jpg" alt="Pengguna Ticzy" />
            <AvatarFallback className="bg-muted text-xs font-semibold">
              TZ
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </header>
  )
}

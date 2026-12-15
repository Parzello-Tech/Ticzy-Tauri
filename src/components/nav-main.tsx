import { Button } from "@/components/ui/button"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import { IconCirclePlusFilled, IconSparkles } from "@tabler/icons-react"

export type TiczyTab = "beranda" | "kategori" | "insight" | "profil"

export function NavMain({
  items,
  activeTab,
  onSelectTab,
  onAddTransaction,
}: {
  items: {
    id: TiczyTab
    title: string
    icon?: React.ReactNode
  }[]
  activeTab?: TiczyTab
  onSelectTab?: (tab: TiczyTab) => void
  onAddTransaction?: () => void
}) {
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2">
            <SidebarMenuButton
              tooltip="Tambah Transaksi"
              onClick={onAddTransaction}
              className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
            >
              <IconCirclePlusFilled />
              <span>Tambah Transaksi</span>
            </SidebarMenuButton>
            <Button
              size="icon"
              className="size-8 group-data-[collapsible=icon]:opacity-0"
              variant="outline"
              onClick={() => onSelectTab?.("insight")}
              title="Smart Insight"
            >
              <IconSparkles />
              <span className="sr-only">Smart Insight</span>
            </Button>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarMenu>
          {items.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                tooltip={item.title}
                isActive={activeTab === item.id}
                onClick={() => onSelectTab?.(item.id)}
              >
                {item.icon}
                <span>{item.title}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

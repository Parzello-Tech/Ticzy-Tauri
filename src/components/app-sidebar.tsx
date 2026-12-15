import * as React from "react"

import { NavDocuments } from "@/components/nav-documents"
import { NavMain, type TiczyTab } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import {
  IconHome,
  IconLayoutGrid,
  IconSparkles,
  IconUser,
  IconWallet,
  IconReport,
  IconSettings,
  IconHelp,
  IconInnerShadowTop,
} from "@tabler/icons-react"

const data = {
  user: {
    name: "Pengguna Ticzy",
    email: "pribadi@ticzy.app",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    {
      id: "beranda" as TiczyTab,
      title: "Beranda",
      icon: <IconHome />,
    },
    {
      id: "kategori" as TiczyTab,
      title: "Kategori",
      icon: <IconLayoutGrid />,
    },
    {
      id: "insight" as TiczyTab,
      title: "Smart Insight",
      icon: <IconSparkles />,
    },
    {
      id: "profil" as TiczyTab,
      title: "Profil",
      icon: <IconUser />,
    },
  ],
  navSecondary: [
    {
      title: "Pengaturan",
      url: "#",
      icon: <IconSettings />,
    },
    {
      title: "Bantuan",
      url: "#",
      icon: <IconHelp />,
    },
  ],
  documents: [
    {
      name: "Dompet Pribadi",
      url: "#",
      icon: <IconWallet />,
    },
    {
      name: "Laporan Bulanan",
      url: "#",
      icon: <IconReport />,
    },
  ],
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  activeTab?: TiczyTab
  onSelectTab?: (tab: TiczyTab) => void
  onAddTransaction?: () => void
}

export function AppSidebar({
  activeTab = "beranda",
  onSelectTab,
  onAddTransaction,
  ...props
}: AppSidebarProps) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              className="data-[slot=sidebar-menu-button]:p-1.5!"
              render={<a href="#" onClick={(e) => { e.preventDefault(); onSelectTab?.("beranda") }} />}
            >
              <IconInnerShadowTop className="size-5! text-primary" />
              <span className="text-base font-bold tracking-wider">TICZY</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={data.navMain}
          activeTab={activeTab}
          onSelectTab={onSelectTab}
          onAddTransaction={onAddTransaction}
        />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}

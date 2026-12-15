import {
  IconBriefcase,
  IconGift,
  IconHeart,
  IconHome,
  IconPlane,
  IconShoppingCart,
  IconStar,
  IconWallet,
} from "@tabler/icons-react"

import type { BookIconKey } from "@/data/ticzy-data"

export function BookIcon({
  icon = "wallet",
  className = "size-5",
}: {
  icon?: BookIconKey
  className?: string
}) {
  switch (icon) {
    case "briefcase":
      return <IconBriefcase className={className} />
    case "home":
      return <IconHome className={className} />
    case "plane":
      return <IconPlane className={className} />
    case "cart":
      return <IconShoppingCart className={className} />
    case "gift":
      return <IconGift className={className} />
    case "heart":
      return <IconHeart className={className} />
    case "star":
      return <IconStar className={className} />
    default:
      return <IconWallet className={className} />
  }
}

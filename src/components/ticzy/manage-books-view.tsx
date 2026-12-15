import * as React from "react"
import {
  IconArrowLeft,
  IconCheck,
  IconDotsVertical,
  IconEraser,
  IconPencil,
  IconPlus,
  IconShield,
  IconTrash,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { BookIcon } from "@/components/ticzy/book-icon"
import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import {
  BOOK_COLORS,
  BOOK_ICON_KEYS,
  formatRupiah,
  type AccountBook,
  type AccountId,
  type BookIconKey,
  type TiczyTransaction,
} from "@/data/ticzy-data"

interface ManageBooksViewProps {
  books: AccountBook[]
  selectedAccount: AccountId
  transactions: TiczyTransaction[]
  onSelectAccount: (id: AccountId) => void
  onAddBook: (book: Omit<AccountBook, "id">) => void
  onUpdateBook: (book: AccountBook) => void
  onDeleteBook: (id: AccountId) => void
  onClearBook: (id: AccountId) => void
  onBack: () => void
}

export function ManageBooksView({
  books,
  selectedAccount,
  transactions,
  onSelectAccount,
  onAddBook,
  onUpdateBook,
  onDeleteBook,
  onClearBook,
  onBack,
}: ManageBooksViewProps) {
  const [formOpen, setFormOpen] = React.useState(false)
  const [editingBook, setEditingBook] = React.useState<AccountBook | null>(null)
  const [name, setName] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [color, setColor] = React.useState(BOOK_COLORS[0].hex)
  const [icon, setIcon] = React.useState<BookIconKey>("wallet")

  const [confirmDeleteBook, setConfirmDeleteBook] =
    React.useState<AccountBook | null>(null)
  const [confirmClearBook, setConfirmClearBook] =
    React.useState<AccountBook | null>(null)

  const bookStats = React.useMemo(() => {
    const map = new Map<AccountId, { count: number; balance: number }>()
    for (const tx of transactions) {
      const prev = map.get(tx.accountId) ?? { count: 0, balance: 0 }
      prev.count += 1
      prev.balance += tx.type === "income" ? tx.amount : -tx.amount
      map.set(tx.accountId, prev)
    }
    return map
  }, [transactions])

  const openAddDrawer = () => {
    setEditingBook(null)
    setName("")
    setDescription("")
    setColor(BOOK_COLORS[0].hex)
    setIcon("wallet")
    setFormOpen(true)
  }

  const openEditDrawer = (book: AccountBook) => {
    setEditingBook(book)
    setName(book.label)
    setDescription(book.description ?? "")
    setColor(book.color ?? BOOK_COLORS[0].hex)
    setIcon(book.icon ?? "wallet")
    setFormOpen(true)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      toast.error("Nama buku tidak boleh kosong.")
      return
    }

    if (editingBook) {
      onUpdateBook({
        ...editingBook,
        label: trimmed,
        description: description.trim() || undefined,
        color,
        icon,
      })
    } else {
      onAddBook({
        label: trimmed,
        description: description.trim() || undefined,
        color,
        icon,
      })
    }
    setFormOpen(false)
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 pb-16">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={onBack}
          aria-label="Kembali"
          className="size-8 rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <h2 className="text-xs font-bold tracking-[0.18em] uppercase">
          Kelola Buku
        </h2>

        <Button
          type="button"
          size="icon"
          variant="ghost"
          onClick={openAddDrawer}
          aria-label="Tambah Buku"
          className="size-8 rounded-full bg-primary-foreground/15 text-primary-foreground hover:bg-primary-foreground/25 hover:text-primary-foreground"
        >
          <IconPlus className="size-4" />
        </Button>
      </div>

      {/* Minimalist Book Cards List */}
      <div className="flex flex-col gap-2.5">
        {books.map((book) => {
          const isActive = book.id === selectedAccount
          const stats = bookStats.get(book.id) ?? { count: 0, balance: 0 }
          const cardColor = book.color ?? BOOK_COLORS[0].hex

          return (
            <div
              key={book.id}
              onClick={() => onSelectAccount(book.id)}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3 transition-colors ${
                isActive
                  ? "border-primary/60 ring-1 ring-primary/30"
                  : "border-border/80 hover:bg-muted/40"
              }`}
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div
                  className="flex size-10 shrink-0 items-center justify-center rounded-full text-white shadow-xs"
                  style={{ backgroundColor: cardColor }}
                >
                  <BookIcon icon={book.icon} className="size-4.5" />
                </div>

                <div className="flex min-w-0 flex-col gap-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-foreground">
                      {book.label}
                    </span>
                    {book.isDefault && (
                      <Badge
                        variant="secondary"
                        className="h-4.5 gap-1 rounded-full px-2 text-[9px] font-bold uppercase"
                      >
                        <IconShield className="size-2.5" />
                        <span>Utama</span>
                      </Badge>
                    )}
                    {isActive && (
                      <Badge className="h-4.5 rounded-full px-2 text-[9px] font-bold uppercase">
                        Aktif
                      </Badge>
                    )}
                  </div>

                  {book.description && (
                    <span className="truncate text-xs text-muted-foreground">
                      {book.description}
                    </span>
                  )}

                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {stats.count} transaksi • Saldo{" "}
                    <span
                      className={
                        stats.balance < 0
                          ? "font-semibold text-rose-600 dark:text-rose-400"
                          : "font-semibold text-foreground"
                      }
                    >
                      {formatRupiah(stats.balance)}
                    </span>
                  </span>
                </div>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`Opsi untuk ${book.label}`}
                      className="size-8 shrink-0 rounded-full text-muted-foreground hover:text-foreground"
                    />
                  }
                >
                  <IconDotsVertical className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  onClick={(e) => e.stopPropagation()}
                >
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation()
                      openEditDrawer(book)
                    }}
                  >
                    <IconPencil className="size-4" />
                    <span>Edit Buku</span>
                  </DropdownMenuItem>
                  {!isActive && (
                    <DropdownMenuItem
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectAccount(book.id)
                      }}
                    >
                      <IconCheck className="size-4" />
                      <span>Jadikan Aktif</span>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    disabled={stats.count === 0}
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfirmClearBook(book)
                    }}
                  >
                    <IconEraser className="size-4" />
                    <span>Kosongkan Buku</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    disabled={Boolean(book.isDefault) || books.length <= 1}
                    onClick={(e) => {
                      e.stopPropagation()
                      setConfirmDeleteBook(book)
                    }}
                  >
                    <IconTrash className="size-4" />
                    <span>Hapus</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )
        })}
      </div>

      {/* Add Book Button */}
      <Button
        type="button"
        variant="outline"
        onClick={openAddDrawer}
        className="h-11 w-full rounded-2xl border-dashed border-border/90 bg-card/60 text-xs font-semibold tracking-wider text-muted-foreground uppercase hover:bg-card hover:text-foreground"
      >
        <IconPlus className="size-4" />
        <span>Tambah Buku Baru</span>
      </Button>

      {/* Tambah / Edit Buku Drawer */}
      <Drawer open={formOpen} onOpenChange={setFormOpen}>
        <DrawerContent className="pb-6">
          <div className="mx-auto w-full max-w-md px-4">
            <DrawerHeader className="px-0 pb-4 pt-2 text-center">
              <DrawerTitle className="text-center text-sm font-bold text-foreground">
                {editingBook ? "Edit Buku" : "Tambah Buku"}
              </DrawerTitle>
            </DrawerHeader>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2.5">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nama Buku"
                  aria-label="Nama Buku"
                  className="h-11 rounded-xl border-foreground/25 bg-card text-sm shadow-none"
                />
                <Input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Keterangan (Opsional)"
                  aria-label="Keterangan (Opsional)"
                  className="h-11 rounded-xl border-foreground/25 bg-card text-sm shadow-none"
                />
              </div>

              {/* WARNA */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
                    WARNA
                  </span>
                  <span className="h-px w-full bg-border" />
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {BOOK_COLORS.map((c) => {
                    const active = color.toUpperCase() === c.hex.toUpperCase()
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setColor(c.hex)}
                        title={c.label}
                        aria-label={`Pilih warna ${c.label}`}
                        className={`flex size-10 items-center justify-center rounded-full border-2 transition-transform hover:scale-105 ${
                          active
                            ? "border-foreground ring-2 ring-foreground/20"
                            : "border-foreground/20"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      >
                        {active && (
                          <IconCheck className="size-4 text-white drop-shadow" />
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* IKON */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] font-bold tracking-[0.14em] text-foreground uppercase">
                    IKON
                  </span>
                  <span className="h-px w-full bg-border" />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {BOOK_ICON_KEYS.map((iconKey) => {
                    const active = icon === iconKey
                    return (
                      <button
                        key={iconKey}
                        type="button"
                        onClick={() => setIcon(iconKey)}
                        aria-label={`Pilih ikon ${iconKey}`}
                        className={`flex size-11 items-center justify-center rounded-full border transition-colors ${
                          active
                            ? "border-foreground bg-primary text-primary-foreground"
                            : "border-foreground/25 bg-card text-foreground hover:bg-muted"
                        }`}
                      >
                        <BookIcon icon={iconKey} className="size-5" />
                      </button>
                    )
                  })}
                </div>
              </div>

              <Button
                type="submit"
                className="mt-2 h-11 w-full rounded-full bg-primary text-xs font-bold tracking-[0.16em] text-primary-foreground uppercase hover:bg-primary/90"
              >
                SIMPAN BUKU
              </Button>
            </form>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Delete Confirmation (Modal on Desktop, Bottom Drawer on Mobile) */}
      <ResponsiveDialog
        open={Boolean(confirmDeleteBook)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteBook(null)
        }}
        headerCentered
        title={`Hapus Buku ${confirmDeleteBook ? confirmDeleteBook.label : ""}?`}
        description={
          confirmDeleteBook &&
          (bookStats.get(confirmDeleteBook.id)?.count ?? 0) > 0
            ? `Buku ini memiliki ${bookStats.get(confirmDeleteBook.id)?.count} transaksi. Yakin ingin menghapus buku ini?`
            : "Yakin ingin menghapus buku ini?"
        }
        footer={
          <div className="grid w-full grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteBook(null)}
              className="h-10 rounded-full font-semibold"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (confirmDeleteBook) {
                  onDeleteBook(confirmDeleteBook.id)
                  setConfirmDeleteBook(null)
                }
              }}
              className="h-10 rounded-full font-semibold"
            >
              Ya, Hapus
            </Button>
          </div>
        }
      />

      {/* Clear Book Confirmation (Modal on Desktop, Bottom Drawer on Mobile) */}
      <ResponsiveDialog
        open={Boolean(confirmClearBook)}
        onOpenChange={(open) => {
          if (!open) setConfirmClearBook(null)
        }}
        headerCentered
        title={`Kosongkan Buku ${confirmClearBook ? confirmClearBook.label : ""}?`}
        description={
          confirmClearBook
            ? `Semua ${bookStats.get(confirmClearBook.id)?.count ?? 0} transaksi di buku ini akan dihapus. Buku tetap dipertahankan.`
            : undefined
        }
        footer={
          <div className="grid w-full grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmClearBook(null)}
              className="h-10 rounded-full font-semibold"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (confirmClearBook) {
                  onClearBook(confirmClearBook.id)
                  setConfirmClearBook(null)
                }
              }}
              className="h-10 rounded-full font-semibold"
            >
              Ya, Kosongkan
            </Button>
          </div>
        }
      />
    </div>
  )
}

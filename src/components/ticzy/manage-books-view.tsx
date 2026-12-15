import * as React from "react"
import {
  IconArrowLeft,
  IconCheck,
  IconPencil,
  IconPlus,
  IconTrash,
  IconWallet,
  IconX,
} from "@tabler/icons-react"
import { toast } from "sonner"

import { ResponsiveDialog } from "@/components/ticzy/responsive-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  formatRupiah,
  type AccountBook,
  type AccountId,
  type TiczyTransaction,
} from "@/data/ticzy-data"

interface ManageBooksViewProps {
  books: AccountBook[]
  selectedAccount: AccountId
  transactions: TiczyTransaction[]
  onSelectAccount: (id: AccountId) => void
  onAddBook: (label: string) => void
  onRenameBook: (id: AccountId, label: string) => void
  onDeleteBook: (id: AccountId) => void
  onBack: () => void
}

export function ManageBooksView({
  books,
  selectedAccount,
  transactions,
  onSelectAccount,
  onAddBook,
  onRenameBook,
  onDeleteBook,
  onBack,
}: ManageBooksViewProps) {
  const [newBookName, setNewBookName] = React.useState("")
  const [editingId, setEditingId] = React.useState<AccountId | null>(null)
  const [editingName, setEditingName] = React.useState("")
  const [confirmDeleteBook, setConfirmDeleteBook] =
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

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newBookName.trim()
    if (!trimmed) {
      toast.error("Nama buku tidak boleh kosong.")
      return
    }
    onAddBook(trimmed)
    setNewBookName("")
  }

  const handleSaveRename = (id: AccountId) => {
    const trimmed = editingName.trim()
    if (!trimmed) {
      toast.error("Nama buku tidak boleh kosong.")
      return
    }
    onRenameBook(id, trimmed)
    setEditingId(null)
    setEditingName("")
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between rounded-2xl bg-primary px-3 py-2.5 text-primary-foreground shadow-sm">
        <Button
          type="button"
          size="icon"
          variant="secondary"
          onClick={onBack}
          aria-label="Kembali"
          className="size-8 rounded-full bg-white text-primary shadow-xs hover:bg-white/90 hover:text-primary"
        >
          <IconArrowLeft className="size-4" />
        </Button>

        <h2 className="text-xs font-bold tracking-[0.18em] uppercase">
          KELOLA BUKU
        </h2>

        <div className="size-8" />
      </div>

      {/* Add Book Form */}
      <Card className="gap-0 rounded-2xl border border-border/80 bg-card py-0 shadow-none">
        <CardContent className="p-3.5">
          <form onSubmit={handleCreate} className="flex items-center gap-2">
            <Input
              value={newBookName}
              onChange={(e) => setNewBookName(e.target.value)}
              placeholder="Tambah buku baru (mis. Investasi, Liburan)..."
              aria-label="Nama buku baru"
              className="h-9 rounded-xl border-border/70 bg-muted/40 text-sm shadow-none focus-visible:bg-background"
            />
            <Button
              type="submit"
              size="sm"
              className="h-9 shrink-0 rounded-xl px-3.5 text-xs font-semibold"
            >
              <IconPlus className="size-4" />
              <span>Tambah</span>
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Books List */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground uppercase">
            DAFTAR BUKU ({books.length})
          </span>
        </div>

        <Card className="gap-0 overflow-hidden rounded-2xl border border-border/80 bg-card py-0 shadow-none">
          <CardContent className="divide-y divide-border/60 p-0">
            {books.map((book) => {
              const isActive = book.id === selectedAccount
              const isEditing = editingId === book.id
              const stats = bookStats.get(book.id) ?? { count: 0, balance: 0 }
              const displayLabel =
                book.label.charAt(0) + book.label.slice(1).toLowerCase()

              return (
                <div
                  key={book.id}
                  className={`flex items-center justify-between gap-3 px-4 py-3 transition-colors ${
                    isActive ? "bg-primary/5" : "hover:bg-muted/40"
                  }`}
                >
                  <div
                    onClick={() => {
                      if (!isEditing) onSelectAccount(book.id)
                    }}
                    className={`flex min-w-0 flex-1 items-center gap-3 ${
                      !isEditing ? "cursor-pointer" : ""
                    }`}
                  >
                    <div
                      className={`flex size-9 shrink-0 items-center justify-center rounded-full ${
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "bg-sky-500/15 text-sky-600 dark:text-sky-400"
                      }`}
                    >
                      <IconWallet className="size-4.5" />
                    </div>

                    {isEditing ? (
                      <div className="flex flex-1 items-center gap-1.5">
                        <Input
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault()
                              handleSaveRename(book.id)
                            } else if (e.key === "Escape") {
                              setEditingId(null)
                            }
                          }}
                          autoFocus
                          className="h-8 text-sm"
                        />
                        <Button
                          type="button"
                          size="icon"
                          variant="default"
                          onClick={() => handleSaveRename(book.id)}
                          aria-label="Simpan nama buku"
                          className="size-8 shrink-0 rounded-lg"
                        >
                          <IconCheck className="size-4" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                          aria-label="Batal ubah nama"
                          className="size-8 shrink-0 rounded-lg"
                        >
                          <IconX className="size-4" />
                        </Button>
                      </div>
                    ) : (
                      <div className="flex min-w-0 flex-col">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-foreground">
                            {displayLabel}
                          </span>
                          {book.isDefault && (
                            <Badge
                              variant="secondary"
                              className="h-4.5 rounded-full px-2 text-[9px] font-bold uppercase"
                            >
                              Default
                            </Badge>
                          )}
                          {isActive && (
                            <Badge className="h-4.5 rounded-full px-2 text-[9px] font-bold uppercase">
                              Aktif
                            </Badge>
                          )}
                        </div>
                        <span className="text-[11px] text-muted-foreground tabular-nums">
                          {stats.count} transaksi • Saldo{" "}
                          {formatRupiah(stats.balance)} • ID: {book.id}
                        </span>
                      </div>
                    )}
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() => {
                          setEditingId(book.id)
                          setEditingName(displayLabel)
                        }}
                        aria-label={`Ubah nama ${displayLabel}`}
                        className="size-8 rounded-full text-muted-foreground hover:text-foreground"
                      >
                        <IconPencil className="size-4" />
                      </Button>

                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={Boolean(book.isDefault) || books.length <= 1}
                        onClick={() => setConfirmDeleteBook(book)}
                        title={
                          book.isDefault
                            ? "Buku default tidak dapat dihapus"
                            : `Hapus ${displayLabel}`
                        }
                        aria-label={`Hapus ${displayLabel}`}
                        className="size-8 rounded-full text-muted-foreground hover:text-destructive disabled:opacity-30"
                      >
                        <IconTrash className="size-4" />
                      </Button>
                    </div>
                  )}
                </div>
              )
            })}
          </CardContent>
        </Card>
      </section>

      {/* Delete Confirmation (Modal on Desktop, Bottom Drawer on Mobile) */}
      <ResponsiveDialog
        open={Boolean(confirmDeleteBook)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteBook(null)
        }}
        headerCentered
        title={`Hapus Buku ${
          confirmDeleteBook
            ? confirmDeleteBook.label.charAt(0) +
              confirmDeleteBook.label.slice(1).toLowerCase()
            : ""
        }?`}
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
    </div>
  )
}

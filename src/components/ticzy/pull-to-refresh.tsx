import * as React from "react"
import { IconArrowDown, IconRefresh } from "@tabler/icons-react"

import { cn } from "@/lib/utils"

interface PullToRefreshProps {
  children: React.ReactNode
  onRefresh: () => Promise<void> | void
  syncing: boolean
}

const PULL_THRESHOLD = 64
const MAX_PULL_DISTANCE = 96

function hasScrolledAncestor(target: EventTarget | null): boolean {
  let el = target instanceof HTMLElement ? target : null
  while (el && el !== document.body && el !== document.documentElement) {
    if (el.scrollTop > 2) return true
    el = el.parentElement
  }
  return window.scrollY > 2
}

export function PullToRefresh({
  children,
  onRefresh,
  syncing,
}: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = React.useState(0)
  const [pulling, setPulling] = React.useState(false)

  const startYRef = React.useRef<number | null>(null)
  const startXRef = React.useRef<number | null>(null)
  const canPullRef = React.useRef(false)
  const pullDistanceRef = React.useRef(0)

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (syncing || e.touches.length !== 1) return
    if (hasScrolledAncestor(e.target)) {
      canPullRef.current = false
      return
    }
    startYRef.current = e.touches[0].clientY
    startXRef.current = e.touches[0].clientX
    canPullRef.current = true
  }

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (
      !canPullRef.current ||
      startYRef.current === null ||
      startXRef.current === null ||
      syncing
    ) {
      return
    }

    const deltaY = e.touches[0].clientY - startYRef.current
    const deltaX = e.touches[0].clientX - startXRef.current

    if (deltaY <= 0 || Math.abs(deltaX) > deltaY * 0.8) {
      if (pulling) {
        setPulling(false)
        setPullDistance(0)
        pullDistanceRef.current = 0
      }
      if (deltaY < -8) {
        canPullRef.current = false
      }
      return
    }

    if (window.scrollY > 2) {
      canPullRef.current = false
      return
    }

    const damped = Math.min(MAX_PULL_DISTANCE, deltaY * 0.45)
    pullDistanceRef.current = damped
    setPulling(true)
    setPullDistance(damped)
  }

  const handleTouchEnd = () => {
    if (!canPullRef.current) return
    canPullRef.current = false
    startYRef.current = null
    startXRef.current = null

    const shouldTrigger = pullDistanceRef.current >= PULL_THRESHOLD
    pullDistanceRef.current = 0
    setPulling(false)
    setPullDistance(0)

    if (shouldTrigger && !syncing) {
      void onRefresh()
    }
  }

  const readyToRelease = pullDistance >= PULL_THRESHOLD
  const showIndicator = pulling || syncing

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="relative flex flex-col"
    >
      {/* Auto-hiding pull-to-refresh / syncing indicator */}
      <div
        aria-live="polite"
        className={cn(
          "pointer-events-none flex items-center justify-center overflow-hidden transition-all duration-200",
          showIndicator ? "mb-3 opacity-100" : "mb-0 h-0 opacity-0"
        )}
        style={{
          height: pulling
            ? `${Math.max(36, pullDistance)}px`
            : syncing
              ? "38px"
              : "0px",
        }}
      >
        <div
          className={cn(
            "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium shadow-xs transition-colors",
            readyToRelease || syncing
              ? "border-primary/30 bg-primary/10 text-primary"
              : "border-border bg-card text-muted-foreground"
          )}
        >
          {syncing ? (
            <>
              <IconRefresh className="size-3.5 animate-spin" />
              <span>Menyinkronkan...</span>
            </>
          ) : (
            <>
              <IconArrowDown
                className={cn(
                  "size-3.5 transition-transform duration-200",
                  readyToRelease && "rotate-180"
                )}
              />
              <span>
                {readyToRelease ? "Lepas untuk sinkron" : "Tarik untuk sinkron"}
              </span>
            </>
          )}
        </div>
      </div>

      {children}
    </div>
  )
}

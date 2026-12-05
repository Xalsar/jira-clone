import { X } from "lucide-react"

import { cn } from "@/lib/utils"
import { getLabelColor } from "@/lib/label-colors"
import type { LabelColor } from "@/src/lib/api/generated/model"

export interface LabelBadgeProps {
  name: string
  color: LabelColor
  size?: "sm" | "default"
  /** Shows an × button that removes the label. */
  onRemove?: () => void
  removeDisabled?: boolean
  className?: string
}

export function LabelBadge({
  name,
  color,
  size = "default",
  onRemove,
  removeDisabled = false,
  className,
}: LabelBadgeProps) {
  return (
    <span
      data-slot="label-badge"
      className={cn(
        "inline-flex max-w-full shrink-0 items-center gap-1.5 rounded-full font-medium whitespace-nowrap",
        size === "sm" ? "h-5 px-2 text-[0.7rem]" : "h-6 px-2.5 text-xs",
        onRemove && "pr-1",
        getLabelColor(color).badgeClassName,
        className
      )}
    >
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rounded-full bg-current"
      />
      <span className="truncate">{name}</span>
      {onRemove ? (
        <button
          type="button"
          aria-label={`Remove label ${name}`}
          disabled={removeDisabled}
          onClick={onRemove}
          className="inline-flex size-4 shrink-0 items-center justify-center rounded-full outline-none hover:bg-current/15 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50"
        >
          <X className="size-3" aria-hidden="true" />
        </button>
      ) : null}
    </span>
  )
}

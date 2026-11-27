import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// Premium pass (27 Nov 2026): every button has depth (a soft top highlight and a tinted shadow on filled ones,
// a crisp hairline and contact shadow on outline ones), a quiet hover, a small press-in, and a clear 3px focus
// ring. Colours live in index.css (.btn-*), so a button looks the same in every screen.
const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-md font-semibold tracking-[-0.005em] select-none" +
  " transition-[background-color,border-color,box-shadow,transform,color] duration-150 ease-out" +
  " focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/25" +
  " active:translate-y-px active:scale-[0.985]" +
  " disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none" +
  " [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "btn-primary text-primary-foreground",
        destructive: "btn-destructive text-destructive-foreground",
        // Shows the background of whatever it sits on; inherits the text colour.
        outline: "btn-outline",
        secondary: "btn-secondary text-secondary-foreground",
        // A transparent border so a border toggled on later never shifts the layout.
        ghost: "border border-transparent hover:bg-slate-900/[0.05] active:bg-slate-900/[0.08]",
      },
      // Heights are minimums: a button grows to fit long content instead of clipping it.
      size: {
        default: "min-h-9 px-4 py-2",
        sm: "min-h-8 rounded-md px-3 text-sm",
        lg: "min-h-11 rounded-xl px-7 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  },
)
Button.displayName = "Button"

export { Button, buttonVariants }

import { CheckCircle, AlertCircle, Info } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "@/components/ui/toast"

function ToastIcon({ variant }: { variant?: string }) {
  if (variant === "destructive") {
    return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-red-50 ring-1 ring-red-100"><AlertCircle className="w-[18px] h-[18px] text-red-600 dark:text-red-400" /></span>
  }
  if (variant === "success") {
    return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 ring-1 ring-emerald-100"><CheckCircle className="w-[18px] h-[18px] text-emerald-600 dark:text-emerald-400" /></span>
  }
  return <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 ring-1 ring-emerald-100"><Info className="w-[18px] h-[18px] text-primary" /></span>
}

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <ToastIcon variant={props.variant as string} />
            <div className="grid gap-0.5 flex-1 min-w-0">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}

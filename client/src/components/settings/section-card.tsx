/**
 * One card shape for every Settings section: a heading, one line on what it is for, its actions on the right (below
 * on phones), then the content. Permission notes use PermissionNote so "Only the Owner or an Admin can …" reads the
 * same everywhere.
 */
import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function SettingsSection({
  title, description, icon: Icon, action, children, className, contentClassName, id, testId,
}: {
  title: ReactNode;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
  id?: string;
  testId?: string;
}) {
  return (
    <Card className={cn("overflow-hidden rounded-3xl border bg-card shadow-sm", className)} id={id} data-testid={testId}>
      <CardContent className={cn("space-y-5 p-5 lg:p-7", contentClassName)}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
          <div className="flex min-w-0 flex-[1_1_16rem] items-start gap-3">
            {Icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/15 to-teal-500/10 text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300" aria-hidden>
                <Icon className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0">
              <h2 className="text-lg font-bold tracking-tight">{title}</h2>
              {description && <div className="mt-0.5 max-w-2xl text-sm text-muted-foreground">{description}</div>}
            </div>
          </div>
          {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

/** What this member can't change here, and who can. */
export function PermissionNote({ children, testId }: { children: ReactNode; testId?: string }) {
  return <p className="text-xs text-muted-foreground" data-testid={testId}>{children}</p>;
}

/** A card-shaped placeholder while a section's data loads. */
export function SectionSkeleton({ lines = 3, testId }: { lines?: number; testId?: string }) {
  return (
    <Card className="rounded-3xl border bg-card shadow-sm" aria-busy="true" data-testid={testId}>
      <CardContent className="space-y-3 p-5 lg:p-7">
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-full max-w-md" />
        {Array.from({ length: lines }, (_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
      </CardContent>
    </Card>
  );
}

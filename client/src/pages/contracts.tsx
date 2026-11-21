import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { type ColumnDef } from "@tanstack/react-table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { BottomNav } from "@/components/bottom-nav";
import { RowActions } from "@/components/row-actions";
import { recordNo } from "@shared/schema-values";
import { DateRangeFilter, ALL_TIME, inRange, type DateRange } from "@/components/date-range-filter";
import { PickParentDialog } from "@/components/pick-parent-dialog";
import { memberCan } from "@shared/permissions";
import { useAuth } from "@/hooks/useAuth";
import { useMoney, type MoneyFormat } from "@/hooks/use-locale";
import { NotificationBell } from "@/components/notification-bell";
import { StatusBadge } from "@/components/status-badge";
import { DataTable } from "@/components/data-table/data-table";
import { LoadError } from "@/components/load-error";
import { FileText, Calendar, Shield, ChevronRight, FileCheck, Search, X, Plus, FileSignature } from "lucide-react";
import type { Contract, Deal } from "@shared/schema";
import { useAudience } from "@/hooks/use-audience";
import type { AgreementStatus } from "@shared/agreement-lifecycle";

type FilterType = "all" | "draft" | "pending" | "active" | "completed";

// The lifecycle's own states first (Draft → Pending → Signed, shared/agreement-lifecycle.ts),
// then the statuses older rows may still carry.
const LIFECYCLE_STATUSES: AgreementStatus[] = ["Draft", "Pending", "Signed"];
const STATUS_FILTER_OPTIONS = [...LIFECYCLE_STATUSES, "Active", "Completed"].map((s) => ({ label: s, value: s }));

const fmtDate = (s: string, locale: string) =>
  new Date(s).toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric" });

// A factory, not a constant: money and dates now need the org's currency and
// locale, which only a hook can supply.
const makeColumns = (fmt: MoneyFormat, party = "Client"): ColumnDef<Contract>[] => [
  {
    id: "agreementNo",
    header: "Agreement No.",
    meta: { label: "Agreement No.", filter: "text", filterPlaceholder: "AG-…" },
    accessorFn: (c: Contract) => recordNo("agreement", c.id),
    cell: ({ row }) => (
      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{recordNo("agreement", row.original.id)}</span>
    ),
  },
  {
    accessorKey: "contractName",
    header: "Agreement",
    meta: { label: "Agreement", filter: "text" },
    cell: ({ row }) => <span className="font-semibold text-foreground">{row.original.contractName}</span>,
  },
  {
    accessorKey: "brandName",
    header: party,
    meta: { label: party, filter: "text" },
    cell: ({ row }) => <span className="text-muted-foreground">{row.original.brandName}</span>,
  },
  {
    accessorKey: "contractValueMinor",
    header: "Value",
    // CSV keeps exporting MAJOR units — the file users reconcile against must
    // not silently become 100x larger.
    meta: { label: "Value", align: "right", exportValue: (c) => fmt.major(c.contractValueMinor) },
    cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{fmt.money(row.original.contractValueMinor)}</span>,
  },
  {
    accessorKey: "startDate",
    header: "Start",
    meta: { label: "Start", exportValue: (c) => c.startDate },
    cell: ({ row }) => <span className="text-muted-foreground whitespace-nowrap">{fmtDate(row.original.startDate, fmt.locale)}</span>,
  },
  {
    accessorKey: "endDate",
    header: "End",
    meta: { label: "End", exportValue: (c) => c.endDate },
    cell: ({ row }) => <span className="text-muted-foreground whitespace-nowrap">{fmtDate(row.original.endDate, fmt.locale)}</span>,
  },
  {
    id: "exclusive",
    accessorFn: (c) => (c.exclusive ? "Yes" : "No"),
    header: "Exclusive",
    meta: { label: "Exclusive", align: "center", exportValue: (c) => (c.exclusive ? "Yes" : "No") },
    enableGlobalFilter: false,
    cell: ({ row }) => row.original.exclusive
      ? <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"><Shield className="w-3 h-3 mr-1" />Yes</Badge>
      : <span className="text-muted-foreground">—</span>,
  },
  {
    id: "proof",
    accessorFn: (c) => (c.proofFileName ? "Yes" : "No"),
    header: "Proof",
    meta: { label: "Proof", align: "center", exportValue: (c) => (c.proofFileName ? "Yes" : "No") },
    enableGlobalFilter: false,
    cell: ({ row }) => row.original.proofFileName
      ? <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400"><FileCheck className="w-3 h-3 mr-1" />Yes</Badge>
      : <span className="text-muted-foreground">—</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    meta: { label: "Status", filter: "select" },
    cell: ({ row }) => <StatusBadge status={row.original.status} size="compact" />,
    filterFn: (row, id, value: string[]) => value.includes(row.getValue(id)),
  },
  { id: "actions", header: "Actions", meta: { label: "Actions", align: "right" }, enableSorting: false, enableHiding: false,
    cell: ({ row }: any) => <RowActions viewHref={`/contracts/${row.original.id}`} /> },
];

export default function ContractsPage() {
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState<DateRange>(ALL_TIME);
  const [pickOpen, setPickOpen] = useState(false);
  const { user } = useAuth();
  const fmt = useMoney();
  const audience = useAudience();
  const columns = useMemo(() => makeColumns(fmt, audience.party), [fmt, audience.party]);
  const canCreate = memberCan(user as any, "agreements.create");
  const [, setLocation] = useLocation();

  const { data: contracts = [], isLoading, isError, refetch, isFetching } = useQuery<Contract[]>({ queryKey: ["/api/contracts"] });
  const { data: deals = [] } = useQuery<Deal[]>({ queryKey: ["/api/deals"] });
  const getDeal = (dealId: number | null) => deals.find((d) => d.id === dealId);

  const filteredContracts = useMemo(() => {
    return contracts.filter((contract) => {
      if (!inRange(contract.startDate, dateRange)) return false;
      if (filter === "draft" && contract.status !== "Draft") return false;
      if (filter === "pending" && contract.status !== "Pending") return false;
      if (filter === "active" && contract.status !== "Active" && contract.status !== "Signed") return false;
      if (filter === "completed" && contract.status !== "Completed") return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const deal = getDeal(contract.dealId);
        return (
          contract.contractName.toLowerCase().includes(q) ||
          contract.brandName.toLowerCase().includes(q) ||
          (deal?.dealTitle || "").toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [contracts, filter, search, deals, dateRange]);

  const filters: { value: FilterType; label: string }[] = [
    { value: "all", label: "All" },
    { value: "draft", label: "Draft" },
    { value: "pending", label: "Pending" },
    { value: "active", label: "Signed" },
    { value: "completed", label: "Completed" },
  ];

  return (
    <div className="min-h-screen bg-background pb-20 lg:pb-12">
      <header className="glass-header sticky top-0 z-40 lg:border-b lg:border-neutral-200/60 dark:lg:border-neutral-800/60">
        <div className="px-4 py-4 space-y-3 lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-6 lg:space-y-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/25 sm:flex" aria-hidden><FileSignature className="h-5 w-5" /></span>
              <div className="min-w-0">
              <h1 className="text-xl lg:text-2xl font-bold tracking-tight">Agreements</h1>
              <p className="hidden lg:block text-sm text-muted-foreground mt-0.5">
                Prepare agreements for your client work and keep them linked to each deal · {contracts.length} {contracts.length === 1 ? "agreement" : "agreements"}
              </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Agreements start from a deal — the CTA routes there */}
              {canCreate && (
                <Button className="hidden lg:inline-flex gradient-btn text-white lg:h-10 lg:px-5 lg:text-sm font-semibold" onClick={() => setPickOpen(true)} data-testid="button-new-agreement">
                  <Plus className="w-4 h-4 mr-1.5" />
                  New agreement
                </Button>
              )}
              <NotificationBell className="lg:hidden" />
            </div>
          </div>

          {/* Mobile-only search + chips */}
          <div className="flex flex-col gap-3 lg:hidden">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder={`Search by agreement or ${audience.partyLower}...`} aria-label="Search agreements" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 pr-8 h-9 bg-white/50 dark:bg-white/5 rounded-xl text-sm" />
              {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-muted-foreground" /></button>}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
              {filters.map((f) => (
                <Button key={f.value} variant={filter === f.value ? "default" : "outline"} size="sm" onClick={() => setFilter(f.value)}
                  className={`flex-shrink-0 rounded-full ${filter === f.value ? "gradient-btn text-white" : ""}`} data-testid={`filter-${f.value}`}>
                  {f.label}
                </Button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 animate-fade-in lg:max-w-[1600px] lg:mx-auto lg:px-8 lg:py-8">
        <div className="flex items-center justify-end lg:hidden pt-1 pb-4">
          <DateRangeFilter value={dateRange} onChange={setDateRange} />
        </div>
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <Card key={i} className="rounded-3xl border bg-card shadow-sm"><CardContent className="p-4 space-y-3"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /><div className="flex gap-2 pt-2"><Skeleton className="h-6 w-16 rounded-full" /><Skeleton className="h-6 w-20 rounded-full" /></div></CardContent></Card>
            ))}
          </div>
        ) : isError && contracts.length === 0 ? (
          <Card className="rounded-3xl border bg-card shadow-sm">
            <CardContent className="p-0">
              <LoadError what="your agreements" onRetry={() => refetch()} retrying={isFetching} />
            </CardContent>
          </Card>
        ) : contracts.length === 0 ? (
          <Card className="rounded-3xl border bg-card shadow-sm">
            <CardContent className="py-12 text-center">
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-muted mx-auto mb-4"><FileText className="w-8 h-8 text-muted-foreground" /></div>
              <h3 className="font-semibold mb-1">No agreements yet</h3>
              <p className="text-sm text-muted-foreground mb-4 max-w-sm mx-auto">Each agreement is created from a deal, usually once the {audience.partyLower} has accepted your quotation. Open a deal to prepare its agreement.</p>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* ── Desktop: data table ── */}
            <div className="hidden lg:block">
              <DataTable
                columns={columns}
                data={filteredContracts}
                toolbarExtra={<DateRangeFilter value={dateRange} onChange={setDateRange} />}
                searchPlaceholder="Search agreements..."
                searchKeys={["contractName", "brandName"]}
                facetedFilters={[{
                  columnId: "status",
                  title: "Status",
                  options: STATUS_FILTER_OPTIONS,
                }]}
                onRowClick={(c) => setLocation(`/contracts/${c.id}`)}
                rowHref={(c) => `/contracts/${c.id}`}
                rowLabel={(c) => `Agreement ${recordNo("agreement", c.id)}: ${c.contractName}, ${c.brandName}`}
                exportFileName="agreements"
                emptyMessage="No agreements match your search or filters. Clear them to see all agreements."
              />
            </div>

            {/* ── Mobile: cards ── */}
            <div className="lg:hidden">
              {filteredContracts.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {filteredContracts.map((contract) => (
                    <Link key={contract.id} href={`/contracts/${contract.id}`}>
                      <Card className="rounded-3xl border bg-card shadow-sm border hover-elevate active-elevate-2 cursor-pointer shadow-sm" data-testid={`card-contract-${contract.id}`}>
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between gap-3 mb-3">
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold truncate">{contract.contractName}</p>
                              <p className="text-sm text-muted-foreground truncate">{contract.brandName}</p>
                            </div>
                            <StatusBadge status={contract.status} />
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mb-3">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{fmtDate(contract.startDate, fmt.locale)} - {fmtDate(contract.endDate, fmt.locale)}</span>
                          </div>
                          <div className="flex items-center justify-between pt-3 border-t border-white/10">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {contract.exclusive && <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 no-default-hover-elevate no-default-active-elevate"><Shield className="w-3 h-3 mr-1" />Exclusive</Badge>}
                              {contract.proofFileName && <Badge variant="secondary" className="bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 no-default-hover-elevate no-default-active-elevate"><FileCheck className="w-3 h-3 mr-1" />Proof</Badge>}
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="font-bold text-primary">{fmt.money(contract.contractValueMinor)}</span>
                              <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              ) : (
                <Card className="rounded-3xl border bg-card shadow-sm">
                  <CardContent className="py-12 text-center">
                    <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-muted mx-auto mb-4"><FileText className="w-8 h-8 text-muted-foreground" /></div>
                    <h3 className="font-semibold mb-1">No agreements match</h3>
                    <p className="text-sm text-muted-foreground mb-4">Try a different search or status, or clear the filters to see all agreements.</p>
                    <Button variant="outline" onClick={() => { setSearch(""); setFilter("all"); }}>Clear filters</Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </>
        )}
      </main>

      <PickParentDialog kind="agreement" open={pickOpen} onOpenChange={setPickOpen} />
      <BottomNav />
    </div>
  );
}

import { Fragment, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { ChevronDown, ChevronRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/auth-context";
import { customFetch } from "@/vendor/api-client-react/custom-fetch";
import type { FutureInvoiceRow } from "@/hooks/use-fbr-invoicing";

interface FutureTransactionLine {
  id: number;
  headerId: number;
  quantity: string | null;
  netWt: string | null;
  yarnTypeName: string | null;
  yarnCountName: string | null;
  yarnBrandName: string | null;
  uomName: string | null;
  machineName: string | null;
  employeeName: string | null;
}

interface FutureTransaction {
  id: number;
  date: string;
  docNumber: string;
  reference: string | null;
  transactionTypeName: string | null;
  transactionTypeAction: string | null;
  totalQty: number;
  totalNetWt: number;
  lineCount: number;
  details: FutureTransactionLine[];
}

function fmtMoney(n: number): string {
  return n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtQty(n: number): string {
  return n.toLocaleString("en-PK", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
}

function txDate(iso: string): string {
  try {
    return format(new Date(iso + "T00:00:00"), "dd MMM yyyy");
  } catch {
    return iso;
  }
}

/**
 * Future Invoices — eye-icon popup. Shows the transaction headers contributing
 * to the selected Party + Yarn Type + Count row, with an expandable drill-down
 * limited to the matching yarn/count lines (so quantities reconcile), plus an
 * "Open ↗" link to the read-only transaction page when permitted.
 */
export function FutureTransactionsDialog({
  row,
  onClose,
}: {
  row: FutureInvoiceRow | null;
  onClose: () => void;
}) {
  const { can } = useAuth();
  const [expanded, setExpanded] = useState<number | null>(null);
  const canOpenTx = can("transactions");

  useEffect(() => {
    setExpanded(null);
  }, [row?.partyId, row?.yarnTypeId, row?.yarnCountId]);

  const { data: transactions = [], isLoading, isError } = useQuery<FutureTransaction[]>({
    queryKey: ["future-invoice-transactions", row?.partyId, row?.yarnTypeId, row?.yarnCountId],
    queryFn: () => {
      const params = new URLSearchParams({
        partyId: String(row!.partyId),
        yarnTypeId: String(row!.yarnTypeId),
      });
      if (row!.yarnCountId != null) params.set("yarnCountId", String(row!.yarnCountId));
      return customFetch<FutureTransaction[]>(
        `/api/invoicing/future/transactions?${params.toString()}`,
      );
    },
    enabled: row != null,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const totals = transactions.reduce(
    (acc, t) => ({ qty: acc.qty + t.totalQty, netWt: acc.netWt + t.totalNetWt }),
    { qty: 0, netWt: 0 },
  );

  return (
    <Dialog
      open={row != null}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Transactions &mdash; {row?.partyName}</DialogTitle>
          <DialogDescription>
            {row
              ? `${row.yarnTypeName ?? "—"} · ${row.yarnCountName ?? "—"} · ${fmtQty(parseFloat(row.quantity) || 0)} kg`
              : ""}
          </DialogDescription>
        </DialogHeader>

        {row && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
            <span>
              <span className="text-muted-foreground">Party </span>
              <span className="font-medium">{row.partyName}</span>
            </span>
            <span>
              <span className="text-muted-foreground">Yarn Type </span>
              <span className="font-medium">{row.yarnTypeName ?? "—"}</span>
            </span>
            <span>
              <span className="text-muted-foreground">Count </span>
              <span className="font-medium">{row.yarnCountName ?? "—"}</span>
            </span>
            <span>
              <span className="text-muted-foreground">Row Qty </span>
              <span className="font-semibold tabular-nums">{fmtQty(parseFloat(row.quantity) || 0)} kg</span>
            </span>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : isError ? (
          <p className="text-sm text-destructive">Could not load transactions. Please try again.</p>
        ) : transactions.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No un-invoiced transactions for this row — it may have been invoiced.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-md border border-border">
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-muted text-left [&>th]:border-r [&>th]:border-border [&>th]:px-2 [&>th]:py-1.5 [&>th]:font-bold last:[&>th]:border-r-0">
                  <th>Date</th>
                  <th>Doc No</th>
                  <th>Reference</th>
                  <th>Type</th>
                  <th className="text-right">Qty</th>
                  <th className="text-right">Net Wt</th>
                  <th className="text-right">Lines</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <Fragment key={t.id}>
                    <tr
                      className="cursor-pointer border-t border-border [&>td]:border-r [&>td]:border-border [&>td]:px-2 [&>td]:py-1.5 last:[&>td]:border-r-0"
                      onClick={() => setExpanded((cur) => (cur === t.id ? null : t.id))}
                      title="Click to show line items"
                    >
                      <td>{txDate(t.date)}</td>
                      <td>{t.docNumber}</td>
                      <td>{t.reference || "—"}</td>
                      <td>{t.transactionTypeName ?? "—"}</td>
                      <td className="text-right tabular-nums">{fmtQty(t.totalQty)}</td>
                      <td className="text-right tabular-nums">{fmtQty(t.totalNetWt)}</td>
                      <td className="text-right tabular-nums">{t.lineCount}</td>
                      <td className="text-right">
                        {canOpenTx && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title="Open transaction in new tab"
                            aria-label={`Open transaction ${t.docNumber} in new tab`}
                            onClick={(e) => {
                              e.stopPropagation();
                              window.open(`/transactions/${t.id}`, "_blank", "noopener,noreferrer");
                            }}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                    {expanded === t.id && (
                      <tr className="border-t border-border bg-muted/20">
                        <td colSpan={8} className="px-2 py-2">
                          {t.details.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No matching lines.</p>
                          ) : (
                            <table className="w-full border-collapse text-xs">
                              <thead>
                                <tr className="text-left [&>th]:px-2 [&>th]:py-1 [&>th]:font-semibold">
                                  <th>Yarn Type</th>
                                  <th>Count</th>
                                  <th>Brand</th>
                                  <th>UOM</th>
                                  <th className="text-right">Qty</th>
                                  <th className="text-right">Net Wt</th>
                                  <th>Machine</th>
                                  <th>Employee</th>
                                </tr>
                              </thead>
                              <tbody>
                                {t.details.map((d) => (
                                  <tr key={d.id} className="border-t border-border/60 [&>td]:px-2 [&>td]:py-1">
                                    <td>{d.yarnTypeName ?? "—"}</td>
                                    <td>{d.yarnCountName ?? "—"}</td>
                                    <td>{d.yarnBrandName ?? "—"}</td>
                                    <td>{d.uomName ?? "—"}</td>
                                    <td className="text-right tabular-nums">
                                      {d.quantity != null ? fmtQty(Number(d.quantity)) : "—"}
                                    </td>
                                    <td className="text-right tabular-nums">
                                      {d.netWt != null ? fmtQty(Number(d.netWt)) : "—"}
                                    </td>
                                    <td>{d.machineName ?? "—"}</td>
                                    <td>{d.employeeName ?? "—"}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-border bg-muted/50 font-semibold [&>td]:px-2 [&>td]:py-1.5">
                  <td colSpan={4}>Total ({transactions.length} transaction{transactions.length === 1 ? "" : "s"})</td>
                  <td className="text-right tabular-nums">{fmtQty(totals.qty)}</td>
                  <td className="text-right tabular-nums">{fmtQty(totals.netWt)}</td>
                  <td />
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

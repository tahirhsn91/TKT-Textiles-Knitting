import { useLocation, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Loader2, PencilLine } from "lucide-react";
import { format } from "date-fns";
import {
  useListTransactionTypeMaster,
  useListJobMaster,
  useListPartyMaster,
  useListLocationMaster,
  useListFabricTypeMaster,
  useListYarnTypeMaster,
  useListYarnCountMaster,
  useListYarnBrandMaster,
  useListUomMaster,
  useListMachineMaster,
  useListEmployeeMaster,
} from "@workspace/api-client-react";
import { customFetch } from "@/vendor/api-client-react/custom-fetch";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface TransactionDetailRow {
  id: number;
  headerId: number;
  machineId: number | null;
  employeeId: number | null;
  yarnTypeId: number | null;
  yarnCountId: number | null;
  yarnBrandId: number | null;
  uomId: number | null;
  quantity: string | null;
  netWt: string | null;
}

interface TransactionViewData {
  id: number;
  transactionTypeId: number;
  date: string;
  docNumber: string;
  jobId: number | null;
  partyId: number | null;
  locationId: number | null;
  fabricTypeId: number | null;
  sl: string | null;
  gsm: number | null;
  reference: string | null;
  details: TransactionDetailRow[];
}

type LookupRow = { id: number; name?: string | null; count?: string | null; action?: string | null };

function fmtDate(iso: string): string {
  try {
    return format(new Date(iso + "T00:00:00"), "dd MMM yyyy");
  } catch {
    return iso;
  }
}

function fmtNum(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const n = Number(value);
  if (!Number.isFinite(n)) return "—";
  return n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 3 });
}

/** Resolve a lookup id to its display name/count. */
function label(rows: LookupRow[] | undefined, id: number | null, key: "name" | "count" = "name"): string {
  if (id == null) return "—";
  const row = rows?.find((r) => r.id === id);
  const value = row?.[key];
  return typeof value === "string" && value ? value : `#${id}`;
}

function Field({ label: fieldLabel, value }: { label: string; value: string }) {
  return (
    <div className="space-y-0.5">
      <p className="text-xs text-muted-foreground">{fieldLabel}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

export default function TransactionViewPage() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const id = Number(params.id);

  const { data: tx, isLoading, isError } = useQuery<TransactionViewData>({
    queryKey: ["transaction-view", id],
    queryFn: () => customFetch(`/api/transactions/${id}`),
    enabled: Number.isInteger(id) && id > 0,
  });

  const { data: transactionTypes } = useListTransactionTypeMaster();
  const { data: jobs } = useListJobMaster();
  const { data: parties } = useListPartyMaster();
  const { data: locations } = useListLocationMaster();
  const { data: fabricTypes } = useListFabricTypeMaster();
  const { data: yarnTypes } = useListYarnTypeMaster();
  const { data: yarnCounts } = useListYarnCountMaster();
  const { data: yarnBrands } = useListYarnBrandMaster();
  const { data: uoms } = useListUomMaster();
  const { data: machines } = useListMachineMaster();
  const { data: employees } = useListEmployeeMaster();

  const asRows = (rows: unknown): LookupRow[] | undefined => rows as LookupRow[] | undefined;
  const ttRows = asRows(transactionTypes);
  const typeRow = ttRows?.find((r) => r.id === (tx?.transactionTypeId ?? -1));

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading transaction…
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError || !tx) {
    return (
      <div className="flex flex-col gap-4">
        <Button variant="outline" onClick={() => navigate("/transactions")} className="w-fit gap-2">
          <ArrowLeft className="h-4 w-4" /> Back to transactions
        </Button>
        <p className="text-sm text-muted-foreground">Transaction not found, or you do not have access to it.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-5">
        <div>
          <p className="eyebrow">Transactions</p>
          <h1 className="mt-2 text-[1.75rem] font-semibold leading-none text-foreground">
            Transaction #{tx.id}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Transaction details and line items.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => navigate("/transactions")} className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <Button onClick={() => navigate(`/transactions/${tx.id}/edit`)} className="gap-2">
            <PencilLine className="h-4 w-4" /> Edit Transaction
          </Button>
        </div>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Transaction Details</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Date" value={fmtDate(tx.date)} />
          <Field label="Doc No" value={tx.docNumber} />
          <Field label="Reference" value={tx.reference || "—"} />
          <Field
            label="Type"
            value={
              typeRow
                ? `${typeRow.name ?? "—"}${typeRow.action ? ` (${typeRow.action})` : ""}`
                : `#${tx.transactionTypeId}`
            }
          />
          <Field label="Job" value={label(asRows(jobs), tx.jobId)} />
          <Field label="Party" value={label(asRows(parties), tx.partyId)} />
          <Field label="Location" value={label(asRows(locations), tx.locationId)} />
          <Field label="Fabric Type" value={label(asRows(fabricTypes), tx.fabricTypeId)} />
          <Field label="SL" value={tx.sl || "—"} />
          <Field label="GSM" value={tx.gsm != null ? String(tx.gsm) : "—"} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Line Items ({tx.details.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-muted text-left [&>th]:border-r [&>th]:border-border [&>th]:px-3 [&>th]:py-2 [&>th]:font-semibold last:[&>th]:border-r-0">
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
                {tx.details.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-muted-foreground">
                      No line items on this transaction.
                    </td>
                  </tr>
                ) : (
                  tx.details.map((d) => (
                    <tr key={d.id} className="border-t border-border [&>td]:border-r [&>td]:border-border [&>td]:px-3 [&>td]:py-2 last:[&>td]:border-r-0">
                      <td>{label(asRows(yarnTypes), d.yarnTypeId)}</td>
                      <td>{label(asRows(yarnCounts), d.yarnCountId, "count")}</td>
                      <td>{label(asRows(yarnBrands), d.yarnBrandId)}</td>
                      <td>{label(asRows(uoms), d.uomId)}</td>
                      <td className="text-right tabular-nums">{fmtNum(d.quantity)}</td>
                      <td className="text-right tabular-nums">{fmtNum(d.netWt)}</td>
                      <td>{label(asRows(machines), d.machineId)}</td>
                      <td>{label(asRows(employees), d.employeeId)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

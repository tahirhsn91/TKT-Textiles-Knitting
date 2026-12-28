import { NUM_DECIMALS } from "@/lib/format";
import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { useListPartyMaster } from "@workspace/api-client-react";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import {
  AreaChart, Area,
  BarChart, Bar,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { customFetch } from "@/vendor/api-client-react/custom-fetch";

/**
 * Recharts writes colours as SVG presentation attributes, where var() does not
 * resolve — so these literals mirror the light-mode tokens in index.css.
 * Keep them in step if the tokens move.
 */
const TOKEN = {
  ink: "#1F221C",
  machine: "#656E5E",
  rule: "#DFE2DA",
  card: "#FFFFFF",
  signal: "#FF3C00",
};

/**
 * Dye lots, not a hue rotation. Vat indigo carries the workhorse series so the
 * charts never have to borrow the brand colour; Signal sits last and only turns
 * up when a series count genuinely demands it.
 */
const DYE = [
  "#2A4C7A", "#627C50", "#C8891E", "#AB3F4C", "#FF3C00",
  "#4E729E", "#87A173", "#E0AC55", "#C97682", "#FF7A4D",
];

function fmt(n: number, decimals = 2) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(decimals)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(decimals)}K`;
  return n.toFixed(decimals);
}

// ── Per-widget data types ────────────────────────────────────────────────────
interface Kpis {
  totalNetWeight: number;
  netWeightDelivered: number;
  netWeightYarnReceipt: number;
  activeMachines: number;
  periodLabel: string;
}
type TrendPoint = { label: string; netWeight: number; quantity: number };
type DailyPoint = { date: string; quantity: number; netWeight: number };
type NameValue = { name: string; value: number };
type NameCount = { name: string; count: number };
type NameLines = { name: string; netWeight: number };
type NameNetWeight = { name: string; netWeight: number };
type PartyProducedDelivered = { name: string; produced: number; delivered: number };

// ── Generic per-widget fetch hook ────────────────────────────────────────────
// Uses customFetch so the bearer auth token is attached — a bare fetch() here
// omitted Authorization and every /api/dashboard call 401'd (dashboard blank).
function useWidget<T>(key: string, qs = ""): UseQueryResult<T> {
  return useQuery<T>({
    queryKey: ["dashboard", key, qs],
    queryFn: () =>
      customFetch<T>(`/api/dashboard/${key}${qs ? `?${qs}` : ""}`, { method: "GET" }),
  });
}

const tooltipStyle = {
  background: TOKEN.card,
  border: `1px solid ${TOKEN.rule}`,
  borderRadius: 6,
  boxShadow: "0 4px 14px rgba(31,34,28,0.09)",
  fontSize: 12,
  fontFamily: "var(--app-font-mono)",
  padding: "8px 12px",
} as const;

const axisTick = { fontSize: 11, fill: TOKEN.machine, fontFamily: "var(--app-font-mono)" };

// ── Presentational helpers ───────────────────────────────────────────────────

/**
 * One reading on the panel. No icon chip: in a mass-balance system the number
 * is the subject, and a coloured square next to it only competes with it.
 */
function Reading({
  label, value, unit, sub, lead = false,
}: {
  label: string;
  value: string;
  unit?: string;
  sub: string;
  lead?: boolean;
}) {
  return (
    <div
      className={`relative px-6 py-5 ${lead ? "selvedge-top bg-muted/30" : ""}`}
    >
      {lead && (
        <span
          aria-hidden
          className="absolute left-0 top-0 h-full w-[3px] bg-[#FF3C00]"
        />
      )}
      <p className="eyebrow">{label}</p>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className={`num leading-none text-foreground ${lead ? "text-[2.5rem] font-semibold" : "text-[2.125rem] font-medium"}`}>
          {value}
        </span>
        {unit && (
          <span className="text-sm font-medium text-muted-foreground">{unit}</span>
        )}
      </p>
      <p className="mt-2 text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function ChartCard({
  title,
  scope,
  isLoading,
  isError,
  isEmpty,
  height = 220,
  onRetry,
  children,
}: {
  title: string;
  scope: string;
  isLoading: boolean;
  isError: boolean;
  isEmpty?: boolean;
  height?: number;
  onRetry?: () => void;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden transition-shadow duration-200 hover:shadow-md">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b px-5 py-4">
        <h2 className="text-[0.95rem] font-semibold tracking-tight text-foreground">{title}</h2>
        <span className="eyebrow">{scope}</span>
      </div>
      <CardContent className="px-4 pt-4 pb-3">
        {isLoading ? (
          <Skeleton className="w-full" style={{ height }} />
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-2 px-2 text-sm text-destructive" style={{ height }}>
            <span>Couldn't load this chart.</span>
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                Retry
              </Button>
            )}
          </div>
        ) : isEmpty ? (
          <div className="flex items-center justify-center gap-2 px-2 text-sm text-muted-foreground" style={{ height }}>
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-muted-foreground/40" />
            Nothing recorded for this period yet.
          </div>
        ) : (
          children
        )}
      </CardContent>
    </Card>
  );
}

// ── KPI row widget ───────────────────────────────────────────────────────────
function ReadingPanel({ qs, periodWord }: { qs: string; periodWord: string }) {
  const { data, isLoading, isError, refetch } = useWidget<Kpis>("kpis", qs);

  if (isLoading) {
    return (
      <Card>
        <div className="grid grid-cols-1 divide-y sm:grid-cols-2 lg:grid-cols-4 sm:divide-x sm:divide-y-0">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="px-6 py-5"><Skeleton className="h-[5.5rem] w-full" /></div>
          ))}
        </div>
      </Card>
    );
  }
  if (isError || !data) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-2 px-6 py-5 text-sm text-destructive">
          <span>Couldn't load the headline figures.</span>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card className="overflow-hidden">
      <div className="grid grid-cols-1 divide-y sm:grid-cols-2 lg:grid-cols-4 sm:divide-x sm:divide-y-0">
        <Reading
          lead
          label="Net weight produced"
          value={data.totalNetWeight.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
          unit="kg"
          sub={`Fabric off the machines ${periodWord}`}
        />
        <Reading
          label="Net weight delivered"
          value={data.netWeightDelivered.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
          unit="kg"
          sub={`Fabric dispatched to parties ${periodWord}`}
        />
        <Reading
          label="Yarn received"
          value={data.netWeightYarnReceipt.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
          unit="kg"
          sub={`Yarn receipts booked ${periodWord}`}
        />
        <Reading
          label="Machines running"
          value={String(data.activeMachines)}
          sub={`With recorded activity ${periodWord}`}
        />
      </div>
    </Card>
  );
}

// ── Monthly trend widget ─────────────────────────────────────────────────────
function MonthlyTrendWidget({ qs, scope }: { qs: string; scope: string }) {
  const { data, isLoading, isError, refetch } = useWidget<TrendPoint[]>("monthly-trend", qs);
  return (
    <ChartCard
      title="Production trend"
      scope={scope}
      isLoading={isLoading}
      isError={isError}
      isEmpty={data?.length === 0}
      onRetry={() => refetch()}
      height={240}
    >
      <div role="img" aria-label="Area chart of net weight produced per month, last twelve months">
      <ResponsiveContainer width="100%" height={240}>
        <AreaChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="gradNW" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={DYE[0]} stopOpacity={0.22} />
              <stop offset="100%" stopColor={DYE[0]} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={TOKEN.rule} vertical={false} />
          <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: TOKEN.rule }} />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v) => fmt(v)} width={48} />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ stroke: TOKEN.signal, strokeWidth: 1 }}
            formatter={(v: number) => [`${v.toFixed(NUM_DECIMALS)} kg`, "Net weight"]}
          />
          <Area type="monotone" dataKey="netWeight" stroke={DYE[0]} strokeWidth={2} fill="url(#gradNW)" name="Net weight (kg)" />
        </AreaChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

// ── Daily production widget ──────────────────────────────────────────────────
function DailyProductionWidget({ qs, scope }: { qs: string; scope: string }) {
  const { data, isLoading, isError, refetch } = useWidget<DailyPoint[]>("daily-production", qs);
  return (
    <ChartCard
      title="Daily volume"
      scope={scope}
      isLoading={isLoading}
      isError={isError}
      isEmpty={data?.length === 0}
      onRetry={() => refetch()}
    >
      <div role="img" aria-label="Bar chart of quantity and net weight per day, last thirty days">
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} barSize={6} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke={TOKEN.rule} vertical={false} />
          <XAxis
            dataKey="date"
            tick={axisTick}
            tickLine={false}
            axisLine={{ stroke: TOKEN.rule }}
            tickFormatter={(v: string) => v.slice(5)}
            interval="preserveStartEnd"
          />
          <YAxis tick={axisTick} tickLine={false} axisLine={false} tickFormatter={(v) => fmt(v)} width={48} />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "rgba(31,34,28,0.05)" }}
            formatter={(v: number, name: string) => [
              name === "Net weight (kg)" ? `${v.toFixed(NUM_DECIMALS)} kg` : v.toFixed(NUM_DECIMALS),
              name === "Net weight (kg)" ? "Net weight" : "Quantity",
            ]}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: TOKEN.machine }} />
          <Bar dataKey="quantity" fill={DYE[2]} name="Quantity" radius={[1, 1, 0, 0]} />
          <Bar dataKey="netWeight" fill={DYE[0]} name="Net weight (kg)" radius={[1, 1, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

// ── Fabric breakdown widget ──────────────────────────────────────────────────
function FabricBreakdownWidget({ qs, scope }: { qs: string; scope: string }) {
  const { data, isLoading, isError, refetch } = useWidget<NameValue[]>("fabric-breakdown", qs);
  return (
    <ChartCard
      title="Production by fabric type"
      scope={scope}
      isLoading={isLoading}
      isError={isError}
      isEmpty={data?.length === 0}
      onRetry={() => refetch()}
    >
      <div role="img" aria-label="Pie chart of production share by fabric type, this month">
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={58}
            outerRadius={84}
            paddingAngle={1}
            dataKey="value"
            nameKey="name"
            stroke={TOKEN.card}
            strokeWidth={2}
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(NUM_DECIMALS)}%`}
            labelLine={false}
          >
            {(data ?? []).map((_, i) => (
              <Cell key={i} fill={DYE[i % DYE.length]} />
            ))}
          </Pie>
          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v.toFixed(NUM_DECIMALS)} kg`, "Net weight"]} />
        </PieChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

// ── Ranked horizontal bar, shared by the three "top N" widgets ───────────────
function RankedBars<T extends Record<string, unknown>>({
  title, scope, data, isLoading, isError, dataKey, seriesName, color, formatter, numeric, onRetry,
}: {
  title: string;
  scope: string;
  data: T[] | undefined;
  isLoading: boolean;
  isError: boolean;
  dataKey: string;
  seriesName: string;
  color: string;
  formatter: (v: number) => [string, string];
  numeric?: boolean;
  onRetry: () => void;
}) {
  const height = Math.max(180, (data?.length ?? 6) * 28 + 30);
  return (
    <ChartCard
      title={title}
      scope={scope}
      isLoading={isLoading}
      isError={isError}
      isEmpty={data?.length === 0}
      onRetry={onRetry}
      height={height}
    >
      <div role="img" aria-label={`Horizontal bar chart of ${title.toLowerCase()}`}>
      <ResponsiveContainer width="100%" height={Math.max(180, (data?.length ?? 0) * 28 + 30)}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 28, top: 4, bottom: 4 }}>
          <CartesianGrid stroke={TOKEN.rule} horizontal={false} />
          <XAxis
            type="number"
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            allowDecimals={!numeric}
            tickFormatter={numeric ? (v) => fmt(v) : undefined}
          />
          <YAxis
            dataKey="name"
            type="category"
            tick={{ fontSize: 11, fill: TOKEN.ink }}
            tickLine={false}
            axisLine={{ stroke: TOKEN.rule }}
            width={118}
          />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(31,34,28,0.05)" }} formatter={formatter} />
          <Bar dataKey={dataKey} fill={color} name={seriesName} radius={[0, 1, 1, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

function TopPartiesWidget({ qs, scope }: { qs: string; scope: string }) {
  const { data, isLoading, isError, refetch } = useWidget<PartyProducedDelivered[]>("top-parties", qs);
  const height = Math.max(180, (data?.length ?? 6) * 50 + 30);
  return (
    <ChartCard
      title="Top parties — production vs delivery"
      scope={scope}
      isLoading={isLoading}
      isError={isError}
      isEmpty={data?.length === 0}
      onRetry={() => refetch()}
      height={height}
    >
      <div role="img" aria-label="Horizontal grouped bar chart of net weight produced vs delivered per party, this month">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 32, top: 4, bottom: 4 }}>
          <CartesianGrid stroke={TOKEN.rule} horizontal={false} />
          <XAxis
            type="number"
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={(v) => fmt(v)}
          />
          <YAxis
            dataKey="name"
            type="category"
            tick={{ fontSize: 11, fill: TOKEN.ink }}
            tickLine={false}
            axisLine={{ stroke: TOKEN.rule }}
            width={118}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "rgba(31,34,28,0.05)" }}
            formatter={(v: number, name: string) => [`${v.toFixed(NUM_DECIMALS)} kg`, name === "Produced (kg)" ? "Produced" : "Delivered"]}
          />
          <Legend wrapperStyle={{ fontSize: 11, color: TOKEN.machine }} />
          <Bar dataKey="produced" fill={DYE[0]} name="Produced (kg)" radius={[0, 1, 1, 0]} barSize={9} />
          <Bar dataKey="delivered" fill={DYE[1]} name="Delivered (kg)" radius={[0, 1, 1, 0]} barSize={9} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

function MachineUtilizationWidget({ qs, scope }: { qs: string; scope: string }) {
  const { data, isLoading, isError, refetch } = useWidget<NameLines[]>("machine-utilization", qs);
  const height = Math.max(180, (data?.length ?? 6) * 28 + 30);
  return (
    <ChartCard
      title="Machine utilisation"
      scope={scope}
      isLoading={isLoading}
      isError={isError}
      isEmpty={data?.length === 0}
      onRetry={() => refetch()}
      height={height}
    >
      <div role="img" aria-label="Horizontal bar chart of net weight per machine, this month">
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 32, top: 4, bottom: 4 }}>
          <CartesianGrid stroke={TOKEN.rule} horizontal={false} />
          <XAxis
            type="number"
            tick={axisTick}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
            tickFormatter={(v) => fmt(v)}
          />
          <YAxis
            dataKey="name"
            type="category"
            tick={{ fontSize: 11, fill: TOKEN.ink }}
            tickLine={false}
            axisLine={{ stroke: TOKEN.rule }}
            width={118}
          />
          <Tooltip
            contentStyle={tooltipStyle}
            cursor={{ fill: "rgba(31,34,28,0.05)" }}
            formatter={(v: number) => [`${v.toFixed(NUM_DECIMALS)} kg`, "Net weight"]}
          />
          <Bar dataKey="netWeight" fill={DYE[0]} name="Net weight (kg)" radius={[0, 1, 1, 0]} barSize={14} />
        </BarChart>
      </ResponsiveContainer>
      </div>
    </ChartCard>
  );
}

function EmployeeOutputWidget({ qs, scope }: { qs: string; scope: string }) {
  const { data, isLoading, isError, refetch } = useWidget<NameNetWeight[]>("employee-output", qs);
  return (
    <RankedBars
      title="Top employees"
      scope={scope}
      data={data}
      isLoading={isLoading}
      isError={isError}
      dataKey="netWeight"
      seriesName="Net weight (kg)"
      color={DYE[0]}
      formatter={(v: number) => [`${v.toFixed(NUM_DECIMALS)} kg`, "Net weight"]}
      numeric
      onRetry={() => refetch()}
    />
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
const PERIOD_MONTHS_SHORT = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const PERIOD_MONTHS_FULL = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December",
];

export default function DashboardPage() {
  const [partyIds, setPartyIds] = useState<string[]>([]);
  const [periods, setPeriods] = useState<string[]>([]);

  const { data: parties } = useListPartyMaster();

  const partyOptions = useMemo(
    () => (parties ?? []).map((p) => ({ value: String(p.id), label: p.name })),
    [parties],
  );

  // Last 24 months, newest first.
  const periodOptions = useMemo(() => {
    const out: { value: string; label: string }[] = [];
    const now = new Date();
    for (let i = 0; i < 24; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      out.push({
        value: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
        label: `${PERIOD_MONTHS_FULL[d.getMonth()]} ${d.getFullYear()}`,
      });
    }
    return out;
  }, []);

  // Query string shared by every widget request.
  const qs = useMemo(() => {
    const params = new URLSearchParams();
    if (partyIds.length > 0) params.set("partyIds", partyIds.join(","));
    if (periods.length > 0) params.set("periods", periods.join(","));
    return params.toString();
  }, [partyIds, periods]);

  const periodsLabel = useMemo(() => {
    if (periods.length === 0) return null;
    const parsed = periods
      .map((p) => {
        const [y, m] = p.split("-").map(Number);
        return { y, m };
      })
      .sort((a, b) => a.y - b.y || a.m - b.m);
    if (parsed.length === 1) return `${PERIOD_MONTHS_FULL[parsed[0].m - 1]} ${parsed[0].y}`;
    if (parsed.length <= 3) {
      return parsed.map((p) => `${PERIOD_MONTHS_SHORT[p.m - 1]} ${p.y}`).join(", ");
    }
    return `${parsed.length} periods`;
  }, [periods]);

  const { data: kpis } = useWidget<Kpis>("kpis", qs);

  const hasFilters = partyIds.length > 0 || periods.length > 0;
  const periodWord = periodsLabel ?? "this month";

  return (
    <>
      <div className="space-y-6">
        <header className="border-b pb-6 pt-1">
          <p className="eyebrow">Knitting operations</p>
          <h1 className="mt-2 text-[1.75rem] font-semibold leading-none tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {kpis ? <>Figures for <span className="num font-medium text-foreground">{kpis.periodLabel}</span> — production, delivery &amp; yarn in one view.</> : "Loading figures…"}
          </p>
        </header>

        {/* Filters: Party + Period (month-year) multi-selects. */}
        <Card>
          <CardContent className="flex flex-wrap items-end gap-3 pt-4">
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Party</Label>
              <MultiSelect
                options={partyOptions}
                selected={partyIds}
                onChange={setPartyIds}
                placeholder="All parties"
                className="w-56"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Period</Label>
              <MultiSelect
                options={periodOptions}
                selected={periods}
                onChange={setPeriods}
                placeholder="All periods"
                className="w-56"
              />
            </div>
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPartyIds([]);
                  setPeriods([]);
                }}
                className="gap-1.5"
              >
                <X className="h-3.5 w-3.5" /> Clear filters
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Each widget fetches and loads independently */}
        <ReadingPanel qs={qs} periodWord={periodWord} />

        <MonthlyTrendWidget qs={qs} scope={periodsLabel ?? "Last 12 months"} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <DailyProductionWidget qs={qs} scope={periodsLabel ?? "Last 30 days"} />
          <FabricBreakdownWidget qs={qs} scope={periodsLabel ?? "This month"} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <TopPartiesWidget qs={qs} scope={periodsLabel ? `Net weight, ${periodsLabel}` : "Net weight, this month"} />
          <MachineUtilizationWidget qs={qs} scope={periodsLabel ? `By net weight, ${periodsLabel}` : "By net weight, this month"} />
        </div>

        <EmployeeOutputWidget qs={qs} scope={periodsLabel ? `By net weight, ${periodsLabel}` : "By net weight, this month"} />
      </div>
    </>
  );
}

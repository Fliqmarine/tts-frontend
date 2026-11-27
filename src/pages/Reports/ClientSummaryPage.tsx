import SearchIcon from "@mui/icons-material/Search";
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  ListItemText,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import type { ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { getClientReceiptRows } from "../finance/types/clientReceipt.types";
import { getSaleInvoiceRows } from "../finance/types/saleInvoice.types";

/* ---------- types ---------- */
type DetailRow = {
  id: string;
  client: string;
  date: string;
  dueDate: string;
  daysOverdue: number;
  bucket: number;
  invoiceNo: string;
  clientPoNo: string;
  vessel: string;
  manifestNo: string;
  currency: string;
  status: string;
  total: number;
  received: number;
  outstanding: number;
};

/* ---------- design tokens ---------- */
const INK = "#10243a"; // deep harbour navy – text, total, header rule
const MUTED = "#5f6f81";
const LINE = "#e3e8ee";
const PAPER = "#f6f8fa";
const FIELD_HEIGHT = 40;
const ALL_OPTION = "__all_clients__";

// Aging scale: calm sea-green fading into signal red
const BUCKETS = [
  { key: "not-due", label: "Not yet due", option: "Not Yet Due", color: "#1f8a70" },
  { key: "1-30", label: "1 – 30 days", option: "0-30Days", color: "#d9a420" },
  { key: "31-60", label: "31 – 60 days", option: "31-60Days", color: "#e2762b" },
  { key: "61-90", label: "61 – 90 days", option: "61-90Days", color: "#d14a45" },
  { key: "90+", label: "Over 90 days", option: "90+Days", color: "#9b1c31" },
];
const OVERDUE_OPTIONS = BUCKETS.map((b) => b.option);

const numeric = { fontVariantNumeric: "tabular-nums" } as const;

/* ---------- helpers ---------- */
const money = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const formatDate = (iso: string) => {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return y && m && d ? `${d}-${m}-${y}` : "—";
};

const getBucket = (days: number) => (days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4);
const daysLabel = (days: number) => (days <= 0 ? "Not due" : `${days} day${days === 1 ? "" : "s"}`);

const sumByCurrency = (rows: DetailRow[], pick: (r: DetailRow) => number) => {
  const out: Record<string, number> = {};
  rows.forEach((r) => {
    out[r.currency] = (out[r.currency] ?? 0) + pick(r);
  });
  return out;
};

const currencyStack = (totals: Record<string, number>, color?: string, align: "flex-start" | "flex-end" = "flex-end"): ReactNode => {
  const entries = Object.entries(totals);
  if (!entries.length) return <Box sx={{ color, ...numeric }}>0.00</Box>;
  return (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: align, color, ...numeric }}>
      {entries.map(([currency, value]) => (
        <Box key={currency}>
          {money.format(value)} <Box component="span" sx={{ opacity: 0.65, fontSize: "0.85em" }}>{currency}</Box>
        </Box>
      ))}
    </Box>
  );
};

/* ---------- data ---------- */
// Map these to your real invoice fields (fields marked TODO are guesses).
function buildRows(): DetailRow[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const receipts = new Map(getClientReceiptRows().map((row) => [row.invoiceId, row]));

  return getSaleInvoiceRows().map((entry: any) => {
    const { invoice, preAlert } = entry;
    const receipt: any = receipts.get(invoice.invoiceId);
    const total = Number(invoice.totalPrice ?? 0);
    const outstanding = Math.max(0, Number(receipt?.outstandingAmount ?? total));
    const received = Math.max(0, total - outstanding);

    const dueDate: string = (invoice.form?.dueDate ?? "").slice(0, 10);
    const due = dueDate ? new Date(`${dueDate}T00:00:00`) : null;
    const daysOverdue = due && !Number.isNaN(due.getTime()) ? Math.floor((today.getTime() - due.getTime()) / 86400000) : 0;

    return {
      id: String(invoice.invoiceId),
      client: invoice.form?.recipient || preAlert?.client || "Unknown Client",
      date: String(invoice.form?.invoiceDate ?? invoice.createdAt ?? "").slice(0, 10), // TODO
      dueDate,
      daysOverdue,
      bucket: getBucket(daysOverdue),
      invoiceNo: invoice.invoiceNo ?? invoice.invoiceNumber ?? String(invoice.invoiceId), // TODO
      clientPoNo: invoice.form?.clientPoNo ?? preAlert?.clientPoNo ?? "—", // TODO
      vessel: invoice.form?.vessel ?? preAlert?.vessel ?? "—", // TODO
      manifestNo: invoice.form?.manifestNo ?? preAlert?.manifestNo ?? "—", // TODO
      currency: invoice.form?.invoiceCurrency || "AED",
      status: invoice.status ?? "Invoice Generated", // TODO
      total,
      received,
      outstanding,
    };
  });
}

/* ---------- styles ---------- */
const fieldSx = {
  "& .MuiOutlinedInput-root": { minHeight: FIELD_HEIGHT, borderRadius: 2, backgroundColor: "#fff", fontSize: 13 },
  "& input[type='date']": { fontSize: 13 },
};

const FieldLabel = ({ children }: { children: ReactNode }) => (
  <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: INK, mb: 0.5 }}>{children}</Typography>
);

const headCellSx = {
  backgroundColor: PAPER,
  color: MUTED,
  fontWeight: 600,
  fontSize: 12,
  whiteSpace: "nowrap",
  borderBottom: `2px solid ${INK}`,
  py: 1.25,
} as const;
const bodyCellSx = { fontSize: 12.5, whiteSpace: "nowrap", borderBottom: `1px solid ${LINE}`, color: INK, py: 1.1 } as const;
const footCellSx = { fontSize: 13, fontWeight: 700, color: INK, borderTop: `2px solid ${INK}`, borderBottom: "none", backgroundColor: PAPER, py: 1.25 } as const;

const renderTags = (value: string[], getTagProps: any) =>
  value.map((option, index) => (
    <Chip {...getTagProps({ index })} key={option} size="small" label={option} sx={{ borderRadius: 1.5, bgcolor: "#e8eef5", color: INK, fontWeight: 500 }} />
  ));

/* ---------- page ---------- */
export default function ClientSummaryPage() {
  const { client: routeClient } = useParams<{ client: string }>();
  const [allRows] = useState(buildRows);
  const clients = useMemo(() => [...new Set(allRows.map((r) => r.client))].sort((a, b) => a.localeCompare(b)), [allRows]);
  const statuses = useMemo(() => [...new Set(allRows.map((r) => r.status))].sort(), [allRows]);

  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedOverdue, setSelectedOverdue] = useState<string[]>([]);
  const [activeBucket, setActiveBucket] = useState<number | null>(null); // quick filter from the aging tiles

  const [applied, setApplied] = useState<{
    clients: string[];
    from: string;
    to: string;
    statuses: string[];
    overdue: string[];
  } | null>(null);

  useEffect(() => {
    if (!routeClient || !clients.includes(routeClient)) return;
    setSelectedClients([routeClient]);
    setApplied({ clients: [routeClient], from: "", to: "", statuses: [], overdue: [] });
  }, [routeClient, clients]);

  const allSelected = clients.length > 0 && selectedClients.length === clients.length;

  // empty client field = all clients
  const handleSearch = () => {
    setActiveBucket(null);
    setApplied({
      clients: [...selectedClients],
      from: fromDate,
      to: toDate,
      statuses: [...selectedStatuses],
      overdue: [...selectedOverdue],
    });
  };

  const results = useMemo(() => {
    if (!applied) return [];
    const overdueBuckets = applied.overdue.map((o) => OVERDUE_OPTIONS.indexOf(o));
    return allRows
      .filter((r) => r.outstanding > 0)
      .filter((r) => !applied.clients.length || applied.clients.includes(r.client))
      .filter((r) => !applied.from || r.date >= applied.from)
      .filter((r) => !applied.to || r.date <= applied.to)
      .filter((r) => !applied.statuses.length || applied.statuses.includes(r.status))
      .filter((r) => !overdueBuckets.length || overdueBuckets.includes(r.bucket))
      .sort((a, b) => b.daysOverdue - a.daysOverdue);
  }, [allRows, applied]);

  const visible = useMemo(() => (activeBucket === null ? results : results.filter((r) => r.bucket === activeBucket)), [results, activeBucket]);

  const bucketStats = BUCKETS.map((b, i) => {
    const rows = results.filter((r) => r.bucket === i);
    return { ...b, rows, totals: sumByCurrency(rows, (r) => r.outstanding), weight: rows.reduce((s, r) => s + r.outstanding, 0) };
  });
  const weightSum = bucketStats.reduce((s, b) => s + b.weight, 0) || 1;
  const overallOutstanding = sumByCurrency(results, (r) => r.outstanding);
  const overdueRows = results.filter((r) => r.bucket > 0);
  const footTotals = {
    total: sumByCurrency(visible, (r) => r.total),
    received: sumByCurrency(visible, (r) => r.received),
    outstanding: sumByCurrency(visible, (r) => r.outstanding),
  };

  return (
    <Box >
      <Box sx={{ mb: 2.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: INK, letterSpacing: -0.3 }}>Client summary</Typography>
      </Box>

      {/* ---------- filters: one row, labels above, no outer box ---------- */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", md: "1.4fr 1fr 1fr 1.2fr 1.2fr auto" },
          alignItems: "end",
        }}
      >
        <Box>
          <FieldLabel>Client</FieldLabel>
          <Autocomplete
            multiple
            size="small"
            limitTags={1}
            disableCloseOnSelect
            options={[ALL_OPTION, ...clients]}
            value={selectedClients}
            onChange={(_, v) => {
              // picking "All clients" selects every client; picking it again clears them
              if (v.includes(ALL_OPTION)) setSelectedClients(allSelected ? [] : clients);
              else setSelectedClients(v);
            }}
            getOptionLabel={(option) => (option === ALL_OPTION ? "All clients" : option)}
            renderOption={(props, option, { selected }) => (
              <li {...props}>
                <Checkbox size="small" sx={{ p: 0.5, mr: 1 }} checked={option === ALL_OPTION ? allSelected : selected} />
                <ListItemText primary={option === ALL_OPTION ? "All clients" : option} primaryTypographyProps={{ fontSize: 13, fontWeight: option === ALL_OPTION ? 600 : 400 }} />
              </li>
            )}
            renderTags={(value, getTagProps) =>
              allSelected ? (
                <Chip size="small" label={`All clients (${clients.length})`} onDelete={() => setSelectedClients([])} sx={{ borderRadius: 1.5, bgcolor: "#e8eef5", color: INK, fontWeight: 500 }} />
              ) : (
                renderTags(value, getTagProps)
              )
            }
            renderInput={(params) => <TextField {...params} placeholder={selectedClients.length ? "" : "All clients"} />}
            sx={fieldSx}
          />
        </Box>

        <Box>
          <FieldLabel>From date</FieldLabel>
          <TextField type="date" size="small" fullWidth value={fromDate} onChange={(e) => setFromDate(e.target.value)} inputProps={{ max: toDate || undefined }} sx={fieldSx} />
        </Box>

        <Box>
          <FieldLabel>To date</FieldLabel>
          <TextField type="date" size="small" fullWidth value={toDate} onChange={(e) => setToDate(e.target.value)} inputProps={{ min: fromDate || undefined }} sx={fieldSx} />
        </Box>

        <Box>
          <FieldLabel>Status</FieldLabel>
          <Autocomplete
            multiple
            size="small"
            limitTags={1}
            disableCloseOnSelect
            options={statuses}
            value={selectedStatuses}
            onChange={(_, v) => setSelectedStatuses(v)}
            renderTags={renderTags}
            renderInput={(params) => <TextField {...params} placeholder={selectedStatuses.length ? "" : "Any status"} />}
            sx={fieldSx}
          />
        </Box>

        <Box>
          <FieldLabel>Overdue</FieldLabel>
          <Autocomplete
            multiple
            size="small"
            limitTags={1}
            disableCloseOnSelect
            options={OVERDUE_OPTIONS}
            value={selectedOverdue}
            onChange={(_, v) => setSelectedOverdue(v)}
            renderTags={renderTags}
            renderInput={(params) => <TextField {...params} placeholder={selectedOverdue.length ? "" : "Any age"} />}
            sx={fieldSx}
          />
        </Box>

        <Button
          variant="contained"
          disableElevation
          startIcon={<SearchIcon />}
          onClick={handleSearch}
          sx={{ textTransform: "none", height: FIELD_HEIGHT, px: 3, borderRadius: 2, bgcolor: INK, "&:hover": { bgcolor: "#1b3a5c" } }}
        >
          Search
        </Button>
      </Box>

      {!applied && (
        <Box sx={{ textAlign: "center", py: 8, color: MUTED }}>
          <Typography sx={{ fontWeight: 600, color: INK }}>No summary yet</Typography>
          <Typography variant="body2">Choose your filters and press Search. Leave Client empty to include every client.</Typography>
        </Box>
      )}

      {applied && (
        <>
          {/* ---------- aging overview: one compact row ---------- */}
          <Paper elevation={0} sx={{ mt: 2, borderRadius: 2.5, border: `1px solid ${LINE}`, overflow: "hidden" }}>
            <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr 1fr", md: "1.3fr repeat(5, 1fr)" }, alignItems: "stretch" }}>
              {/* total */}
              <Box sx={{ px: 2, py: 1.25, borderRight: { md: `1px solid ${LINE}` }, gridColumn: { xs: "1 / -1", md: "auto" } }}>
                <Typography sx={{ fontSize: 12, color: MUTED }}>Total outstanding</Typography>
                <Box sx={{ fontSize: 17, fontWeight: 700, color: INK, lineHeight: 1.25 }}>{currencyStack(overallOutstanding, INK, "flex-start")}</Box>
                <Typography sx={{ fontSize: 11.5, color: MUTED }}>
                  {results.length} invoice{results.length === 1 ? "" : "s"}, {overdueRows.length} overdue
                  {activeBucket !== null && (
                    <Box component="span" onClick={() => setActiveBucket(null)} sx={{ ml: 1, color: "primary.main", cursor: "pointer", fontWeight: 600 }}>
                      Clear filter
                    </Box>
                  )}
                </Typography>
              </Box>

              {/* bucket tiles = quick filters */}
              {bucketStats.map((b, i) => {
                const active = activeBucket === i;
                return (
                  <Box
                    key={b.key}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveBucket(active ? null : i)}
                    onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setActiveBucket(active ? null : i)}
                    sx={{
                      cursor: "pointer",
                      px: 1.75,
                      py: 1.25,
                      borderRight: { md: i < bucketStats.length - 1 ? `1px solid ${LINE}` : "none" },
                      borderTop: { xs: `1px solid ${LINE}`, md: "none" },
                      bgcolor: active ? `${b.color}14` : "transparent",
                      transition: "background-color .15s",
                      "&:hover": { bgcolor: `${b.color}0d` },
                      "&:focus-visible": { outline: `2px solid ${b.color}`, outlineOffset: -2 },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: b.color, flexShrink: 0 }} />
                      <Typography sx={{ fontSize: 12, color: MUTED, whiteSpace: "nowrap" }}>{b.label}</Typography>
                    </Box>
                    <Box sx={{ fontSize: 13.5, fontWeight: 700, color: INK, lineHeight: 1.3 }}>
                      {b.rows.length ? currencyStack(b.totals, INK, "flex-start") : <Box sx={{ color: MUTED, fontWeight: 500 }}>0.00</Box>}
                    </Box>
                    <Typography sx={{ fontSize: 11.5, color: MUTED }}>{b.rows.length} invoice{b.rows.length === 1 ? "" : "s"}</Typography>
                  </Box>
                );
              })}
            </Box>

            {/* thin aging bar along the bottom edge */}
            <Box sx={{ display: "flex", height: 4, gap: "2px", bgcolor: LINE }}>
              {bucketStats.map((b, i) =>
                b.weight > 0 ? (
                  <Box key={b.key} sx={{ width: `${(b.weight / weightSum) * 100}%`, bgcolor: b.color, opacity: activeBucket === null || activeBucket === i ? 1 : 0.3, transition: "opacity .15s" }} />
                ) : null,
              )}
            </Box>
          </Paper>

          {/* ---------- table ---------- */}
          <Paper elevation={2} sx={{ mt: 2, borderRadius: 1, border: `1px solid ${LINE}`, overflow: "hidden" }}>
            <TableContainer sx={{ maxHeight: "calc(100vh - 140px)" }}>
              <Table stickyHeader size="small" sx={{ minWidth: 1450 }}>
                <TableHead>
                  <TableRow>
                    {["Client", "Date", "Due date", "Days overdue", "Invoice no", "Client PO no", "Vessel", "Manifest no", "Currency", "Status"].map((h) => (
                      <TableCell key={h} sx={headCellSx}>{h}</TableCell>
                    ))}
                    {["Total", "Received", "Outstanding"].map((h) => (
                      <TableCell key={h} align="right" sx={headCellSx}>{h}</TableCell>
                    ))}
                  </TableRow>
                </TableHead>

                <TableBody>
                  {visible.map((r) => {
                    const b = BUCKETS[r.bucket];
                    return (
                      <TableRow key={r.id} hover sx={{ "&:last-child td": { borderBottom: 0 } }}>
                        <TableCell sx={{ ...bodyCellSx, fontWeight: 600, borderLeft: `4px solid ${b.color}` }}>{r.client}</TableCell>
                        <TableCell sx={{ ...bodyCellSx, ...numeric }}>{formatDate(r.date)}</TableCell>
                        <TableCell sx={{ ...bodyCellSx, ...numeric }}>{formatDate(r.dueDate)}</TableCell>
                        <TableCell sx={bodyCellSx}>
                          <Chip size="small" label={daysLabel(r.daysOverdue)} sx={{ height: 22, fontSize: 11.5, fontWeight: 600, color: b.color, bgcolor: `${b.color}1a`, borderRadius: 1.5 }} />
                        </TableCell>
                        <TableCell sx={{ ...bodyCellSx, fontWeight: 600, color: "primary.main" }}>{r.invoiceNo}</TableCell>
                        <TableCell sx={bodyCellSx}>{r.clientPoNo}</TableCell>
                        <TableCell sx={bodyCellSx}>{r.vessel}</TableCell>
                        <TableCell sx={bodyCellSx}>{r.manifestNo}</TableCell>
                        <TableCell sx={{ ...bodyCellSx, color: MUTED }}>{r.currency}</TableCell>
                        <TableCell sx={bodyCellSx}>
                          <Chip size="small" label={r.status} sx={{ height: 22, fontSize: 11.5, bgcolor: "#e4f0fb", color: "#1a5a8a", borderRadius: 1.5 }} />
                        </TableCell>
                        <TableCell align="right" sx={{ ...bodyCellSx, ...numeric }}>{money.format(r.total)}</TableCell>
                        <TableCell align="right" sx={{ ...bodyCellSx, ...numeric, color: "#1f8a70" }}>{money.format(r.received)}</TableCell>
                        <TableCell align="right" sx={{ ...bodyCellSx, ...numeric, fontWeight: 700 }}>{money.format(r.outstanding)}</TableCell>
                      </TableRow>
                    );
                  })}

                  {visible.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={13} align="center" sx={{ py: 6, color: MUTED, borderBottom: 0 }}>
                        No outstanding invoices match these filters. Try widening the dates or clearing the age filter.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>

                {visible.length > 0 && (
                  <TableFooter>
                    <TableRow sx={{ position: "sticky", bottom: 0 }}>
                      <TableCell colSpan={10} align="right" sx={footCellSx}>Grand total ({visible.length})</TableCell>
                      <TableCell align="right" sx={footCellSx}>{currencyStack(footTotals.total)}</TableCell>
                      <TableCell align="right" sx={{ ...footCellSx, color: "#1f8a70" }}>{currencyStack(footTotals.received)}</TableCell>
                      <TableCell align="right" sx={{ ...footCellSx, color: "#b3261e" }}>{currencyStack(footTotals.outstanding)}</TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </TableContainer>
          </Paper>
        </>
      )}
    </Box>
  );
}
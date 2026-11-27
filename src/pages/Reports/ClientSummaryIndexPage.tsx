import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SearchIcon from "@mui/icons-material/Search";
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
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
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getClientReceiptRows } from "../finance/types/clientReceipt.types";
import { getSaleInvoiceRows } from "../finance/types/saleInvoice.types";

type Totals = Record<string, number[]>; // currency -> amount per aging bucket
type AgingRow = { client: string; currencyTotals: Totals; invoiceCount: number };

/* ---------- design tokens (shared with the Client Summary page) ---------- */
const INK = "#10243a";
const MUTED = "#5f6f81";
const LINE = "#e3e8ee";
const GRID = "#d5dde6"; // table cell borders
const EXCEL_GREEN = "#1d6f42";
const PAPER = "#f6f8fa";
const OVERDUE_RED = "#b3261e";
const FIELD_HEIGHT = 40;
const ALL_OPTION = "__all_values__";

// Aging scale: calm sea-green fading into signal red
const BUCKETS = [
  { label: "Not yet due", csv: "Not Yet Due", color: "#1f8a70" },
  { label: "0 – 15 days", csv: "0 - 15 Days", color: "#8aa12a" },
  { label: "16 – 30 days", csv: "16 - 30 Days", color: "#d9a420" },
  { label: "31 – 60 days", csv: "31 - 60 Days", color: "#e2762b" },
  { label: "61 – 90 days", csv: "61 - 90 Days", color: "#d14a45" },
  { label: "Over 90 days", csv: "More Than 90 Days", color: "#9b1c31" },
];

const numeric = { fontVariantNumeric: "tabular-nums" } as const;

/* ---------- helpers ---------- */
const money = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ageBucket = (dueDate: string, today: Date) => {
  if (!dueDate) return 0;
  const due = new Date(`${dueDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(due.getTime())) return 0;
  const daysPastDue = Math.floor((today.getTime() - due.getTime()) / 86400000);
  if (daysPastDue <= 0) return 0;
  if (daysPastDue <= 15) return 1;
  if (daysPastDue <= 30) return 2;
  if (daysPastDue <= 60) return 3;
  if (daysPastDue <= 90) return 4;
  return 5;
};

/** One "1,000.00 USD" string per currency that has a value > 0. */
const currencyLines = (totals: Totals, pick: (amounts: number[]) => number) =>
  Object.entries(totals)
    .map(([currency, amounts]) => ({ currency, value: pick(amounts) }))
    .filter(({ value }) => value > 0)
    .map(({ currency, value }) => `${money.format(value)} ${currency}`);

const sumAll = (amounts: number[]) => amounts.reduce((sum, amount) => sum + amount, 0);
const sumOverdue = (amounts: number[]) => sumAll(amounts.slice(1)); // everything except "Not Yet Due"

const stackLines = (lines: string[], color?: string): ReactNode =>
  lines.length ? (
    <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", color, ...numeric }}>
      {lines.map((line) => {
        const [amount, currency] = line.split(" ");
        return (
          <Box key={line}>
            {amount} <Box component="span" sx={{ opacity: 0.65, fontSize: "0.85em" }}>{currency}</Box>
          </Box>
        );
      })}
    </Box>
  ) : (
    <Box component="span" sx={{ color: "#a7b2bf" }}>—</Box>
  );

const mergeTotals = (rows: AgingRow[]): Totals => {
  const merged: Totals = {};
  rows.forEach(({ currencyTotals }) =>
    Object.entries(currencyTotals).forEach(([currency, amounts]) => {
      const target = merged[currency] ?? [0, 0, 0, 0, 0, 0];
      amounts.forEach((value, i) => { target[i] += value; });
      merged[currency] = target;
    }),
  );
  return merged;
};

/* ---------- data ---------- */
function buildRows() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const invoices = getSaleInvoiceRows();
  const receipts = new Map(getClientReceiptRows().map((row) => [row.invoiceId, row]));
  const rows = new Map<string, AgingRow>();

  invoices.forEach(({ invoice, preAlert }) => {
    const client = invoice.form.recipient || preAlert.client || "Unknown Client";
    const receipt = receipts.get(invoice.invoiceId);
    const outstanding = Math.max(0, receipt?.outstandingAmount ?? invoice.totalPrice);
    if (outstanding <= 0) return; // fully settled invoices don't belong in an outstanding summary
    const currency = invoice.form.invoiceCurrency || "AED";
    const row = rows.get(client) ?? { client, currencyTotals: {}, invoiceCount: 0 };
    row.invoiceCount += 1;
    const buckets = row.currencyTotals[currency] ?? [0, 0, 0, 0, 0, 0];
    buckets[ageBucket(invoice.form.dueDate, today)] += outstanding;
    row.currencyTotals[currency] = buckets;
    rows.set(client, row);
  });

  return [...rows.values()].sort((a, b) => a.client.localeCompare(b.client));
}

/* ---------- styles ---------- */
const fieldSx = {
  "& .MuiOutlinedInput-root": { minHeight: FIELD_HEIGHT, borderRadius: 2, backgroundColor: "#fff", fontSize: 13 },
};
const headCellSx = {
  backgroundColor: PAPER,
  color: MUTED,
  fontWeight: 600,
  fontSize: 12,
  whiteSpace: "nowrap",
  borderBottom: `2px solid ${INK}`,
  borderRight: `1px solid ${GRID}`,
  py: 1.25,
} as const;
const bodyCellSx = { fontSize: 12.5, whiteSpace: "nowrap", borderBottom: `1px solid ${GRID}`, borderRight: `1px solid ${GRID}`, color: INK, py: 1.1, verticalAlign: "middle" } as const;
const stickyClientSx = { position: "sticky", left: 0 } as const;
const footCellSx = {
  position: "sticky",
  bottom: 0,
  zIndex: 1,
  fontSize: 13,
  fontWeight: 700,
  color: INK,
  whiteSpace: "nowrap",
  backgroundColor: PAPER,
  borderTop: `2px solid ${INK}`,
  borderBottom: "none",
  borderRight: `1px solid ${GRID}`,
  py: 1.25,
} as const;

/* ---------- page ---------- */
export default function ClientSummaryIndexPage() {
  const navigate = useNavigate();
  const [selectedClients, setSelectedClients] = useState<string[]>([]);
  const [searchedClients, setSearchedClients] = useState<string[] | null>(null); // null = not searched yet
  const [rows] = useState(buildRows);
  const clients = useMemo(() => rows.map(({ client }) => client), [rows]);

  const results = useMemo(() => {
    if (searchedClients === null) return [];
    return rows.filter(({ client }) => !searchedClients.length || searchedClients.includes(client));
  }, [rows, searchedClients]);

  const totals = useMemo(() => mergeTotals(results), [results]);
  const totalInvoices = results.reduce((sum, row) => sum + row.invoiceCount, 0);

  const exportExcel = () => {
    if (searchedClients === null) return;
    const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const line = (name: string, t: Totals, count: number) => [
      name,
      ...BUCKETS.map((_, i) => currencyLines(t, (a) => a[i]).join(" + ") || "-"),
      count,
      currencyLines(t, sumAll).join(" + ") || "-",
      currencyLines(t, sumOverdue).join(" + ") || "-",
    ];
    const csv = [
      ["Client Name", ...BUCKETS.map(({ csv: name }) => name), "Total Invoices", "Total Outstanding", "Total Overdue"],
      ...results.map((row) => line(row.client, row.currencyTotals, row.invoiceCount)),
      line("TOTAL", totals, totalInvoices),
    ].map((cells) => cells.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "client-summary.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <Box >
      {/* ---------- header ---------- */}
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, mb: 2.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: INK, letterSpacing: -0.3 }}>Client summary</Typography>
        <Button
          variant="contained"
          disableElevation
          startIcon={<FileDownloadOutlinedIcon />}
          onClick={exportExcel}
          disabled={searchedClients === null || results.length === 0}
          sx={{
            textTransform: "none",
            height: FIELD_HEIGHT,
            px: 2.5,
            borderRadius: 2,
            fontWeight: 600,
            color: "#fff",
            bgcolor: EXCEL_GREEN,
            boxShadow: "0 1px 2px rgba(29,111,66,0.25)",
            "&:hover": { bgcolor: "#155734", boxShadow: "0 2px 6px rgba(29,111,66,0.35)" },
            "&.Mui-disabled": { bgcolor: "#e3e8ee", color: "#9aa7b5", boxShadow: "none" },
          }}
        >
          Export to Excel
        </Button>
      </Box>

      {/* ---------- filter row: label above, no outer box ---------- */}
      <Box sx={{ display: "flex", alignItems: "flex-end", gap: 2, flexWrap: "wrap" }}>
        <Box sx={{ width: 300, maxWidth: "100%" }}>
          <Typography sx={{ fontSize: 12.5, fontWeight: 600, color: INK, mb: 0.5 }}>Client</Typography>
          <Autocomplete
            multiple
            size="small"
            disableCloseOnSelect
            options={[ALL_OPTION, ...clients]}
            value={selectedClients}
            onChange={(_, selected) => setSelectedClients(selected.includes(ALL_OPTION) ? [] : selected)}
            filterOptions={(options, state) => {
              const query = state.inputValue.trim().toLowerCase();
              return [ALL_OPTION, ...options.filter((option) => option !== ALL_OPTION && option.toLowerCase().includes(query))];
            }}
            getOptionLabel={(option) => (option === ALL_OPTION ? "All clients" : option)}
            isOptionEqualToValue={(option, value) => option === value}
            renderOption={(props, option, { selected }) => (
              <li {...props}>
                <Checkbox size="small" sx={{ p: 0.5, mr: 1 }} checked={option === ALL_OPTION ? selectedClients.length === 0 : selected} />
                <ListItemText primary={option === ALL_OPTION ? "All clients" : option} primaryTypographyProps={{ fontSize: 13, fontWeight: option === ALL_OPTION ? 600 : 400 }} />
              </li>
            )}
            renderTags={() => null}
            renderInput={(params) => (
              <TextField {...params} placeholder={selectedClients.length ? `${selectedClients.length} selected` : "All clients"} />
            )}
            sx={{
              ...fieldSx,
              "& .MuiAutocomplete-inputRoot": { flexWrap: "nowrap" },
              "& .MuiAutocomplete-input": { minWidth: "0 !important" },
            }}
          />
        </Box>
        <Button
          variant="contained"
          disableElevation
          startIcon={<SearchIcon />}
          onClick={() => setSearchedClients([...selectedClients])}
          sx={{ height: FIELD_HEIGHT, px: 3, textTransform: "none", borderRadius: 2, bgcolor: INK, "&:hover": { bgcolor: "#1b3a5c" } }}
        >
          Search
        </Button>
      </Box>

      {searchedClients === null && (
        <Box sx={{ textAlign: "center", py: 8, color: MUTED }}>
          <Typography sx={{ fontWeight: 600, color: INK }}>No summary yet</Typography>
          <Typography variant="body2">Choose a client, or leave it as All clients, then press Search.</Typography>
        </Box>
      )}

      {searchedClients !== null && (
        <Paper elevation={2} sx={{ mt: 2, borderRadius: 1, border: `1px solid ${GRID}`, overflow: "hidden" }}>
          <TableContainer sx={{ maxHeight: "calc(100vh - 230px)" }}>
            <Table stickyHeader size="small" sx={{ minWidth: 1400, borderCollapse: "separate", "& .MuiTableCell-root:last-child": { borderRight: 0 } }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...headCellSx, ...stickyClientSx, zIndex: 5, minWidth: 200 }}>Client name</TableCell>
                  {BUCKETS.map(({ label, color }) => (
                    <TableCell key={label} align="right" sx={{ ...headCellSx, minWidth: 130 }}>
                      <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75 }}>
                        <Box component="span" sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: color }} />
                        {label}
                      </Box>
                    </TableCell>
                  ))}
                  <TableCell align="right" sx={{ ...headCellSx, minWidth: 110 }}>Total invoices</TableCell>
                  <TableCell align="right" sx={{ ...headCellSx, minWidth: 150, color: INK }}>Total outstanding</TableCell>
                  <TableCell align="right" sx={{ ...headCellSx, minWidth: 150, color: OVERDUE_RED }}>Total overdue</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {results.map((row) => (
                  <TableRow key={row.client} hover sx={{ "&:last-child td": { borderBottom: 0 }, "&:hover td": { bgcolor: "#f1f5f9" } }}>
                    <TableCell sx={{ ...bodyCellSx, ...stickyClientSx, zIndex: 1, bgcolor: "#fff", fontWeight: 600 }}>
                      <Button
                        variant="text"
                        onClick={() => navigate(`/report/client-summary/${encodeURIComponent(row.client)}`)}
                        sx={{ minWidth: 0, p: 0, color: "primary.main", fontWeight: 600, fontSize: 12.5, textTransform: "none", justifyContent: "flex-start" }}
                      >
                        {row.client}
                      </Button>
                    </TableCell>
                    {BUCKETS.map(({ label }, index) => (
                      <TableCell key={label} align="right" sx={bodyCellSx}>
                        {stackLines(currencyLines(row.currencyTotals, (a) => a[index]))}
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ ...bodyCellSx, ...numeric }}>{row.invoiceCount}</TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {stackLines(currencyLines(row.currencyTotals, sumAll))}
                    </TableCell>
                    <TableCell align="right" sx={{ ...bodyCellSx, fontWeight: 700 }}>
                      {stackLines(currencyLines(row.currencyTotals, sumOverdue), OVERDUE_RED)}
                    </TableCell>
                  </TableRow>
                ))}
                {results.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={BUCKETS.length + 4} align="center" sx={{ py: 6, color: MUTED, borderBottom: 0 }}>
                      No outstanding invoices found for this client.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>

              {results.length > 0 && (
                <TableFooter>
                  <TableRow>
                    <TableCell sx={{ ...footCellSx, ...stickyClientSx, zIndex: 2 }}>Total</TableCell>
                    {BUCKETS.map(({ label }, index) => (
                      <TableCell key={label} align="right" sx={footCellSx}>{stackLines(currencyLines(totals, (a) => a[index]))}</TableCell>
                    ))}
                    <TableCell align="right" sx={{ ...footCellSx, ...numeric }}>{totalInvoices}</TableCell>
                    <TableCell align="right" sx={footCellSx}>{stackLines(currencyLines(totals, sumAll))}</TableCell>
                    <TableCell align="right" sx={{ ...footCellSx, color: OVERDUE_RED }}>{stackLines(currencyLines(totals, sumOverdue), OVERDUE_RED)}</TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </TableContainer>
          <Box sx={{ px: 2, py: 1, borderTop: `1px solid ${GRID}`, bgcolor: "#fff" }}>
            <Typography variant="body2" sx={{ color: MUTED, fontSize: 12.5 }}>
              {results.length} client{results.length === 1 ? "" : "s"} shown
            </Typography>
          </Box>
        </Paper>
      )}
    </Box>
  );
}
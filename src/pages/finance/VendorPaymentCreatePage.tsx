import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import {
  Alert,
  Box,
  Button,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import { useEffect, useMemo, useState, type DragEvent, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readCurrencyMaster, subscribeToCurrencyMaster } from "../master/currency/currencyStore";
import type { VendorPaymentRow } from "./types/vendor.types";

type LocationState = { rows?: VendorPaymentRow[] };

const fieldSx = { "& .MuiOutlinedInput-root": { borderRadius: 1.5, bgcolor: "background.paper" } };
const headCellSx = { fontWeight: 700, whiteSpace: "nowrap", bgcolor: "action.hover", color: "text.secondary" };
const readOnlyTint = (color: "success" | "warning") => ({
  ...fieldSx,
  "& .MuiOutlinedInput-root": {
    ...fieldSx["& .MuiOutlinedInput-root"],
    bgcolor: (theme: Theme) => alpha(theme.palette[color].main, 0.08),
    fontWeight: 700,
  },
});

const fmt = (amount: number) =>
  new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
const money = (amount: number, currency: string) => `${fmt(amount)} ${currency}`;
const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const toUsd = (amount: number, currency: string, rates: Record<string, number>) => {
  const code = currency.toUpperCase();
  const rate = code === "USD" ? 1 : rates[code];
  return rate && rate > 0 ? amount / rate : 0;
};
const outstandingOf = (row: VendorPaymentRow) => Math.max(0, row.amount - (row.paidAmount ?? 0));

/** Sums amounts per currency -> "1,000.00 AED + 500.00 USD" (rows may have mixed currencies). */
const sumByCurrency = (items: { amount: number; currency: string }[]) => {
  const totals: Record<string, number> = {};
  items.forEach(({ amount, currency }) => { totals[currency] = (totals[currency] ?? 0) + amount; });
  const parts = Object.entries(totals).map(([cur, amt]) => money(amt, cur));
  return parts.length ? parts.join(" + ") : "—";
};

function SectionHeader({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", color: "primary.main", borderBottom: "2px solid", borderColor: "divider", pb: 0.75 }}>
      <Box sx={{ display: "flex", mr: 1, "& svg": { color: "primary.main" } }}>{icon}</Box>
      <Typography variant="subtitle2" fontWeight={600}>{title}</Typography>
    </Box>
  );
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Typography variant="caption" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={600} sx={{ wordBreak: "break-word" }}>{value}</Typography>
    </Box>
  );
}

export default function VendorPaymentCreatePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const rows = useMemo(() => (location.state as LocationState | null)?.rows ?? [], [location.state]);
  const [currencies, setCurrencies] = useState(readCurrencyMaster);
  useEffect(() => subscribeToCurrencyMaster(setCurrencies), []);
  const currencyRates = useMemo(() => Object.fromEntries(
    currencies.map((currency) => [currency.code.toUpperCase(), currency.conversion_rate]),
  ), [currencies]);

  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().slice(0, 10));
  const [bank, setBank] = useState("");
  const [reference, setReference] = useState("");
  const [bankCharges, setBankCharges] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);
  const [saved, setSaved] = useState(false);

  // Paying amount is entered in USD, per invoice row. Defaults to the full outstanding (in USD).
  const [paidAmounts, setPaidAmounts] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((row) => [String(row.id), round2(toUsd(outstandingOf(row), row.currency, currencyRates)).toFixed(2)])),
  );

  const vendors = useMemo(() => [...new Set(rows.map((row) => row.vendorName))], [rows]);
  const missingRates = [...new Set(rows
    .filter((row) => row.currency.toUpperCase() !== "USD" && !(currencyRates[row.currency.toUpperCase()] > 0))
    .map((row) => row.currency))];

  // Per-row calculations (all LC figures in USD)
  const calc = useMemo(() => rows.map((row) => {
    const invoiceUsd = toUsd(row.amount, row.currency, currencyRates);
    const paidUsd = toUsd(row.paidAmount ?? 0, row.currency, currencyRates);
    const outstanding = outstandingOf(row);
    const outstandingUsd = toUsd(outstanding, row.currency, currencyRates);
    const paying = Math.min(outstandingUsd, Math.max(0, Number(paidAmounts[String(row.id)] || 0)));
    return { row, invoiceUsd, paidUsd, outstanding, outstandingUsd, paying, balanceUsd: Math.max(0, outstandingUsd - paying) };
  }), [rows, paidAmounts, currencyRates]);

  // Totals
  const totalInvoiceAmount = sumByCurrency(rows.map((r) => ({ amount: r.amount, currency: r.currency })));
  const totalInvoiceUsd = calc.reduce((s, c) => s + c.invoiceUsd, 0);
  const totalPaidUsd = calc.reduce((s, c) => s + c.paidUsd, 0);
  const totalOutstandingUsd = calc.reduce((s, c) => s + c.outstandingUsd, 0);
  const paymentUsd = calc.reduce((s, c) => s + c.paying, 0);
  const remainingUsd = Math.max(0, totalOutstandingUsd - paymentUsd);

  const setPaying = (id: string, value: string, maxUsd: number) => {
    setSaved(false);
    if (value === "") return setPaidAmounts((cur) => ({ ...cur, [id]: "" }));
    const n = Number(value);
    // Clamp to 0..outstanding; otherwise keep exactly what the user is typing (e.g. "12.")
    const next = n < 0 ? "0" : n > maxUsd ? round2(maxUsd).toFixed(2) : value;
    setPaidAmounts((cur) => ({ ...cur, [id]: next }));
  };
  const payFull = () => {
    setSaved(false);
    setPaidAmounts(Object.fromEntries(calc.map((c) => [String(c.row.id), round2(c.outstandingUsd).toFixed(2)])));
  };
  const clearAll = () => {
    setSaved(false);
    setPaidAmounts(Object.fromEntries(calc.map((c) => [String(c.row.id), "0.00"])));
  };

  const addFiles = (incoming: File[]) => setFiles((current) => [...current, ...incoming]);
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const canSave = rows.length > 0 && paymentUsd > 0 && !!paymentDate && missingRates.length === 0;

  return (
    <Box sx={{ width: "100%", maxWidth: 1600, mx: "auto", minWidth: 0 }}>
      {/* Page heading */}
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 1.5, mb: 2 }}>
        <Typography variant="h5" fontWeight={600}>Create Vendor Payment</Typography>
        <Box sx={{ display: "flex", gap: { xs: 1, sm: 2 }, width: { xs: "100%", sm: "auto" } }}>
          <Button variant="outlined" color="error" onClick={() => navigate("/finance/vendor-payment")} sx={{ flex: { xs: 1, sm: "none" } }}>Cancel</Button>
          <Button variant="contained" disabled={!canSave} onClick={() => setSaved(true)} sx={{ flex: { xs: 1, sm: "none" } }}>Save Payment</Button>
        </Box>
      </Box>

      {saved && <Alert severity="success" onClose={() => setSaved(false)} sx={{ mb: 2 }}>Payment details saved for this session.</Alert>}
      {!rows.length && <Alert severity="info" sx={{ mb: 2 }}>No invoices were passed from the table. Return to vendor payments and select one or more invoices.</Alert>}
      {!!missingRates.length && <Alert severity="warning" sx={{ mb: 2 }}>Add a conversion rate for {missingRates.join(", ")} in Currency Master before entering payment amounts.</Alert>}

      {/* Top row: vendor box (left corner) + payment details (right) */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 2fr)" },
          alignItems: "start",
          gap: { xs: 1.5, md: 0.5 },
          mb: 2,
          width: "100%",
        }}
      >
        {/* Vendor details */}
        <Paper elevation={3} sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
          <SectionHeader title="Vendor Details" icon={<BusinessOutlinedIcon sx={{ fontSize: 24 }} />} />
          <Stack spacing={1.25} divider={<Divider flexItem />}>
            <DetailItem label={vendors.length > 1 ? `Vendors (${vendors.length})` : "Vendor"} value={vendors.join(", ") || "—"} />
            
          </Stack>
        </Paper>

        {/* Payment details */}
        <Paper elevation={3} sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
          <SectionHeader title="Payment Details" icon={<PaymentsOutlinedIcon sx={{ fontSize: 24 }} />} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))", md: "repeat(12, minmax(0, 1fr))" }, gap: 1.5, alignItems: "center" }}>
          <TextField fullWidth required label="Payment Date" type="date" size="small" value={paymentDate} onChange={(e) => { setPaymentDate(e.target.value); setSaved(false); }} InputLabelProps={{ shrink: true }} sx={{ ...fieldSx, gridColumn: { md: "span 3" } }} />
          <TextField fullWidth label="Bank" size="small" value={bank} onChange={(e) => setBank(e.target.value)} sx={{ ...fieldSx, gridColumn: { md: "span 3" } }} />
          <TextField fullWidth label="Bank Reference No." size="small" value={reference} onChange={(e) => setReference(e.target.value)} sx={{ ...fieldSx, gridColumn: { md: "span 3" } }} />
          <TextField fullWidth label="Bank Charges (USD)" type="number" size="small" value={bankCharges} onChange={(e) => setBankCharges(e.target.value)} inputProps={{ min: 0, step: "0.01" }} sx={{ ...fieldSx, gridColumn: { md: "span 3" } }} />
          <TextField fullWidth label="Paid LC Amount (USD)" size="small" value={fmt(paymentUsd)} InputProps={{ readOnly: true }} sx={{ ...readOnlyTint("success"), gridColumn: { md: "span 3" } }} />
          <TextField fullWidth label="Outstanding LC Amount (USD)" size="small" value={fmt(remainingUsd)} InputProps={{ readOnly: true }} sx={{ ...readOnlyTint("warning"), gridColumn: { md: "span 3" } }} />
          <TextField fullWidth label="Description" size="small" value={description} onChange={(e) => setDescription(e.target.value)} multiline minRows={1} sx={{ ...fieldSx, gridColumn: { xs: "1 / -1", md: "span 6" } }} />

            {/* Documents drop zone */}
            <Box
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              sx={{
                gridColumn: "1 / -1",
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 1.5,
                px: 1.5,
                py: 1,
                borderRadius: 1.5,
                border: "1px dashed",
                borderColor: dragging ? "primary.main" : "divider",
                bgcolor: dragging ? (t) => alpha(t.palette.primary.main, 0.06) : "transparent",
              }}
            >
              <Button component="label" size="small" variant={files.length ? "outlined" : "contained"} startIcon={files.length ? <CheckCircleIcon /> : <CloudUploadOutlinedIcon />} sx={{ textTransform: "none", whiteSpace: "nowrap" }}>
                {files.length ? `Documents (${files.length})` : "Upload Documents"}
                <input hidden type="file" multiple onChange={(event) => { addFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
              </Button>
              <Typography variant="caption" color="text.secondary">or drag and drop files here</Typography>
            </Box>
            {!!files.length && (
              <Stack direction="row" useFlexGap flexWrap="wrap" gap={1} sx={{ gridColumn: "1 / -1" }}>
                {files.map((file, index) => (
                  <Box key={`${file.name}-${index}`} sx={{ display: "flex", alignItems: "center", gap: 0.5, border: "1px solid", borderColor: "divider", bgcolor: "background.paper", borderRadius: 1.5, px: 1, py: 0.25, maxWidth: 280 }}>
                    <InsertDriveFileIcon fontSize="small" color="action" />
                    <Tooltip title={file.name}><Typography variant="caption" noWrap sx={{ maxWidth: 210 }}>{file.name}</Typography></Tooltip>
                    <IconButton size="small" aria-label={`Remove ${file.name}`} onClick={() => setFiles((cur) => cur.filter((_, i) => i !== index))}><DeleteOutlineIcon fontSize="small" /></IconButton>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        </Paper>
      </Box>

      {/* Bottom: invoice details, row by row */}
      <Paper elevation={3} sx={{ overflow: "hidden", minWidth: 0, width: "100%", mb: 3 }}>
          <Box sx={{ p: 1.5, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1.5, flexWrap: "wrap" }}>
          <Box sx={{ flex: 1, minWidth: { xs: "100%", sm: 220 } }}>
              <SectionHeader title="Invoice Details" icon={<ReceiptLongOutlinedIcon sx={{ fontSize: 24 }} />} />
            </Box>
            <Stack direction="row" spacing={1} flexShrink={0} sx={{ width: { xs: "100%", sm: "auto" } }}>
              <Button size="small" variant="contained" onClick={payFull} disabled={!rows.length} sx={{ flex: { xs: 1, sm: "none" }, textTransform: "none", whiteSpace: "nowrap" }}>Pay full outstanding</Button>
              <Button size="small" color="error" variant="contained" onClick={clearAll} disabled={!rows.length} sx={{ flex: { xs: 1, sm: "none" }, textTransform: "none" }}>Clear</Button>
            </Stack>
          </Box>

        <Box sx={{ overflowX: "auto", borderTop: "1px solid", borderColor: "divider" }}>
          <Table size="small" sx={{ minWidth: 1250, "& td, & th": { py: 1 }, "& tbody tr:hover": { bgcolor: "action.hover" } }}>
            <TableHead>
              <TableRow>
                <TableCell sx={headCellSx}>Vendor</TableCell>
                <TableCell sx={headCellSx}>Invoice No.</TableCell>
                <TableCell sx={headCellSx}>Manifest No.</TableCell>
                <TableCell align="right" sx={headCellSx}>Invoice Amount</TableCell>
                <TableCell align="right" sx={headCellSx}>Invoice LC</TableCell>
                <TableCell align="right" sx={headCellSx}>Paid LC</TableCell>
                <TableCell align="right" sx={headCellSx}>Outstanding LC</TableCell>
                <TableCell align="right" sx={{ ...headCellSx, minWidth: 170 }}>Paying Amount</TableCell>
                <TableCell align="right" sx={headCellSx}>Balance</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {calc.map(({ row, invoiceUsd, paidUsd, outstandingUsd, balanceUsd }) => {
                const id = String(row.id);
                return (  
                  <TableRow key={id}>
                    <TableCell>{row.vendorName}</TableCell>
                    <TableCell sx={{ fontWeight: 600 }}>{row.invoiceNo}</TableCell>
                    <TableCell>{row.manifestNo || "—"}</TableCell>
                    <TableCell align="right">{money(row.amount, row.currency)}</TableCell>
                    <TableCell align="right">{money(invoiceUsd, "USD")}</TableCell>
                    <TableCell align="right">{money(paidUsd, "USD")}</TableCell>
                    <TableCell align="right">{money(outstandingUsd, "USD")}</TableCell>
                    <TableCell align="right">
                      <TextField
                        type="number"
                        size="small"
                        value={paidAmounts[id] ?? "0"}
                        onChange={(e) => setPaying(id, e.target.value, outstandingUsd)}
                        onBlur={() => setPaidAmounts((cur) => ({ ...cur, [id]: Number(cur[id] || 0).toFixed(2) }))}
                        inputProps={{ min: 0, max: round2(outstandingUsd), step: "0.01", style: { textAlign: "right" } }}
                        InputProps={{ endAdornment: <InputAdornment position="end">USD</InputAdornment> }}
                        sx={{ width: 160, ...fieldSx }}
                      />
                    </TableCell>
                    <TableCell align="right" sx={{ fontWeight: 600, color: balanceUsd > 0 ? "warning.main" : "success.main" }}>
                      {money(balanceUsd, "USD")}
                    </TableCell>
                  </TableRow>
                );
              })}
              {!rows.length && (
                <TableRow><TableCell colSpan={9} align="center" sx={{ py: 4 }}>No invoices selected.</TableCell></TableRow>
              )}
            </TableBody>
            {!!rows.length && (
              <TableFooter>
                <TableRow sx={{ "& td": { fontWeight: 700, bgcolor: "action.hover", borderTop: "2px solid", borderColor: "divider", color: "text.primary" } }}>
                  <TableCell colSpan={3}>Total</TableCell>
                  <TableCell align="right">{totalInvoiceAmount}</TableCell>
                  <TableCell align="right">{money(totalInvoiceUsd, "USD")}</TableCell>
                  <TableCell align="right">{money(totalPaidUsd, "USD")}</TableCell>
                  <TableCell align="right">{money(totalOutstandingUsd, "USD")}</TableCell>
                  <TableCell align="right">{money(paymentUsd, "USD")}</TableCell>
                  <TableCell align="right">{money(remainingUsd, "USD")}</TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </Box>
      </Paper>
    </Box>
  );
}

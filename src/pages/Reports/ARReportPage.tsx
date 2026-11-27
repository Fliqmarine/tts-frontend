import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import SearchIcon from "@mui/icons-material/Search";
import {
  Alert,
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
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import { getClientReceiptRows } from "../finance/types/clientReceipt.types";
import { getSaleInvoiceRows, type SaleInvoiceRow } from "../finance/types/saleInvoice.types";

type Filters = { clients: string[]; fromDate: string; toDate: string };
type ReportRow = {
  id: string;
  client: string;
  vessel: string;
  poNo: string;
  manifestNo: string;
  manifestCount: number;
  invoiceNo: string;
  currency: string;
  invoiceAmount: number;
  invoiceDate: string;
  creditTerms: string;
  dueDate: string;
  overdueDays: number;
  paymentStatus: string;
  receiptDate: string;
  amountCredited: number;
  bankRef: string;
  clientRef: string;
  bankCharges: string;
  commissionAmount: number;
  commissionLocal: number;
  commissionUsd: string;
  commissionParty: string;
  commissionPaidDate: string;
  commissionBank: string;
  commissionBankRef: string;
  insuranceAmount: string;
  clientRefNo: string;
  invoiceSentDate: string;
  handcarryExp: string;
  invoiceType: string;
  comments: string;
  pic: string;
};

/* ---------- constants ---------- */
const ALL_OPTION = "__all_values__";
const emptyFilters: Filters = { clients: [], fromDate: "", toDate: "" };
const FIELD_HEIGHT = 36;
const HEAD_ROW_HEIGHT = 30;

/* ---------- helpers ---------- */
const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
const joinOrDash = (values: string[]) => unique(values).join(", ") || "—";
const dash = (value?: string) => value || "—";
const isPaid = (status: string) => /paid|receiv/i.test(status);

const daysOverdue = (dueDate: string) => {
  if (!dueDate) return 0;
  const due = new Date(`${dueDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(due.getTime())) return 0;
  const today = new Date(); // computed per call so a long-open tab never goes stale
  today.setHours(0, 0, 0, 0);
  return Math.max(0, Math.floor((today.getTime() - due.getTime()) / 86400000));
};

const displayDate = (value: string) => {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return y && m && d ? `${d}-${m}-${y}` : value;
};
const fmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const amount = (value: number) => fmt.format(value);
const optAmount = (value: number) => (value ? fmt.format(value) : "—"); // 0 shows as dash

/* ---------- groups & columns ---------- */
type Kind = "text" | "amount";
type Column = {
  label: string;
  kind?: Kind;
  minWidth?: number;
  get: (row: ReportRow) => string | number; // plain value (table + CSV)
  cell?: (row: ReportRow) => ReactNode;      // optional rich rendering
};
type Group = { name: string; top: string; sub: string; bg: string; columns: Column[] };

const statusChip = (status: string) => {
  const color = isPaid(status) ? "success" : /partial/i.test(status) ? "info" : /overdue/i.test(status) ? "error" : "warning";
  return <Chip size="small" label={status} color={color} variant="outlined" sx={{ height: 22, fontSize: 11, fontWeight: 600 }} />;
};

const groups: Group[] = [
  { name: "CLIENT INFORMATION", top: "#000000", sub: "#6b6b6b", bg: "rgba(128,128,128,0.10)", columns: [
    { label: "Client Name", minWidth: 200, get: (r) => r.client },
    { label: "Vessel", minWidth: 150, get: (r) => r.vessel },
    { label: "PO No", minWidth: 110, get: (r) => r.poNo },
    { label: "Manifest No", minWidth: 150, get: (r) => r.manifestNo },
    { label: "Manifest Count", get: (r) => r.manifestCount },
  ] },
  { name: "INVOICING DETAILS", top: "#1a5a8a", sub: "#1f78b4", bg: "rgba(31,120,180,0.10)", columns: [
    { label: "Invoice No", minWidth: 130, get: (r) => r.invoiceNo },
    { label: "Currency", get: (r) => r.currency },
    { label: "Invoice Amount", kind: "amount", minWidth: 120, get: (r) => amount(r.invoiceAmount) },
    { label: "Invoice Date", get: (r) => displayDate(r.invoiceDate) },
    { label: "Credit Terms", get: (r) => dash(r.creditTerms) },
    { label: "Due Date", get: (r) => displayDate(r.dueDate) },
    {
      label: "Overdue Days",
      get: (r) => r.overdueDays,
      cell: (r) => (
        <Box component="span" sx={r.overdueDays > 0 ? { color: "error.main", fontWeight: 700 } : undefined}>{r.overdueDays}</Box>
      ),
    },
  ] },
  { name: "PAYMENT DETAILS", top: "#1b5e3b", sub: "#1f8a4c", bg: "rgba(31,138,76,0.10)", columns: [
    { label: "Payment Status", minWidth: 120, get: (r) => r.paymentStatus, cell: (r) => statusChip(r.paymentStatus) },
    { label: "Date of Receipt", get: (r) => displayDate(r.receiptDate) },
    { label: "Amount Credited", kind: "amount", minWidth: 120, get: (r) => optAmount(r.amountCredited) },
    { label: "Bank Ref", minWidth: 120, get: (r) => dash(r.bankRef) },
    { label: "Client Ref", minWidth: 120, get: (r) => dash(r.clientRef) },
    { label: "Bank Charges", get: (r) => r.bankCharges },
  ] },
  { name: "CLIENT COMMISSION", top: "#845500", sub: "#b07a14", bg: "rgba(176,122,20,0.10)", columns: [
    { label: "Commission Amount", kind: "amount", minWidth: 130, get: (r) => optAmount(r.commissionAmount) },
    { label: "Commission Local Amount", kind: "amount", minWidth: 150, get: (r) => optAmount(r.commissionLocal) },
    { label: "Commission USD", get: (r) => r.commissionUsd },
    { label: "Commission Party", minWidth: 140, get: (r) => dash(r.commissionParty) },
    { label: "Commission Paid Date", get: (r) => displayDate(r.commissionPaidDate) },
    { label: "Bank Name", minWidth: 120, get: (r) => dash(r.commissionBank) },
    { label: "Bank Statement Ref", minWidth: 140, get: (r) => dash(r.commissionBankRef) },
  ] },
  { name: "OTHER INFO", top: "#653c72", sub: "#8a58a0", bg: "rgba(138,88,160,0.10)", columns: [
    { label: "Insurance Amount", get: (r) => r.insuranceAmount },
    { label: "Client Ref No", minWidth: 120, get: (r) => dash(r.clientRefNo) },
    { label: "Invoice Sent Date", get: (r) => displayDate(r.invoiceSentDate) },
    { label: "Handcarry Exp", get: (r) => dash(r.handcarryExp) },
    { label: "Invoice Type", minWidth: 120, get: (r) => r.invoiceType },
    { label: "Comments", minWidth: 180, get: (r) => dash(r.comments) },
    { label: "PIC", get: (r) => dash(r.pic) },
  ] },
];

const flatColumns = groups.flatMap((group) => group.columns.map((column) => ({ group, column })));

/* ---------- styles ---------- */
// "&&" raises specificity so theme / stickyHeader defaults can't override the colours
const headColor = (bg: string) => ({ "&&": { backgroundColor: bg, backgroundImage: "none", color: "#fff" } });
const headCellBase = {
  fontWeight: 700,
  fontSize: 11,
  whiteSpace: "nowrap",
  textAlign: "center",
  height: HEAD_ROW_HEIGHT,
  boxSizing: "border-box",
  py: 0,
  borderRight: "1px solid rgba(255,255,255,0.25)",
} as const;
const bodyCellSx = { fontSize: 12, whiteSpace: "nowrap", borderRight: "1px solid", borderColor: "divider", verticalAlign: "middle" } as const;

const fieldSx = {
  "& .MuiOutlinedInput-root": { height: FIELD_HEIGHT, boxSizing: "border-box", borderRadius: 2, backgroundColor: "background.paper", fontSize: 13 },
  "& .MuiOutlinedInput-input": { height: "100%", boxSizing: "border-box", padding: "0 14px" },
};

/* ---------- data ---------- */
function buildReportRows(saleRows: SaleInvoiceRow[]): ReportRow[] {
  const receipts = getClientReceiptRows();
  const receiptByInvoice = new Map(receipts.map((receipt) => [receipt.invoiceId, receipt]));
  return saleRows.map(({ preAlert, invoice, type }) => {
    const receipt = receiptByInvoice.get(invoice.invoiceId);
    const subInvoices = invoice.subInvoices;
    const invoiceDate = invoice.form.invoiceDate;
    const dueDate = invoice.form.dueDate;
    const paymentStatus = receipt?.status ?? (invoice.status === "Paid" ? "Received" : invoice.status);
    return {
      id: invoice.invoiceId,
      client: invoice.form.recipient || preAlert.client || "—",
      vessel: joinOrDash(subInvoices.flatMap(({ vessels }) => vessels).concat(preAlert.vessel ?? "")),
      poNo: dash(invoice.form.clientPoNumber),
      manifestNo: joinOrDash(subInvoices.map(({ manifestNo }) => manifestNo).concat(preAlert.manifestNumber)),
      manifestCount: unique(subInvoices.map(({ manifestNo }) => manifestNo)).length,
      invoiceNo: invoice.invoiceNo,
      currency: invoice.form.invoiceCurrency || "AED",
      invoiceAmount: invoice.totalPrice,
      invoiceDate,
      creditTerms: invoice.form.paymentTerms,
      dueDate,
      overdueDays: isPaid(paymentStatus) ? 0 : daysOverdue(dueDate), // paid invoices are never overdue
      paymentStatus,
      receiptDate: receipt?.receiptDate ?? "",
      amountCredited: receipt?.receivedAmount ?? 0,
      bankRef: receipt?.bankRefNo ?? "",
      clientRef: receipt?.clientBankRefNo ?? "",
      bankCharges: "—",
      commissionAmount: invoice.specialCommission ?? 0,
      commissionLocal: invoice.specialCommission ?? 0,
      commissionUsd: "—",
      commissionParty: "",
      commissionPaidDate: "",
      commissionBank: "",
      commissionBankRef: "",
      insuranceAmount: "—",
      clientRefNo: joinOrDash(subInvoices.map(({ clientRef }) => clientRef)),
      invoiceSentDate: "",
      handcarryExp: "",
      invoiceType: type === "main" ? "Main Invoice" : "Extra Invoice",
      comments: invoice.form.notes || preAlert.remarks || "",
      pic: preAlert.keyAccountManager ?? "",
    };
  });
}

/* ---------- page ---------- */
export default function ARReportPage() {
  const [filters, setFilters] = useState<Filters>(emptyFilters);
  const [appliedFilters, setAppliedFilters] = useState<Filters | null>(null);
  const [initialData] = useState(() => {
    try {
      return { rows: buildReportRows(getSaleInvoiceRows()), error: "" };
    } catch (error) {
      console.error("Could not load AR report data.", error);
      return {
        rows: [] as ReportRow[],
        error: error instanceof Error ? error.message : "Could not load AR report data.",
      };
    }
  });
  const rows = initialData.rows;
  const clientOptions = useMemo(() => unique(rows.map(({ client }) => client)).sort(), [rows]);
  const invalidRange = Boolean(filters.fromDate && filters.toDate && filters.fromDate > filters.toDate);

  const results = useMemo(() => {
    if (!appliedFilters) return [];
    return rows.filter((row) => {
      const date = row.invoiceDate.slice(0, 10);
      return (!appliedFilters.clients.length || appliedFilters.clients.includes(row.client)) &&
        (!appliedFilters.fromDate || date >= appliedFilters.fromDate) &&
        (!appliedFilters.toDate || date <= appliedFilters.toDate);
    });
  }, [rows, appliedFilters]);

  const exportExcel = () => {
    if (!appliedFilters) return;
    const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const csv = [
      ["#", ...flatColumns.map(({ column }) => column.label)].map(csvCell).join(","),
      ...results.map((row, i) => [i + 1, ...flatColumns.map(({ column }) => column.get(row))].map(csvCell).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "ar-report.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const clientSelect = (
    <Autocomplete
      multiple
      disableCloseOnSelect
      options={[ALL_OPTION, ...clientOptions]}
      value={filters.clients}
      onChange={(_, selected) => setFilters((current) => ({ ...current, clients: selected.includes(ALL_OPTION) ? [] : selected }))}
      filterOptions={(options, state) => {
        const query = state.inputValue.trim().toLowerCase();
        return [ALL_OPTION, ...options.filter((option) => option !== ALL_OPTION && option.toLowerCase().includes(query))];
      }}
      getOptionLabel={(option) => (option === ALL_OPTION ? "All clients" : option)}
      isOptionEqualToValue={(option, value) => option === value}
      renderOption={(props, option, { selected }) => (
        <li {...props}>
          <Checkbox size="small" checked={option === ALL_OPTION ? filters.clients.length === 0 : selected} />
          <ListItemText primary={option === ALL_OPTION ? "All clients" : option} />
        </li>
      )}
      renderTags={() => null}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Client"
          placeholder={filters.clients.length ? `${filters.clients.length} selected` : "All clients"}
          size="small"
          InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
        />
      )}
      sx={{
        ...fieldSx,
        width: 220,
        flex: "0 0 220px",
        "& .MuiAutocomplete-inputRoot": { flexWrap: "nowrap", padding: "0 32px 0 14px !important" },
        "& .MuiAutocomplete-input": { minWidth: "0 !important", padding: "0 !important" },
        "& .MuiAutocomplete-endAdornment": { top: "50%", transform: "translateY(-50%)", right: 6 },
      }}
    />
  );

  return (
    <Box>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
        <Typography variant="h5" sx={{ fontWeight: 700 }}>AR Report</Typography>
        <Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} onClick={exportExcel} disabled={!appliedFilters || results.length === 0} sx={{ textTransform: "none" }}>
          Export Excel
        </Button>
      </Box>

      {initialData.error && <Alert severity="error" sx={{ mt: 2 }}>{initialData.error}</Alert>}

      <Box sx={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: 1, overflowX: "auto", py: 2 }}>
        {clientSelect}
        <TextField
          label="From Date" type="date" size="small" value={filters.fromDate}
          onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value }))}
          slotProps={{ inputLabel: { shrink: true } }} error={invalidRange}
          sx={{ ...fieldSx, width: 180, flex: "0 0 180px" }}
        />
        <TextField
          label="To Date" type="date" size="small" value={filters.toDate}
          onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value }))}
          slotProps={{ inputLabel: { shrink: true } }} error={invalidRange}
          sx={{ ...fieldSx, width: 180, flex: "0 0 180px" }}
        />
        <Button
          variant="contained" startIcon={<SearchIcon />} disabled={invalidRange}
          onClick={() => setAppliedFilters({ ...filters })}
          sx={{ flexShrink: 0, height: FIELD_HEIGHT, textTransform: "none", borderRadius: 2 }}
        >
          Search
        </Button>
        {invalidRange && <Typography variant="caption" color="error" sx={{ flexShrink: 0 }}>From Date must be before To Date</Typography>}
      </Box>

      {!appliedFilters && (
        <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
          Choose your filters and click Search to view the report.
        </Typography>
      )}

      {appliedFilters && (
        <Paper variant="outlined" sx={{ overflow: "hidden" }}>
          <TableContainer sx={{ maxHeight: "calc(100vh - 270px)" }}>
            <Table stickyHeader size="small" sx={{ borderCollapse: "separate" }}>
              <TableHead>
                {/* Row 1: main headers */}
                <TableRow>
                  <TableCell
                    rowSpan={2}
                    sx={{ ...headCellBase, ...headColor("#333"), position: "sticky", left: 0, top: 0, zIndex: 5, minWidth: 48 }}
                  >
                    #
                  </TableCell>
                  {groups.map((group) => (
                    <TableCell
                      key={group.name}
                      colSpan={group.columns.length}
                      sx={{ ...headCellBase, ...headColor(group.top), position: "sticky", top: 0, zIndex: 4, letterSpacing: 2 }}
                    >
                      {group.name}
                    </TableCell>
                  ))}
                </TableRow>
                {/* Row 2: column names */}
                <TableRow>
                  {flatColumns.map(({ group, column }) => (
                    <TableCell
                      key={`${group.name}-${column.label}`}
                      sx={{ ...headCellBase, ...headColor(group.sub), position: "sticky", top: HEAD_ROW_HEIGHT, zIndex: 3, minWidth: column.minWidth }}
                    >
                      {column.label}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {results.map((row, index) => (
                  <TableRow key={row.id} sx={{ "&:hover td": { filter: "brightness(0.93)" } }}>
                    <TableCell
                      align="center"
                      sx={{
                        ...bodyCellSx,
                        position: "sticky",
                        left: 0,
                        zIndex: 1,
                        // solid base + tint so scrolled content never shows through the sticky column
                        bgcolor: "background.paper",
                        backgroundImage: `linear-gradient(${groups[0].bg}, ${groups[0].bg})`,
                      }}
                    >
                      {index + 1}
                    </TableCell>
                    {flatColumns.map(({ group, column }) => (
                      <TableCell
                        key={`${row.id}-${group.name}-${column.label}`}
                        align={column.kind === "amount" ? "right" : "center"}
                        sx={{ ...bodyCellSx, bgcolor: group.bg }}
                      >
                        {column.cell ? column.cell(row) : column.get(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
                {results.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={flatColumns.length + 1} align="center" sx={{ py: 4, color: "text.secondary" }}>
                      No AR invoices match these filters.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
          <Box sx={{ px: 2, py: 1, borderTop: 1, borderColor: "divider" }}>
            <Typography variant="body2" color="text.secondary">
              {results.length} invoice{results.length === 1 ? "" : "s"} found
            </Typography>
          </Box>
        </Paper>
      )}
    </Box>
  );
}
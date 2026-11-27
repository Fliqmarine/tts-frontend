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
    TableHead,
    TableRow,
    TextField,
    Typography,
} from "@mui/material";
import { useMemo, useState } from "react";
import { DEMO_VENDORS } from "../master/vendors/vendorData";
import { demoVendorInvoices } from "../finance/components/VendorInvoiceTable";
import { getVendorInvoiceRows, type VendorInvoiceRow } from "../finance/types/vendor.types";

type ReportFilters = {
    vendor: string[];
    fromDate: string;
    toDate: string;
    status: string[];
    invoiceFromDate: string;
    invoiceToDate: string;
};

const emptyFilters: ReportFilters = {
    vendor: [],
    fromDate: "",
    toDate: "",
    status: [],
    invoiceFromDate: "",
    invoiceToDate: "",
};

const FIELD_WIDTH = 225;
const FIELD_HEIGHT = 36;
const fieldSx = {
    width: FIELD_WIDTH,
    flex: `0 0 ${FIELD_WIDTH}px`,
    "& .MuiOutlinedInput-root": {
        height: FIELD_HEIGHT,
        boxSizing: "border-box",
        borderRadius: 2,
        backgroundColor: "background.paper",
        fontSize: 13,
    },
    "& .MuiOutlinedInput-input": { height: "100%", boxSizing: "border-box", padding: "0 14px" },
};

const ALL_OPTION = "__all_values__";

/* ---------- extra fields used by the new layout ----------
   If these names don't exist on VendorInvoiceRow, add them to the type
   (or change the names below to match your real fields). */
type ReportRow = VendorInvoiceRow & {
    usdAmount?: number;          // Invoice Value in USD/AED
    jobInvoiceNos?: string[];    // TL-TTS-INV-xxxx (can be many per row)
    splitAmounts?: number[];     // Vendor Invoice Split (matches jobInvoiceNos)
    totalSplitValue?: number;
    jobInvoiceDates?: string[];
    bankName?: string;
    bankRef?: string;
    paymentDate?: string;
    remarks?: string;
    pic?: string;
};

type GroupKey = "vendor" | "job" | "payment";

const GROUPS: Record<GroupKey, { label: string; top: string; sub: string; bg: string }> = {
    vendor: { label: "VENDOR DETAILS", top: "#000000", sub: "#6b6b6b", bg: "rgba(128,128,128,0.10)" },
    job: { label: "JOB DETAILS", top: "#1a5a8a", sub: "#1f78b4", bg: "rgba(31,120,180,0.10)" },
    payment: { label: "PAYMENT DETAILS", top: "#1b5e3b", sub: "#1f8a4c", bg: "rgba(31,138,76,0.10)" },
};

const displayDate = (date?: string) => {
    if (!date) return "—";
    const [y, m, d] = date.slice(0, 10).split("-");
    return y && m && d ? `${d}-${m}-${y}` : date;
};
const displayAmount = (amount?: number) =>
    amount == null || amount === 0 && false
        ? "—"
        : new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
const dash = (v?: string | number) => (v === undefined || v === null || v === "" ? "-" : v);

/* Renders several values stacked in one cell (like the split rows in the image) */
const stack = (items: (string | number)[] | undefined, fallback?: string | number) => {
    const list = items?.length ? items : fallback !== undefined && fallback !== "" ? [fallback] : [];
    if (!list.length) return "-";
    return (
        <Box sx={{ display: "flex", flexDirection: "column" }}>
            {list.map((item, i) => (
                <Box key={i} sx={{ py: 0.5, borderTop: i ? "1px solid" : "none", borderColor: "divider" }}>{item}</Box>
            ))}
        </Box>
    );
};

type Column = {
    label: string;
    group: GroupKey;
    align?: "left" | "right" | "center";
    minWidth?: number;
    render: (row: ReportRow, index: number) => React.ReactNode;
    csv: (row: ReportRow, index: number) => string | number | undefined;
};

const columns: Column[] = [
    // ---- VENDOR DETAILS ----
    { label: "Vendor Name", group: "vendor", align: "center", minWidth: 200, render: (r) => r.vendorName, csv: (r) => r.vendorName },
    { label: "Invoice No", group: "vendor", align: "center", minWidth: 140, render: (r) => r.invoiceNo, csv: (r) => r.invoiceNo },
    { label: "Inv Date", group: "vendor", align: "center", render: (r) => displayDate(r.invoiceDate), csv: (r) => displayDate(r.invoiceDate) },
    { label: "Due Date", group: "vendor", align: "center", render: (r) => displayDate(r.overdueDate), csv: (r) => displayDate(r.overdueDate) },
    { label: "Currency", group: "vendor", align: "center", render: (r) => r.currency, csv: (r) => r.currency },
    { label: "Invoice Value (Local Currency)", group: "vendor", align: "center", render: (r) => displayAmount(r.purchaseAmount), csv: (r) => r.purchaseAmount },
    { label: "GST", group: "vendor", align: "center", render: (r) => r.gstAmount ?? 0, csv: (r) => r.gstAmount ?? 0 },
    { label: "Invoice Value in USD/AED", group: "vendor", align: "center", render: (r) => displayAmount(r.usdAmount ?? r.finalAmount), csv: (r) => r.usdAmount ?? r.finalAmount },

    // ---- JOB DETAILS ----
    { label: "Manifest No", group: "job", align: "center", minWidth: 130, render: (r) => r.manifestNo, csv: (r) => r.manifestNo },
    { label: "Invoice No", group: "job", align: "center", minWidth: 130, render: (r) => stack(r.jobInvoiceNos), csv: (r) => r.jobInvoiceNos?.join(" | ") },
    { label: "Vendor Invoice Split", group: "job", align: "center", render: (r) => stack(r.splitAmounts?.map(displayAmount), displayAmount(r.finalAmount)), csv: (r) => r.splitAmounts?.join(" | ") ?? r.finalAmount },
    { label: "Total Split Value", group: "job", align: "center", render: (r) => displayAmount(r.totalSplitValue ?? r.finalAmount), csv: (r) => r.totalSplitValue ?? r.finalAmount },
    { label: "Invoice Date", group: "job", align: "center", minWidth: 100, render: (r) => stack(r.jobInvoiceDates?.map(displayDate), displayDate(r.invoiceDate)), csv: (r) => r.jobInvoiceDates?.map(displayDate).join(" | ") ?? displayDate(r.invoiceDate) },

    // ---- PAYMENT DETAILS ----
    { label: "Payment Status", group: "payment", align: "center", render: (r) => r.status, csv: (r) => r.status },
    { label: "Paid Amount", group: "payment", align: "center", render: (r) => (r.paidAmount ? displayAmount(r.paidAmount) : "-"), csv: (r) => r.paidAmount },
    { label: "Bank Name", group: "payment", align: "center", render: (r) => dash(r.bankName), csv: (r) => r.bankName },
    { label: "Bank Ref", group: "payment", align: "center", render: (r) => dash(r.bankRef), csv: (r) => r.bankRef },
    { label: "Payment Date", group: "payment", align: "center", render: (r) => (r.paymentDate ? displayDate(r.paymentDate) : "-"), csv: (r) => r.paymentDate },
    { label: "Remarks", group: "payment", align: "center", render: (r) => dash(r.remarks), csv: (r) => r.remarks },
    { label: "PIC", group: "payment", align: "center", render: (r) => dash(r.pic), csv: (r) => r.pic },
];

const groupCounts = (Object.keys(GROUPS) as GroupKey[]).map((key) => ({
    key,
    count: columns.filter((c) => c.group === key).length,
}));

const dateInRange = (date: string | undefined, from: string, to: string) => {
    const value = date?.slice(0, 10) ?? "";
    if (!value && (from || to)) return false;
    return (!from || value >= from) && (!to || value <= to);
};

const GROUP_ROW_HEIGHT = 28;
// "&&" raises specificity so the theme's table-head / stickyHeader styles can't override our colours
const headColor = (bg: string) => ({ "&&": { backgroundColor: bg, backgroundImage: "none", color: "#fff" } });
const headCellBase = {
    color: "#fff",
    fontWeight: 700,
    fontSize: 11,
    whiteSpace: "nowrap",
    textAlign: "center",
    borderRight: "1px solid rgba(255,255,255,0.25)",
    py: 0.75,
} as const;
const bodyCellSx = { fontSize: 12, borderRight: "1px solid", borderColor: "divider", verticalAlign: "middle" } as const;

export default function APReportPage() {
    const [filters, setFilters] = useState<ReportFilters>(emptyFilters);
    const [appliedFilters, setAppliedFilters] = useState<ReportFilters | null>(null);
    const rows = useMemo(() => {
        const savedRows = getVendorInvoiceRows();
        return (savedRows.length ? savedRows : demoVendorInvoices) as ReportRow[];
    }, []);
    const vendors = [...new Set([...DEMO_VENDORS.map(({ vendorName }) => vendorName), ...rows.map(({ vendorName }) => vendorName)])].sort();
    const statuses = [...new Set(rows.map(({ status }) => status))].sort();
    const results = useMemo(() => {
        if (!appliedFilters) return [];
        return rows.filter((row) =>
            (!appliedFilters.vendor.length || appliedFilters.vendor.includes(row.vendorName)) &&
            (!appliedFilters.status.length || appliedFilters.status.includes(row.status)) &&
            dateInRange(row.accrualDate ?? row.invoiceDate, appliedFilters.fromDate, appliedFilters.toDate) &&
            dateInRange(row.invoiceDate, appliedFilters.invoiceFromDate, appliedFilters.invoiceToDate),
        );
    }, [rows, appliedFilters]);

    const exportExcel = () => {
        if (!appliedFilters) return;
        const csvCell = (value: string | number | undefined) => `"${String(value ?? "").replaceAll('"', '""')}"`;
        const csv = [
            ["#", ...columns.map(({ label }) => label)].map(csvCell).join(","),
            ...results.map((row, i) => [i + 1, ...columns.map(({ csv }) => csv(row, i))].map(csvCell).join(",")),
        ].join("\r\n");
        const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "ap-report.csv";
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 0);
    };

    const searchableSelect = (key: "vendor" | "status", label: string, choices: string[]) => {
        const options = [ALL_OPTION, ...choices];
        return (
            <Autocomplete
                multiple
                disableCloseOnSelect
                options={options}
                value={filters[key]}
                onChange={(_, selected) => setFilters((current) => ({
                    ...current,
                    [key]: selected.includes(ALL_OPTION) ? [] : selected,
                }))}
                filterOptions={(available, state) => {
                    const query = state.inputValue.trim().toLowerCase();
                    return [ALL_OPTION, ...available.filter((option) => option !== ALL_OPTION && option.toLowerCase().includes(query))];
                }}
                getOptionLabel={(option) => option === ALL_OPTION ? "All values" : option}
                isOptionEqualToValue={(option, value) => option === value}
                renderOption={(props, option, { selected }) => (
                    <li {...props}>
                        <Checkbox size="small" checked={option === ALL_OPTION ? filters[key].length === 0 : selected} />
                        <ListItemText primary={option === ALL_OPTION ? "All values" : option} />
                    </li>
                )}
                renderTags={() => null}
                renderInput={(params) => (
                    <TextField
                        {...params}
                        label={label}
                        placeholder={filters[key].length ? `${filters[key].length} selected` : "All values"}
                        size="small"
                        InputLabelProps={{ ...params.InputLabelProps, shrink: true }}
                    />
                )}
                sx={{
                    ...fieldSx,
                    "& .MuiAutocomplete-inputRoot": { flexWrap: "nowrap", padding: "0 32px 0 14px !important" },
                    "& .MuiAutocomplete-input": { minWidth: "0 !important", padding: "0 !important" },
                    "& .MuiAutocomplete-endAdornment": { top: "50%", transform: "translateY(-50%)", right: 6 },
                }}
            />
        );
    };

    return (
        <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2 }}>
                <Typography variant="h5">AP Report</Typography>
                <Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} onClick={exportExcel} disabled={!appliedFilters} sx={{ textTransform: "none" }}>
                    Export Excel
                </Button>
            </Box>

            <Box sx={{ display: "flex", flexWrap: "nowrap", alignItems: "center", gap: 1, overflowX: "auto", py: 2 }}>
                {searchableSelect("vendor", "Vendor", vendors)}
                <TextField label="From Date" type="date" size="small" value={filters.fromDate} onChange={(e) => setFilters((c) => ({ ...c, fromDate: e.target.value }))} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
                <TextField label="To Date" type="date" size="small" value={filters.toDate} onChange={(e) => setFilters((c) => ({ ...c, toDate: e.target.value }))} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
                {searchableSelect("status", "Status", statuses)}
                <TextField label="Invoice From Date" type="date" size="small" value={filters.invoiceFromDate} onChange={(e) => setFilters((c) => ({ ...c, invoiceFromDate: e.target.value }))} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
                <TextField label="Invoice To Date" type="date" size="small" value={filters.invoiceToDate} onChange={(e) => setFilters((c) => ({ ...c, invoiceToDate: e.target.value }))} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
                    <Button variant="contained" startIcon={<SearchIcon />} onClick={() => setAppliedFilters({ ...filters })}
                        sx={{ flexShrink: 0, height: FIELD_HEIGHT, textTransform: "none", borderRadius: 2 }}>
                            Search
                    </Button>            
             </Box>

            {appliedFilters && (
                <Paper variant="outlined" sx={{ overflow: "hidden" }}>
                    <TableContainer sx={{ maxHeight: "calc(100vh - 300px)" }}>
                        <Table stickyHeader size="small" sx={{ borderCollapse: "separate" }}>
                            <TableHead>
                                {/* Row 1: group bands */}
                                <TableRow>
                                    <TableCell rowSpan={2} sx={{ ...headCellBase, ...headColor("#000"), position: "sticky", top: 0, zIndex: 3, width: 40 }}>#</TableCell>
                                    {groupCounts.map(({ key, count }) => (
                                        <TableCell
                                            key={key}
                                            colSpan={count}
                                            sx={{ ...headCellBase, ...headColor(GROUPS[key].top), letterSpacing: 2, height: GROUP_ROW_HEIGHT, top: 0 }}
                                        >
                                            {GROUPS[key].label}
                                        </TableCell>
                                    ))}
                                </TableRow>
                                {/* Row 2: column names */}
                                <TableRow>
                                    {columns.map((col, i) => (
                                        <TableCell
                                            key={`${col.group}-${col.label}-${i}`}
                                            sx={{ ...headCellBase, ...headColor(GROUPS[col.group].sub), top: GROUP_ROW_HEIGHT, minWidth: col.minWidth }}
                                        >
                                            {col.label}
                                        </TableCell>
                                    ))}
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {results.map((row, index) => (
                                    <TableRow key={row.id} sx={{ "&:hover td": { filter: "brightness(0.93)" } }}>
                                        <TableCell align="center" sx={{ ...bodyCellSx, bgcolor: GROUPS.vendor.bg }}>{index + 1}</TableCell>
                                        {columns.map((col, i) => (
                                            <TableCell key={`${col.label}-${i}`} align={col.align} sx={{ ...bodyCellSx, bgcolor: GROUPS[col.group].bg, whiteSpace: "nowrap" }}>
                                                {col.render(row, index)}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                                {results.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 4, color: "text.secondary" }}>
                                            No AP invoices match these filters.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </TableContainer>
                    <Box sx={{ px: 2, py: 1, borderTop: 1, borderColor: "divider" }}>
                        <Typography variant="body2" color="text.secondary">{results.length} invoice{results.length === 1 ? "" : "s"} found</Typography>
                    </Box>
                </Paper>
            )}
        </Box>
    );
}

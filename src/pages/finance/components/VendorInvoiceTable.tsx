import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import {
  Box,
  Badge,
  Button,
  Checkbox,
  Chip,
  IconButton,
  Popover,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha, type Theme } from "@mui/material/styles";
import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { VendorInvoiceFilters, VendorInvoiceRow } from "../types/vendor.types";

type Props = {
  filters: VendorInvoiceFilters;
  rows?: VendorInvoiceRow[];
};

export const demoVendorInvoices: VendorInvoiceRow[] = [
  { id: "1", vendorName: "Maersk Line", invoiceNo: "MSK-10234", ttsInvoiceNo: "FLQ-INV-0001", manifestNo: "MN-2026-001", vessel: "MSC Aurora", modeOfArrival: "Sea", accrualDate: "2026-09-28", invoiceDate: "2026-10-01", overdueDate: "2026-10-31", purchaseAmount: 12500, gstAmount: 625, finalAmountAed: 13125, paidAmount: 13125, currency: "AED", status: "Paid", bank: "Emirates NBD", docsCount: 3, invoiceFileNames: ["MSK-10234-invoice.pdf", "MSK-10234-packing-list.pdf", "MSK-10234-receipt.pdf"] },
  { id: "2", vendorName: "DP World", invoiceNo: "DPW-88121", ttsInvoiceNo: "FLQ-INV-0002", manifestNo: "MN-2026-002", vessel: "Ever Given", modeOfArrival: "Sea", accrualDate: "2026-10-03", invoiceDate: "2026-10-05", overdueDate: "2026-11-04", purchaseAmount: 8400.5, gstAmount: 420.03, finalAmountAed: 8820.53, paidAmount: 4000, currency: "AED", status: "Partially Paid", bank: "Mashreq", docsCount: 2 },
  { id: "3", vendorName: "Emirates SkyCargo", invoiceNo: "EK-55012", ttsInvoiceNo: "FLQ-INV-0003", manifestNo: "MN-2026-003", modeOfArrival: "Air", accrualDate: "2026-10-08", invoiceDate: "2026-10-10", overdueDate: "2026-11-09", purchaseAmount: 3200, gstAmount: 160, finalAmountAed: 3360, paidAmount: 0, currency: "AED", status: "Overdue", bank: "ADCB", docsCount: 1 },
  { id: "4", vendorName: "Gulf Trucking LLC", invoiceNo: "GT-7745", ttsInvoiceNo: "FLQ-INV-0004", manifestNo: "MN-2026-004", vessel: "CMA CGM Marco Polo", modeOfArrival: "Road", accrualDate: "2026-10-18", invoiceDate: "2026-10-20", overdueDate: "2026-12-19", purchaseAmount: 1850, gstAmount: 92.5, paidAmount: 0, currency: "AED", status: "Unpaid", bank: "Emirates NBD", docsCount: 0 },
  { id: "5", vendorName: "Maersk Line", invoiceNo: "MSK-10301", ttsInvoiceNo: "FLQ-INV-0005", manifestNo: "MN-2026-005", vessel: "MSC Aurora", modeOfArrival: "Sea", accrualDate: "2026-10-25", invoiceDate: "2026-10-28", overdueDate: "2026-11-27", purchaseAmount: 5000, currency: "USD", finalAmountAed: 18365, paidAmount: 0, status: "Draft", bank: "Mashreq", docsCount: 4 },
  { id: "6", vendorName: "Aramex", invoiceNo: "ARX-20991", ttsInvoiceNo: "FLQ-INV-0006", manifestNo: "MN-2026-006", modeOfArrival: "Air", accrualDate: "2026-11-02", invoiceDate: "2026-11-03", overdueDate: "2026-12-03", purchaseAmount: 940, gstAmount: 47, finalAmountAed: 987, paidAmount: 987, currency: "AED", status: "Paid", bank: "ADCB", docsCount: 2 },
  { id: "7", vendorName: "DP World", invoiceNo: "DPW-88190", ttsInvoiceNo: "FLQ-INV-0007", manifestNo: "MN-2026-007", vessel: "Ever Given", modeOfArrival: "Sea", accrualDate: "2026-11-08", invoiceDate: "2026-11-10", overdueDate: "2026-12-10", purchaseAmount: 22000, gstAmount: 1100, finalAmountAed: 23100, paidAmount: 10000, currency: "AED", status: "Partially Paid", bank: "Emirates NBD", docsCount: 5 },
  { id: "8", vendorName: "Gulf Trucking LLC", invoiceNo: "GT-7790", ttsInvoiceNo: "FLQ-INV-0008", manifestNo: "MN-2026-008", modeOfArrival: "Road", accrualDate: "2026-11-12", invoiceDate: "2026-11-14", overdueDate: "2026-12-14", purchaseAmount: 1200, gstAmount: 60, finalAmountAed: 1260, paidAmount: 0, currency: "AED", status: "Unpaid", bank: "Mashreq", docsCount: 1 },
];

const MIN_COL_WIDTH = 72;
const CHECKBOX_COL_WIDTH = 44;

const columns: { label: string; width: number; align?: "left" | "center" | "right" }[] = [
  { label: "Accrual Date", width: 120 },
  { label: "Vendor Invoice Date", width: 150 },
  { label: "Overdue Date", width: 120 },
  { label: "Vendor", width: 170 },
  { label: "Vendor Invoice No", width: 150 },
  { label: "TTS Invoice No.", width: 140 },
  { label: "TTS Manifest No.", width: 140 },
  { label: "Vessel", width: 150 },
  { label: "Status", width: 120 },
  { label: "Mode", width: 90 },
  { label: "Invoice Amount", width: 140, align: "right" },
  { label: "GST Amount", width: 120, align: "right" },
  { label: "Amount", width: 130, align: "right" },
  { label: "Paid Amount", width: 130, align: "right" },
  { label: "Bank", width: 140 },
  { label: "Docs", width: 120, align: "center" },
];

const formatDate = (value?: string) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : "â€”";

const formatAmount = (value?: number) =>
  value === undefined || value === null
    ? "â€”"
    : new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

const fieldValue = (value?: string | number) =>
  value === undefined || value === null || value === "" ? "â€”" : value;

const statusColor = {
  Paid: "success",
  "Partially Paid": "warning",
  Overdue: "error",
  Unpaid: "primary",
} as const;

export default function VendorInvoiceTable({ filters, rows = demoVendorInvoices }: Props) {
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [resizeState, setResizeState] = useState<{
    index: number;
    startX: number;
    startWidth: number;
  } | null>(null);
  const [widths, setWidths] = useState<Record<number, number>>(
    () => Object.fromEntries(columns.map((column, index) => [index, column.width])),
  );
  const totalWidth = columns.reduce((sum, _, index) => sum + widths[index], 0);

  useEffect(() => {
    if (!resizeState) return;

    const originalCursor = document.body.style.cursor;
    const originalUserSelect = document.body.style.userSelect;
    const onMove = (event: MouseEvent) => {
      setWidths((current) => ({
        ...current,
        [resizeState.index]: Math.max(
          MIN_COL_WIDTH,
          resizeState.startWidth + event.clientX - resizeState.startX,
        ),
      }));
    };
    const onUp = () => setResizeState(null);

    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseup", onUp);
      document.body.style.cursor = originalCursor;
      document.body.style.userSelect = originalUserSelect;
    };
  }, [resizeState]);

  const startResize = (index: number, event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setResizeState({ index, startX: event.clientX, startWidth: widths[index] });
  };

  const resetWidth = (index: number) =>
    setWidths((current) => ({ ...current, [index]: columns[index].width }));

  const filteredRows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return rows.filter((row) => {
      const invoiceDate = row.invoiceDate.slice(0, 10);
      if (filters.vendor && row.vendorName !== filters.vendor) return false;
      if (filters.vessel && row.vessel !== filters.vessel) return false;
      if (filters.modeOfArrival && row.modeOfArrival !== filters.modeOfArrival) return false;
      if (filters.status && row.status !== filters.status) return false;
      if (filters.bank && row.bank !== filters.bank) return false;
      if (filters.vendorInvoiceNo && !row.invoiceNo.toLowerCase().includes(filters.vendorInvoiceNo.toLowerCase())) return false;
      if (filters.ttsInvoiceNo && !(row.ttsInvoiceNo ?? "").toLowerCase().includes(filters.ttsInvoiceNo.toLowerCase())) return false;
      if (filters.manifestNo && !row.manifestNo.toLowerCase().includes(filters.manifestNo.toLowerCase())) return false;
      if (filters.fromDate && invoiceDate < filters.fromDate) return false;
      if (filters.toDate && invoiceDate > filters.toDate) return false;
      if (!query) return true;
      return [
        row.vendorName,
        row.invoiceNo,
        row.ttsInvoiceNo,
        row.manifestNo,
        row.vessel,
        row.modeOfArrival,
        row.status,
        row.bank,
      ].some((value) => value?.toLowerCase().includes(query));
    });
  }, [filters, rows]);

  const safePage = Math.min(page, Math.max(0, Math.ceil(filteredRows.length / rowsPerPage) - 1));
  const pageRows = filteredRows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);
  const pageIds = pageRows.map((row) => row.id);
  const selectedRows = filteredRows.filter((row) => selected.includes(row.id));
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const someOnPageSelected = pageIds.some((id) => selected.includes(id)) && !allOnPageSelected;

  const handleSelectAll = () => setSelected((current) => allOnPageSelected
    ? current.filter((id) => !pageIds.includes(id))
    : [...new Set([...current, ...pageIds])]);

  const handleExportExcel = () => {
    const exportColumns: { label: string; value: (row: VendorInvoiceRow) => string | number }[] = [
      { label: "Accrual Date", value: (row) => row.accrualDate ?? "" },
      { label: "Vendor Invoice Date", value: (row) => row.invoiceDate },
      { label: "Overdue Date", value: (row) => row.overdueDate },
      { label: "Vendor", value: (row) => row.vendorName },
      { label: "Vendor Invoice No", value: (row) => row.invoiceNo },
      { label: "TTS Invoice No", value: (row) => row.ttsInvoiceNo ?? "" },
      { label: "Manifest No", value: (row) => row.manifestNo },
      { label: "Vessel", value: (row) => row.vessel ?? "" },
      { label: "Status", value: (row) => row.status },
      { label: "Mode", value: (row) => row.modeOfArrival ?? "" },
      { label: "Invoice Amount", value: (row) => row.purchaseAmount },
      { label: "GST Amount", value: (row) => row.gstAmount ?? 0 },
      { label: "Amount AED", value: (row) => row.finalAmountAed ?? 0 },
      { label: "Paid Amount", value: (row) => row.paidAmount ?? 0 },
      { label: "Currency", value: (row) => row.currency },
      { label: "Bank", value: (row) => row.bank },
    ];
    const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const csv = [
      exportColumns.map(({ label }) => csvCell(label)).join(","),
      ...selectedRows.map((row) => exportColumns.map(({ value }) => csvCell(value(row))).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "vendor-invoices.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <>
    {selectedRows.length > 0 && (
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap", px: 2, py: 1, mb: 1, bgcolor: "action.hover", borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
        <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>{selectedRows.length} items selected</Typography>
        <Button variant="contained" size="small" color="success" startIcon={<FileDownloadOutlinedIcon />} onClick={handleExportExcel} sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, px: 1.5 }}>Export Excel</Button>
      </Box>
    )}
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <TableContainer sx={{ maxHeight: "calc(100vh - 270px)", overflow: "auto" }}>
        <Table
          stickyHeader
          size="small"
          sx={{
            width: totalWidth + CHECKBOX_COL_WIDTH,
            minWidth: "100%",
            tableLayout: "fixed",
            "& .MuiTableCell-root": {
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            },
            // Overdue invoices: tint + left accent bar
            "& .row-overdue > .MuiTableCell-root": (theme: Theme) => ({
              backgroundImage: `linear-gradient(${alpha(theme.palette.error.main, 0.08)}, ${alpha(theme.palette.error.main, 0.08)})`,
            }),
            "& .row-overdue:hover > .MuiTableCell-root": (theme: Theme) => ({
              backgroundImage: `linear-gradient(${alpha(theme.palette.error.main, 0.16)}, ${alpha(theme.palette.error.main, 0.16)})`,
            }),
            "& .row-overdue > .MuiTableCell-root:first-of-type": (theme: Theme) => ({
              boxShadow: `inset 3px 0 0 ${theme.palette.error.main}`,
            }),
            "& .col-resizer": {
              position: "absolute",
              top: 0,
              right: 0,
              zIndex: 5,
              width: 10,
              height: "100%",
              cursor: "col-resize",
              touchAction: "none",
              "&::after": {
                content: '""',
                position: "absolute",
                top: "25%",
                right: 3,
                width: 2,
                height: "50%",
                borderRadius: 1,
                bgcolor: "divider",
                transition: "background-color 0.15s, height 0.15s, top 0.15s",
              },
              "&:hover::after, &:focus-visible::after": {
                top: "15%",
                height: "70%",
                bgcolor: "primary.main",
              },
              "&:focus-visible": { outline: "none" },
            },
          }}
        >
          <colgroup>
            <col style={{ width: CHECKBOX_COL_WIDTH }} />
            {columns.map((_, index) => <col key={index} style={{ width: widths[index] }} />)}
          </colgroup>
          <TableHead sx={{ height: 44 }}>
            <TableRow>
              <TableCell padding="checkbox" sx={{ bgcolor: "background.paper" }}>
                <Checkbox size="small" checked={allOnPageSelected} indeterminate={someOnPageSelected} onChange={handleSelectAll} />
              </TableCell>
              {columns.map((column, index) => (
                <TableCell
                  key={column.label}
                  title={column.label}
                  align={column.align ?? "left"}
                  sx={{ position: "relative", fontWeight: 700, bgcolor: "background.paper" }}
                >
                  {column.label}
                  {index !== columns.length - 1 && (
                    <Box
                      className="col-resizer"
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Resize ${column.label} column`}
                      title="Drag to resize; double-click to reset"
                      tabIndex={0}
                      onMouseDown={(event) => startResize(index, event)}
                      onKeyDown={(event) => {
                        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                        event.preventDefault();
                        const delta = event.key === "ArrowRight" ? 16 : -16;
                        setWidths((current) => ({
                          ...current,
                          [index]: Math.max(MIN_COL_WIDTH, current[index] + delta),
                        }));
                      }}
                      onDoubleClick={() => resetWidth(index)}
                    />
                  )}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>

          <TableBody>
            {pageRows.map((row) => {
              const amount = row.finalAmountAed ?? row.purchaseAmount + (row.gstAmount ?? 0);
              return (
                <TableRow
                  key={row.id}
                  hover
                  selected={selected.includes(row.id)}
                  className={row.status === "Overdue" ? "row-overdue" : undefined}
                >
                  <TableCell padding="checkbox">
                    <Checkbox size="small" checked={selected.includes(row.id)} onChange={() => setSelected((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])} />
                  </TableCell>
                  <TableCell>{formatDate(row.accrualDate)}</TableCell>
                  <TableCell>{formatDate(row.invoiceDate)}</TableCell>
                  <TableCell>{formatDate(row.overdueDate)}</TableCell>
                  <TableCell>{fieldValue(row.vendorName)}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{row.invoiceNo}</Typography>
                  </TableCell>
                  <TableCell>{fieldValue(row.ttsInvoiceNo)}</TableCell>
                  <TableCell>{fieldValue(row.manifestNo)}</TableCell>
                  <TableCell>{fieldValue(row.vessel)}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={row.status}
                      color={statusColor[row.status as keyof typeof statusColor] ?? "default"}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{fieldValue(row.modeOfArrival)}</TableCell>
                  <TableCell align="right">{formatAmount(row.purchaseAmount)} {row.currency}</TableCell>
                  <TableCell align="right">{formatAmount(row.gstAmount)}</TableCell>
                  <TableCell align="right">{formatAmount(amount)}</TableCell>
                  <TableCell align="right">{formatAmount(row.paidAmount)}</TableCell>
                  <TableCell>{fieldValue(row.bank)}</TableCell>
                  <TableCell align="center">
                    <VendorInvoiceDocsCell row={row} />
                  </TableCell>
                </TableRow>
              );
            })}

            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 5 }}>
                  <Typography color="text.secondary">
                    {rows.length ? "No vendor invoices match these filters." : "No vendor invoices found."}
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={filteredRows.length}
        page={safePage}
        onPageChange={(_, nextPage) => setPage(nextPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number(event.target.value));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 25, 50]}
      />

    </Paper>
    </>
  );
}

function VendorInvoiceDocsCell({ row }: { row: VendorInvoiceRow }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const fileNames = row.invoiceFileNames?.length
    ? row.invoiceFileNames
    : Array.from({ length: row.docsCount ?? 0 }, (_, index) => `${row.invoiceNo}-document-${index + 1}.pdf`);

  const downloadFile = (name: string) => {
    const link = document.createElement("a");
    link.href = `/files/${encodeURIComponent(name)}`;
    link.download = name;
    link.click();
  };

  if (!fileNames.length) return <Typography variant="body2" color="text.disabled">â€”</Typography>;

  return (
    <>
      <Tooltip title={`${fileNames.length} document${fileNames.length === 1 ? "" : "s"}`} arrow disableInteractive>
        <IconButton size="small" color="error" aria-label={`${fileNames.length} documents for ${row.invoiceNo}`} onClick={(event) => setAnchor(event.currentTarget)} sx={{ p: 0.5 }}>
          <Badge badgeContent={fileNames.length} color="error" max={99}>
            <PictureAsPdfIcon sx={{ fontSize: "1.2rem" }} />
          </Badge>
        </IconButton>
      </Tooltip>
      <Popover open={Boolean(anchor)} anchorEl={anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: "bottom", horizontal: "left" }} slotProps={{ paper: { sx: { width: 340, maxHeight: 420, borderRadius: 2 } } }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, px: 2, py: 1, borderBottom: 1, borderColor: "divider" }}>
          <Typography variant="subtitle2">Documents ({fileNames.length})</Typography>
          <Button size="small" variant="contained" color="error" disableElevation startIcon={<FileDownloadOutlinedIcon />} onClick={() => fileNames.forEach(downloadFile)} sx={{ textTransform: "none" }}>Download all</Button>
        </Box>
        <Box sx={{ py: 0.5 }}>
          {fileNames.map((name, index) => (
            <Box key={`${name}-${index}`} sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, py: 0.75, "&:hover": { bgcolor: "action.hover" } }}>
              <PictureAsPdfIcon color="error" fontSize="small" />
              <Typography variant="body2" noWrap title={name} sx={{ flex: 1 }}>{name}</Typography>
              <Tooltip title="Open" arrow disableInteractive>
                <IconButton size="small" aria-label={`Open ${name}`} onClick={() => window.open(`/files/${encodeURIComponent(name)}`, "_blank", "noopener,noreferrer")}><OpenInNewIcon sx={{ fontSize: 16 }} /></IconButton>
              </Tooltip>
              <Tooltip title="Download" arrow disableInteractive>
                <IconButton size="small" aria-label={`Download ${name}`} onClick={() => downloadFile(name)}><FileDownloadOutlinedIcon sx={{ fontSize: 16 }} /></IconButton>
              </Tooltip>
            </Box>
          ))}
        </Box>
      </Popover>
    </>
  );
}

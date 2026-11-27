import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
} from "@mui/material";
import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import type { VendorPaymentFilters, VendorPaymentRow } from "../types/vendor.types";

type Props = {
  filters: VendorPaymentFilters;
  rows?: VendorPaymentRow[];
};

const MIN_COL_WIDTH = 72;
const CHECKBOX_COL_WIDTH = 44;

const columns: { key: keyof VendorPaymentRow; label: string; width: number; align?: "left" | "right" }[] = [
  { key: "accrualDate", label: "Accrual Date", width: 125 },
  { key: "invoiceDate", label: "Vendor Invoice Date", width: 155 },
  { key: "overdueDate", label: "Overdue Date", width: 125 },
  { key: "status", label: "Status", width: 125 },
  { key: "vendorName", label: "Vendor Name", width: 175 },
  { key: "invoiceNo", label: "Vendor Invoice No", width: 165 },
  { key: "ttsInvoiceNo", label: "TTS Invoice No", width: 150 },
  { key: "manifestNo", label: "Manifest No", width: 150 },
  { key: "clientPoNo", label: "Client PO No", width: 150 },
  { key: "vessel", label: "Vessel", width: 150 },
  { key: "country", label: "Country", width: 130 },
  { key: "hub", label: "Hub", width: 130 },
  { key: "mode", label: "Mode", width: 110 },
  { key: "invoiceAmount", label: "Invoice Amount", width: 145, align: "right" },
  { key: "gstAmount", label: "GST Amount", width: 130, align: "right" },
  { key: "amount", label: "Amount", width: 140, align: "right" },
  { key: "paidAmount", label: "Paid Amount", width: 140, align: "right" },
  { key: "bankRefNo", label: "Bank Ref No", width: 160 },
];

const formatDate = (value?: string) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : "—";

const formatAmount = (value?: number, currency?: string) => {
  if (value === undefined || value === null) return "—";
  const formatted = new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
  return currency ? `${formatted} ${currency}` : formatted;
};

const cellValue = (value?: string | number) => value === undefined || value === null || value === "" ? "—" : value;

const paymentStatusColor = {
  Pending: "error",
  "Partially Paid": "warning",
  Paid: "success",
} as const;

export default function VendorPaymentIndexTable({ filters, rows = [] }: Props) {
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [resizeState, setResizeState] = useState<{ index: number; startX: number; startWidth: number } | null>(null);
  const [widths, setWidths] = useState<Record<number, number>>(
    () => Object.fromEntries(columns.map((column, index) => [index, column.width])),
  );
  const totalWidth = columns.reduce((sum, _, index) => sum + widths[index], 0);

  useEffect(() => {
    if (!resizeState) return;
    const originalCursor = document.body.style.cursor;
    const originalUserSelect = document.body.style.userSelect;
    const onMove = (event: MouseEvent) => setWidths((current) => ({
      ...current,
      [resizeState.index]: Math.max(MIN_COL_WIDTH, resizeState.startWidth + event.clientX - resizeState.startX),
    }));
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

  const resetWidth = (index: number) => setWidths((current) => ({ ...current, [index]: columns[index].width }));

  const filteredRows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();
    return rows.filter((row) => {
      if (filters.vendor.length && !filters.vendor.includes(row.vendorName)) return false;
      if (filters.invoiceNo.length && !filters.invoiceNo.includes(row.invoiceNo)) return false;
      if (filters.manifestNo.length && !filters.manifestNo.includes(row.manifestNo)) return false;
      if (filters.vessel.length && !filters.vessel.includes(row.vessel ?? "")) return false;
      if (filters.bank.length && !filters.bank.includes(row.bank)) return false;
      if (filters.paymentMode.length && !filters.paymentMode.includes(row.paymentMode)) return false;
      if (filters.status.length && !filters.status.includes(row.status)) return false;

      const invoiceDate = row.invoiceDate.slice(0, 10);
      const paymentDate = row.paymentDate?.slice(0, 10) ?? "";
      if (filters.fromDate && invoiceDate < filters.fromDate) return false;
      if (filters.toDate && invoiceDate > filters.toDate) return false;
      if (filters.paymentFromDate && (!paymentDate || paymentDate < filters.paymentFromDate)) return false;
      if (filters.paymentToDate && (!paymentDate || paymentDate > filters.paymentToDate)) return false;
      if (!query) return true;
      return [row.vendorName, row.invoiceNo, row.ttsInvoiceNo, row.manifestNo, row.clientPoNo, row.vessel, row.country, row.hub, row.mode, row.paymentMode, row.bank, row.bankRefNo, row.paymentReference, row.status]
        .some((value) => value?.toLowerCase().includes(query));
    });
  }, [filters, rows]);

  const safePage = Math.min(page, Math.max(0, Math.ceil(filteredRows.length / rowsPerPage) - 1));
  const pageRows = filteredRows.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);
  const pageIds = pageRows.map(({ id }) => id);
  const selectedRows = filteredRows.filter(({ id }) => selected.includes(id));
  const selectedVendors = new Set(selectedRows.map(({ vendorName }) => vendorName.trim().toLowerCase()));
  const hasMixedVendors = selectedVendors.size > 1;
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.includes(id));
  const someOnPageSelected = pageIds.some((id) => selected.includes(id)) && !allOnPageSelected;
  const toggleAllOnPage = () => setSelected((current) => allOnPageSelected
    ? current.filter((id) => !pageIds.includes(id))
    : [...new Set([...current, ...pageIds])]);

  const exportSelected = () => {
    const exportValue = (row: VendorPaymentRow, key: keyof VendorPaymentRow): string | number => {
      const value = row[key];
      return value ?? "";
    };
    const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const csv = [
      columns.map(({ label }) => csvCell(label)).join(","),
      ...selectedRows.map((row) => columns.map(({ key }) => csvCell(exportValue(row, key))).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "vendor-payments.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <>
      {selectedRows.length > 0 && (
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, flexWrap: "wrap", px: 2, py: 1, mb: 1, bgcolor: "action.hover", borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
              <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600, lineHeight: 1.5 }}>{selectedRows.length} items selected</Typography>
              <Button
                variant="contained"
                size="small"
                color="primary"
                disabled={hasMixedVendors}
                onClick={() => navigate("/finance/vendor-payment/create", { state: { rows: selectedRows } })}
                sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, px: 1.5 }}
              >Payment</Button>
              {hasMixedVendors && (
                <Typography variant="caption" color="text.secondary">
                  Select rows for the same vendor to create a payment.
                </Typography>
              )}
            </Box>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button variant="contained" size="small" color="success" startIcon={<FileDownloadOutlinedIcon />} onClick={exportSelected} sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, px: 1.5 }}>Export Excel</Button>
          </Box>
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
              "& .MuiTableCell-root": { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
              "& .col-resizer": {
                position: "absolute", top: 0, right: 0, zIndex: 5, width: 10, height: "100%",
                cursor: "col-resize", touchAction: "none",
                "&::after": {
                  content: '""', position: "absolute", top: "25%", right: 3, width: 2, height: "50%",
                  borderRadius: 1, bgcolor: "divider", transition: "background-color 0.15s, height 0.15s, top 0.15s",
                },
                "&:hover::after, &:focus-visible::after": { top: "15%", height: "70%", bgcolor: "primary.main" },
                "&:focus-visible": { outline: "none" },
              },
            }}
          >
            <colgroup>
              <col style={{ width: CHECKBOX_COL_WIDTH }} />
              {columns.map((column, index) => <col key={column.key} style={{ width: widths[index] }} />)}
            </colgroup>
            <TableHead sx={{ height: 44 }}>
              <TableRow>
                <TableCell padding="checkbox" sx={{ bgcolor: "background.paper" }}>
                  <Checkbox size="small" checked={allOnPageSelected} indeterminate={someOnPageSelected} onChange={toggleAllOnPage} />
                </TableCell>
                {columns.map((column, index) => (
                  <TableCell key={column.key} title={column.label} align={column.align ?? "left"} sx={{ position: "relative", fontWeight: 700, bgcolor: "background.paper" }}>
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
                          setWidths((current) => ({ ...current, [index]: Math.max(MIN_COL_WIDTH, current[index] + delta) }));
                        }}
                        onDoubleClick={() => resetWidth(index)}
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {pageRows.map((row) => (
                <TableRow key={row.id} hover selected={selected.includes(row.id)}>
                  <TableCell padding="checkbox">
                    <Checkbox size="small" checked={selected.includes(row.id)} onChange={() => setSelected((current) => current.includes(row.id) ? current.filter((id) => id !== row.id) : [...current, row.id])} />
                  </TableCell>
                  <TableCell>{formatDate(row.accrualDate)}</TableCell>
                  <TableCell>{formatDate(row.invoiceDate)}</TableCell>
                  <TableCell>{formatDate(row.overdueDate)}</TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={row.status || "—"}
                      color={paymentStatusColor[row.status as keyof typeof paymentStatusColor] ?? "default"}
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{cellValue(row.vendorName)}</TableCell>
                  <TableCell><Typography variant="body2" fontWeight={700} noWrap>{cellValue(row.invoiceNo)}</Typography></TableCell>
                  <TableCell>{cellValue(row.ttsInvoiceNo)}</TableCell>
                  <TableCell>{cellValue(row.manifestNo)}</TableCell>
                  <TableCell>{cellValue(row.clientPoNo)}</TableCell>
                  <TableCell>{cellValue(row.vessel)}</TableCell>
                  <TableCell>{cellValue(row.country)}</TableCell>
                  <TableCell>{cellValue(row.hub)}</TableCell>
                  <TableCell>{cellValue(row.mode)}</TableCell>
                  <TableCell align="right">{formatAmount(row.invoiceAmount, row.currency)}</TableCell>
                  <TableCell align="right">{formatAmount(row.gstAmount, row.currency)}</TableCell>
                  <TableCell align="right">{formatAmount(row.amount, row.currency)}</TableCell>
                  <TableCell align="right">{formatAmount(row.paidAmount, row.currency)}</TableCell>
                  <TableCell>{cellValue(row.bankRefNo ?? row.paymentReference)}</TableCell>
                </TableRow>
              ))}
              {!pageRows.length && (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">{rows.length ? "No vendor payments match these filters." : "No vendor payments found."}</Typography>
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
          onRowsPerPageChange={(event) => { setRowsPerPage(Number(event.target.value)); setPage(0); }}
          rowsPerPageOptions={[10, 25, 50]}
        />
      </Paper>
    </>
  );
}

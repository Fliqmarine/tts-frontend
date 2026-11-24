import AttachFileIcon from "@mui/icons-material/AttachFile";
import SettingsIcon from "@mui/icons-material/Settings";
import VisibilityIcon from "@mui/icons-material/Visibility";
import EditIcon from "@mui/icons-material/Edit";
import {
  Box,
  Chip,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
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
import type { VendorInvoiceFilters, VendorInvoiceRow } from "../types/vendorInvoice.types";

type Props = {
  filters: VendorInvoiceFilters;
  rows?: VendorInvoiceRow[];
  onView?: (row: VendorInvoiceRow) => void;
  onEdit?: (row: VendorInvoiceRow) => void;
  onOpenDocs?: (row: VendorInvoiceRow) => void;
};

export const demoVendorInvoices: VendorInvoiceRow[] = [
  { id: "1", vendorName: "Maersk Line", invoiceNo: "MSK-10234", fliqInvoiceNo: "FLQ-INV-0001", manifestNo: "MN-2026-001", vessel: "MSC Aurora", modeOfArrival: "Sea", accrualDate: "2026-09-28", invoiceDate: "2026-10-01", overdueDate: "2026-10-31", purchaseAmount: 12500, gstAmount: 625, finalAmountAed: 13125, paidAmount: 13125, currency: "AED", status: "Paid", bank: "Emirates NBD", docsCount: 3 },
  { id: "2", vendorName: "DP World", invoiceNo: "DPW-88121", fliqInvoiceNo: "FLQ-INV-0002", manifestNo: "MN-2026-002", vessel: "Ever Given", modeOfArrival: "Sea", accrualDate: "2026-10-03", invoiceDate: "2026-10-05", overdueDate: "2026-11-04", purchaseAmount: 8400.5, gstAmount: 420.03, finalAmountAed: 8820.53, paidAmount: 4000, currency: "AED", status: "Partially Paid", bank: "Mashreq", docsCount: 2 },
  { id: "3", vendorName: "Emirates SkyCargo", invoiceNo: "EK-55012", fliqInvoiceNo: "FLQ-INV-0003", manifestNo: "MN-2026-003", modeOfArrival: "Air", accrualDate: "2026-10-08", invoiceDate: "2026-10-10", overdueDate: "2026-11-09", purchaseAmount: 3200, gstAmount: 160, finalAmountAed: 3360, paidAmount: 0, currency: "AED", status: "Overdue", bank: "ADCB", docsCount: 1 },
  { id: "4", vendorName: "Gulf Trucking LLC", invoiceNo: "GT-7745", fliqInvoiceNo: "FLQ-INV-0004", manifestNo: "MN-2026-004", vessel: "CMA CGM Marco Polo", modeOfArrival: "Road", accrualDate: "2026-10-18", invoiceDate: "2026-10-20", overdueDate: "2026-12-19", purchaseAmount: 1850, gstAmount: 92.5, paidAmount: 0, currency: "AED", status: "Unpaid", bank: "Emirates NBD", docsCount: 0 },
  { id: "5", vendorName: "Maersk Line", invoiceNo: "MSK-10301", fliqInvoiceNo: "FLQ-INV-0005", manifestNo: "MN-2026-005", vessel: "MSC Aurora", modeOfArrival: "Sea", accrualDate: "2026-10-25", invoiceDate: "2026-10-28", overdueDate: "2026-11-27", purchaseAmount: 5000, currency: "USD", finalAmountAed: 18365, paidAmount: 0, status: "Draft", bank: "Mashreq", docsCount: 4 },
  { id: "6", vendorName: "Aramex", invoiceNo: "ARX-20991", fliqInvoiceNo: "FLQ-INV-0006", manifestNo: "MN-2026-006", modeOfArrival: "Air", accrualDate: "2026-11-02", invoiceDate: "2026-11-03", overdueDate: "2026-12-03", purchaseAmount: 940, gstAmount: 47, finalAmountAed: 987, paidAmount: 987, currency: "AED", status: "Paid", bank: "ADCB", docsCount: 2 },
  { id: "7", vendorName: "DP World", invoiceNo: "DPW-88190", fliqInvoiceNo: "FLQ-INV-0007", manifestNo: "MN-2026-007", vessel: "Ever Given", modeOfArrival: "Sea", accrualDate: "2026-11-08", invoiceDate: "2026-11-10", overdueDate: "2026-12-10", purchaseAmount: 22000, gstAmount: 1100, finalAmountAed: 23100, paidAmount: 10000, currency: "AED", status: "Partially Paid", bank: "Emirates NBD", docsCount: 5 },
  { id: "8", vendorName: "Gulf Trucking LLC", invoiceNo: "GT-7790", fliqInvoiceNo: "FLQ-INV-0008", manifestNo: "MN-2026-008", modeOfArrival: "Road", accrualDate: "2026-11-12", invoiceDate: "2026-11-14", overdueDate: "2026-12-14", purchaseAmount: 1200, gstAmount: 60, finalAmountAed: 1260, paidAmount: 0, currency: "AED", status: "Unpaid", bank: "Mashreq", docsCount: 1 },
];

const ACTIONS_COL_WIDTH = 120;
const MIN_COL_WIDTH = 72;

const columns: { label: string; width: number; align?: "left" | "center" | "right" }[] = [
  { label: "Accrual Date", width: 120 },
  { label: "Vendor Invoice Date", width: 150 },
  { label: "Overdue Date", width: 120 },
  { label: "Vendor", width: 170 },
  { label: "Vendor Invoice No", width: 150 },
  { label: "Fliq Invoice No.", width: 140 },
  { label: "Fliq Manifest No.", width: 140 },
  { label: "Vessel", width: 150 },
  { label: "Status", width: 120 },
  { label: "Mode", width: 90 },
  { label: "Invoice Amount", width: 140, align: "right" },
  { label: "GST Amount", width: 120, align: "right" },
  { label: "Amount", width: 130, align: "right" },
  { label: "Paid Amount", width: 130, align: "right" },
  { label: "Bank", width: 140 },
  { label: "Docs", width: 80, align: "center" },
  { label: "Actions", width: ACTIONS_COL_WIDTH, align: "center" },
];

const formatDate = (value?: string) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : "—";

const formatAmount = (value?: number) =>
  value === undefined || value === null
    ? "—"
    : new Intl.NumberFormat(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);

const fieldValue = (value?: string | number) =>
  value === undefined || value === null || value === "" ? "—" : value;

const statusColor = {
  Paid: "success",
  "Partially Paid": "warning",
  Overdue: "error",
  Unpaid: "primary",
} as const;

export default function VendorInvoiceTable({ filters,  rows = demoVendorInvoices, onView, onEdit, onOpenDocs }: Props) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [activeRow, setActiveRow] = useState<VendorInvoiceRow | null>(null);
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
      if (filters.fliqInvoiceNo && !(row.fliqInvoiceNo ?? "").toLowerCase().includes(filters.fliqInvoiceNo.toLowerCase())) return false;
      if (filters.manifestNo && !row.manifestNo.toLowerCase().includes(filters.manifestNo.toLowerCase())) return false;
      if (filters.fromDate && invoiceDate < filters.fromDate) return false;
      if (filters.toDate && invoiceDate > filters.toDate) return false;
      if (!query) return true;
      return [
        row.vendorName,
        row.invoiceNo,
        row.fliqInvoiceNo,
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

  const openActions = (event: ReactMouseEvent<HTMLElement>, row: VendorInvoiceRow) => {
    setMenuAnchor(event.currentTarget);
    setActiveRow(row);
  };

  const closeActions = () => {
    setMenuAnchor(null);
    setActiveRow(null);
  };

  const runAction = (action?: (row: VendorInvoiceRow) => void) => {
    if (activeRow) action?.(activeRow);
    closeActions();
  };

  return (
    <Paper variant="outlined" sx={{ overflow: "hidden" }}>
      <TableContainer sx={{ maxHeight: "calc(100vh - 270px)", overflow: "auto" }}>
        <Table
          stickyHeader
          size="small"
          sx={{
            width: totalWidth,
            minWidth: "100%",
            tableLayout: "fixed",
            "& .MuiTableCell-root": {
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            },
            "& .col-actions": {
              position: "sticky",
              right: 0,
              bgcolor: "background.paper",
              boxShadow: "-6px 0 8px -6px rgba(0,0,0,0.25)",
              zIndex: 2,
            },
            "& .MuiTableCell-head.col-actions": { zIndex: 4 },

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
            "& .MuiTableRow-root:hover .col-actions": { bgcolor: "background.paper" },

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
            {columns.map((_, index) => <col key={index} style={{ width: widths[index] }} />)}
          </colgroup>
          <TableHead sx={{ height: 44 }}>
            <TableRow>
              {columns.map((column, index) => (
                <TableCell
                  key={column.label}
                  title={column.label}
                  align={column.align ?? "left"}
                  className={index === columns.length - 1 ? "col-actions" : undefined}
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
                  className={row.status === "Overdue" ? "row-overdue" : undefined}
                >
                  <TableCell>{formatDate(row.accrualDate)}</TableCell>
                  <TableCell>{formatDate(row.invoiceDate)}</TableCell>
                  <TableCell>{formatDate(row.overdueDate)}</TableCell>
                  <TableCell>{fieldValue(row.vendorName)}</TableCell>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>{row.invoiceNo}</Typography>
                  </TableCell>
                  <TableCell>{fieldValue(row.fliqInvoiceNo)}</TableCell>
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
                    <Tooltip title={row.docsCount ? `${row.docsCount} document(s)` : "No documents"} disableInteractive>
                      <span>
                        <IconButton
                          size="small"
                          disabled={!row.docsCount}
                          onClick={() => onOpenDocs?.(row)}
                          aria-label={`Documents for ${row.invoiceNo}`}
                        >
                          <AttachFileIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center" className="col-actions">
                    <Tooltip title="Invoice actions" disableInteractive>
                      <IconButton
                        aria-label={`Actions for invoice ${row.invoiceNo}`}
                        size="small"
                        color="primary"
                        onClick={(event) => openActions(event, row)}
                      >
                        <SettingsIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              );
            })}

            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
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

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={closeActions}
        slotProps={{ paper: { sx: { minWidth: 200 } } }}
      >
        <MenuItem onClick={() => runAction(onView)}>
          <ListItemIcon><VisibilityIcon fontSize="small" /></ListItemIcon>
          <ListItemText>View invoice</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => runAction(onEdit)}>
          <ListItemIcon><EditIcon fontSize="small" /></ListItemIcon>
          <ListItemText>Edit invoice</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={() => runAction(onOpenDocs)} disabled={!activeRow?.docsCount}>
          <ListItemIcon><AttachFileIcon fontSize="small" /></ListItemIcon>
          <ListItemText>View documents</ListItemText>
        </MenuItem>
      </Menu>
    </Paper>
  );
}
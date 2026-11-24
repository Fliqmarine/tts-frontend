/**
 * ClientReceiptTable
 * ---------------------------------------------------------------------------
 * Shows the list of client invoices and the payment receipt state of each one.
 *
 * What this file contains (top to bottom):
 *   1. Types, constants and small helpers
 *   2. useColumnResize      - hook that handles drag-to-resize table columns
 *   3. ClientReceiptTable   - the main component (filtering, paging, layout)
 *   4. ClientReceiptRowView - one table row
 *   5. ReceiptDocumentCell  - the PDF icon + popover shown in the "Docs" column
 *   6. UpdateReceiptDialog  - form to record / edit a payment
 *   7. ReceiptConfirmDialog - shared confirm dialog (used for Reopen + Approve)
 *
 * Data flow: this component owns NO data. The parent passes `rows` and the
 * callbacks (onUpdateReceipt / onReopenReceipt / onApproveReceipt).
 */
import {
  Alert,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Popover,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import InsertDriveFileRoundedIcon from "@mui/icons-material/InsertDriveFileRounded";
import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import type {
  ClientReceiptFilters,
  ClientReceiptRow,
  ReceiptUpdate,
} from "../types/clientReceipt.types";

/* -------------------------------------------------------------------------- */
/*  1. Types, constants, helpers                                              */
/* -------------------------------------------------------------------------- */

type Props = {
  /** Filters chosen in the page header (search box, client, status, dates...). */
  filters: ClientReceiptFilters;
  /** All receipt rows. Filtering and paging happen inside this component. */
  rows: ClientReceiptRow[];
  /** Called when the user submits the Update/Edit receipt form. */
  onUpdateReceipt?: (row: ClientReceiptRow, update: ReceiptUpdate) => void | Promise<void>;
  /** Called after the user confirms "Reopen Request". */
  onReopenReceipt: (row: ClientReceiptRow) => void;
  /** Called after the user confirms "Approve". */
  onApproveReceipt: (row: ClientReceiptRow) => void;
};

type Column = { label: string; width: number; align?: "left" | "center" | "right" };

const MIN_COL_WIDTH = 72; // columns can't be dragged narrower than this
const ACTIONS_COL_WIDTH = 150;

/** Table columns, in display order. The LAST column (Actions) is sticky. */
const columns: Column[] = [
  { label: "Main Invoice No", width: 160 },
  { label: "Invoice Type", width: 100 },
  { label: "Invoice Date", width: 125 },
  { label: "Receipt Date", width: 125 },
  { label: "Status", width: 135 },
  { label: "Client", width: 220 },
  { label: "Client PO No", width: 150 },
  { label: "Vessel", width: 155 },
  { label: "Manifest No", width: 160 },
  { label: "Mode", width: 90 },
  { label: "Origin", width: 100 },
  { label: "Destination", width: 115 },
  { label: "Departure Date", width: 135 },
  { label: "Arrival Date", width: 135 },
  { label: "Total Amount", width: 150, align: "right" },
  { label: "Received Amount", width: 150, align: "right" },
  { label: "Outstanding Amount", width: 165, align: "right" },
  { label: "Final Profit", width: 145, align: "right" },
  { label: "Final Profit Percentage", width: 170, align: "right" },
  { label: "Bank Ref No", width: 150 },
  { label: "Client Bank Ref", width: 150 },
  { label: "Docs", width: 80, align: "center" },
  { label: "Actions", width: ACTIONS_COL_WIDTH, align: "center" },
];

type StatusColor = "default" | "primary" | "success" | "warning" | "error" | "info";

/** Chip colour for each receipt status. Unknown statuses fall back to "default". */
const receiptStatusColors: Record<string, StatusColor> = {
  "Invoice Generated": "primary",
  Received: "success",
  "Partially Received": "warning",
  Reopened: "warning",
  Approved: "success",
  "Reopen Request": "info",
  Overdue: "error",
};

/** "2026-11-03" -> locale date string, or "—" when empty. */
const formatDate = (value: string) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : "—";

/** 1234.5 + "AED" -> "AED 1,234.50" (currency defaults to AED). */
const formatAmount = (value: number, currency: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency || "AED",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

const todayIso = () => new Date().toISOString().slice(0, 10);

/**
 * Which action button a row gets:
 *   received        -> "reopen"  (ask for the receipt to be reopened)
 *   reopen request  -> "approve" (an approver confirms the request)
 *   anything else   -> "update"  (record or edit the payment)
 */
type RowAction = "reopen" | "approve" | "update";

const getRowAction = (row: ClientReceiptRow): RowAction => {
  const status = row.status.trim().toLowerCase();
  if (status === "received") return "reopen";
  if (status === "reopen request") return "approve";
  return "update";
};

/* -------------------------------------------------------------------------- */
/*  2. useColumnResize - drag / keyboard column resizing                      */
/* -------------------------------------------------------------------------- */

function useColumnResize(cols: Column[]) {
  // Current width of each column, keyed by column index.
  const [widths, setWidths] = useState<Record<number, number>>(() =>
    Object.fromEntries(cols.map((column, index) => [index, column.width])),
  );
  // Set while the mouse button is held down on a resize handle.
  const [drag, setDrag] = useState<{ index: number; startX: number; startWidth: number } | null>(
    null,
  );

  // While dragging, follow the mouse on the whole window (not just the handle).
  useEffect(() => {
    if (!drag) return;

    const onMove = (event: MouseEvent) =>
      setWidths((current) => ({
        ...current,
        [drag.index]: Math.max(MIN_COL_WIDTH, drag.startWidth + event.clientX - drag.startX),
      }));
    const onUp = () => setDrag(null);

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [drag]);

  const startResize = (index: number, event: ReactMouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    setDrag({ index, startX: event.clientX, startWidth: widths[index] });
  };

  /** Keyboard support: arrow keys resize by `delta` pixels. */
  const nudgeWidth = (index: number, delta: number) =>
    setWidths((current) => ({
      ...current,
      [index]: Math.max(MIN_COL_WIDTH, current[index] + delta),
    }));

  /** Double-click on a handle restores the default width. */
  const resetWidth = (index: number) =>
    setWidths((current) => ({ ...current, [index]: cols[index].width }));

  const totalWidth = cols.reduce((total, _, index) => total + widths[index], 0);

  return { widths, totalWidth, startResize, nudgeWidth, resetWidth };
}

/* -------------------------------------------------------------------------- */
/*  3. Main component                                                         */
/* -------------------------------------------------------------------------- */

export default function ClientReceiptTable({
  filters,
  rows,
  onUpdateReceipt,
  onReopenReceipt,
  onApproveReceipt,
}: Props) {
  // --- Paging ---------------------------------------------------------------
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // --- Dialog targets: a dialog is open while its row is not null ----------
  const [updateRow, setUpdateRow] = useState<ClientReceiptRow | null>(null);
  const [reopenRow, setReopenRow] = useState<ClientReceiptRow | null>(null);
  const [approveRow, setApproveRow] = useState<ClientReceiptRow | null>(null);

  // --- Column resizing ------------------------------------------------------
  const { widths, totalWidth, startResize, nudgeWidth, resetWidth } = useColumnResize(columns);

  // --- Filtering ------------------------------------------------------------
  // Recomputed only when `filters` or `rows` change.
  const visibleRows = useMemo(() => {
    const query = filters.search.trim().toLowerCase();

    return rows.filter((row) => {
      // 1) Exact / partial filters from the filter bar.
      if (filters.client && row.client !== filters.client) return false;
      if (filters.status && row.status !== filters.status) return false;
      if (
        filters.receiptNumber &&
        !row.receiptNumber.toLowerCase().includes(filters.receiptNumber.toLowerCase())
      ) {
        return false;
      }
      if (
        filters.invoiceNumber &&
        !row.invoiceNumber.toLowerCase().includes(filters.invoiceNumber.toLowerCase())
      ) {
        return false;
      }
      if (filters.fromDate && row.invoiceDate < filters.fromDate) return false;
      if (filters.toDate && row.invoiceDate > filters.toDate) return false;

      // 2) Free-text search across every searchable field.
      if (!query) return true;
      return [
        row.receiptNumber,
        row.receiptDate,
        row.invoiceNumber,
        row.invoiceDate,
        row.client,
        row.clientPoNumber,
        row.vessel,
        row.manifestNumber,
        row.mode,
        row.origin,
        row.destination,
        row.departureDate,
        row.arrivalDate,
        String(row.totalAmount),
        String(row.receivedAmount),
        String(row.outstandingAmount),
        String(row.finalProfit),
        String(row.finalProfitPercentage),
        row.bankRefNo,
        row.clientBankRefNo,
        row.status,
        String(row.amount),
        row.currency,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [filters, rows]);

  // --- Paging maths ---------------------------------------------------------
  // `safePage` keeps us on a valid page when filtering shrinks the result.
  const lastPage = Math.max(0, Math.ceil(visibleRows.length / rowsPerPage) - 1);
  const safePage = Math.min(page, lastPage);
  const pageRows = visibleRows.slice(safePage * rowsPerPage, (safePage + 1) * rowsPerPage);

  // --- Confirm handlers: call the parent, then close the dialog -------------
  const confirmReopen = () => {
    if (!reopenRow) return;
    onReopenReceipt(reopenRow);
    setReopenRow(null);
  };

  const confirmApprove = () => {
    if (!approveRow) return;
    onApproveReceipt(approveRow);
    setApproveRow(null);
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
            tableLayout: "fixed", // lets our per-column widths take effect
            "& .MuiTableCell-root": {
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            },
            // The Actions column stays visible while scrolling sideways.
            "& .col-actions": {
              position: "sticky",
              right: 0,
              bgcolor: "background.paper",
              boxShadow: "-6px 0 8px -6px rgba(0,0,0,0.25)",
              zIndex: 2,
            },
            "& .MuiTableCell-head.col-actions": { zIndex: 4 },
            // The thin draggable handle on the right edge of each header cell.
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
          {/* Column widths (used because tableLayout is "fixed"). */}
          <colgroup>
            {columns.map((column, index) => (
              <col key={column.label} style={{ width: widths[index] }} />
            ))}
          </colgroup>

          {/* ---- Header ---- */}
          <TableHead sx={{ height: 44 }}>
            <TableRow>
              {columns.map((column, index) => {
                const isLast = index === columns.length - 1;
                return (
                  <TableCell
                    key={column.label}
                    title={column.label}
                    align={column.align ?? "left"}
                    className={isLast ? "col-actions" : undefined}
                    sx={{ position: "relative", fontWeight: 700, bgcolor: "background.paper" }}
                  >
                    {column.label}
                    {/* No resize handle on the last (sticky) column. */}
                    {!isLast && (
                      <Box
                        className="col-resizer"
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${column.label} column`}
                        title="Drag to resize; double-click to reset"
                        tabIndex={0}
                        onMouseDown={(event) => startResize(index, event)}
                        onDoubleClick={() => resetWidth(index)}
                        onKeyDown={(event) => {
                          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
                          event.preventDefault();
                          nudgeWidth(index, event.key === "ArrowRight" ? 16 : -16);
                        }}
                      />
                    )}
                  </TableCell>
                );
              })}
            </TableRow>
          </TableHead>

          {/* ---- Body ---- */}
          <TableBody>
            {pageRows.map((row) => (
              <ClientReceiptRowView
                key={row.id}
                row={row}
                onReopen={() => setReopenRow(row)}
                onApprove={() => setApproveRow(row)}
                onUpdate={() => setUpdateRow(row)}
              />
            ))}

            {/* Empty state */}
            {pageRows.length === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} align="center" sx={{ py: 5 }}>
                  <Typography color="text.secondary">No client receipts found.</Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <TablePagination
        component="div"
        count={visibleRows.length}
        page={safePage}
        onPageChange={(_, nextPage) => setPage(nextPage)}
        rowsPerPage={rowsPerPage}
        onRowsPerPageChange={(event) => {
          setRowsPerPage(Number(event.target.value));
          setPage(0);
        }}
        rowsPerPageOptions={[10, 25, 50]}
      />

      {/* ---- Dialogs (defined at the bottom of this file) ---- */}

      {/* Mounted only while a row is selected, so the form always starts fresh. */}
      {updateRow && (
        <UpdateReceiptDialog
          row={updateRow}
          onSubmit={onUpdateReceipt}
          onClose={() => setUpdateRow(null)}
        />
      )}

      <ReceiptConfirmDialog
        row={reopenRow}
        tone="warning"
        icon={<LockOpenRoundedIcon fontSize="small" />}
        title="Reopen Receipt"
        question="Are you sure you want to reopen the receipt request for this invoice?"
        note={
          <>
            The receipt will be marked as <strong>Reopen Request</strong> until it is reviewed.
          </>
        }
        confirmLabel="Confirm Reopen"
        onClose={() => setReopenRow(null)}
        onConfirm={confirmReopen}
      />

      <ReceiptConfirmDialog
        row={approveRow}
        tone="success"
        icon={<CheckCircleRoundedIcon fontSize="small" />}
        title="Approve Reopen Request"
        question="Are you sure you want to approve the reopen request for this invoice?"
        note={
          <>
            The receipt will be reopened and the <strong>Update Receipt</strong> action will be
            available again.
          </>
        }
        confirmLabel="Confirm Approve"
        onClose={() => setApproveRow(null)}
        onConfirm={confirmApprove}
      />
    </Paper>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. One table row                                                          */
/* -------------------------------------------------------------------------- */

const numericCellSx = { fontVariantNumeric: "tabular-nums" } as const;

function ClientReceiptRowView({
  row,
  onReopen,
  onApprove,
  onUpdate,
}: {
  row: ClientReceiptRow;
  onReopen: () => void;
  onApprove: () => void;
  onUpdate: () => void;
}) {
  const isExtra = row.invoiceType === "extra";
  const action = getRowAction(row);

  return (
    <TableRow
      hover
      // "Extra" invoices get an orange left border and a light orange tint.
      sx={(theme) => {
        const dark = theme.palette.mode === "dark";
        const tint = dark ? "rgba(255, 167, 38, 0.08)" : "rgba(237, 108, 2, 0.06)";
        const tintHover = dark ? "rgba(255, 167, 38, 0.14)" : "rgba(237, 108, 2, 0.12)";
        return {
          "& > .MuiTableCell-root:first-of-type": {
            borderLeft: isExtra ? `4px solid ${theme.palette.warning.main}` : undefined,
          },
          // `:not(.col-actions)` keeps the sticky Actions cell opaque.
          "& > .MuiTableCell-root:not(.col-actions)": {
            backgroundColor: isExtra ? tint : undefined,
          },
          "&:hover > .MuiTableCell-root:not(.col-actions)": {
            backgroundColor: isExtra ? tintHover : undefined,
          },
        };
      }}
    >
      {/* The order of these cells must match the `columns` array above. */}
      <TableCell>
        <Typography variant="body2" sx={{ fontWeight: 700 }} noWrap>
          {row.invoiceNumber || "—"}
        </Typography>
      </TableCell>
      <TableCell>
        <Chip
          size="small"
          label={isExtra ? "Extra" : "Main"}
          color={isExtra ? "warning" : "primary"}
          variant="outlined"
        />
      </TableCell>
      <TableCell>{formatDate(row.invoiceDate)}</TableCell>
      <TableCell>{formatDate(row.receiptDate)}</TableCell>
      <TableCell>
        <Chip
          size="small"
          label={row.status || "—"}
          color={receiptStatusColors[row.status] ?? "default"}
          variant="outlined"
        />
      </TableCell>
      <TableCell>{row.client || "—"}</TableCell>
      <TableCell>{row.clientPoNumber || "—"}</TableCell>
      <TableCell>{row.vessel || "—"}</TableCell>
      <TableCell>{row.manifestNumber || "—"}</TableCell>
      <TableCell>{row.mode || "—"}</TableCell>
      <TableCell>{row.origin || "—"}</TableCell>
      <TableCell>{row.destination || "—"}</TableCell>
      <TableCell>{formatDate(row.departureDate)}</TableCell>
      <TableCell>{formatDate(row.arrivalDate)}</TableCell>

      {/* Money columns */}
      <TableCell align="right" sx={numericCellSx}>
        {formatAmount(row.totalAmount, row.currency)}
      </TableCell>
      <TableCell align="right" sx={numericCellSx}>
        {formatAmount(row.receivedAmount, row.currency)}
      </TableCell>
      <TableCell align="right" sx={numericCellSx}>
        {formatAmount(row.outstandingAmount, row.currency)}
      </TableCell>
      <TableCell align="right" sx={numericCellSx}>
        {formatAmount(row.finalProfit, row.currency)}
      </TableCell>
      <TableCell align="right" sx={numericCellSx}>
        {`${row.finalProfitPercentage.toFixed(2)}%`}
      </TableCell>

      <TableCell>{row.bankRefNo || "—"}</TableCell>
      <TableCell>{row.clientBankRefNo || "—"}</TableCell>
      <TableCell align="center">
        <ReceiptDocumentCell name={row.documentName} dataUrl={row.documentDataUrl} />
      </TableCell>

      {/* Sticky Actions cell: shows ONE button depending on the row's status. */}
      <TableCell align="center" className="col-actions">
        {action === "reopen" && (
          <Button size="small" variant="contained" color="warning" disableElevation onClick={onReopen}>
            Reopen Request
          </Button>
        )}
        {action === "approve" && (
          <Button size="small" variant="contained" color="success" disableElevation onClick={onApprove}>
            Approve
          </Button>
        )}
        {action === "update" && (
          <Button size="small" variant="contained" disableElevation onClick={onUpdate}>
            Update Receipt
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. Docs column: PDF icon + popover with Open / Download                   */
/* -------------------------------------------------------------------------- */

function ReceiptDocumentCell({ name, dataUrl }: { name?: string; dataUrl?: string }) {
  // The element the popover is anchored to (null = popover closed).
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  // No document attached.
  if (!name || !dataUrl) {
    return (
      <Typography variant="body2" color="text.disabled">
        —
      </Typography>
    );
  }

  /** Triggers a browser download by clicking a temporary link. */
  const downloadDocument = () => {
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = name;
    link.click();
  };

  return (
    <>
      <Tooltip title="1 document" arrow>
        <IconButton
          size="small"
          color="error"
          aria-label="Show receipt documents"
          onClick={(event) => setAnchor(event.currentTarget)}
          sx={{ p: 0.5 }}
        >
          <Badge badgeContent={1} color="error">
            <PictureAsPdfIcon sx={{ fontSize: "1.2rem" }} />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
        slotProps={{ paper: { sx: { width: 340, borderRadius: 2 } } }}
      >
        <Box sx={{ px: 2, py: 1, borderBottom: 1, borderColor: "divider" }}>
          <Typography variant="subtitle2">Receipt Document</Typography>
        </Box>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1, px: 2, py: 1 }}>
          <PictureAsPdfIcon color="error" fontSize="small" />
          <Typography variant="body2" noWrap title={name} sx={{ flex: 1 }}>
            {name}
          </Typography>
          <Tooltip title="Open" arrow>
            <IconButton
              size="small"
              aria-label={`Open ${name}`}
              onClick={() => window.open(dataUrl, "_blank", "noopener,noreferrer")}
            >
              <OpenInNewIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
          <Tooltip title="Download" arrow>
            <IconButton size="small" aria-label={`Download ${name}`} onClick={downloadDocument}>
              <FileDownloadOutlinedIcon sx={{ fontSize: 16 }} />
            </IconButton>
          </Tooltip>
        </Box>
      </Popover>
    </>
  );
}

/* -------------------------------------------------------------------------- */
/*  6. Update / Edit receipt dialog                                           */
/* -------------------------------------------------------------------------- */

/** Shared "file card" look used for the selected file and the existing file. */
function FileCard({ name, size, onRemove, removeLabel }: {
  name: string;
  size?: string;
  onRemove: () => void;
  removeLabel: string;
}) {
  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        p: 1.25,
        borderRadius: 2,
        border: 1,
        borderColor: "divider",
        bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
      }}
    >
      <InsertDriveFileRoundedIcon color="primary" />
      <Typography variant="body2" sx={{ flex: 1, fontWeight: 600 }} noWrap>
        {name}
      </Typography>
      {size && (
        <Typography variant="caption" color="text.secondary">
          {size}
        </Typography>
      )}
      <IconButton size="small" onClick={onRemove} aria-label={removeLabel}>
        <CloseRoundedIcon fontSize="small" />
      </IconButton>
    </Box>
  );
}

/** Small "label / value" block used in the dialog's summary strip. */
function SummaryItem({ label, value, align = "left", valueSx }: {
  label: string;
  value: ReactNode;
  align?: "left" | "right";
  valueSx?: object;
}) {
  return (
    <Box sx={{ minWidth: 0, textAlign: align, flexShrink: align === "right" ? 0 : 1 }}>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ display: "block", lineHeight: 1.6, letterSpacing: 0.8 }}
      >
        {label}
      </Typography>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.3, ...valueSx }} noWrap>
        {value}
      </Typography>
    </Box>
  );
}

function UpdateReceiptDialog({
  row,
  onSubmit,
  onClose,
}: {
  row: ClientReceiptRow;
  onSubmit?: Props["onUpdateReceipt"];
  onClose: () => void;
}) {
  // "Reopened" rows already have a payment, so the form edits it.
  // Any other row records a NEW payment.
  const isEditing = row.status === "Reopened";

  // The most the user may enter: what is still outstanding, plus the existing
  // payment when editing (because that payment is being replaced).
  const maximumAmount = row.outstandingAmount + (isEditing ? row.amount : 0);

  // Form state - starts from the row because this dialog is mounted per-row.
  const [amountReceived, setAmountReceived] = useState(isEditing ? String(row.amount) : "");
  const [ourBankReference, setOurBankReference] = useState(isEditing ? row.bankRefNo : "");
  const [clientBankReference, setClientBankReference] = useState(
    isEditing ? row.referenceNumber : "",
  );
  const [receivedDate, setReceivedDate] = useState(
    isEditing && row.receiptDate ? row.receiptDate.slice(0, 10) : todayIso(),
  );
  const [attachment, setAttachment] = useState<File | null>(null); // newly chosen file
  const [removeExistingDocument, setRemoveExistingDocument] = useState(false);
  const [error, setError] = useState("");

  const showExistingDocument = isEditing && Boolean(row.documentName) && !removeExistingDocument;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!onSubmit) return;

    // --- Validation: stop at the first problem and show it ---
    const amount = Number(amountReceived);
    if (!amountReceived.trim() || !Number.isFinite(amount) || amount <= 0) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (amount > maximumAmount) {
      setError("Amount received cannot exceed the outstanding amount.");
      return;
    }
    if (!receivedDate) {
      setError("Select the date the payment was received.");
      return;
    }

    // --- Save: the parent may throw (e.g. API error) - show that message ---
    try {
      await onSubmit(row, {
        amountReceived: amount,
        ourBankReference: ourBankReference.trim(),
        clientBankReference: clientBankReference.trim(),
        receivedDate,
        removeDocument: removeExistingDocument,
        document: attachment,
      });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save receipt update.");
    }
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <Box component="form" onSubmit={handleSubmit}>
        {/* ---- Header: title + invoice / outstanding summary ---- */}
        <DialogTitle component="div" sx={{ p: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, pt: 2.5, pb: 2 }}>
            <Avatar
              sx={{
                bgcolor: (t) => alpha(t.palette.primary.main, 0.12),
                color: "primary.main",
                width: 40,
                height: 40,
              }}
            >
              <ReceiptLongRoundedIcon fontSize="small" />
            </Avatar>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography variant="h6" component="h2" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                {isEditing ? "Edit Receipt" : "Update Receipt"}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {isEditing
                  ? "Update the existing receipt details"
                  : "Record a payment against this invoice"}
              </Typography>
            </Box>
            <IconButton color="error" onClick={onClose} size="small" aria-label="Close">
              <CloseRoundedIcon fontSize="small" />
            </IconButton>
          </Box>

          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              gap: 3,
              mx: 3,
              mb: 1,
              px: 2.5,
              py: 2,
              borderRadius: 2,
              border: 1,
              borderColor: "divider",
              bgcolor: (t) => alpha(t.palette.text.primary, 0.03),
            }}
          >
            <SummaryItem label="Invoice No" value={row.invoiceNumber} />
            <SummaryItem
              label="Outstanding"
              align="right"
              value={formatAmount(row.outstandingAmount, row.currency)}
              valueSx={{ fontWeight: 800, color: "error.main", fontVariantNumeric: "tabular-nums" }}
            />
          </Box>
        </DialogTitle>

        {/* ---- Body: the form fields ---- */}
        <DialogContent sx={{ px: 3, py: 3 }}>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
              gap: 2.5,
              pt: 0.5,
            }}
          >
            <TextField
              autoFocus
              required
              fullWidth
              size="small"
              type="number"
              label="Amount Received"
              value={amountReceived}
              onChange={(event) => {
                setAmountReceived(event.target.value);
                setError("");
              }}
              helperText={`Maximum ${formatAmount(maximumAmount, row.currency)}`}
              slotProps={{
                htmlInput: { min: 0.01, max: maximumAmount, step: "any" },
                input: {
                  startAdornment: row.currency ? (
                    <InputAdornment position="start">{row.currency}</InputAdornment>
                  ) : undefined,
                  // "Full" chip fills in the maximum allowed amount.
                  endAdornment: (
                    <InputAdornment position="end">
                      <Chip
                        label="Full"
                        size="small"
                        clickable
                        color="primary"
                        variant="outlined"
                        onClick={() => {
                          setAmountReceived(String(maximumAmount));
                          setError("");
                        }}
                      />
                    </InputAdornment>
                  ),
                },
              }}
            />

            <TextField
              required
              fullWidth
              size="small"
              type="date"
              label="Received Date"
              value={receivedDate}
              onChange={(event) => setReceivedDate(event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <TextField
              fullWidth
              size="small"
              label="Our Bank Reference"
              value={ourBankReference}
              onChange={(event) => setOurBankReference(event.target.value)}
            />

            <TextField
              fullWidth
              size="small"
              label="Client Bank Reference"
              value={clientBankReference}
              onChange={(event) => setClientBankReference(event.target.value)}
            />

            {/* Supporting document: new file card, existing file card, or upload box */}
            <Box sx={{ gridColumn: { sm: "1 / -1" } }}>
              <Typography variant="caption" color="text.secondary" sx={{ mb: 0.75, display: "block" }}>
                Supporting Document
              </Typography>

              {attachment ? (
                <FileCard
                  name={attachment.name}
                  size={`${(attachment.size / 1024).toFixed(1)} KB`}
                  removeLabel="Remove file"
                  onRemove={() => setAttachment(null)}
                />
              ) : showExistingDocument ? (
                <FileCard
                  name={row.documentName ?? ""}
                  removeLabel="Remove existing document"
                  onRemove={() => setRemoveExistingDocument(true)}
                />
              ) : (
                <Box
                  component="label"
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 0.5,
                    py: 2.5,
                    borderRadius: 2,
                    border: 2,
                    borderStyle: "dashed",
                    borderColor: "divider",
                    color: "text.secondary",
                    cursor: "pointer",
                    transition: "all .2s",
                    "&:hover": {
                      borderColor: "primary.main",
                      color: "primary.main",
                      bgcolor: (t) => alpha(t.palette.primary.main, 0.04),
                    },
                  }}
                >
                  <CloudUploadRoundedIcon />
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    Click to upload document
                  </Typography>
                  <input
                    hidden
                    type="file"
                    onChange={(event) => {
                      setAttachment(event.target.files?.[0] ?? null);
                      setRemoveExistingDocument(false);
                    }}
                  />
                </Box>
              )}
            </Box>

            {error && (
              <Alert
                severity="error"
                variant="outlined"
                sx={{ gridColumn: { sm: "1 / -1" }, borderRadius: 2 }}
              >
                {error}
              </Alert>
            )}
          </Box>
        </DialogContent>

        <Divider />

        {/* ---- Footer ---- */}
        <DialogActions sx={{ px: 3, py: 2, gap: 1, bgcolor: (t) => alpha(t.palette.text.primary, 0.02) }}>
          <Button type="button" color="error" variant="outlined" onClick={onClose} sx={{ textTransform: "none" }}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disableElevation
            disabled={!onSubmit}
            sx={{ textTransform: "none", fontWeight: 600, px: 3, borderRadius: 2 }}
          >
            Submit
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/*  7. Shared confirm dialog (Reopen + Approve)                               */
/* -------------------------------------------------------------------------- */

/**
 * Reopen and Approve dialogs only differ in colour and text, so they share
 * this one component. The dialog is open while `row` is not null.
 */
function ReceiptConfirmDialog({
  row,
  tone,
  icon,
  title,
  question,
  note,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  row: ClientReceiptRow | null;
  tone: "warning" | "success";
  icon: ReactNode;
  title: string;
  question: string;
  note: ReactNode;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={Boolean(row)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      slotProps={{ paper: { sx: { borderRadius: 3 } } }}
    >
      {/* ---- Header ---- */}
      <DialogTitle component="div" sx={{ p: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, pt: 2.5, pb: 1.5 }}>
          <Avatar
            sx={{
              bgcolor: (t) => alpha(t.palette[tone].main, 0.14),
              color: `${tone}.main`,
              width: 40,
              height: 40,
            }}
          >
            {icon}
          </Avatar>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 700, flex: 1, minWidth: 0 }}>
            {title}
          </Typography>
          <IconButton size="small" aria-label="Close" onClick={onClose}>
            <CloseRoundedIcon fontSize="small" />
          </IconButton>
        </Box>
      </DialogTitle>

      {/* ---- Body: question, invoice summary, note ---- */}
      <DialogContent sx={{ px: 3, pt: 1, pb: 3 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {question}
        </Typography>

        {row && (
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              gap: 2,
              px: 2,
              py: 1.75,
              borderRadius: 2,
              border: 1,
              borderColor: "divider",
              bgcolor: (t) => alpha(t.palette.text.primary, 0.03),
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.6, letterSpacing: 0.8 }}>
                  Invoice No
                </Typography>
                <Typography variant="subtitle2" sx={{ fontWeight: 700 }} noWrap>
                  {row.invoiceNumber}
                </Typography>
              </Box>
              <Typography color="primary" noWrap sx={{ fontWeight: 700 }}>
                {row.client}
              </Typography>
            </Box>

            <Box sx={{ textAlign: "right", flexShrink: 0 }}>
              <Typography
                variant="overline"
                color="text.secondary"
                sx={{ display: "block", lineHeight: 1.6, letterSpacing: 0.8 }}
              >
                Received
              </Typography>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                {formatAmount(row.receivedAmount, row.currency)}
              </Typography>
            </Box>
          </Box>
        )}

        <Alert severity={tone} variant="outlined" sx={{ mt: 2, borderRadius: 2 }}>
          {note}
        </Alert>
      </DialogContent>

      <Divider />

      {/* ---- Footer ---- */}
      <DialogActions sx={{ px: 3, py: 2, gap: 1, bgcolor: (t) => alpha(t.palette.text.primary, 0.02) }}>
        <Button variant="outlined" color="error" onClick={onClose} sx={{ textTransform: "none" }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={tone}
          disableElevation
          onClick={onConfirm}
          sx={{ textTransform: "none", fontWeight: 600, px: 3, borderRadius: 2 }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import DeleteIcon from "@mui/icons-material/Delete";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditIcon from "@mui/icons-material/Edit";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import LockOpenRoundedIcon from "@mui/icons-material/LockOpenRounded";
import ReceiptLongRoundedIcon from "@mui/icons-material/ReceiptLongRounded";
import VisibilityIcon from "@mui/icons-material/Visibility";
import {
  Alert,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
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
import { alpha } from "@mui/material/styles";
import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import {
  PROFORMA_INVOICE_STORAGE_KEY,
  PROFORMA_RECEIPT_STORAGE_KEY,
  ProformaInvoiceSchema,
  ProformaReceiptRecordSchema,
  type ProformaReceiptIndexFilters,
  type ProformaReceiptRecord,
} from "../types/proformaInvoice.types";
import { DEMO_BANKS } from "../../master/banks/bankData";

/* -------------------------------------------------------------------------- */
/*  Data + helpers                                                            */
/* -------------------------------------------------------------------------- */

/** Result of loading receipts. A non-empty `error` is shown in an alert. */
type LoadResult = {
  receipts: ProformaReceiptRecord[];
  error: string;
};

// Temporary demo data. Replace loadReceipts() with a real API call later.
const DEMO_RECEIPTS: ProformaReceiptRecord[] = [
  {
    invoiceId: "demo-proforma-001",
    client: "Northstar Freight",
    bankId: "1",
    bankReference: "BNK-REF-260101",
    clientReference: "CL-REF-4102",
    comments: "Initial payment received.",
    receivedDate: "2026-10-28",
    amount: 1250,
    status: "Received",
    documents: [],
  },
  {
    invoiceId: "demo-proforma-002",
    client: "Cedar & Coast Trading",
    bankId: "3",
    bankReference: "BNK-REF-260102",
    clientReference: "CC-REF-8831",
    comments: "Payment received in full.",
    receivedDate: "2026-11-03",
    amount: 4875.5,
    status: "Reopen Request",
    documents: [],
  },
  {
    invoiceId: "demo-proforma-003",
    client: "Pacific Bridge Logistics",
    bankId: "5",
    bankReference: "BNK-REF-260103",
    clientReference: "PB-REF-6204",
    comments: "Awaiting confirmation from client.",
    receivedDate: "2026-11-10",
    amount: 900,
    status: "Reopened",
    documents: [],
  },
];

/** Initial state loader (runs once when the component mounts). */
const loadReceipts = (): LoadResult => {
  try {
    const stored: unknown = JSON.parse(window.localStorage.getItem(PROFORMA_RECEIPT_STORAGE_KEY) ?? "[]");
    if (!Array.isArray(stored)) throw new Error("Saved proforma receipts have an invalid format.");
    const saved = stored.map((item) => ProformaReceiptRecordSchema.parse(item));
    const savedByInvoice = new Map(saved.map((receipt) => [receipt.invoiceId, receipt]));
    return {
      receipts: DEMO_RECEIPTS.map((receipt) => {
        const savedReceipt = savedByInvoice.get(receipt.invoiceId);
        return savedReceipt ? { ...savedReceipt, status: receipt.status } : receipt;
      }),
      error: "",
    };
  } catch (error) {
    return { receipts: DEMO_RECEIPTS, error: error instanceof Error ? error.message : "Could not load proforma receipts." };
  }
};

/** Builds the display invoice number, e.g. "demo-proforma-002" -> "PF-DEMO-PRO". */
const getInvoiceNumber = (invoiceId: string) =>
  `PF-${invoiceId === "demo-proforma-001" ? "DEMO-001" : invoiceId.slice(0, 8).toUpperCase()}`;

/** "2026-11-03" -> locale date string, or "—" when empty. */
const formatDate = (value: string) =>
  value ? new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString() : "—";

/** 4875.5 -> "4,875.50". */
const formatAmount = (value: number) =>
  Number(value).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/** Chip colour for a receipt status. */
const getStatusColor = (
  status: ProformaReceiptRecord["status"],
): "default" | "success" | "warning" | "error" | "info" => {
  if (status === "Received") return "success";
  if (status === "Partially Received") return "warning";
  if (status === "Overdue" || status === "Reopen Request") return "error";
  if (status === "Reopened") return "info";
  return "default";
};

/** Text shown to the user for a status (some are reworded for clarity). */
const getStatusLabel = (status: ProformaReceiptRecord["status"]) => {
  if (status === "Reopen Request") return "Reopen Request Sent";
  if (status === "Reopened") return "Reopen Approved";
  return status;
};

/* -------------------------------------------------------------------------- */
/*  Table                                                                     */
/* -------------------------------------------------------------------------- */

export default function ProformaInvoiceReceiptIndexTable({
  filters,
}: {
  filters: ProformaReceiptIndexFilters;
}) {
  const navigate = useNavigate();

  // Data
  const [loadResult, setLoadResult] = useState(loadReceipts);

  // Paging
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Row checkboxes (stores invoiceIds)
  const [selected, setSelected] = useState<string[]>([]);

  // Dialog targets: each dialog is open while its target is not null.
  const [selectedReceipt, setSelectedReceipt] = useState<ProformaReceiptRecord | null>(null); // View
  const [deleteTarget, setDeleteTarget] = useState<ProformaReceiptRecord | null>(null); // Delete
  const [requestTarget, setRequestTarget] = useState<ProformaReceiptRecord | null>(null); // Request reopen
  const [approveTarget, setApproveTarget] = useState<ProformaReceiptRecord | null>(null); // Approve reopen

  // Error message from the last action (edit / reopen), shown in an alert.
  const [actionError, setActionError] = useState("");

  /** Single place that replaces the receipts list and keeps `selected` valid. */
  const updateReceipts = (receipts: ProformaReceiptRecord[]) => {
    setLoadResult({ receipts, error: "" });
    setSelected((current) =>
      current.filter((invoiceId) =>
        receipts.some((receipt) => receipt.invoiceId === invoiceId),
      ),
    );
    setActionError("");
  };

  /**
   * Opens the edit page for the receipt's invoice. The invoice is read from
   * localStorage; if it is missing or invalid an error is shown instead.
   */
  const handleEdit = (receipt: ProformaReceiptRecord) => {
    try {
      const stored: unknown = JSON.parse(
        window.localStorage.getItem(PROFORMA_INVOICE_STORAGE_KEY) ?? "[]",
      );
      if (!Array.isArray(stored)) {
        throw new Error("Saved proforma invoice data has an invalid format.");
      }
      const invoice = stored
        .map((item) => ProformaInvoiceSchema.parse(item))
        .find((item) => item.id === receipt.invoiceId);
      navigate(
        `/finance/proforma-receipts/edit/${encodeURIComponent(receipt.invoiceId)}`,
        { state: { invoice, receipt } },
      );
    } catch (error) {
      console.error("Could not open proforma receipt for editing.", error);
      setActionError(
        error instanceof Error ? error.message : "Could not open proforma receipt for editing.",
      );
    }
  };

  /** Removes the receipt that is open in the delete dialog. */
  const handleDelete = () => {
    if (!deleteTarget) return;
    const nextReceipts = loadResult.receipts.filter(
      (receipt) => receipt.invoiceId !== deleteTarget.invoiceId,
    );
    updateReceipts(nextReceipts);
    if (selectedReceipt?.invoiceId === deleteTarget.invoiceId) setSelectedReceipt(null);
    setDeleteTarget(null);
  };

  /** Changes one receipt's status (used by the reopen workflow). */
  const setReceiptStatus = (
    invoiceId: string,
    status: ProformaReceiptRecord["status"],
  ) =>
    updateReceipts(
      loadResult.receipts.map((receipt) =>
        receipt.invoiceId === invoiceId ? { ...receipt, status } : receipt,
      ),
    );

  /** Received / Partially Received  ->  Reopen Request */
  const handleRequestReopen = () => {
    if (!requestTarget) return;
    setReceiptStatus(requestTarget.invoiceId, "Reopen Request");
    setRequestTarget(null);
  };

  /** Reopen Request  ->  Reopened (edit becomes available) */
  const handleApproveReopen = () => {
    if (!approveTarget) return;
    setReceiptStatus(approveTarget.invoiceId, "Reopened");
    setApproveTarget(null);
  };

  // ---- Filtering: text search + client filter + bank filter ----
  const search = filters.search.trim().toLowerCase();
  const filteredReceipts = loadResult.receipts.filter((receipt) => {
    const bank = DEMO_BANKS.find((item) => String(item.id) === receipt.bankId);
    const searchableText = [
      receipt.client,
      getInvoiceNumber(receipt.invoiceId),
      bank?.bank ?? "",
      receipt.bankReference,
      receipt.clientReference,
      receipt.amount,
      receipt.receivedDate,
      receipt.status,
      getStatusLabel(receipt.status),
      receipt.comments,
      ...receipt.documents.map((document) => document.name),
    ].join(" ").toLowerCase();
    return searchableText.includes(search)
      && (!filters.client || receipt.client === filters.client)
      && (!filters.bankId || receipt.bankId === filters.bankId);
  });
  // ---- Paging: `safePage` keeps us on a valid page when filters shrink the list ----
  const pageCount = Math.max(1, Math.ceil(filteredReceipts.length / rowsPerPage));
  const safePage = Math.min(page, pageCount - 1);
  const visibleReceipts = filteredReceipts.slice(
    safePage * rowsPerPage,
    safePage * rowsPerPage + rowsPerPage,
  );
  // ---- Selection helpers (header checkbox acts on the current page only) ----
  const pageIds = visibleReceipts.map((receipt) => receipt.invoiceId);
  const allOnPageSelected =
    pageIds.length > 0 && pageIds.every((invoiceId) => selected.includes(invoiceId));
  const someOnPageSelected =
    pageIds.some((invoiceId) => selected.includes(invoiceId)) && !allOnPageSelected;
  const selectedRows = filteredReceipts.filter((receipt) =>
    selected.includes(receipt.invoiceId),
  );

  const handleSelectAll = () => {
    setSelected((current) =>
      allOnPageSelected
        ? current.filter((invoiceId) => !pageIds.includes(invoiceId))
        : [...new Set([...current, ...pageIds])],
    );
  };

  /** Downloads the selected rows as a CSV file (opens fine in Excel). */
  const handleExport = () => {
    const csvCell = (value: string | number) => `"${String(value).replaceAll('"', '""')}"`;
    const headers = [
      "Client",
      "Invoice No",
      "Bank",
      "Bank Ref No",
      "Client Ref No",
      "Amount",
      "Received Date",
      "Status",
      "Comments",
      "Documents",
    ];
    const rows = selectedRows.map((receipt) => {
      const bank = DEMO_BANKS.find((item) => String(item.id) === receipt.bankId);
      return [
        receipt.client,
        getInvoiceNumber(receipt.invoiceId),
        bank ? `${bank.bank} (${bank.currency})` : "",
        receipt.bankReference,
        receipt.clientReference,
        formatAmount(receipt.amount),
        formatDate(receipt.receivedDate),
        getStatusLabel(receipt.status),
        receipt.comments,
        receipt.documents.map((document) => document.name).join("; "),
      ];
    });
    const csv = [
      headers.map(csvCell).join(","),
      ...rows.map((row) => row.map(csvCell).join(",")),
    ].join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "proforma-invoice-receipts.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
      {/* Alerts: load error, and action error (hidden while a dialog shows it) */}
      {loadResult.error && <Alert severity="error">{loadResult.error}</Alert>}
      {actionError && !requestTarget && !approveTarget && !deleteTarget && (
        <Alert severity="error">{actionError}</Alert>
      )}
      {/* Bulk bar: appears when at least one row is checked */}
      {selectedRows.length > 0 && (
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
            flexWrap: "wrap",
            px: 2,
            py: 1,
            bgcolor: "action.hover",
            borderRadius: 2,
            border: 1,
            borderColor: "divider",
          }}
        >
          <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>
            {selectedRows.length} items selected
          </Typography>
          <Button
            variant="contained"
            size="small"
            color="success"
            startIcon={<FileDownloadOutlinedIcon />}
            onClick={handleExport}
            sx={{ textTransform: "none", borderRadius: 20 }}
          >
            Export CSV
          </Button>
        </Box>
      )}
      {/* ---- Table ---- */}
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <TableContainer sx={{ maxHeight: "calc(100vh - 300px)", overflow: "auto" }}>
          <Table
            stickyHeader
            size="small"
            sx={(theme) => ({
              minWidth: 1500,
              "& .col-actions": {
                position: "sticky",
                right: 0,
                zIndex: 2,
                bgcolor: "background.paper",
                boxShadow: "-6px 0 8px -6px rgba(0,0,0,0.25)",
              },
              "& .MuiTableCell-head.col-actions": { zIndex: 4 },
              "& .MuiTableBody-root .MuiTableRow-root:nth-of-type(even) .col-actions": {
                bgcolor: alpha(theme.palette.primary.main, 0.02),
              },
              "& .MuiTableBody-root .MuiTableRow-root:hover .col-actions": {
                backgroundImage: `linear-gradient(${theme.palette.action.hover}, ${theme.palette.action.hover})`,
              },
              "& .MuiTableBody-root .MuiTableRow-root.Mui-selected .col-actions": {
                backgroundImage: `linear-gradient(${alpha(theme.palette.primary.main, 0.08)}, ${alpha(theme.palette.primary.main, 0.08)})`,
              },
            })}
          >
            <TableHead>
              <TableRow sx={{ height: 42 }}>
                <TableCell padding="checkbox" sx={{ bgcolor: "background.paper" }}>
                  <Checkbox
                    size="small"
                    checked={allOnPageSelected}
                    indeterminate={someOnPageSelected}
                    onChange={handleSelectAll}
                    slotProps={{
                      input: { "aria-label": "Select all receipt rows on this page" },
                    }}
                  />
                </TableCell>
                {[
                  "Client",
                  "Invoice No",
                  "Bank",
                  "Bank Ref No",
                  "Client Ref No",
                  "Amount",
                  "Received Date",
                  "Status",
                  "Comments",
                  "Docs",
                  "Actions",
                ].map((label) => (
                  <TableCell
                    key={label}
                    className={label === "Actions" ? "col-actions" : undefined}
                    sx={{
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                      bgcolor: "background.paper",
                      borderBottom: "2px solid",
                      borderColor: "divider",
                    }}
                  >
                    {label}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {visibleReceipts.map((receipt) => {
                // What this row is allowed to do, based on its status:
                const bank = DEMO_BANKS.find((item) => String(item.id) === receipt.bankId);
                const canRequestReopen =
                  receipt.status === "Received" || receipt.status === "Partially Received";
                const canApprove = receipt.status === "Reopen Request";
                const canEdit = receipt.status === "Reopened";
                return (
                  <TableRow
                    key={receipt.invoiceId}
                    hover
                    selected={selected.includes(receipt.invoiceId)}
                    sx={{
                      height: 42,
                      "&:nth-of-type(even)": {
                        bgcolor: (theme) => alpha(theme.palette.primary.main, 0.02),
                      },
                    }}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={selected.includes(receipt.invoiceId)}
                        onChange={() =>
                          setSelected((current) =>
                            current.includes(receipt.invoiceId)
                              ? current.filter((invoiceId) => invoiceId !== receipt.invoiceId)
                              : [...current, receipt.invoiceId],
                          )
                        }
                        slotProps={{
                          input: {
                            "aria-label": `Select receipt for ${receipt.client}`,
                          },
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap", fontWeight: 600 }}>
                      {receipt.client || "—"}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {getInvoiceNumber(receipt.invoiceId)}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {bank ? `${bank.bank} (${bank.currency})` : "—"}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {receipt.bankReference || "—"}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {receipt.clientReference || "—"}
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
                    >
                      {formatAmount(receipt.amount)}
                    </TableCell>
                    <TableCell sx={{ whiteSpace: "nowrap" }}>
                      {formatDate(receipt.receivedDate)}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={getStatusLabel(receipt.status)}
                        color={getStatusColor(receipt.status)}
                      />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 220 }}>
                      <Tooltip title={receipt.comments || ""}>
                        <Typography variant="body2" noWrap>
                          {receipt.comments || "—"}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      {receipt.documents.length > 0 ? (
                        <Box sx={{ display: "flex", gap: 0.5 }}>
                          {receipt.documents.map((document, index) => (
                            <Tooltip key={`${document.name}-${index}`} title={document.name}>
                              <Button
                                component="a"
                                href={document.dataUrl}
                                download={document.name}
                                size="small"
                                aria-label={`Download ${document.name}`}
                                sx={{ minWidth: 32, px: 0.5 }}
                              >
                                <AttachFileIcon fontSize="small" />
                              </Button>
                            </Tooltip>
                          ))}
                        </Box>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    {/* Sticky actions: view, edit, request/approve reopen, delete */}
                    <TableCell className="col-actions">
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.25 }}>
                        <Tooltip title="View receipt">
                          <IconButton
                            size="small"
                            color="info"
                            aria-label={`View receipt for ${receipt.client}`}
                            onClick={() => setSelectedReceipt(receipt)}
                          >
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>

                        <Tooltip
                          title={canEdit ? "Edit receipt" : "Edit available after reopen is approved"}
                        >
                          <span>
                            <IconButton
                              size="small"
                              color={canEdit ? "primary" : "default"}
                              aria-label={`Edit receipt for ${receipt.client}`}
                              disabled={!canEdit}
                              onClick={() => handleEdit(receipt)}
                            >
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>

                        {canRequestReopen && (
                          <Tooltip title="Request reopen">
                            <IconButton
                              size="small"
                              color="warning"
                              aria-label={`Request reopen for ${receipt.client}`}
                              onClick={() => {
                                setRequestTarget(receipt);
                                setActionError("");
                              }}
                            >
                              <LockOpenRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}

                        {canApprove && (
                          <Tooltip title="Approve reopen request">
                            <IconButton
                              size="small"
                              color="success"
                              aria-label={`Approve reopen request for ${receipt.client}`}
                              onClick={() => {
                                setApproveTarget(receipt);
                                setActionError("");
                              }}
                            >
                              <CheckCircleOutlineRoundedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}

                        <Tooltip title="Delete receipt">
                          <IconButton
                            size="small"
                            color="error"
                            aria-label={`Delete receipt for ${receipt.client}`}
                            onClick={() => {
                              setDeleteTarget(receipt);
                              setActionError("");
                            }}
                          >
                            <DeleteIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                );
              })}
              {visibleReceipts.length === 0 && (
                <TableRow>
                  <TableCell colSpan={12} align="center" sx={{ py: 5 }}>
                    <Typography color="text.secondary">
                      {filters.search || filters.client || filters.bankId
                        ? "No matching proforma receipts."
                        : "No proforma receipts yet."}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={filteredReceipts.length}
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

      {/* ---- Dialogs (components are defined at the bottom of this file) ---- */}

      {/* View dialog */}
      <ViewReceiptDialog
        receipt={selectedReceipt}
        invoiceNumber={selectedReceipt ? getInvoiceNumber(selectedReceipt.invoiceId) : ""}
        bankLabel={(() => {
          const bank = DEMO_BANKS.find((item) => String(item.id) === selectedReceipt?.bankId);
          return bank ? `${bank.bank} (${bank.currency})` : "—";
        })()}
        onClose={() => setSelectedReceipt(null)}
      />

      {/* Request reopen dialog */}
      <RequestReopenDialog
        receipt={requestTarget}
        invoiceNumber={requestTarget ? getInvoiceNumber(requestTarget.invoiceId) : ""}
        amountLabel={requestTarget ? formatAmount(requestTarget.amount) : ""}
        error={actionError}
        onClose={() => {
          setRequestTarget(null);
          setActionError("");
        }}
        onConfirm={handleRequestReopen}
      />

      {/* Approve reopen dialog */}
      <ApproveReopenDialog
        receipt={approveTarget}
        invoiceNumber={approveTarget ? getInvoiceNumber(approveTarget.invoiceId) : ""}
        amountLabel={approveTarget ? formatAmount(approveTarget.amount) : ""}
        error={actionError}
        onClose={() => {
          setApproveTarget(null);
          setActionError("");
        }}
        onConfirm={handleApproveReopen}
      />

      {/* Delete dialog */}
      <DeleteReceiptDialog
        receipt={deleteTarget}
        invoiceNumber={deleteTarget ? getInvoiceNumber(deleteTarget.invoiceId) : ""}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </Box>
  );
}

/* -------------------------------------------------------------------------- */
/*  View dialog                                                               */
/* -------------------------------------------------------------------------- */

/** One "label / value" pair inside the view dialog. */
function DetailItem({ label, value }: { label: string; value: ReactNode }) {
  return (
    <Box sx={{ minWidth: 0 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 600, wordBreak: "break-word" }}>
        {value}
      </Typography>
    </Box>
  );
}

/** Read-only details of one receipt. Open while `receipt` is not null. */
function ViewReceiptDialog({
  receipt,
  invoiceNumber,
  bankLabel,
  onClose,
}: {
  receipt: ProformaReceiptRecord | null;
  invoiceNumber: string;
  bankLabel: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={Boolean(receipt)}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      aria-labelledby="view-receipt-title"
      slotProps={{ paper: { sx: { borderRadius: 3 } } }}
    >
      {receipt && (
        <>
          <DialogTitle id="view-receipt-title" component="div" sx={{ p: 0 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, pt: 2.5, pb: 1.5 }}>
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
                  Receipt {invoiceNumber}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {receipt.client || "—"}
                </Typography>
              </Box>
              <Chip
                size="small"
                label={getStatusLabel(receipt.status)}
                color={getStatusColor(receipt.status)}
              />
              <IconButton size="small" aria-label="Close" onClick={onClose}>
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Box>
          </DialogTitle>

          <DialogContent dividers sx={{ px: 3, py: 2.5 }}>
            {/* Amount highlight */}
            <Box
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 2,
                px: 2,
                py: 1.5,
                mb: 2.5,
                borderRadius: 2,
                border: 1,
                borderColor: "divider",
                borderLeft: 4,
                borderLeftColor: "primary.main",
                bgcolor: (t) => alpha(t.palette.text.primary, 0.03),
              }}
            >
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Received amount
                </Typography>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                >
                  {formatAmount(receipt.amount)}
                </Typography>
              </Box>
              <Box sx={{ textAlign: "right" }}>
                <Typography variant="caption" color="text.secondary">
                  Received date
                </Typography>
                <Typography variant="body1" sx={{ fontWeight: 600 }}>
                  {formatDate(receipt.receivedDate)}
                </Typography>
              </Box>
            </Box>

            {/* Details */}
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" },
                gap: 2,
              }}
            >
              <DetailItem label="Bank" value={bankLabel} />
              <DetailItem label="Invoice no" value={invoiceNumber} />
              <DetailItem label="Bank reference" value={receipt.bankReference || "—"} />
              <DetailItem label="Client reference" value={receipt.clientReference || "—"} />
            </Box>

            {/* Comments */}
            <Box sx={{ mt: 2.5 }}>
              <Typography variant="caption" color="text.secondary">
                Comments
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: "pre-line", mt: 0.25 }}>
                {receipt.comments || "—"}
              </Typography>
            </Box>

            {/* Documents */}
            <Box sx={{ mt: 2.5 }}>
              <Typography variant="caption" color="text.secondary">
                Documents
              </Typography>
              {receipt.documents.length > 0 ? (
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mt: 0.75 }}>
                  {receipt.documents.map((document, index) => (
                    <Chip
                      key={`${document.name}-${index}`}
                      component="a"
                      href={document.dataUrl}
                      download={document.name}
                      clickable
                      size="small"
                      variant="outlined"
                      icon={<AttachFileIcon />}
                      label={document.name}
                    />
                  ))}
                </Box>
              ) : (
                <Typography variant="body2" sx={{ mt: 0.25 }}>
                  No documents attached
                </Typography>
              )}
            </Box>
          </DialogContent>

          <DialogActions sx={{ px: 3, py: 2 }}>
            <Button onClick={onClose} sx={{ textTransform: "none", fontWeight: 600 }}>
              Close
            </Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  );
}

/* -------------------------------------------------------------------------- */
/*  Reopen dialogs                                                            */
/* -------------------------------------------------------------------------- */

/** Props shared by the request and approve dialogs. */
type ReopenDialogProps = {
  receipt: ProformaReceiptRecord | null;
  invoiceNumber: string;
  amountLabel: string; // already formatted, e.g. "4,875.50"
  error?: string;
  onClose: () => void;
  onConfirm: () => void;
};

/** Colour theme of a dialog: amber for request, green for approve. */
type Tone = "warning" | "success";

type ShellProps = ReopenDialogProps & {
  tone: Tone;
  icon: ReactNode;
  title: string;
  description: string;
  note?: string;
  confirmLabel: string;
  titleId: string;
};

/**
 * Shared layout for both reopen dialogs: header, client/invoice/amount summary,
 * an info note, an optional error, and Cancel/Confirm buttons.
 * The two exported wrappers below only supply the text and colour.
 */
function ReopenDialogShell({
  receipt,
  invoiceNumber,
  amountLabel,
  error,
  onClose,
  onConfirm,
  tone,
  icon,
  title,
  description,
  note,
  confirmLabel,
  titleId,
}: ShellProps) {
  return (
    <Dialog
      open={Boolean(receipt)}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby={titleId}
      slotProps={{ paper: { sx: { borderRadius: 3 } } }}
    >
      <DialogTitle id={titleId} component="div" sx={{ p: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, px: 3, pt: 2.5, pb: 1 }}>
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

      <DialogContent sx={{ px: 3, pt: 1, pb: 2 }}>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          {description}
        </Typography>

        {/* Receipt summary */}
        <Box
          sx={{
            borderRadius: 2,
            border: 1,
            borderColor: "divider",
            borderLeft: 4,
            borderLeftColor: `${tone}.main`,
            bgcolor: (t) => alpha(t.palette.text.primary, 0.03),
            px: 2,
            py: 1.5,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 2,
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="caption" color="text.secondary">
              Client
            </Typography>
            <Typography sx={{ fontWeight: 700 }} noWrap>
              {receipt?.client || "—"}
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.75 }}>
              Invoice no
            </Typography>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {invoiceNumber}
            </Typography>
          </Box>

          <Box sx={{ textAlign: "right", flexShrink: 0 }}>
            <Typography variant="caption" color="text.secondary">
              Received amount
            </Typography>
            <Typography
              variant="h6"
              sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums", color: `${tone}.main` }}
            >
              {amountLabel}
            </Typography>
          </Box>
        </Box>

        {note && (
          <Alert severity={tone === "warning" ? "info" : "success"} variant="outlined" sx={{ mt: 2 }}>
            {note}
          </Alert>
        )}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button onClick={onClose} color="inherit" sx={{ textTransform: "none", fontWeight: 600 }}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={tone}
          disableElevation
          onClick={onConfirm}
          sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

/** Dialog 1: ask for a receipt to be reopened. */
function RequestReopenDialog(props: ReopenDialogProps) {
  return (
    <ReopenDialogShell
      {...props}
      tone="warning"
      titleId="request-reopen-title"
      icon={<LockOpenRoundedIcon fontSize="small" />}
      title="Request reopen"
      description="Send a reopen request for this receipt. An approver will review it before any edits are allowed."
      note="The receipt stays locked until the request is approved."
      confirmLabel="Send request"
    />
  );
}

/** Dialog 2: approve a pending reopen request. */
function ApproveReopenDialog(props: ReopenDialogProps) {
  return (
    <ReopenDialogShell
      {...props}
      tone="success"
      titleId="approve-reopen-title"
      icon={<CheckCircleOutlineRoundedIcon fontSize="small" />}
      title="Approve reopen request"
      description="Approving unlocks this receipt so it can be edited."
      note="The edit button becomes available as soon as you approve."
      confirmLabel="Approve reopen"
    />
  );
}

/* -------------------------------------------------------------------------- */
/*  Delete dialog                                                             */
/* -------------------------------------------------------------------------- */

/** Confirmation before a receipt is removed. Open while `receipt` is not null. */
function DeleteReceiptDialog({
  receipt,
  invoiceNumber,
  onClose,
  onConfirm,
}: {
  receipt: ProformaReceiptRecord | null;
  invoiceNumber: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={receipt !== null}
      onClose={onClose}
      aria-labelledby="delete-proforma-index-title"
      aria-describedby="delete-proforma-index-description"
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: { sx: { borderRadius: 3, p: 1, boxShadow: (theme) => theme.shadows[10] } },
      }}
    >
      {/* Big red icon + title */}
      <DialogTitle
        id="delete-proforma-index-title"
        component="div"
        sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, pt: 3, pb: 1 }}
      >
        <Box
          sx={(theme) => ({
            width: 64,
            height: 64,
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            bgcolor: alpha(theme.palette.error.main, 0.12),
            color: "error.main",
            boxShadow: `0 0 0 8px ${alpha(theme.palette.error.main, 0.06)}`,
          })}
        >
          <DeleteOutlinedIcon sx={{ fontSize: 32 }} />
        </Box>
        <Typography variant="h6" component="h2" fontWeight={700}>
          Delete receipt?
        </Typography>
      </DialogTitle>

      {/* Warning message naming the receipt */}
      <DialogContent sx={{ textAlign: "center", pb: 1 }}>
        <Typography
          id="delete-proforma-index-description"
          variant="body2"
          color="text.secondary"
          sx={{ lineHeight: 1.6 }}
        >
          Are you sure you want to delete{" "}
          {receipt ? (
            <Box component="span" sx={{ fontWeight: 600, color: "error.main" }}>
              {invoiceNumber} ({receipt.client})
            </Box>
          ) : (
            "this receipt"
          )}
          ? This action cannot be undone.
        </Typography>
      </DialogContent>

      <DialogActions sx={{ px: 3, pt: 2, pb: 3, gap: 1.5 }}>
        <Button
          onClick={onClose}
          variant="outlined"
          color="inherit"
          fullWidth
          sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, borderColor: "divider" }}
        >
          Cancel
        </Button>
        <Button
          onClick={onConfirm}
          color="error"
          variant="contained"
          fullWidth
          autoFocus
          disableElevation
          sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
        >
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}

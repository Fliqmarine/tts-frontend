import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import {
  Alert,
  Box,
  Button,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useMemo, useState, type ChangeEvent, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CURRENCY_OPTIONS } from "../master/vendors/types/vendor.types";
import {
  getVendorInvoiceRows,
  updateStoredVendorInvoice,
  type APUpdateForm,
  type VendorInvoiceRow,
} from "./types/vendor.types";

const fieldSx = {
  "& .MuiOutlinedInput-root": { borderRadius: 1.5, backgroundColor: "background.paper" },
};

const toForm = (row: VendorInvoiceRow): APUpdateForm => ({
  vendorName: row.vendorName,
  invoiceNo: row.invoiceNo,
  invoiceDate: row.invoiceDate,
  overdueDate: row.overdueDate,
  purchaseAmount: String(row.purchaseAmount),
  currency: row.currency,
  vatPercent: row.vatPercent ?? "",
  vatAmount: String(row.gstAmount ?? 0),
  finalAmount: String(row.finalAmount ?? row.purchaseAmount + (row.gstAmount ?? 0)),
  manifestNo: row.manifestNo,
  remarks: row.remarks ?? "",
  stockId: row.stockId ?? "",
  vessel: row.vessel ?? "",
  client: row.client ?? "",
});

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

function SectionHeader({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, borderBottom: "2px solid", borderColor: "divider", pb: 0.75 }}>
      <Box sx={{ display: "flex", color: "primary.main", "& svg": { fontSize: 24 } }}>{icon}</Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{title}</Typography>
    </Box>
  );
}

export default function ApUpdateEditPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { invoiceId = "" } = useParams();
  const row = useMemo(() => {
    const stateRow = (location.state as { row?: VendorInvoiceRow } | null)?.row;
    return stateRow?.id === invoiceId
      ? stateRow
      : getVendorInvoiceRows().find((invoice) => invoice.id === invoiceId);
  }, [invoiceId, location.state]);
  const [form, setForm] = useState<APUpdateForm>(() => row ? toForm(row) : {
    vendorName: "", invoiceNo: "", invoiceDate: "", overdueDate: "", purchaseAmount: "",
    currency: "AED", vatPercent: "", vatAmount: "", finalAmount: "", manifestNo: "",
    remarks: "", stockId: "", vessel: "", client: "",
  });
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [error, setError] = useState("");

  const update = <K extends keyof APUpdateForm>(key: K, value: APUpdateForm[K]) => {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "purchaseAmount" || key === "vatPercent") {
        if (next.purchaseAmount !== "" && next.vatPercent !== "") {
          const purchase = Number(next.purchaseAmount) || 0;
          const vat = (purchase * (Number(next.vatPercent) || 0)) / 100;
          next.vatAmount = vat.toFixed(2);
          next.finalAmount = (purchase + vat).toFixed(2);
        } else {
          next.vatAmount = "";
          next.finalAmount = "";
        }
      }
      return next;
    });
  };

  const save = () => {
    if (!row) return;
    const updated = updateStoredVendorInvoice(row.id, form, newFiles.map(({ name }) => name));
    if (!updated) {
      setError("This invoice could not be saved. It may no longer exist in Stage 4 records.");
      return;
    }
    navigate("/finance/AP-Update");
  };

  const files = row?.invoiceFileNames ?? [];
  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    setNewFiles((current) => [...current, ...Array.from(event.target.files ?? [])]);
    event.target.value = "";
  };

  if (!row) {
    return (
      <Stack spacing={2}>
        <Alert severity="warning">This AP invoice could not be found.</Alert>
        <Button startIcon={<ArrowBackIcon />} onClick={() => navigate("/finance/AP-Update")}>Back to AP Update</Button>
      </Stack>
    );
  }

  const selectField = (label: string, value: string, options: string[], onChange: (value: string) => void) => (
    <TextField select fullWidth size="small" label={label} value={value} onChange={(event) => onChange(event.target.value)} sx={fieldSx}>
      {options.length ? options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>) : <MenuItem value="" disabled>No options available</MenuItem>}
    </TextField>
  );

  return (
    <Stack sx={{ width: "100%", minWidth: 0 }} spacing={1.5}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 1.5, mb: 0.5 }}>
        <Box sx={{ display:"flex" ,gap:3}}>
          <Typography variant="h5" sx={{ fontWeight: 600 }}>Edit AP update</Typography>
          <Typography variant="h6" color="primary">{row.invoiceNo} · {row.vendorName}</Typography>
        </Box>
        <Box sx={{ display: "flex", gap: { xs: 1, sm: 2 }, width: { xs: "100%", sm: "auto" } }}>
          <Button variant="outlined" color="error" onClick={() => navigate("/finance/AP-Update")} sx={{ flex: { xs: 1, sm: "none" } }}>Cancel</Button>
          <Button variant="contained" color="primary" onClick={save} sx={{ flex: { xs: 1, sm: "none" } }}>Save changes</Button>
        </Box>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 2fr)" }, gap: { xs: 1.5, md: 0.75 }, width: "100%" }}>
        <Box component={Paper} elevation={3} sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
          <SectionHeader title="Vendor Invoice Details" icon={<ReceiptLongOutlinedIcon />} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.25 }}>
            {selectField("Vendor name", form.vendorName, form.vendorName ? [form.vendorName] : [], (value) => update("vendorName", value))}
            <TextField fullWidth size="small" label="Invoice no" value={form.invoiceNo} onChange={(event) => update("invoiceNo", event.target.value)} sx={fieldSx} />
            <TextField fullWidth size="small" type="date" label="Invoice date" value={form.invoiceDate} onChange={(event) => update("invoiceDate", event.target.value)} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="date" label="Due date" value={form.overdueDate} onChange={(event) => update("overdueDate", event.target.value)} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
            {selectField("Currency", form.currency, [...new Set([...CURRENCY_OPTIONS, form.currency])], (value) => update("currency", value))}
            <TextField fullWidth size="small" type="number" label="Purchase amount" value={form.purchaseAmount} onChange={(event) => update("purchaseAmount", event.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start">{form.currency}</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="number" label="VAT" value={form.vatPercent} onChange={(event) => update("vatPercent", event.target.value)} slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="number" label="VAT amount" value={form.vatAmount} slotProps={{ input: { readOnly: true, startAdornment: <InputAdornment position="start">{form.currency}</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="number" label="Final amount" value={form.finalAmount} slotProps={{ input: { readOnly: true, startAdornment: <InputAdornment position="start">{form.currency}</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
          </Box>
        </Box>

        <Box component={Paper} elevation={3} sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
          <SectionHeader title="Shipment Details" icon={<Inventory2OutlinedIcon />} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1.25 }}>
            {selectField("Manifest no", form.manifestNo, form.manifestNo ? [form.manifestNo] : [], (value) => update("manifestNo", value))}
            {selectField("Stock ID", form.stockId, form.stockId ? [form.stockId] : [], (value) => update("stockId", value))}
            {selectField("Vessel", form.vessel, form.vessel ? [form.vessel] : [], (value) => update("vessel", value))}
            {selectField("Client", form.client, form.client ? [form.client] : [], (value) => update("client", value))}
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5, mt: 1 }}>
            <TextField multiline minRows={2} label="Remarks" value={form.remarks} onChange={(event) => update("remarks", event.target.value)} sx={fieldSx} />
            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: 1, p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 1, minWidth: 0 }}>
              <Button component="label" role={undefined} variant={files.length || newFiles.length ? "outlined" : "contained"} tabIndex={-1} startIcon={files.length || newFiles.length ? <CheckCircleIcon color="success" /> : <CloudUploadOutlinedIcon />} color={files.length || newFiles.length ? "success" : "primary"} sx={{ alignSelf: "flex-start" }}>
                {files.length || newFiles.length ? "Add more files" : "Upload invoice files"}
                <input hidden type="file" multiple accept="application/pdf,image/*" onChange={onPick} />
              </Button>
              {[...files.map((name) => ({ name, size: undefined as number | undefined, existing: true })), ...newFiles.map((file) => ({ name: file.name, size: file.size, existing: false }))].length ? (
                <Box sx={{ display: "flex", flexWrap: "wrap", alignContent: "flex-start", gap: 0.5 }}>
                  {[...files.map((name) => ({ name, size: undefined as number | undefined, existing: true })), ...newFiles.map((file) => ({ name: file.name, size: file.size, existing: false }))].map((file, index) => (
                    <Tooltip key={`${file.name}-${index}`} title={file.size === undefined ? file.name : `${file.name} - ${formatSize(file.size)}`} disableInteractive>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, px: 1, py: 0.25, borderRadius: 1, border: "1px solid", borderColor: file.existing ? "divider" : "success.light", bgcolor: file.existing ? "action.hover" : "rgba(46,125,50,0.06)", maxWidth: "100%", minWidth: 0 }}>
                        <InsertDriveFileIcon sx={{ fontSize: 13, color: file.existing ? "text.secondary" : "success.main", flexShrink: 0 }} />
                        <Typography variant="caption" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: file.existing ? "text.secondary" : "success.main", fontWeight: 500, maxWidth: { xs: 160, sm: 180 } }}>{file.name}</Typography>
                        {!file.existing && <IconButton size="small" aria-label={`Remove ${file.name}`} onClick={() => setNewFiles((current) => current.filter((_, fileIndex) => fileIndex !== index - files.length))} sx={{ p: 0.15, ml: 0.25, flexShrink: 0 }}><DeleteOutlineIcon sx={{ fontSize: 14 }} /></IconButton>}
                      </Box>
                    </Tooltip>
                  ))}
                </Box>
              ) : <Typography variant="caption" color="text.secondary">No invoice files uploaded</Typography>}
            </Box>
          </Box>
        </Box>
      </Box>
    </Stack>
  );
}

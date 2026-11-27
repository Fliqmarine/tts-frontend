import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import DeleteOutlineIcon from "@mui/icons-material/Delete";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import InsertDriveFileIcon from "@mui/icons-material/InsertDriveFile";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import {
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
import { useState, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { CURRENCY_OPTIONS } from "../master/vendors/types/vendor.types";
import { INITIAL_AP_UPDATE_FORM, type APUpdateForm } from "./types/vendor.types";

const noOptions: string[] = [];
const fieldSx = {
  "& .MuiOutlinedInput-root": { borderRadius: 1.5, backgroundColor: "background.paper" },
};

const toNumber = (value: string) => {
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isAccepted = (file: File) => file.type === "application/pdf" || file.type.startsWith("image/");

function SelectField({
  label,
  value,
  options,
  onChange,
  required,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <TextField
      select
      fullWidth
      size="small"
      label={label}
      required={required}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      sx={fieldSx}
    >
      {!options.length && <MenuItem value="" disabled>No options available</MenuItem>}
      {options.map((option) => <MenuItem key={option} value={option}>{option}</MenuItem>)}
    </TextField>
  );
}

function SectionHeader({ title, icon }: { title: string; icon: ReactNode }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, borderBottom: "2px solid", borderColor: "divider", pb: 0.75 }}>
      <Box sx={{ display: "flex", color: "primary.main", "& svg": { fontSize: 24 } }}>{icon}</Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{title}</Typography>
    </Box>
  );
}

export default function APUpdateCreatePage() {
  const [form, setForm] = useState<APUpdateForm>(INITIAL_AP_UPDATE_FORM);
  const [files, setFiles] = useState<File[]>([]);
  const [dragging, setDragging] = useState(false);

  const update = <K extends keyof APUpdateForm>(key: K, value: APUpdateForm[K]) =>
    setForm((current) => {
      const next = { ...current, [key]: value };
      if ((key === "purchaseAmount" || key === "vatPercent") && next.purchaseAmount && next.vatPercent) {
        next.vatAmount = ((toNumber(next.purchaseAmount) * toNumber(next.vatPercent)) / 100).toFixed(2);
        next.finalAmount = (toNumber(next.purchaseAmount) + toNumber(next.vatAmount)).toFixed(2);
      } else if (key === "purchaseAmount" || key === "vatPercent") {
        next.vatAmount = "";
        next.finalAmount = "";
      }
      return next;
    });

  const addFiles = (incoming: File[]) => {
    const accepted = incoming.filter(isAccepted);
    if (accepted.length) setFiles((current) => [...current, ...accepted]);
  };

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const overdueBeforeInvoice = Boolean(form.invoiceDate && form.overdueDate && form.overdueDate < form.invoiceDate);
  const canSubmit = Boolean(form.vendorName && form.invoiceNo && form.invoiceDate && form.purchaseAmount) && !overdueBeforeInvoice;

  const reset = () => {
    setForm(INITIAL_AP_UPDATE_FORM);
    setFiles([]);
  };

  return (
    <Stack sx={{ width: "100%", minWidth: 0 }} spacing={1.5}>
      <Box sx={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 1.5, mb: 0.5 }}>
        <Typography variant="h5" sx={{ fontWeight: 600 }}>Create AP update</Typography>
        <Box sx={{ display: "flex", gap: { xs: 1, sm: 2 }, width: { xs: "100%", sm: "auto" } }}>
          <Button variant="outlined" color="error" onClick={reset} sx={{ flex: { xs: 1, sm: "none" } }}>Cancel</Button>
          <Button variant="contained" color="primary" disabled={!canSubmit} sx={{ flex: { xs: 1, sm: "none" } }}>Save</Button>
        </Box>
      </Box>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(0, 1fr) minmax(0, 2fr)" }, gap: { xs: 1.5, md: 0.75 }, width: "100%" }}>
        <Box component={Paper} elevation={3} sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
          <SectionHeader title="Vendor Invoice Details" icon={<ReceiptLongOutlinedIcon />} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.25 }}>
            <SelectField required label="Vendor name" value={form.vendorName} options={noOptions} onChange={(value) => update("vendorName", value)} />
            <TextField  fullWidth size="small" label="Invoice no" value={form.invoiceNo} onChange={(event) => update("invoiceNo", event.target.value)} sx={fieldSx} />
            <TextField required fullWidth size="small" type="date" label="Invoice date" value={form.invoiceDate} onChange={(event) => update("invoiceDate", event.target.value)} slotProps={{ inputLabel: { shrink: true } }} sx={fieldSx} />
            <TextField required fullWidth size="small" type="date" label="Due date" value={form.overdueDate} onChange={(event) => update("overdueDate", event.target.value)} error={overdueBeforeInvoice} helperText={overdueBeforeInvoice ? "Can't be before the invoice date" : undefined} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.invoiceDate || undefined } }} sx={fieldSx} />
            <SelectField required label="Currency" value={form.currency} options={[...CURRENCY_OPTIONS]} onChange={(value) => update("currency", value)} />
            <TextField required fullWidth size="small" type="number" label="Purchase amount" value={form.purchaseAmount} onChange={(event) => update("purchaseAmount", event.target.value)} slotProps={{ input: { startAdornment: <InputAdornment position="start">{form.currency}</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="number" label="VAT" value={form.vatPercent} onChange={(event) => update("vatPercent", event.target.value)} slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="number" label="VAT amount" value={form.vatAmount} slotProps={{ input: { readOnly: true, startAdornment: <InputAdornment position="start">{form.currency}</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
            <TextField fullWidth size="small" type="number" label="Final amount" value={form.finalAmount} slotProps={{ input: { readOnly: true, startAdornment: <InputAdornment position="start">{form.currency}</InputAdornment> }, htmlInput: { min: 0, step: "0.01" } }} sx={fieldSx} />
          </Box>
        </Box>

        <Box component={Paper} elevation={3} sx={{ p: { xs: 1.5, sm: 2 }, display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
          <SectionHeader title="Shipment Details" icon={<Inventory2OutlinedIcon />} />
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(4, minmax(0, 1fr))" }, gap: 1.25 }}>
            <SelectField label="Manifest no" value={form.manifestNo} options={noOptions} onChange={(value) => update("manifestNo", value)} />
            <SelectField label="Stock ID" value={form.stockId} options={noOptions} onChange={(value) => update("stockId", value)} />
            <SelectField label="Vessel" value={form.vessel} options={noOptions} onChange={(value) => update("vessel", value)} />
            <SelectField label="Client" value={form.client} options={noOptions} onChange={(value) => update("client", value)} />
          </Box>
            <Box
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              sx={{
                display: "flex",
                flexDirection: "column",
                mt: 1,
                border: "2px dashed",
                borderColor: dragging ? "primary.main" : "transparent",
                bgcolor: dragging ? "rgba(25, 118, 210, 0.04)" : "transparent",
                borderRadius: 1,
                p: dragging ? 1 : 0,
                transition: "all 0.15s ease",
              }}
            >
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", sm: "repeat(2, minmax(0, 1fr))" }, gap: 1.5 }}>
                <TextField multiline minRows={2} label="Remarks" value={form.remarks} onChange={(event) => update("remarks", event.target.value)} sx={fieldSx} />
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "stretch", gap: 1, p: 1.5, border: "1px solid", borderColor: "divider", borderRadius: 1, minWidth: 0 }}>
                  <Button
                    component="label"
                    role={undefined}
                    variant={files.length ? "outlined" : "contained"}
                    tabIndex={-1}
                    startIcon={files.length ? <CheckCircleIcon color="success" /> : <CloudUploadOutlinedIcon />}
                    color={files.length ? "success" : "primary"}
                    sx={{ alignSelf: "flex-start" }}
                  >
                    {files.length ? "Add more files" : "Upload invoice files"}
                    <input hidden type="file" multiple accept="application/pdf,image/*" onChange={onPick} />
                  </Button>
                  {files.length ? (
                    <Box sx={{ display: "flex", flexWrap: "wrap", alignContent: "flex-start", gap: 0.5 }}>
                      {files.map((file, index) => (
                        <Tooltip key={`${file.name}-${index}`} title={`${file.name} - ${formatSize(file.size)}`} disableInteractive>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, px: 1, py: 0.25, borderRadius: 1, border: "1px solid", borderColor: "success.light", bgcolor: "rgba(46,125,50,0.06)", maxWidth: "100%", minWidth: 0 }}>
                            <InsertDriveFileIcon sx={{ fontSize: 13, color: "success.main", flexShrink: 0 }} />
                            <Typography variant="caption" sx={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "success.main", fontWeight: 500, maxWidth: { xs: 160, sm: 180 } }}>{file.name}</Typography>
                            <IconButton size="small" aria-label={`Remove ${file.name}`} onClick={() => setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))} sx={{ p: 0.15, ml: 0.25, flexShrink: 0 }}>
                              <DeleteOutlineIcon sx={{ fontSize: 14 }} />
                            </IconButton>
                          </Box>
                        </Tooltip>
                      ))}
                    </Box>
                  ) : (
                    <Typography variant="caption" color="text.secondary">No invoice files uploaded</Typography>
                  )}
                </Box>
              </Box>
              {dragging && (
                <Box sx={{ display: "flex", justifyContent: "center", mt: 0.5 }}>
                  <Typography variant="caption" color="primary">Drop files to upload</Typography>
                </Box>
              )}
            </Box>
        </Box>
      </Box>
    </Stack>
  );
}

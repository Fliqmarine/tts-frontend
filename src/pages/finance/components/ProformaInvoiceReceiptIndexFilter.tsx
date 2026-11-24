import { Box, InputAdornment, MenuItem, TextField, Typography } from "@mui/material";
import FilterListIcon from "@mui/icons-material/FilterList";
import SearchIcon from "@mui/icons-material/Search";
import { PROFORMA_CLIENTS, type ProformaReceiptIndexFilters } from "../types/proformaInvoice.types";
import { DEMO_BANKS } from "../../master/banks/bankData";

type Props = {
  filters: ProformaReceiptIndexFilters;
  onChange: (filters: ProformaReceiptIndexFilters) => void;
};

const activeBanks = DEMO_BANKS.filter((bank) => bank.isActive);
const filterFieldSx = {
  minWidth: 0,
  width: "100%",
  "& .MuiOutlinedInput-root": {
    height: 32,
    fontSize: "0.8125rem",
    backgroundColor: "background.paper",
    borderRadius: 1.5,
  },
  "& .MuiInputLabel-root": { fontSize: "0.75rem" },
};

export default function ProformaInvoiceReceiptIndexFilter({ filters, onChange }: Props) {
  const updateFilter = <K extends keyof ProformaReceiptIndexFilters>(
    key: K,
    value: ProformaReceiptIndexFilters[K],
  ) => onChange({ ...filters, [key]: value });

  return (
    <Box sx={{ py: 0.75, backgroundColor: "background.default" }}>
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
            lg: "auto 250px 250px 250px",
          },
          gap: 0.5,
          alignItems: "center",
          maxWidth: { md: 560, lg: "fit-content" },
        }}
      >
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 0.75,
            whiteSpace: "nowrap",
            gridColumn: { xs: "span 2", md: "auto" },
          }}
        >
          <FilterListIcon sx={{ color: "text.secondary", fontSize: 18 }} />
          <Typography variant="caption" sx={{ color: "text.secondary", fontWeight: 600 }}>
            Filters
          </Typography>
        </Box>
        <TextField
          size="small"
          label="Search"
          placeholder="Search receipts..."
          value={filters.search}
          onChange={(event) => updateFilter("search", event.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
          sx={filterFieldSx}
        />
        <TextField
          select
          size="small"
          label="Client"
          value={filters.client}
          onChange={(event) => updateFilter("client", event.target.value)}
          sx={filterFieldSx}
        >
          <MenuItem value="">All clients</MenuItem>
          {PROFORMA_CLIENTS.map((client) => (
            <MenuItem key={client.name} value={client.name}>
              {client.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          select
          size="small"
          label="Bank"
          value={filters.bankId}
          onChange={(event) => updateFilter("bankId", event.target.value)}
          sx={filterFieldSx}
        >
          <MenuItem value="">All banks</MenuItem>
          {activeBanks.map((bank) => (
            <MenuItem key={bank.id} value={String(bank.id)}>
              {bank.bank} — {bank.entity} ({bank.currency})
            </MenuItem>
          ))}
        </TextField>
      </Box>
    </Box>
  );
}
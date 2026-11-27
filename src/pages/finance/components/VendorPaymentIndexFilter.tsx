import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FilterListIcon from "@mui/icons-material/FilterList";
import SearchIcon from "@mui/icons-material/Search";
import {
  Autocomplete,
  Badge,
  Box,
  Checkbox,
  Collapse,
  IconButton,
  InputAdornment,
  ListItemText,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { useState } from "react";
import type {
  VendorPaymentFilters,
  VendorPaymentSelectFilterKey,
} from "../types/vendor.types";

type Props = {
  filters: VendorPaymentFilters;
  onChange: (filters: VendorPaymentFilters) => void;
  options?: Partial<Record<VendorPaymentSelectFilterKey, string[]>>;
};

type TextFilterKey = "search" | "fromDate" | "toDate" | "paymentFromDate" | "paymentToDate";

const mainSelectFields: { key: VendorPaymentSelectFilterKey; label: string }[] = [
  { key: "vendor", label: "Vendor" },
  { key: "invoiceNo", label: "Invoice No" },
  { key: "manifestNo", label: "Manifest No" },
{ key: "vessel", label: "Vessel" },
];

const extraSelectFields: { key: VendorPaymentSelectFilterKey; label: string }[] = [
 
  { key: "bank", label: "Bank" },
  { key: "paymentMode", label: "Payment Mode" },
  { key: "status", label: "Status" },
];

const dateFields: { key: Exclude<TextFilterKey, "search">; label: string }[] = [
  { key: "fromDate", label: "Invoice Date From" },
  { key: "toDate", label: "Invoice Date To" },
  { key: "paymentFromDate", label: "Payment From Date" },
  { key: "paymentToDate", label: "Payment To Date" },
];

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    height: 30,
    boxSizing: "border-box",
    borderRadius: 2,
    backgroundColor: "background.paper",
  },
};

const ALL_OPTION = "__all_values__";

export default function VendorPaymentIndexFilter({ filters, options, onChange }: Props) {
  const [showMore, setShowMore] = useState(false);

  const hasHiddenActive = [...extraSelectFields, ...dateFields].some(({ key }) => {
    const value = filters[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  });

  const handleTextChange = (field: TextFilterKey, value: string) =>
    onChange({ ...filters, [field]: value });

  const renderSearchableSelect = (
    key: VendorPaymentSelectFilterKey,
    label: string,
    fieldOptions: string[],
    fullWidth = false,
  ) => {
    const allOptions = [ALL_OPTION, ...fieldOptions.filter((option) => option !== ALL_OPTION)];

    return (
      <Autocomplete
        key={key}
        multiple
        disableCloseOnSelect
        options={allOptions}
        value={filters[key]}
        onChange={(_, selected) =>
          onChange({ ...filters, [key]: selected.includes(ALL_OPTION) ? [] : selected })
        }
        filterOptions={(availableOptions, state) => {
          const query = state.inputValue.trim().toLowerCase();
          return [
            ALL_OPTION,
            ...availableOptions.filter(
              (option) => option !== ALL_OPTION && option.toLowerCase().includes(query),
            ),
          ];
        }}
        getOptionLabel={(option) => (option === ALL_OPTION ? "All values" : option)}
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
            placeholder={filters[key].length ? `Search ${label.toLowerCase()}` : "All values"}
            size="small"
            sx={fieldSx}
          />
        )}
        sx={{
          ...(fullWidth ? { width: "100%" } : { minWidth: 180, flex: 1 }),
          "& .MuiAutocomplete-inputRoot": {
            flexWrap: "nowrap",
            paddingTop: "0 !important",
            paddingBottom: "0 !important",
          },
          "& .MuiAutocomplete-input": { minWidth: "0 !important", padding: "0 !important" },
          "& .MuiAutocomplete-endAdornment": {
            top: "50% !important",
            transform: "translateY(-50%)",
            display: "flex",
            alignItems: "center",
          },
        }}
      />
    );
  };

  return (
    <Box sx={{ py: 2, backgroundColor: "background.default" }}>
      <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <FilterListIcon sx={{ color: "text.secondary", fontSize: 20 }} />
          <Typography variant="body2" sx={{ color: "text.secondary", fontWeight: 600 }}>Filters</Typography>
        </Box>

        <TextField
          placeholder="Search..."
          size="small"
          value={filters.search}
          onChange={(event) => handleTextChange("search", event.target.value)}
          sx={{ ...fieldSx, minWidth: 200, flex: 1.5 }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 20, color: "text.disabled" }} /></InputAdornment> } }}
        />

        {mainSelectFields.map(({ key, label }) =>
          renderSearchableSelect(key, label, options?.[key] ?? []),
        )}

        <Tooltip disableInteractive title={showMore ? "Hide more filters" : "Show more filters"}>
          <IconButton
            aria-label={showMore ? "Hide more filters" : "Show more filters"}
            aria-expanded={showMore}
            onClick={() => setShowMore((open) => !open)}
            size="small"
            sx={{ border: 1, borderColor: "divider", borderRadius: 2, backgroundColor: "background.paper" }}
          >
            <Badge color="primary" variant="dot" invisible={showMore || !hasHiddenActive}>
              <ExpandMoreIcon fontSize="small" sx={{ transition: "transform 0.2s", transform: showMore ? "rotate(180deg)" : "none" }} />
            </Badge>
          </IconButton>
        </Tooltip>
      </Box>

      <Collapse in={showMore} timeout="auto" unmountOnExit>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))", md: "repeat(auto-fill, minmax(180px, 1fr))" }, gap: 1, mt: 1.5, pt: 1.5, borderTop: 1, borderColor: "divider" }}>
          {extraSelectFields.map(({ key, label }) =>
            renderSearchableSelect(key, label, options?.[key] ?? [], true),
          )}
          {dateFields.map(({ key, label }) => (
            <TextField
              key={key}
              label={label}
              type="date"
              size="small"
              fullWidth
              value={filters[key]}
              onChange={(event) => handleTextChange(key, event.target.value)}
              slotProps={{ inputLabel: { shrink: true } }}
              sx={fieldSx}
            />
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}

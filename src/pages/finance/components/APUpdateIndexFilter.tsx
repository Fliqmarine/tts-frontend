import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import FilterListIcon from "@mui/icons-material/FilterList";
import SearchIcon from "@mui/icons-material/Search";
import {
  Autocomplete, Badge, Box, Checkbox, Collapse, IconButton, InputAdornment,
  ListItemText, TextField, Tooltip, Typography,
} from "@mui/material";
import { useState } from "react";
import type {
  FinanceInvoiceFilters,
  VendorInvoiceSelectFilterKey,
} from "../types/vendor.types";

// Filters that are plain text/date inputs (everything that is NOT a multi-select).
type FinanceInvoiceTextFilterKey = Exclude<keyof FinanceInvoiceFilters, VendorInvoiceSelectFilterKey>;

type Props = {
  filters: FinanceInvoiceFilters;
  onChange: (filters: FinanceInvoiceFilters) => void;
  // Dropdown choices per select filter, built by the page from the row data.
  options?: Partial<Record<VendorInvoiceSelectFilterKey, string[]>>;
};

// Main filter bar: always visible. `defaultOptions` are merged with the data-driven options.
const selectFields: { key: VendorInvoiceSelectFilterKey; label: string; defaultOptions: string[] }[] = [
  { key: "vendor", label: "Vendor", defaultOptions: [] },
  { key: "vendorInvoiceNo", label: "Invoice No", defaultOptions: [] },
  { key: "vessel", label: "Vessel", defaultOptions: [] },
  { key: "manifestNo", label: "Manifest No",defaultOptions: [] },

];

// "More filters" panel: hidden until the expand button is clicked.
const extraSelectFields: { key: VendorInvoiceSelectFilterKey; label: string }[] = [
  { key: "bank", label: "Bank"},
  { key: "modeOfArrival", label: "Mode of Arrival" },
  { key: "status", label: "Status" },

];

const dateFields: { key: "fromDate" | "toDate"; label: string }[] = [
  { key: "fromDate", label: "Date From" },
  { key: "toDate", label: "Date To" },
];

// Compact 30px input height shared by every field.
const fieldSx = {
  "& .MuiOutlinedInput-root": {
    height: 30,
    boxSizing: "border-box",
    borderRadius: 2,
    backgroundColor: "background.paper",
  },
};

// Special first option in every dropdown. Selecting it clears the selection
// (= "no filter"). It is never stored in the filter state.
const ALL_OPTION = "__all_values__";

export default function APUpdateIndexFilter({ filters, options, onChange }: Props) {
  const [showMore, setShowMore] = useState(false);

  // True if any filter inside the collapsed panel has a value, so we can show a dot on the toggle.
  const hasHiddenActive = [...extraSelectFields, ...dateFields].some(({ key }) => {
    const value = filters[key];
    return Array.isArray(value) ? value.length > 0 : Boolean(value);
  });

  // Update one text/date filter.
  const handleTextChange = (field: FinanceInvoiceTextFilterKey, value: string) =>
    onChange({ ...filters, [field]: value });

  // Renders one multi-select dropdown with search + checkboxes.
  const renderSearchableSelect = (
    key: VendorInvoiceSelectFilterKey,
    label: string,
    fieldOptions: string[],
    fullWidth = false,
  ) => {
    const allOptions = [ALL_OPTION, ...fieldOptions.filter((option) => option !== ALL_OPTION)];
    return (
      <Autocomplete
        key={key}
        multiple
        disableCloseOnSelect // keep the list open so several values can be ticked
        options={allOptions}
        value={filters[key]}
        // Picking "All values" clears the filter; otherwise store the chosen list.
        onChange={(_, selected) =>
          onChange({ ...filters, [key]: selected.includes(ALL_OPTION) ? [] : selected })
        }
        // Typing filters the list, but "All values" always stays on top.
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
            {/* "All values" is ticked when nothing else is selected */}
            <Checkbox
              size="small"
              checked={option === ALL_OPTION ? filters[key].length === 0 : selected}
            />
            <ListItemText primary={option === ALL_OPTION ? "All values" : option} />
          </li>
        )}
        renderTags={() => null} // no chips: the input stays one line high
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
          // Force the Autocomplete to the same compact height as other inputs.
          "& .MuiAutocomplete-inputRoot": {
            flexWrap: "nowrap",
            paddingTop: "0 !important",
            paddingBottom: "0 !important",
          },
          "& .MuiAutocomplete-input": {
            minWidth: "0 !important",
            padding: "0 !important",
          },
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
      {/* Row 1: label, search box, main dropdowns, expand button */}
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

        {selectFields.map(({ key, label, defaultOptions }) => {
          // Merge defaults with data-driven options; Set removes duplicates.
          const fieldOptions = [...new Set([...defaultOptions, ...(options?.[key] ?? [])])];
          return renderSearchableSelect(key, label, fieldOptions);
        })}

        {/* Expand/collapse "more filters". The dot shows when a hidden filter is active. */}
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

      {/* Row 2 (collapsible): invoice/manifest number filters and the date range */}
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
              slotProps={{ inputLabel: { shrink: true } }} // keeps the label above the date picker
              sx={fieldSx}
            />
          ))}
        </Box>
      </Collapse>
    </Box>
  );
}
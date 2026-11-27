import { Box } from "@mui/material";
import APUpdateIndexHeader from "./components/APUpdateIndexHeader";
import APUpdateIndexFilter from "./components/APUpdateIndexFilter";
import APUpdateIndexTable, { demoAPUpdateRows } from "./components/APUpdateIndexTable";
import type { FinanceInvoiceFilters } from "./types/vendor.types";
import { getVendorInvoiceRows } from "./types/vendor.types";
import { DEMO_BANKS } from "../master/banks/bankData";
import { DEMO_VENDORS } from "../master/vendors/vendorData";
import { useMemo, useState } from "react";

// Starting state: every filter empty (= show everything).
const initialFilters: FinanceInvoiceFilters = {
  search: "",
  vendor: [],
  vessel: [],
  modeOfArrival: [],
  fromDate: "",
  toDate: "",
  status: [],
  bank: [],
  vendorInvoiceNo: [],
  ttsInvoiceNo: [],
  manifestNo: [],
};

// Removes empty values and duplicates, then sorts A→Z.
// The `value is string` guard makes TypeScript treat the result as string[]
// (plain `.filter(Boolean)` still leaves `(string | undefined)[]`).
const unique = (values: (string | undefined)[]): string[] =>
  [...new Set(values.filter((value): value is string => Boolean(value)))].sort();

export default function APUpdateIndexPage() {
  const [filters, setFilters] = useState<FinanceInvoiceFilters>(initialFilters);

  // Rows: use invoices saved from Stage 4 if any exist, otherwise fall back to demo data.
  // Computed once on mount (the [] dependency), so localStorage changes need a page refresh.
  const rows = useMemo(() => {
    const savedRows = getVendorInvoiceRows();
    return savedRows.length ? savedRows : demoAPUpdateRows;
  }, []);

  // Dropdown choices for the filter bar.
  // Vendors and banks also include master data, so you can filter by ones with no invoices yet.
  // Everything else comes from the rows themselves.
  const options = useMemo(() => ({
    vendor: unique([...DEMO_VENDORS.map(({ vendorName }) => vendorName), ...rows.map(({ vendorName }) => vendorName)]),
    vessel: unique(rows.map(({ vessel }) => vessel)),
    modeOfArrival: unique(rows.map(({ modeOfArrival }) => modeOfArrival)),
    status: unique(rows.map(({ status }) => status)),
    bank: unique([...DEMO_BANKS.map(({ bank }) => bank), ...rows.map(({ bank }) => bank)]),
    vendorInvoiceNo: unique(rows.map(({ invoiceNo }) => invoiceNo)),
    ttsInvoiceNo: unique(rows.map(({ ttsInvoiceNo }) => ttsInvoiceNo)),
    manifestNo: unique(rows.map(({ manifestNo }) => manifestNo)),
  }), [rows]);

  return (
    <Box>
      <APUpdateIndexHeader />
      {/* Filter bar edits `filters`; the table reads it and filters `rows` */}
      <APUpdateIndexFilter filters={filters} onChange={setFilters} options={options} />
      <APUpdateIndexTable filters={filters} rows={rows} />
    </Box>
  );
}
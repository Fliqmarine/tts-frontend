import { Box } from "@mui/material";
import { useMemo, useState } from "react";
import VendorInvoiceFilter from "./components/VendorInvoiceFilter";
import VendorInvoiceHeader from "./components/VendorInvoiceHeader";
import VendorInvoiceTable, { demoVendorInvoices } from "./components/VendorInvoiceTable";
import { getVendorInvoiceRows, type FinanceInvoiceFilters, type VendorInvoiceFilters } from "./types/vendor.types";
import { DEMO_BANKS } from "../master/banks/bankData";
import { DEMO_VENDORS } from "../master/vendors/vendorData";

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

export default function VendorInvoiceIndexPage() {
  const [filters, setFilters] = useState<FinanceInvoiceFilters>(initialFilters);
  const rows = useMemo(() => {
    const savedRows = getVendorInvoiceRows();
    return savedRows.length ? savedRows : demoVendorInvoices;
  }, []);
  const options = useMemo(() => ({
    vendor: [...new Set([
      ...DEMO_VENDORS.map(({ vendorName }) => vendorName),
      ...rows.map(({ vendorName }) => vendorName).filter(Boolean),
    ])].sort(),
    vessel: [...new Set(rows.map(({ vessel }) => vessel).filter(Boolean))].sort(),
    modeOfArrival: [...new Set(rows.map(({ modeOfArrival }) => modeOfArrival).filter(Boolean))].sort(),
    status: [...new Set(["Pending", "Partially Paid", "Approved", "Rejected", ...rows.map(({ status }) => status)])].sort(),
    bank: [...new Set(DEMO_BANKS.map(({ bank }) => bank))].sort(),
    vendorInvoiceNo: [...new Set(rows.map(({ invoiceNo }) => invoiceNo).filter(Boolean))].sort(),
    ttsInvoiceNo: [...new Set(rows.map(({ ttsInvoiceNo }) => ttsInvoiceNo).filter(Boolean))].sort(),
    manifestNo: [...new Set(rows.map(({ manifestNo }) => manifestNo).filter(Boolean))].sort(),
  }), [rows]);

  const filteredRows = rows.filter((row) =>
    (!filters.vendor.length || filters.vendor.includes(row.vendorName)) &&
    (!filters.vessel.length || filters.vessel.includes(row.vessel ?? "")) &&
    (!filters.modeOfArrival.length || filters.modeOfArrival.includes(row.modeOfArrival ?? "")) &&
    (!filters.status.length || filters.status.includes(row.status)) &&
    (!filters.bank.length || filters.bank.includes(row.bank)) &&
    (!filters.vendorInvoiceNo.length || filters.vendorInvoiceNo.includes(row.invoiceNo)) &&
    (!filters.ttsInvoiceNo.length || filters.ttsInvoiceNo.includes(row.ttsInvoiceNo ?? "")) &&
    (!filters.manifestNo.length || filters.manifestNo.includes(row.manifestNo)),
  );
  const tableFilters: VendorInvoiceFilters = {
    ...filters,
    vendor: "",
    vessel: "",
    modeOfArrival: "",
    status: "",
    bank: "",
    vendorInvoiceNo: "",
    ttsInvoiceNo: "",
    manifestNo: "",
  };

  return (
    <Box>
      <VendorInvoiceHeader />
      <VendorInvoiceFilter filters={filters} onChange={setFilters} options={options} />
      <VendorInvoiceTable filters={tableFilters} rows={filteredRows} />
    </Box>
  );
}

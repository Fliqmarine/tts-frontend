import { Box } from "@mui/material";
import { useMemo, useState } from "react";
import { DEMO_BANKS } from "../master/banks/bankData";
import { DEMO_VENDORS } from "../master/vendors/vendorData";
import VendorPaymentIndexFilter from "./components/VendorPaymentIndexFilter";
import VendorPaymentIndexHeader from "./components/VendorPaymentIndexHeader";
import VendorPaymentIndexTable from "./components/VendorPaymentIndexTable";
import type { VendorPaymentFilters, VendorPaymentRow } from "./types/vendor.types";

const initialFilters: VendorPaymentFilters = {
  search: "",
  fromDate: "",
  toDate: "",
  paymentFromDate: "",
  paymentToDate: "",
  vendor: [],
  invoiceNo: [],
  manifestNo: [],
  vessel: [],
  bank: [],
  paymentMode: [],
  status: [],
};

const paymentRows: VendorPaymentRow[] = [
  {
    id: "payment-demo-001",
    accrualDate: "2026-10-02",
    invoiceDate: "2026-10-05",
    overdueDate: "2026-11-04",
    vendorName: "Maersk Line",
    invoiceNo: "MSK-10234",
    ttsInvoiceNo: "TTS-INV-26001",
    manifestNo: "MN-2026-001",
    clientPoNo: "PO-CL-8841",
    vessel: "MSC Aurora",
    country: "United Arab Emirates",
    hub: "Dubai",
    mode: "Sea",
    invoiceAmount: 12500,
    gstAmount: 625,
    amount: 13125,
    paidAmount: 13125,
    status: "Paid",
    paymentDate: "2026-10-20",
    paymentMode: "Bank Transfer",
    bank: "Emirates NBD",
    bankRefNo: "ENBD-TR-845102",
    currency: "AED",
  },
  {
    id: "payment-demo-002",
    accrualDate: "2026-10-08",
    invoiceDate: "2026-10-10",
    overdueDate: "2026-11-09",
    vendorName: "Emirates SkyCargo",
    invoiceNo: "EK-55012",
    ttsInvoiceNo: "TTS-INV-26002",
    manifestNo: "MN-2026-003",
    clientPoNo: "PO-CL-8917",
    country: "United Arab Emirates",
    hub: "Abu Dhabi",
    mode: "Air",
    invoiceAmount: 3200,
    gstAmount: 160,
    amount: 3360,
    paidAmount: 2000,
    status: "Partially Paid",
    paymentDate: "2026-10-25",
    paymentMode: "Bank Transfer",
    bank: "ADCB",
    bankRefNo: "ADCB-PY-209371",
    currency: "AED",
  },
  {
    id: "payment-demo-003",
    accrualDate: "2026-10-18",
    invoiceDate: "2026-10-20",
    overdueDate: "2026-12-19",
    vendorName: "Gulf Trucking LLC",
    invoiceNo: "GT-7745",
    ttsInvoiceNo: "TTS-INV-26003",
    manifestNo: "MN-2026-004",
    clientPoNo: "PO-CL-9012",
    vessel: "CMA CGM Marco Polo",
    country: "United Arab Emirates",
    hub: "Jebel Ali",
    mode: "Road",
    invoiceAmount: 1850,
    gstAmount: 92.5,
    amount: 1942.5,
    paidAmount: 0,
    status: "Pending",
    paymentMode: "Bank Transfer",
    bank: "Mashreq",
    bankRefNo: "",
    currency: "AED",
  },
];

const unique = (values: (string | undefined)[]) =>
  [...new Set(values.filter((value): value is string => Boolean(value)))].sort();

export default function VendorPaymentIndexPage() {
  const [filters, setFilters] = useState<VendorPaymentFilters>(initialFilters);
  const rows = useMemo(() => paymentRows, []);
  const options = useMemo(() => ({
    vendor: unique([...DEMO_VENDORS.map(({ vendorName }) => vendorName), ...rows.map(({ vendorName }) => vendorName)]),
    invoiceNo: unique(rows.map(({ invoiceNo }) => invoiceNo)),
    manifestNo: unique(rows.map(({ manifestNo }) => manifestNo)),
    vessel: unique(rows.map(({ vessel }) => vessel)),
    bank: unique([...DEMO_BANKS.map(({ bank }) => bank), ...rows.map(({ bank }) => bank)]),
    paymentMode: unique(rows.map(({ paymentMode }) => paymentMode)),
    status: unique(rows.map(({ status }) => status)),
  }), [rows]);

  return (
    <Box>
      <VendorPaymentIndexHeader />
      <VendorPaymentIndexFilter filters={filters} onChange={setFilters} options={options} />
      <VendorPaymentIndexTable filters={filters} rows={rows} />
    </Box>
  );
}

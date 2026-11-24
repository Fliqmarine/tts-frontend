import { Box } from "@mui/material";
import { useState } from "react";
import ProformaInvoiceReceiptIndexHeader from "./components/ProformaInvoiceReceiptIndexHeader";
import ProformaInvoiceReceiptIndexTable from "./components/ProformaInvoiceReceiptIndexTable";
import ProformaInvoiceReceiptIndexFilter from "./components/ProformaInvoiceReceiptIndexFilter";
import type { ProformaReceiptIndexFilters } from "./types/proformaInvoice.types";

export default function ProformaInvoiceReceiptIndexPage() {
  const [filters, setFilters] = useState<ProformaReceiptIndexFilters>({
    search: "",
    client: "",
    bankId: "",
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5, minWidth: 0 }}>
      <ProformaInvoiceReceiptIndexHeader />
      <ProformaInvoiceReceiptIndexFilter filters={filters} onChange={setFilters} />
      <ProformaInvoiceReceiptIndexTable filters={filters} />
    </Box>
  );
}
           

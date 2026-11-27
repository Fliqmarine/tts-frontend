import { z } from "zod";
import { PreAlertDetailsSchema } from "../../jobs/types/preAlert.types";

/* -------------------------------------------------------------------------- */
/*  Vendor invoice (as created on the Pre-Alert / Stage 4 screens)            */
/* -------------------------------------------------------------------------- */

// One vendor invoice. Amounts are kept as strings because they come from form inputs.
export const VendorInvoiceSchema = z.object({
  id: z.string(),
  vendorName: z.string(),
  manifestNo: z.string(),
  invoiceNo: z.string(), // vendor's own invoice number
  invoiceDate: z.string(),
  overdueDate: z.string(),
  purchaseAmount: z.string(),
  currency: z.string(),
  vatPercent: z.string(),
  vatAmount: z.string(),
  finalAmount: z.string(),
  status: z.enum(["Pending", "Partially Paid", "Approved", "Rejected"]).optional(),
  // Real File objects (browser only). They can't be saved to localStorage,
  // which is why the stored version below swaps them for file names.
  invoiceFiles: z.array(z.custom<File>(
    (value) => typeof File !== "undefined" && value instanceof File,
  )),
});
export type VendorInvoice = z.infer<typeof VendorInvoiceSchema>;

// A pre-alert row that may also carry its vendor invoices. passthrough() keeps unknown fields.
export const VendorPreAlertRowSchema = PreAlertDetailsSchema.extend({
  mailSent: z.enum(["Yes", "No"]).optional(),
}).passthrough();
export type VendorPreAlertRow = z.infer<typeof VendorPreAlertRowSchema>;

// Supporting document types attached to a vendor record.
export const VendorDocumentKeySchema = z.enum([
  "proofOfDelivery",
  "clientPo",
  "emailConfirmation",
]);
export type VendorDocumentKey = z.infer<typeof VendorDocumentKeySchema>;

// Blank invoice for a manifest (used when the user clicks "add invoice").
export const createEmptyVendorInvoice = (manifestNo: string): VendorInvoice => ({
  id: crypto.randomUUID(),
  vendorName: "",
  manifestNo,
  invoiceNo: "",
  invoiceDate: "",
  overdueDate: "",
  purchaseAmount: "",
  currency: "AED",
  vatPercent: "",
  vatAmount: "",
  finalAmount: "",
  status: "Pending",
  invoiceFiles: [],
});

export type APUpdateForm = {
  vendorName: string;
  invoiceNo: string;
  invoiceDate: string;
  overdueDate: string;
  purchaseAmount: string;
  currency: string;
  vatPercent: string;
  vatAmount: string;
  finalAmount: string;
  manifestNo: string;
  remarks: string;
  stockId: string;
  vessel: string;
  client: string;
};

export const INITIAL_AP_UPDATE_FORM: APUpdateForm = {
  vendorName: "",
  invoiceNo: "",
  invoiceDate: "",
  overdueDate: "",
  purchaseAmount: "",
  currency: "AED",
  vatPercent: "",
  vatAmount: "",
  finalAmount: "",
  manifestNo: "",
  remarks: "",
  stockId: "",
  vessel: "",
  client: "",
};

/* -------------------------------------------------------------------------- */
/*  AP Update filter types                                                    */
/* -------------------------------------------------------------------------- */

// Raw shape of the filter form (every field a plain string).
export const VendorInvoiceFiltersSchema = z.object({
  search: z.string(),
  fromDate: z.string(),
  toDate: z.string(),
  vendorInvoiceNo: z.string(),
  manifestNo: z.string(),
  ttsInvoiceNo: z.string(),
  vendor: z.string(),
  vessel: z.string(),
  modeOfArrival: z.string(),
  status: z.string(),
  bank: z.string(),
});
export type VendorInvoiceFilters = z.infer<typeof VendorInvoiceFiltersSchema>;

// Filters that are multi-select dropdowns (value is a list of chosen options).
export const VendorInvoiceSelectFilterKeySchema = z.enum([
  "vendor",
  "vessel",
  "modeOfArrival",
  "status",
  "bank",
  "vendorInvoiceNo",
  "ttsInvoiceNo",
  "manifestNo",
]);
export type VendorInvoiceSelectFilterKey = z.infer<typeof VendorInvoiceSelectFilterKeySchema>;

// The filter state the AP page actually uses:
// - select keys hold string[] (multi-select)
// - search / fromDate / toDate stay plain strings
export type FinanceInvoiceFilters = Omit<VendorInvoiceFilters, VendorInvoiceSelectFilterKey> &
  Record<VendorInvoiceSelectFilterKey, string[]>;

/* -------------------------------------------------------------------------- */
/*  Vendor Payment filter types                                               */
/* -------------------------------------------------------------------------- */

export const VendorPaymentFiltersSchema = z.object({
  search: z.string(),
  fromDate: z.string(),
  toDate: z.string(),
  paymentFromDate: z.string(),
  paymentToDate: z.string(),
  vendor: z.array(z.string()),
  invoiceNo: z.array(z.string()),
  manifestNo: z.array(z.string()),
  vessel: z.array(z.string()),
  bank: z.array(z.string()),
  paymentMode: z.array(z.string()),
  status: z.array(z.string()),
});
export type VendorPaymentFilters = z.infer<typeof VendorPaymentFiltersSchema>;

export const VendorPaymentSelectFilterKeySchema = z.enum([
  "vendor",
  "invoiceNo",
  "manifestNo",
  "vessel",
  "bank",
  "paymentMode",
  "status",
]);
export type VendorPaymentSelectFilterKey = z.infer<typeof VendorPaymentSelectFilterKeySchema>;

export const VendorPaymentRowSchema = z.object({
  id: z.string(),
  accrualDate: z.string().optional(),
  paymentDate: z.string().optional(),
  invoiceDate: z.string(),
  overdueDate: z.string().optional(),
  ttsInvoiceNo: z.string().optional(),
  vendorName: z.string(),
  invoiceNo: z.string(),
  manifestNo: z.string(),
  clientPoNo: z.string().optional(),
  vessel: z.string().optional(),
  country: z.string().optional(),
  hub: z.string().optional(),
  mode: z.string().optional(),
  paymentMode: z.string(),
  bank: z.string(),
  bankRefNo: z.string().optional(),
  paymentReference: z.string().optional(),
  invoiceAmount: z.number().optional(),
  gstAmount: z.number().optional(),
  amount: z.number(),
  paidAmount: z.number().optional(),
  currency: z.string(),
  status: z.string(),
});
export type VendorPaymentRow = z.infer<typeof VendorPaymentRowSchema>;

/* -------------------------------------------------------------------------- */
/*  AP Update table row                                                       */
/* -------------------------------------------------------------------------- */

// What we read back from localStorage: a vendor invoice minus the File objects
// (only their names are stored), plus a few optional extras.
const StoredVendorInvoiceSchema = VendorInvoiceSchema
  .omit({ invoiceFiles: true })
  .extend({
    invoiceFileNames: z.array(z.string()).optional(),
    bank: z.string().optional(),
    finalAmountUsd: z.string().optional(),
  })
  .passthrough(); // keep unknown extra fields instead of failing

// One row in the AP Update table (numbers already converted from strings).
export const VendorInvoiceRowSchema = z.object({
  id: z.string(),
  vendorName: z.string(),
  manifestNo: z.string(),
  invoiceNo: z.string(), // vendor's invoice number
  ttsInvoiceNo: z.string().optional(), // our internal invoice number
  accrualDate: z.string().optional(),
  invoiceDate: z.string(),
  overdueDate: z.string(),
  purchaseAmount: z.number(),
  gstAmount: z.number().optional(),
  currency: z.string(),
  finalAmount: z.number().optional(),
  paidAmount: z.number().optional(),
  status: z.string(),
  bank: z.string(),
  vessel: z.string().optional(),
  client: z.string().optional(),
  stockId: z.string().optional(),
  remarks: z.string().optional(),
  vatPercent: z.string().optional(),
  modeOfArrival: z.string().optional(),
  docsCount: z.number().optional(),
  invoiceFileNames: z.array(z.string()).optional(),
});
export type VendorInvoiceRow = z.infer<typeof VendorInvoiceRowSchema>;

/* -------------------------------------------------------------------------- */
/*  Loading rows from localStorage                                            */
/* -------------------------------------------------------------------------- */

// Demo data saved by the Stage 4 pre-alert screen.
const STAGE4_STORAGE_KEY = "tts-demo-pre-alert-stage-4";

/**
 * Reads Stage 4 pre-alerts from localStorage and flattens every vendor invoice
 * inside them into table rows. Invalid records are logged and skipped, so one
 * bad record never breaks the whole page.
 */
export const getVendorInvoiceRows = (): VendorInvoiceRow[] => {
  const stored = localStorage.getItem(STAGE4_STORAGE_KEY);
  if (!stored) return [];

  // 1) Parse the JSON safely.
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch (error) {
    console.error("Could not read Stage 4 vendor invoices from storage.", error);
    return [];
  }

  if (!Array.isArray(parsed)) {
    console.error("Stage 4 vendor invoice storage has an invalid format.");
    return [];
  }

  const rows: VendorInvoiceRow[] = [];

  parsed.forEach((value: unknown) => {
    // 2) Validate each pre-alert.
    const preAlertResult = VendorPreAlertRowSchema.safeParse(value);
    if (!preAlertResult.success) {
      console.error("A Stage 4 pre-alert has invalid vendor invoice data.", preAlertResult.error);
      return;
    }

    const preAlert = preAlertResult.data;
    // Only Stage 4 pre-alerts that actually contain vendor invoices.
    if ((preAlert.stage ?? 4) !== 4 || !Array.isArray(preAlert.vendorInvoices)) return;

    preAlert.vendorInvoices.forEach((invoiceValue) => {
      // 3) Validate each vendor invoice.
      const invoiceResult = StoredVendorInvoiceSchema.safeParse(invoiceValue);
      if (!invoiceResult.success) {
        console.error("A vendor invoice record is invalid.", invoiceResult.error);
        return;
      }

      const invoice = invoiceResult.data;

      // 4) Map to the table row shape. Amounts are stored as strings, so convert.
      // TODO: ttsInvoiceNo, accrualDate and paidAmount are not mapped yet, so
      // those columns show "—" for real data. Add them once the stored field
      // names are known.
      const rowResult = VendorInvoiceRowSchema.safeParse({
        id: invoice.id,
        vendorName: invoice.vendorName,
        manifestNo: invoice.manifestNo,
        invoiceNo: invoice.invoiceNo,
        invoiceDate: invoice.invoiceDate,
        overdueDate: invoice.overdueDate,
        purchaseAmount: Number(invoice.purchaseAmount) || 0,
        gstAmount: Number(invoice.vatAmount) || 0, // stored as "vat", shown as GST
        currency: invoice.currency,
        finalAmount: Number(invoice.finalAmount) || 0,
        invoiceFileNames: invoice.invoiceFileNames ?? [],
        docsCount: invoice.invoiceFileNames?.length ?? 0,
        status: invoice.status ?? "Pending",
        bank: invoice.bank ?? "",
        vessel: preAlert.vessel ?? "", // vessel/mode live on the pre-alert, not the invoice
        client: preAlert.client ?? "",
        stockId: typeof invoice.stockId === "string" ? invoice.stockId : "",
        remarks: typeof invoice.remarks === "string" ? invoice.remarks : preAlert.remarks ?? "",
        vatPercent: typeof invoice.vatPercent === "string" ? invoice.vatPercent : "",
        modeOfArrival: preAlert.mode ?? "",
      });
      if (!rowResult.success) {
        console.error("A vendor invoice record has invalid display data.", rowResult.error);
        return;
      }
      rows.push(rowResult.data);
    });
  });

  return rows;
};

export const updateStoredVendorInvoice = (
  invoiceId: string,
  updates: Partial<APUpdateForm>,
  addedFileNames: string[] = [],
): boolean => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(localStorage.getItem(STAGE4_STORAGE_KEY) ?? "[]");
  } catch {
    return false;
  }
  if (!Array.isArray(parsed)) return false;

  let found = false;
  const updatedPreAlerts = parsed.map((value) => {
    if (typeof value !== "object" || value === null) return value;
    const preAlert = value as Record<string, unknown>;
    if (!Array.isArray(preAlert.vendorInvoices)) return value;

    const vendorInvoices = preAlert.vendorInvoices.map((invoiceValue) => {
      if (typeof invoiceValue !== "object" || invoiceValue === null) return invoiceValue;
      const invoice = invoiceValue as Record<string, unknown>;
      if (invoice.id !== invoiceId) return invoiceValue;

      found = true;
      const existingFileNames = Array.isArray(invoice.invoiceFileNames)
        ? invoice.invoiceFileNames.filter((name): name is string => typeof name === "string")
        : [];
      return {
        ...invoice,
        ...updates,
        invoiceFileNames: [...existingFileNames, ...addedFileNames],
      };
    });

    return { ...preAlert, vendorInvoices };
  });

  if (!found) return false;
  try {
    localStorage.setItem(STAGE4_STORAGE_KEY, JSON.stringify(updatedPreAlerts));
    return true;
  } catch {
    return false;
  }
};

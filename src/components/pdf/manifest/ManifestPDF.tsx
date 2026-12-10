import { Document, Page, View, Text, StyleSheet } from "@react-pdf/renderer";

import type { PDFColumn } from "../pdf.types";
import type { ManifestPDFData, ManifestPDFStock } from "./manifest.pdf.types";

import { COLORS, formatNumber, pageStyles } from "../shared/pdfTheme";
import PDFHeader from "../shared/PDFHeader";
import PDFFooter from "../shared/PDFFooter";
import PDFTable from "../shared/PDFTable";
import PDFInfoGrid from "../shared/PDFInfoGrid";

const styles = StyleSheet.create({
  topRow: { flexDirection: "row" },
  left: { flex: 1, marginRight: 10 },
  right: { flex: 1 },
  totals: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.primary,
  },
  totalText: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    marginLeft: 20,
  },
});

const stockColumns: PDFColumn<ManifestPDFStock>[] = [
  { key: "vessel", label: "Vessel", width: "11%" },
  { key: "stockId", label: "Stock ID", width: "10%" },
  { key: "station", label: "Station", width: "8%" },
  { key: "arrivalDate", label: "Date", width: "9%" },
  { key: "supplier", label: "Supplier", width: "14%" },
  { key: "poNo", label: "PO No", width: "10%" },
  { key: "pkgs", label: "PKGS", width: "6%", align: "right" },
  {
    key: "weight",
    label: "Weight (KGS)",
    width: "9%",
    align: "right",
    format: (v) => formatNumber(Number(v)),
  },
  {
    key: "cbm",
    label: "CBM",
    width: "7%",
    align: "right",
    format: (v) => formatNumber(Number(v)),
  },
  {
    key: "value",
    label: "Value (USD)",
    width: "8%",
    align: "right",
    format: (v) => formatNumber(Number(v)),
  },
  { key: "status", label: "Status", width: "8%" },
];

export default function ManifestPDF({ data }: { data: ManifestPDFData }) {
  const totals = data.stocks.reduce(
    (sum, s) => ({
      pkgs: sum.pkgs + Number(s.pkgs || 0),
      weight: sum.weight + Number(s.weight || 0),
      cbm: sum.cbm + Number(s.cbm || 0),
      value: sum.value + Number(s.value || 0),
    }),
    { pkgs: 0, weight: 0, cbm: 0, value: 0 }
  );

  return (
    <Document title={`Manifest ${data.manifestNumber}`}>
      <Page size="A4" orientation="landscape" style={pageStyles.page} wrap>
        <PDFHeader
          title="CARGO MANIFEST"
          meta={[
            `Manifest No: ${data.manifestNumber || "-"}`,
            `Stocks: ${data.stocks.length}`,
          ]}
        />

        <View style={styles.topRow}>
          {/* Manifest details */}
          <View style={styles.left}>
            <Text style={pageStyles.sectionTitle}>Manifest Details</Text>
            <PDFInfoGrid
              columns={2}
              items={[
                { label: "Client", value: data.client },
                { label: "Vessel", value: data.vessel },
                { label: "Station Code", value: data.stationCode },
                { label: "Mode", value: data.mode },
                { label: "Airport Code (Origin)", value: data.originAirportCode },
                { label: "Customer PO Ref", value: data.customerPoRef },
                { label: "Activation", value: data.activation },
                { label: "Deadline", value: data.deadline },
                { label: "Stock Origin", value: data.stockOrigin ? "Yes" : "No" },
              ]}
            />
          </View>

          {/* Consignee details */}
          <View style={styles.right}>
            <Text style={pageStyles.sectionTitle}>Consignee Details</Text>
            <PDFInfoGrid
              columns={2}
              items={[
                { label: "Consignee", value: data.consignee },
                { label: "Country", value: data.country },
                { label: "Airport Code (Destination)", value: data.destinationAirportCode },
                { label: "Email", value: data.email },
                { label: "Telephone", value: data.telephone },
                { label: "Consignee Address", value: data.consigneeAddress },
                { label: "Notify Party", value: data.notifyParty },
              ]}
            />
          </View>
        </View>

        {/* Stock details */}
        <Text style={pageStyles.sectionTitle}>Stock Details</Text>
        <PDFTable columns={stockColumns} rows={data.stocks} />

        <View style={styles.totals} wrap={false}>
          <Text style={styles.totalText}>Total PKGS: {totals.pkgs.toLocaleString()}</Text>
          <Text style={styles.totalText}>Total Weight: {formatNumber(totals.weight)} kg</Text>
          <Text style={styles.totalText}>Total CBM: {formatNumber(totals.cbm)}</Text>
          <Text style={styles.totalText}>Total Value: ${formatNumber(totals.value)}</Text>
        </View>

        <PDFFooter generatedBy={data.generatedBy} label="Cargo Manifest" />
      </Page>
    </Document>
  );
}
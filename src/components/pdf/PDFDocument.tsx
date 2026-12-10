import { Document, Page } from "@react-pdf/renderer";
import type { PDFDocumentProps } from "./pdf.types";
import { pageStyles } from "./shared/pdfTheme";
import PDFHeader from "./shared/PDFHeader";
import PDFFooter from "./shared/PDFFooter";
import PDFTable from "./shared/PDFTable";

export default function PDFDocument<T>({
  title,
  columns,
  rows,
  orientation = "landscape",
  generatedBy = "TTS Portal",
}: PDFDocumentProps<T>) {
  return (
    <Document title={title}>
      <Page size="A4" orientation={orientation} style={pageStyles.page} wrap>
        <PDFHeader
          title={title}
          meta={[
            `Total Records: ${rows.length}`,
            `Generated: ${new Date().toLocaleDateString("en-GB")}`,
          ]}
        />

        <PDFTable columns={columns} rows={rows} />

        <PDFFooter generatedBy={generatedBy} />
      </Page>
    </Document>
  );
}
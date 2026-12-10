import PDFDocument from "./PDFDocument";
import PDFDownloadButton from "./PDFDownloadButton";
import type { PDFDocumentProps } from "./pdf.types";

interface Props<T> extends PDFDocumentProps<T> {
  disabled?: boolean;
}

export default function TablePDFButton<T>({
  disabled = false,
  ...pdfProps
}: Props<T>) {
  const fileName =
    pdfProps.fileName ??
    `${pdfProps.title.trim().replace(/[^a-z0-9]+/gi, "-")}.pdf`;

  return (
    <PDFDownloadButton
      document={<PDFDocument {...pdfProps} />}
      fileName={fileName}
      disabled={disabled}
    />
  );
}
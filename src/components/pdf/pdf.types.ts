
export interface PDFColumn<T> {
  key: keyof T;
  label: string;
  width?: string | number;
  align?: "left" | "center" | "right";
  format?: (value: unknown, row: T) => string;
}

export interface PDFDocumentProps<T> {
  title: string;
  fileName?: string;
  columns: PDFColumn<T>[];
  rows: T[];
  orientation?: "portrait" | "landscape";
  generatedBy?: string;
}

import { View, Text, StyleSheet } from "@react-pdf/renderer";
import type { PDFColumn } from "../pdf.types";
import { COLORS } from "./pdfTheme";

const styles = StyleSheet.create({
  table: { width: "100%" },
  head: {
    flexDirection: "row",
    backgroundColor: COLORS.light,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.primary,
    minHeight: 25,
    alignItems: "center",
  },
  headCell: {
    paddingVertical: 6,
    paddingHorizontal: 5,
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: COLORS.primaryDark,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
    minHeight: 23,
    alignItems: "center",
  },
  alt: { backgroundColor: COLORS.alternate },
  cell: { paddingVertical: 5, paddingHorizontal: 5, fontSize: 7.5 },
  empty: { padding: 15, textAlign: "center", color: COLORS.muted, fontSize: 9 },
});

interface Props<T> {
  columns: PDFColumn<T>[];
  rows: T[];
}

export default function PDFTable<T>({ columns, rows }: Props<T>) {
  const getValue = (row: T, column: PDFColumn<T>) => {
    const value = row[column.key];

    if (column.format) return column.format(value, row);
    if (value === null || value === undefined || value === "") return "-";
    if (typeof value === "object") return JSON.stringify(value);

    return String(value);
  };

  const colStyle = (c: PDFColumn<T>) => ({
    width: c.width ?? "auto",
    flexGrow: c.width ? 0 : 1,
    textAlign: c.align ?? "left",
  });

  return (
    <View style={styles.table}>
      <View style={styles.head} fixed>
        {columns.map((c) => (
          <Text key={String(c.key)} style={[styles.headCell, colStyle(c) as never]}>
            {c.label}
          </Text>
        ))}
      </View>

      {rows.length > 0 ? (
        rows.map((row, i) => (
          <View
            key={i}
            style={[styles.row, ...(i % 2 === 1 ? [styles.alt] : [])]}
            wrap={false}
          >
            {columns.map((c) => (
              <Text key={String(c.key)} style={[styles.cell, colStyle(c) as never]}>
                {getValue(row, c)}
              </Text>
            ))}
          </View>
        ))
      ) : (
        <Text style={styles.empty}>No records available</Text>
      )}
    </View>
  );
}
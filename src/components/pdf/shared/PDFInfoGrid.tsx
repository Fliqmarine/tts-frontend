import { View, Text, StyleSheet } from "@react-pdf/renderer";
import { COLORS } from "./pdfTheme";

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    borderWidth: 0.5,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  item: {
    padding: 6,
    borderRightWidth: 0.5,
    borderBottomWidth: 0.5,
    borderColor: COLORS.border,
  },
  label: { fontSize: 6.5, color: COLORS.muted, marginBottom: 2 },
  value: { fontSize: 8.5, fontFamily: "Helvetica-Bold" },
});

export interface InfoItem {
  label: string;
  value?: string | number | null;
}

/** columns = items per row (2, 3 or 4) */
export default function PDFInfoGrid({
  items,
  columns = 3,
}: {
  items: InfoItem[];
  columns?: number;
}) {
  const width = `${100 / columns}%`;

  return (
    <View style={styles.wrap}>
      {items.map((it) => (
        <View key={it.label} style={[styles.item, { width }]}>
          <Text style={styles.label}>{it.label.toUpperCase()}</Text>
          <Text style={styles.value}>{it.value ?? "-"}</Text>
        </View>
      ))}
    </View>
  );
}
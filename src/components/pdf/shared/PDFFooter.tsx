import { View, Text, StyleSheet } from "@react-pdf/renderer";
import { COLORS } from "./pdfTheme";

const styles = StyleSheet.create({
  footer: {
    position: "absolute",
    bottom: 12,
    left: 20,
    right: 20,
    borderTopWidth: 0.8,
    borderTopColor: COLORS.border,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  text: { fontSize: 7, color: COLORS.muted },
  page: { fontSize: 7, color: COLORS.primary, fontFamily: "Helvetica-Bold" },
});

export default function PDFFooter({
  generatedBy = "TTS Portal",
  label = "Confidential Business Report",
}: {
  generatedBy?: string;
  label?: string;
}) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.text}>
        {generatedBy} | {label}
      </Text>
      <Text
        style={styles.page}
        render={({ pageNumber, totalPages }) =>
          `Page ${pageNumber} of ${totalPages}`
        }
      />
    </View>
  );
}
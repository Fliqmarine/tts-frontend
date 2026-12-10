import { View, Text, Image, StyleSheet } from "@react-pdf/renderer";
import { COLORS } from "./pdfTheme";
import logo from "/public/TTS_Logo.png";

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    height: 36,
    paddingLeft: 20,
    paddingRight: 14,
    marginBottom: 14,
    flexDirection: "row",
    alignItems: "stretch",
  },
  logoBox: {
    width: 66,
    backgroundColor: COLORS.white,
    justifyContent: "center",
    alignItems: "center",
  },
  logo: { width: 50, height: 28, objectFit: "contain" },
  companyWrap: { flexGrow: 1, justifyContent: "center", paddingLeft: 14 },
  company: { fontSize: 18, fontFamily: "Helvetica-Bold", color: COLORS.white },
  right: { flexDirection: "row", alignItems: "center" },
  pill: {
    backgroundColor: COLORS.white,
    borderRadius: 3,
    paddingVertical: 2,
    paddingHorizontal: 6,
  },
  pillText: { fontSize: 14, fontFamily: "Helvetica-Bold", color: COLORS.primary },
  meta: { alignItems: "flex-end", marginLeft: 14 },
  metaText: { fontSize: 8, color: COLORS.white, marginVertical: 1 },
});

interface Props {
  title: string;
  meta?: string[];
}

export default function PDFHeader({ title, meta = [] }: Props) {
  return (
    <View style={styles.header} fixed>
      <View style={styles.logoBox}>
        <Image src={logo} style={styles.logo} />
      </View>

      <View style={styles.companyWrap}>
        <Text style={styles.company}>TTS LOGISTICS</Text>
      </View>

      <View style={styles.right}>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{title}</Text>
        </View>

        {meta.length > 0 && (
          <View style={styles.meta}>
            {meta.map((m) => (
              <Text key={m} style={styles.metaText}>
                {m}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
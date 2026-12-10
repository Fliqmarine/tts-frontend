import { StyleSheet } from "@react-pdf/renderer";

export const COLORS = {
  primary: "#1F6F5F",
  primaryDark: "#18594D",
  light: "#E5F1EE",
  alternate: "#F5F9F7",
  border: "#D0E2DC",
  text: "#333333",
  muted: "#777777",
  white: "#FFFFFF",
};

export const pageStyles = StyleSheet.create({
  page: {
    paddingTop: 20,
    paddingBottom: 32,
    paddingHorizontal: 20,
    fontSize: 8,
    fontFamily: "Helvetica",
    color: COLORS.text,
    backgroundColor: COLORS.white,
  },
  sectionTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: COLORS.primaryDark,
    marginBottom: 4,
    marginTop: 10,
  },
});

export const formatMoney = (value: number, currency = "USD") =>
  `${currency} ${Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

export const formatNumber = (value: number, digits = 2) =>
  Number(value ?? 0).toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
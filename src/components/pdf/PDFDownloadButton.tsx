import { useState, type ReactElement } from "react";
import { pdf } from "@react-pdf/renderer";
import { Button } from "@mui/material";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";

interface Props {
  /** The PDF document to download */
  document: ReactElement;
  fileName: string;
  label?: string;
  disabled?: boolean;
}

/**
 * Generates the PDF only when clicked (PDFDownloadLink re-renders the PDF
 * on every prop change, which gets slow with big tables or many rows/buttons).
 */
export default function PDFDownloadButton({
  document,
  fileName,
  label = "Export PDF",
  disabled = false,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const handleClick = async () => {
    try {
      setLoading(true);
      setError(false);
      const blob = await pdf(document).toBlob();
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement("a");
      a.href = url;
      a.download = fileName.endsWith(".pdf") ? fileName : `${fileName}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      variant="contained"
      color="error"
      size="small"
      startIcon={<PictureAsPdfOutlinedIcon />}
      onClick={handleClick}
      disabled={disabled || loading}
    >
      {loading ? "Generating..." : error ? "PDF Error – retry" : label}
    </Button>
  );
}
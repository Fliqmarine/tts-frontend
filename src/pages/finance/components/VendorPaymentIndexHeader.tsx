import { Box, Typography } from "@mui/material";

export default function VendorPaymentIndexHeader() {
    return (
        <Box
            sx={{ 
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                py: 1,
                px: 1,
            }}
        >
            <Typography variant="h5" sx={{ fontWeight: 700, color: "text.primary", lineHeight: 1.2 }}>
                Vendor Payment
            </Typography>
        </Box>
    );
}

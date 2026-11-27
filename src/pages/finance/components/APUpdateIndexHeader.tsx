import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function APUpdateIndexHeader() {
    const navigate = useNavigate();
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
                AP Update
            </Typography>
            <Button variant="contained" onClick={() => navigate("/finance/AP-Update/create")}>
                Add Vendor Invoice
            </Button>

        </Box>
    );
}

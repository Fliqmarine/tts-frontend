import { Add } from "@mui/icons-material";
import CalculateIcon from '@mui/icons-material/Calculate';
import { Box, Button, Typography } from "@mui/material";
import { useNavigate } from "react-router-dom";

export default function FobIndexHeader() {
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
            <Box  sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                <Box
                    sx={(theme) => ({
                        width: 48, 
                        height: 48,
                        borderRadius: 2,
                        background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.light} 100%)`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: theme.palette.primary.contrastText,
                    })}
                >
                    <CalculateIcon
                        sx={{ fontSize: 26 }}
                    />
                </Box>
                <Typography
                    variant="h5"
                    sx={{ fontWeight: 700, color: "text.primary", }}
                >
                    FOB
                </Typography>
            </Box>
            <Button
                variant="contained"
                color="primary"
                startIcon={<Add />}
                size="small"
                sx={{
                    borderRadius: 2,
                    px: 3,
                    py: 1,
                }}
                onClick={() => navigate("/master/fob/create")}
            >
                Create FOB
            </Button>
        </Box>
    );
}

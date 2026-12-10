import { Box, Button, Typography } from "@mui/material";
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import { Add } from "@mui/icons-material";

interface CargoIndexHeaderProps {
    onCreate: () => void;
}

export default function CargoIndexHeader({ onCreate }: CargoIndexHeaderProps) {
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
            <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 2 }, minWidth: 0 }}>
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
                    <LocalShippingOutlinedIcon
                        sx={{ fontSize: { xs: 20, sm: 26 } }}
                    />
                </Box>
                <Typography
                    variant="h5"
                    sx={{ fontWeight: 700, color: "text.primary", fontSize: { xs: "1.1rem", sm: "1.5rem" }, whiteSpace: "nowrap" }}
                >
                    Cargo Types
                </Typography>
            </Box>

            <Button
                variant="contained"
                color="primary"
                startIcon={<Add />}
                onClick={onCreate}
                size="small"
                sx={{
                    borderRadius: 2,
					px: 3,
					py: 1,
                }}
            >
                Add Cargo
            </Button>
        </Box>
    );
}

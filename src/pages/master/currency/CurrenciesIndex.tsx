import { Box } from "@mui/material";
import { useState } from "react";
import type { Currency } from "./types/currency.types.ts";
import CurrencyIndexHeader from "./components/Header.tsx";
import CurrencyIndexTable from "./components/Table.tsx";
import CurrencyDialog from "./components/CurrencyDialog.tsx";
import { readCurrencyMaster, saveCurrencyMaster } from "./currencyStore";

export default function CurrenciesIndex() {
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [editCurrency, setEditCurrency] = useState<Currency | null>(null);

    const handleCreate = () => {
        setDrawerOpen(true);
        setEditCurrency(null);
    };

    const handleEdit = (currency: Currency) => {
        setDrawerOpen(true);
        setEditCurrency(currency);
    };

    const handleDrawerClose = () => {
        setDrawerOpen(false);
        setEditCurrency(null);
    };

    const handleDrawerSubmit = (data: Currency) => {
        const currencies = readCurrencyMaster();
        const currency = { ...data, id: data.id || Math.max(0, ...currencies.map(({ id }) => id)) + 1 };
        saveCurrencyMaster([...currencies.filter(({ id }) => id !== currency.id), currency]);
        setDrawerOpen(false);
        setEditCurrency(null);
    };

    return (
        <Box sx={{ p: 2 }}>
            <CurrencyIndexHeader onCreate={handleCreate} />
            <CurrencyIndexTable onEdit={handleEdit} />
            <CurrencyDialog
                open={drawerOpen}
                onClose={handleDrawerClose}
                currency={editCurrency}
                onSubmit={handleDrawerSubmit}
            />
        </Box>
    );
}

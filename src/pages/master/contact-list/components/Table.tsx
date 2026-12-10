import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import VisibilityIcon from "@mui/icons-material/Visibility";
import {
    Box,
    Button,
    Checkbox,
    Chip,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    IconButton,
    Paper,
    Switch,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableFooter,
    TableHead,
    TablePagination,
    TableRow,
    Tooltip,
    Typography,
} from "@mui/material";
import { alpha } from "@mui/material/styles";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Contact } from "../types/contact.types";
import { loadDemoContacts, saveDemoContacts } from "../data/demoContacts";
import PDFDownloadButton from "../../../../components/pdf/PDFDownloadButton";
import type { PDFColumn } from "../../../../components/pdf/pdf.types";

export interface ContactFilters {
    search?: string;
    groupId?: string;
    country?: string;
    status?: "active" | "inactive";
}

interface ContactsIndexTableProps {
    onDelete?: (contact: Contact) => void;
    filters?: ContactFilters;
}

const headCellSx = { whiteSpace: "nowrap" as const };

export default function ContactsIndexTable({ onDelete, filters }: ContactsIndexTableProps) {
    const navigate = useNavigate();
    const [contacts, setContacts] = useState<Contact[]>(loadDemoContacts);
    const [selected, setSelected] = useState<number[]>([]);
    const [activeById, setActiveById] = useState<Record<number, boolean>>({ 2102: false });
    const [page, setPage] = useState(0);
    const [rowsPerPage, setRowsPerPage] = useState(10);
    const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);

    const handleConfirmDelete = () => {
        if (!deleteTarget) return;

        onDelete?.(deleteTarget);
        const remaining = contacts.filter((contact) => contact.id !== deleteTarget.id);
        saveDemoContacts(remaining);
        setContacts(remaining);
        setSelected((previous) => previous.filter((id) => id !== deleteTarget.id));
        setActiveById((previous) => {
            const next = { ...previous };
            delete next[deleteTarget.id];
            return next;
        });
        setDeleteTarget(null);
    };

    const search = filters?.search?.toLowerCase() ?? "";
    const filtered = contacts.filter((contact) => {
        const groupMatch = !filters?.groupId || contact.groupId === filters.groupId;
        const countryMatch = !filters?.country || contact.country === filters.country;
        const isActive = activeById[contact.id] ?? true;
        const statusMatch = !filters?.status || isActive === (filters.status === "active");
        const searchMatch = !search || [
            contact.companyName,
            contact.coordinatorInCharge?.name,
            contact.coordinatorInCharge?.email,
            contact.coordinatorInCharge?.phone,
            contact.country,
        ].some((value) => value?.toLowerCase().includes(search));

        return groupMatch && countryMatch && statusMatch && searchMatch;
    });
    const pageCount = Math.ceil(filtered.length / rowsPerPage);
    const safePage = Math.max(0, Math.min(page, pageCount - 1));
    const paginatedContacts = filtered.slice(safePage * rowsPerPage, safePage * rowsPerPage + rowsPerPage);

    const currentPageIds = filtered.map((contact) => contact.id);
    const allOnPageSelected = currentPageIds.length > 0 && currentPageIds.every((id) => selected.includes(id));
    const someOnPageSelected = currentPageIds.some((id) => selected.includes(id)) && !allOnPageSelected;

    const handleSelectAll = () => {
        if (allOnPageSelected) {
            setSelected((previous) => previous.filter((id) => !currentPageIds.includes(id)));
        } else {
            setSelected((previous) => [...new Set([...previous, ...currentPageIds])]);
        }
    };

    const contactListPDFColumns: PDFColumn<Contact>[] = [
        
        {
            key:"groupId",
            label:"CATEGORY",
            width:"8%",
        },
        {
            key:"id",
            label:"Contact Code",
            width:"10%",
            format: (value) => String(value).padStart(5,"0"),
        },
        {
            key: "companyName",
            label: "Client Name",
            width: "16%",
        },
        {
            key: "coordinatorInCharge",
            label: "Coordinator In Charge",
            width: "14%",
            format: (_value, row) => row.coordinatorInCharge?.name || "-",
        },
        {
            key: "stationCode",
            label: "Station Code",
            width: "10%",
        },
        {
            key:"email",
            label:"Email",
            width:"16%",
            format:(_,row) => row.email || row.coordinatorInCharge?.email || "-" 
        },
        {
            key:"phone",
            label:"Phone",
            width:"10%",
            format:(_,row) => row.phone || row.coordinatorInCharge?.phone || "-" 
        },
        {
            key: "stationCode",
            label: "Station Code",
            width: "8%",
        },
        {
            key: "status",
            label: "Status",
            width: "8%",
            format: (value) =>
            value === false ? "Inactive" : "Active",
        },

    ];

    const selectedContacts =contacts.filter((Contacts) =>
		selected.includes(Contacts.id)
	);

    const handleExport = () => window.alert(`Exporting ${selected.length} items (Placeholder)`);

    return (
        <Box>
            {selected.length > 0 && (
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", px: 2, py: 1, mb: 1, bgcolor: "action.hover", borderRadius: 2, border: "1px solid", borderColor: "divider" }}>
                    <Typography variant="body2" color="primary.main" sx={{ fontWeight: 600 }}>{selected.length} items selected</Typography>
                    <Box sx={{ display: "flex", gap: 1 }}>
                        <Button variant="contained" size="small" color="success" startIcon={<FileDownloadOutlinedIcon />} onClick={handleExport}>Export Excel</Button>
                        {/* <Button variant="contained" size="small" color="secondary" startIcon={<FileDownloadOutlinedIcon />} onClick={handleExport}>Export PDF</Button> */}
                        <PDFDownloadButton
                            title="Client Report"
                            fileName="TTS-Client-Report.pdf"
                            columns={contactListPDFColumns}
                            rows={selectedContacts}
                            orientation="landscape"
                            // orientation="portrait"
                        />
                    </Box>
                </Box>
            )}
            <TableContainer component={Paper} elevation={3} sx={{ borderRadius: "8px 8px 16px 16px", border: "1px solid", borderColor: "divider", overflow: "hidden" }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            <TableCell padding="checkbox" sx={{ pl: 1.5 }}><Checkbox size="small" color="primary" indeterminate={someOnPageSelected} checked={allOnPageSelected} onChange={handleSelectAll} /></TableCell>
                            <TableCell sx={headCellSx}>Category</TableCell>
                            <TableCell sx={headCellSx}>Contact Code</TableCell>
                            <TableCell sx={headCellSx}>Company Name</TableCell>
                            <TableCell sx={headCellSx}>Coordinator In Charge</TableCell>
                            <TableCell sx={headCellSx}>Station Code</TableCell>
                            <TableCell sx={headCellSx}>Email</TableCell>
                            <TableCell sx={headCellSx}>Phone</TableCell>
                            <TableCell sx={headCellSx}>Country</TableCell>
                            <TableCell sx={headCellSx}>Status</TableCell>
                            <TableCell sx={{ ...headCellSx, textAlign: "right" }}>Actions</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {filtered.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={11} sx={{ textAlign: "center", py: 5 }}>
                                    <Typography variant="body2" color="text.secondary">No contacts found.</Typography>
                                </TableCell>
                            </TableRow>
                        ) : paginatedContacts.map((contact) => {
                            const isSelected = selected.includes(contact.id);
                            return (
                                <TableRow key={contact.id} selected={isSelected} hover>
                                    <TableCell padding="checkbox" sx={{ pl: 1.5 }}>
                                        <Checkbox size="small" color="primary" checked={isSelected} onChange={() => setSelected((previous) => isSelected ? previous.filter((id) => id !== contact.id) : [...previous, contact.id])} />
                                    </TableCell>
                                    <TableCell><Chip label={contact.groupId} size="small" color="primary" variant="outlined" sx={{ fontSize: "0.68rem", fontWeight: 600 }} /></TableCell>
                                    <TableCell sx={{ color: "text.secondary", fontFamily: "monospace" }}>{String(contact.id).padStart(5, "0")}</TableCell>
                                    <TableCell sx={{ fontWeight: 500, color: "text.primary" }}>{contact.companyName || "—"}</TableCell>
                                    <TableCell sx={{ color: "text.secondary" }}>{contact.coordinatorInCharge?.name || "—"}</TableCell>
                                    <TableCell sx={{ color: "text.secondary" }}>{contact.stationCode || "—"}</TableCell>
                                    <TableCell sx={{ color: "text.secondary" }}>{contact.coordinatorInCharge?.email || "—"}</TableCell>
                                    <TableCell sx={{ color: "text.secondary" }}>{contact.coordinatorInCharge?.phone || "—"}</TableCell>
                                    <TableCell sx={{ color: "text.secondary" }}>{contact.country || "—"}</TableCell>
                                    <TableCell>
                                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                                            <Switch
                                                size="small"
                                                checked={activeById[contact.id] ?? true}
                                                onChange={(event) => setActiveById((current) => ({ ...current, [contact.id]: event.target.checked }))}
                                                slotProps={{ input: { "aria-label": `Set ${contact.companyName} ${activeById[contact.id] ?? true ? "inactive" : "active"}` } }}
                                            />
                                            <Typography variant="caption" color={(activeById[contact.id] ?? true) ? "success.main" : "text.secondary"}>
                                                {(activeById[contact.id] ?? true) ? "Active" : "Inactive"}
                                            </Typography>
                                        </Box>
                                    </TableCell>
                                    <TableCell align="right">
                                        <Box sx={{ display: "flex", gap: 0.25, justifyContent: "flex-end" }}>
                                            <Tooltip disableInteractive title="View" arrow>
                                                <IconButton size="small" color="primary" onClick={() => navigate(`/master/contact-list/contact-view/${contact.id}`)}><VisibilityIcon sx={{ fontSize: "1rem" }} /></IconButton>
                                            </Tooltip>
                                            <Tooltip disableInteractive title="Edit" arrow>
                                                <IconButton size="small" color="primary" onClick={() => navigate(`/master/contact-list/contact-edit/${contact.id}`)}><EditIcon sx={{ fontSize: "1rem" }} /></IconButton>
                                            </Tooltip>
                                            <Tooltip disableInteractive title="Delete" arrow>
                                                <IconButton size="small" color="error" onClick={() => setDeleteTarget(contact)}><DeleteIcon sx={{ fontSize: "1rem" }} /></IconButton>
                                            </Tooltip>
                                            <Tooltip disableInteractive title="More" arrow>
                                                <IconButton size="small" color="default"><MoreVertIcon sx={{ fontSize: "1rem" }} /></IconButton>
                                            </Tooltip>
                                        </Box>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                    <TableFooter>
                        <TableRow>
                            <TablePagination
                                colSpan={11}
                                count={filtered.length}
                                page={safePage}
                                rowsPerPage={rowsPerPage}
                                rowsPerPageOptions={[5, 10, 25]}
                                onPageChange={(_, nextPage) => setPage(nextPage)}
                                onRowsPerPageChange={(event) => {
                                    setRowsPerPage(Number.parseInt(event.target.value, 10));
                                    setPage(0);
                                }}
                            />
                        </TableRow>
                    </TableFooter>
                </Table>
            </TableContainer>
            <Dialog
                open={deleteTarget !== null}
                onClose={() => setDeleteTarget(null)}
                aria-labelledby="delete-contact-title"
                aria-describedby="delete-contact-description"
                fullWidth
                maxWidth="xs"
                slotProps={{ paper: { sx: { borderRadius: 3, p: 1, mb:50,boxShadow: (theme) => theme.shadows[10] } } }}
            >
                <DialogTitle
                    id="delete-contact-title"
                    component="div"
                    sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 2, pt: 3, pb: 1 }}
                >
                    <Box
                        sx={(theme) => ({
                            width: 64,
                            height: 64,
                            borderRadius: "50%",
                            display: "grid",
                            placeItems: "center",
                            bgcolor: alpha(theme.palette.error.main, 0.12),
                            color: "error.main",
                            boxShadow: `0 0 0 8px ${alpha(theme.palette.error.main, 0.06)}`,
                        })}
                    >
                        <DeleteOutlinedIcon sx={{ fontSize: 32 }} />
                    </Box>
                    <Typography variant="h6" component="h2" fontWeight={700}>Delete contact?</Typography>
                </DialogTitle>
                <DialogContent sx={{ textAlign: "center", pb: 1 }}>
                    <Typography id="delete-contact-description" variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                        Are you sure you want to delete{" "}
                        {deleteTarget?.companyName ? (
                            <Box component="span" sx={{ fontWeight: 600, color: "error.main" }}>
                                “{deleteTarget.companyName}”
                            </Box>
                        ) : (
                            "this contact"
                        )}
                        ? This action cannot be undone.
                    </Typography>
                </DialogContent>
                <DialogActions sx={{ px: 3, pt: 2, pb: 3, gap: 1.5 }}>
                    <Button onClick={() => setDeleteTarget(null)} variant="outlined" color="inherit" fullWidth sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2, borderColor: "divider" }}>
                        Cancel
                    </Button>
                    <Button onClick={handleConfirmDelete} color="error" variant="contained" fullWidth autoFocus disableElevation sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}>
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
}

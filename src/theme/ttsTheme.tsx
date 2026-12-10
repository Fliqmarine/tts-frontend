import type { CSSProperties, HTMLAttributes } from "react";
import { createTheme, alpha, type PaletteMode } from "@mui/material/styles";

/* ─────────────────────────────────────────────────────────────
 *  TTS Teal & White Theme — v9 (compact, light + dark)
 *  Deep teal sidebar, white cards, soft shadows.
 *
 *  Brand   : #1F6F5F (deep teal)  #FFFFFF (white)  #F4F7F6 (mist)
 *  Density : compact fields, tight table rows, small buttons/chips
 *
 *  Usage:
 *    Wrap the app in <ColorModeProvider> (ColorModeContext.tsx), which calls
 *    getTtsTheme(mode) and renders ThemeProvider + CssBaseline for you.
 * ───────────────────────────────────────────────────────────── */

/* ── Custom palette colour (Excel export button): <Button color="excelGreen"> ── */
declare module "@mui/material/styles" {
    interface Palette {
        excelGreen: Palette["primary"];
    }
    interface PaletteOptions {
        excelGreen?: PaletteOptions["primary"];
    }
}
declare module "@mui/material/Button" {
    interface ButtonPropsColorOverrides {
        excelGreen: true;
    }
}

/* ── Shared aging scale (Client Summary + any report page): index 0 = not due … 5 = over 90 days ── */
export const agingColors = ["#2F9E6B", "#8AA12A", "#D9A420", "#E2762B", "#D14A45", "#9B1C31"] as const;

/* ── Per-mode design tokens ── */
const tokens = {
    light: {
        palette: {
            primary: { main: "#1F6F5F", light: "#4F9A89", dark: "#164F44", contrastText: "#FFFFFF" },
            secondary: { main: "#B7791F", light: "#D9A24F", dark: "#8A5A14", contrastText: "#FFFFFF" },
            error: { main: "#D14343" },
            warning: { main: "#E0A21B" },
            success: { main: "#2F9E6B" },
            info: { main: "#2F80B8" },
            excelGreen: { main: "#1D6F42", light: "#4C9A6E", dark: "#155734", contrastText: "#FFFFFF" },
            background: { default: "#F4F7F6", paper: "#FFFFFF" },
            text: { primary: "#14231F", secondary: "#5E6F6A" },
            divider: "#D5E0DC",
        },

        accent: "#1F6F5F", // icons, hover tint, scrollbar hover
        appBar: "#FFFFFF",
        appBarBorder: "#E1EAE7",
        appBarShadow: "0 1px 3px rgba(20,35,31,0.06)",
        sidebarBg: "linear-gradient(180deg, #2A8570 0%, #1F6F5F 60%, #164F44 100%)",
        sidebarText: "#FFFFFF",
        sidebarTextMuted: "rgba(255,255,255,0.74)",
        sidebarActiveBg: "#FFFFFF",
        sidebarActiveText: "#1F6F5F",
        sidebarHoverBg: "rgba(255,255,255,0.12)",
        tableHeadBg: "#F1F6F4",
        tableHeadText: "#5E6F6A",
        tableHeadBorder: "#CFE0DA",
        tableRowLine: "rgba(20,35,31,0.08)",
        inputBg: "#FFFFFF",
        inputBorder: "#B9C9C4",
        inputBorderHover: "#8FB0A6",
        inputBorderFocus: "#1F6F5F",
        surfaceBorder: "#E3ECE9",
        surfaceShadow: "0 1px 4px rgba(20,35,31,0.06)",
        cardShadow: "0 6px 18px rgba(31,111,95,0.10)",
        menuBg: "#FFFFFF",
        menuBorder: "rgba(20,35,31,0.08)",
        menuShadow: "0 10px 28px rgba(20,35,31,0.12)",
        tooltipBg: "#14231F",
        scrollTrack: "#E9F1EE",
        scrollThumb: "#B9CEC7",
        scrollThumbHover: "#1F6F5F",
        switchOff: "#BFCBC7",
        buttonShadow: "0 2px 8px rgba(31,111,95,0.25)",
        buttonShadowHover: "0 4px 14px rgba(31,111,95,0.45)",
    },
    dark: {
        palette: {
            primary: { main: "#3FA58F", light: "#6CC2AE", dark: "#1F6F5F", contrastText: "#FFFFFF" },
            secondary: { main: "#D9A24F", light: "#EBC283", dark: "#B7791F", contrastText: "#1A1305" },
            error: { main: "#FF7A7A" },
            warning: { main: "#FFC24B" },
            success: { main: "#4FD39A" },
            info: { main: "#6DB6E8" },
            excelGreen: { main: "#2E9560", light: "#5CBB88", dark: "#1D6F42", contrastText: "#FFFFFF" },
            background: { default: "#0C1613", paper: "#13211D" },
            text: { primary: "#E8F2EF", secondary: "#98B0A9" },
            divider: "#22362F",
        },
        accent: "#6CC2AE",
        appBar: "#13211D",
        appBarBorder: "#22362F",
        appBarShadow: "0 2px 10px rgba(0,0,0,0.4)",
        sidebarBg: "linear-gradient(180deg, #17352E 0%, #0F241F 55%, #0C1613 100%)",
        sidebarText: "#E8F2EF",
        sidebarTextMuted: "rgba(232,242,239,0.66)",
        sidebarActiveBg: "#1F6F5F",
        sidebarActiveText: "#FFFFFF",
        sidebarHoverBg: "rgba(255,255,255,0.08)",
        tableHeadBg: "#182A25",
        tableHeadText: "#BFD3CD",
        tableHeadBorder: "#2A423A",
        tableRowLine: "rgba(232,242,239,0.07)",
        inputBg: "#13211D",
        inputBorder: "#2A423A",
        inputBorderHover: "#44665B",
        inputBorderFocus: "#3FA58F",
        surfaceBorder: "#22362F",
        surfaceShadow: "0 1px 4px rgba(0,0,0,0.35)",
        cardShadow: "0 6px 18px rgba(0,0,0,0.4)",
        menuBg: "#13211D",
        menuBorder: "rgba(108,194,174,0.2)",
        menuShadow: "0 10px 28px rgba(0,0,0,0.5)",
        tooltipBg: "#182A25",
        scrollTrack: "#0F1C18",
        scrollThumb: "#2D4A41",
        scrollThumbHover: "#3FA58F",
        switchOff: "#46625A",
        buttonShadow: "0 2px 6px rgba(0,0,0,0.4)",
        buttonShadowHover: "0 3px 10px rgba(0,0,0,0.5)",
    },
} as const;

/* ── Theme factory ── */
export const getTtsTheme = (mode: PaletteMode) => {
    const t = tokens[mode];
    const hoverBg = alpha(t.accent, mode === "light" ? 0.12 : 0.12);
    const selectedBg = alpha(t.accent, mode === "light" ? 0.10 : 0.20);
    const selectedHoverBg = alpha(t.accent, mode === "light" ? 0.15 : 0.28);
    const zebraBg = alpha(t.accent, mode === "light" ? 0.03 : 0.06);

    return createTheme({
        spacing: 8,

        palette: {
            mode,
            ...t.palette,
        },

        typography: {
            fontFamily: "'Inter', 'Roboto', 'Helvetica Neue', Arial, sans-serif",
            fontSize: 13,
            h1: { fontWeight: 800, letterSpacing: "-1px", fontSize: "2.25rem" },
            h2: { fontWeight: 800, letterSpacing: "-0.8px", fontSize: "1.9rem" },
            h3: { fontWeight: 700, letterSpacing: "-0.6px", fontSize: "1.6rem" },
            h4: { fontWeight: 700, letterSpacing: "-0.5px", fontSize: "1.35rem" },
            h5: { fontWeight: 700, letterSpacing: "-0.3px", fontSize: "1.15rem" },
            h6: { fontWeight: 600, fontSize: "1rem" },
            subtitle1: { fontWeight: 600, fontSize: "0.9rem" },
            subtitle2: { fontWeight: 600, fontSize: "0.82rem" },
            body1: { fontSize: "0.85rem" },
            body2: { fontSize: "0.78rem" },
            caption: { fontSize: "0.7rem" },
            button: { textTransform: "none" as const, fontWeight: 600, fontSize: "0.8rem" },
        },

        shape: { borderRadius: 10 },

        components: {
            /* ── AppBar ── */
            MuiAppBar: {
                styleOverrides: {
                    root: {
                        background: t.appBar,
                        color: t.palette.text.primary,
                        boxShadow: t.appBarShadow,
                        borderBottom: `1px solid ${t.appBarBorder}`,
                        borderRadius: 0,
                    },
                },
            },
            MuiToolbar: {
                styleOverrides: {
                    root: {
                        minHeight: 56,
                        "@media (min-width:600px)": { minHeight: 56 },
                    },
                },
            },

            /* ── Sidebar (Drawer) ── */
            MuiDrawer: {
                styleOverrides: {
                    paper: {
                        background: t.sidebarBg,
                        color: t.sidebarText,
                        border: "none",
                    },
                },
            },
            MuiList: { styleOverrides: { root: { padding: "4px 12px" } } },
            MuiListItemIcon: { styleOverrides: { root: { minWidth: 34, color: "inherit" } } },

            /* ── Buttons ── */
            MuiButton: {
                defaultProps: { disableElevation: true },
                styleOverrides: {
                    root: {
                        borderRadius: 8,
                        textTransform: "none" as const,
                        fontWeight: 600,
                        padding: "4px 12px",
                        fontSize: "0.78rem",
                        minHeight: 30,
                    },
                    sizeSmall: { padding: "2px 8px", fontSize: "0.72rem", minHeight: 26 },
                    sizeLarge: { padding: "7px 18px", fontSize: "0.85rem" },
                    contained: {
                        boxShadow: t.buttonShadow,
                        "&:hover": {
                            backgroundColor: t.palette.primary.dark,
                            boxShadow: t.buttonShadowHover,
                        },
                    },
                    outlined: {
                        borderWidth: "1.5px",
                        "&:hover": { backgroundColor: hoverBg, borderWidth: "1.5px" },
                    },
                },
            },
            MuiButtonGroup: { styleOverrides: { root: { borderRadius: 8 } } },
            MuiFab: { styleOverrides: { root: { boxShadow: t.buttonShadow } } },

            /* ── Paper / Cards ── */
            MuiPaper: {
                styleOverrides: {
                    root: { borderRadius: 14, backgroundImage: "none" },
                    elevation1: {
                        boxShadow: t.surfaceShadow,
                        border: `1px solid ${t.surfaceBorder}`,
                    },
                },
            },
            MuiCard: {
                styleOverrides: {
                    root: {
                        borderRadius: 14,
                        boxShadow: t.cardShadow,
                        border: `1px solid ${t.surfaceBorder}`,
                    },
                },
            },
            MuiCardContent: {
                styleOverrides: { root: { padding: 16, "&:last-child": { paddingBottom: 16 } } },
            },
            MuiCardHeader: {
                styleOverrides: {
                    root: { padding: "12px 16px" },
                    title: { fontSize: "0.95rem", fontWeight: 700 },
                    subheader: { fontSize: "0.78rem" },
                },
            },

            /* ── Table ── */
            MuiTableHead: {
                styleOverrides: {
                    root: {
                        "& .MuiTableCell-head": {
                            fontWeight: 700,
                            fontSize: "0.68rem",
                            textTransform: "uppercase" as const,
                            letterSpacing: "0.4px",
                            color: t.tableHeadText,
                            backgroundColor: t.tableHeadBg,
                            borderBottom: `1px solid ${t.tableHeadBorder}`,
                            padding: "8px 10px",
                        },
                    },
                },
            },
            MuiTableRow: {
                styleOverrides: {
                    root: {
                        "&:nth-of-type(even)": { backgroundColor: zebraBg },
                        "&:hover": { backgroundColor: `${hoverBg} !important` },
                        transition: "background-color 0.15s ease",
                    },
                },
            },
            MuiTableCell: {
                styleOverrides: {
                    root: {
                        borderBottom: `1px solid ${t.tableRowLine}`,
                        padding: "6px 10px",
                        fontSize: "0.78rem",
                    },
                    sizeSmall: { padding: "4px 8px", fontSize: "0.74rem" },
                },
            },
            MuiTablePagination: {
                styleOverrides: {
                    root: { fontSize: "0.78rem" },
                    toolbar: { minHeight: 44, paddingLeft: 8, paddingRight: 8 },
                    selectLabel: { fontSize: "0.78rem" },
                    displayedRows: { fontSize: "0.78rem" },
                },
            },

            /* ── Inputs ── */
            MuiTextField: {
                defaultProps: { variant: "outlined", size: "small" },
                styleOverrides: { root: { backgroundColor: t.inputBg, borderRadius: 8 } },
            },
            MuiInputBase: {
                styleOverrides: {
                    root: { fontSize: "0.8rem" },
                    input: { padding: "6px 10px", fontSize: "0.78rem" },
                },
            },
            MuiOutlinedInput: {
                styleOverrides: {
                    root: {
                        borderRadius: 8,
                        backgroundColor: t.inputBg,
                        "&.Mui-disabled": { backgroundColor: alpha(t.palette.text.primary, 0.05) },
                        "& .MuiOutlinedInput-notchedOutline": { borderColor: t.inputBorder },
                        "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: t.inputBorderHover },
                        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                            borderColor: t.inputBorderFocus,
                            borderWidth: "2px",
                        },
                        "&.Mui-disabled .MuiOutlinedInput-notchedOutline": {
                            borderColor: alpha(t.palette.text.primary, 0.1),
                        },
                    },
                    input: {
                        "&.MuiInputBase-inputSizeSmall": { padding: "5px 8px" },
                        "&.Mui-disabled": { WebkitTextFillColor: alpha(t.palette.text.primary, 0.6) },
                    },
                },
            },
            MuiInputLabel: {
                styleOverrides: {
                    root: {
                        fontSize: "0.78rem",
                        "& .MuiFormLabel-asterisk": { color: t.palette.error.main },
                    },
                    sizeSmall: { fontSize: "0.76rem" },
                },
            },
            MuiFormHelperText: { styleOverrides: { root: { fontSize: "0.68rem", marginLeft: 4 } } },
            MuiFormLabel: {
                styleOverrides: {
                    root: {
                        fontSize: "0.82rem",
                        fontWeight: 500,
                        "& .MuiFormLabel-asterisk": { color: t.palette.error.main },
                    },
                },
            },
            MuiSelect: {
                defaultProps: {
                    IconComponent: (props: HTMLAttributes<SVGSVGElement>) => (
                        <svg
                            {...props}
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            width="24"
                            height="24"
                            style={{
                                ...((props as { style?: CSSProperties }).style),
                                fill: "currentColor",
                                marginRight: 6,
                                flexShrink: 0,
                                pointerEvents: "none",
                            }}
                        >
                            <path d="M7 10l5 5 5-5z" />
                        </svg>
                    ),
                },
                styleOverrides: {
                    select: { padding: "6px 10px", paddingRight: "36px !important" },
                    icon: {
                        color: t.accent,
                        fontSize: "1.3rem",
                        right: 6,
                        transition: "transform 0.2s ease",
                    },
                    iconOpen: { transform: "rotate(180deg)", color: t.accent },
                },
            },
            MuiCheckbox: { styleOverrides: { root: { padding: 4 } } },
            MuiRadio: { styleOverrides: { root: { padding: 4 } } },
            MuiAutocomplete: {
                styleOverrides: {
                    inputRoot: { padding: "2px 6px !important" },
                    option: {
                        borderRadius: 6,
                        margin: "1px 4px",
                        padding: "5px 10px",
                        fontSize: "0.8rem",
                        color: t.palette.text.primary,
                        "&:hover": { backgroundColor: `${hoverBg} !important` },
                        '&[aria-selected="true"]': {
                            backgroundColor: `${selectedBg} !important`,
                            "&.Mui-focused, &.Mui-focusVisible": {
                                backgroundColor: `${selectedHoverBg} !important`,
                            },
                        },
                        "&.Mui-focused": { backgroundColor: `${hoverBg} !important` },
                    },
                    paper: {
                        borderRadius: 10,
                        boxShadow: t.menuShadow,
                        border: `1px solid ${t.menuBorder}`,
                        marginTop: 4,
                        backgroundColor: t.menuBg,
                    },
                },
            },

            /* ── Chips (status pills) ── */
            MuiChip: {
                styleOverrides: {
                    root: { borderRadius: 6, fontWeight: 600, fontSize: "0.72rem", height: 24 },
                    sizeSmall: { height: 20, fontSize: "0.66rem" },
                    label: { padding: "0 8px" },
                    colorError: {
                        backgroundColor: alpha(t.palette.error.main, mode === "light" ? 0.12 : 0.22),
                        color: t.palette.error.main,
                    },
                    colorSuccess: {
                        backgroundColor: alpha(t.palette.success.main, mode === "light" ? 0.12 : 0.22),
                        color: mode === "light" ? "#1E7F55" : t.palette.success.main,
                    },
                    colorWarning: {
                        backgroundColor: alpha(t.palette.warning.main, mode === "light" ? 0.14 : 0.24),
                        color: mode === "light" ? "#9A640B" : t.palette.warning.main,
                    },
                    colorInfo: {
                        backgroundColor: alpha(t.palette.info.main, mode === "light" ? 0.12 : 0.22),
                        color: mode === "light" ? "#1F5F8F" : t.palette.info.main,
                    },
                    colorDefault: {
                        backgroundColor: alpha(t.palette.text.secondary, mode === "light" ? 0.10 : 0.18),
                        color: t.palette.text.secondary,
                    },
                },
            },

            /* ── Tooltips ── */
            MuiTooltip: {
                styleOverrides: {
                    tooltip: {
                        backgroundColor: t.tooltipBg,
                        color: "#FFFFFF",
                        fontSize: "0.72rem",
                        borderRadius: 6,
                        padding: "5px 10px",
                    },
                    arrow: { color: t.tooltipBg },
                },
            },

            /* ── Menus ── */
            MuiMenu: {
                styleOverrides: {
                    paper: {
                        borderRadius: 10,
                        boxShadow: t.menuShadow,
                        border: `1px solid ${t.menuBorder}`,
                        marginTop: 4,
                        backgroundColor: t.menuBg,
                    },
                },
            },
            MuiMenuItem: {
                styleOverrides: {
                    root: {
                        borderRadius: 6,
                        margin: "1px 4px",
                        padding: "5px 10px",
                        fontSize: "0.8rem",
                        minHeight: 30,
                        color: t.palette.text.primary,
                        "&:hover": { backgroundColor: hoverBg },
                        "&.Mui-selected": {
                            backgroundColor: selectedBg,
                            "&:hover": { backgroundColor: selectedHoverBg },
                        },
                    },
                },
            },

            /* Sidebar nav items: rounded pill, white when selected, translucent white on hover */
            MuiListItemButton: {
                styleOverrides: {
                    root: {
                        borderRadius: 10,
                        padding: "9px 14px",
                        minHeight: 42,
                        marginBottom: 4,
                        color: t.sidebarTextMuted,
                        "&:hover": { backgroundColor: t.sidebarHoverBg, color: t.sidebarText },
                        "&.Mui-selected": {
                            backgroundColor: t.sidebarActiveBg,
                            color: t.sidebarActiveText,
                            boxShadow: mode === "light" ? "0 4px 12px rgba(10,30,25,0.22)" : "none",
                            "& .MuiListItemIcon-root": { color: t.sidebarActiveText },
                            "&:hover": { backgroundColor: t.sidebarActiveBg },
                        },
                    },
                },
            },
            MuiListItemText: {
                styleOverrides: {
                    primary: { fontSize: "0.85rem", fontWeight: 600 },
                    secondary: { fontSize: "0.72rem" },
                },
            },

            /* ── IconButton ── */
            MuiIconButton: {
                styleOverrides: {
                    root: { borderRadius: 8, padding: 6, transition: "all 0.2s ease" },
                    sizeSmall: { padding: 4 },
                },
            },

            /* ── Dialogs ── */
            MuiDialog: {
                styleOverrides: {
                    paper: {
                        borderRadius: 14,
                        backgroundColor: t.palette.background.paper,
                        backgroundImage: "none",
                    },
                },
            },
            MuiDialogTitle: {
                styleOverrides: { root: { fontSize: "1.05rem", fontWeight: 700, padding: "16px 20px 10px" } },
            },
            MuiDialogContent: { styleOverrides: { root: { padding: "6px 20px" } } },
            MuiDialogActions: { styleOverrides: { root: { padding: "10px 20px 16px" } } },

            /* ── Tabs ── */
            MuiTabs: {
                styleOverrides: {
                    root: { minHeight: 38 },
                    indicator: {
                        height: 3,
                        borderRadius: "3px 3px 0 0",
                        backgroundColor: t.palette.primary.main,
                    },
                },
            },
            MuiTab: {
                styleOverrides: {
                    root: {
                        textTransform: "none" as const,
                        fontWeight: 600,
                        fontSize: "0.8rem",
                        minHeight: 38,
                        padding: "8px 14px",
                        color: t.palette.text.secondary,
                        "&.Mui-selected": { color: t.palette.primary.main },
                    },
                },
            },

            MuiAvatar: { styleOverrides: { root: { width: 32, height: 32, fontSize: "0.85rem" } } },
            MuiAlert: { styleOverrides: { root: { borderRadius: 10, padding: "6px 14px", fontSize: "0.8rem" } } },
            MuiBadge: { styleOverrides: { badge: { fontSize: "0.62rem", height: 16, minWidth: 16, borderRadius: 8 } } },

            /* ── Switch ── */
            MuiSwitch: {
                styleOverrides: {
                    switchBase: { color: t.switchOff },
                    track: {
                        opacity: 0.4,
                        backgroundColor: t.switchOff,
                        ".Mui-checked.Mui-checked + &": { opacity: 0.6 },
                    },
                },
            },

            /* ── Global: scrollbars + autofill ── */
            MuiCssBaseline: {
                styleOverrides: {
                    html: { colorScheme: mode },
                    "*::-webkit-scrollbar": { width: 8, height: 8 },
                    "*::-webkit-scrollbar-track": { background: t.scrollTrack },
                    "*::-webkit-scrollbar-thumb": { background: t.scrollThumb, borderRadius: 4 },
                    "*::-webkit-scrollbar-thumb:hover": { background: t.scrollThumbHover },

                    "input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus, input:-webkit-autofill:active, textarea:-webkit-autofill, textarea:-webkit-autofill:hover, textarea:-webkit-autofill:focus, textarea:-webkit-autofill:active":
                    {
                        WebkitBoxShadow: `0 0 0 1000px ${t.inputBg} inset !important`,
                        boxShadow: `0 0 0 1000px ${t.inputBg} inset !important`,
                        WebkitTextFillColor: `${t.palette.text.primary} !important`,
                        caretColor: `${t.palette.text.primary} !important`,
                        borderRadius: "8px",
                        transition: "background-color 5000s ease-in-out 0s",
                    },
                },
            },
        },
    });
};

/** Alias so older imports of `getTheme` keep working */
export const getTheme = getTtsTheme;

/** Default export (light) so a legacy `import ttsTheme from "./ttsTheme"` still compiles */
export default getTtsTheme("light");
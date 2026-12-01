import {
  Badge,
  Button,
  Card,
  createTheme,
  Drawer,
  Modal,
  NumberInput,
  Paper,
  PasswordInput,
  SegmentedControl,
  Select,
  Textarea,
  TextInput,
  type CSSVariablesResolver,
  type MantineColorsTuple,
} from "@mantine/core";

/** Màu trà sữa — `brand` là màu nhấn của cả app (cam cháy #b0561b) */
const brand: MantineColorsTuple = [
  "#fdf3ec",
  "#f8e2d3",
  "#efc3a6",
  "#e6a275",
  "#de864c",
  "#d97432",
  "#c96524",
  "#b0561b",
  "#964815",
  "#7b3a0f",
];

/**
 * Giao diện mới (01/12/2026): nền kem, chữ nâu espresso, một kiểu thẻ cho cả app (nền trắng, viền mảnh, bo 20px),
 * nút bo tròn, nhãn chữ thường. Màu chữ phụ nâu nhạt thay xám.
 */
export const theme = createTheme({
  primaryColor: "brand",
  primaryShade: 7,
  colors: { brand },
  black: "#2b1d14",
  fontFamily: "var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  headings: { fontFamily: "var(--font-sans), -apple-system, sans-serif", fontWeight: "800" },
  radius: { xs: "0.25rem", sm: "0.5rem", md: "0.75rem", lg: "1.25rem", xl: "2rem" },
  defaultRadius: "md",
  cursorType: "pointer",
  components: {
    Button: Button.extend({ defaultProps: { radius: "xl" }, styles: { root: { fontWeight: 700 } } }),
    Badge: Badge.extend({
      defaultProps: { radius: "xl", variant: "light" },
      styles: { root: { textTransform: "none", fontWeight: 700, letterSpacing: 0 } },
    }),
    Card: Card.extend({
      defaultProps: { radius: "lg", padding: "md", withBorder: true },
      styles: { root: { borderColor: "var(--app-border)", background: "var(--app-surface)" } },
    }),
    Paper: Paper.extend({ defaultProps: { radius: "lg" } }),
    // Ô nhập cỡ chữ 16px để iPhone không tự phóng to khi bấm vào
    TextInput: TextInput.extend({ defaultProps: { size: "md" } }),
    PasswordInput: PasswordInput.extend({ defaultProps: { size: "md" } }),
    NumberInput: NumberInput.extend({ defaultProps: { size: "md" } }),
    Select: Select.extend({ defaultProps: { size: "md", checkIconPosition: "right" } }),
    Textarea: Textarea.extend({ defaultProps: { size: "md" } }),
    SegmentedControl: SegmentedControl.extend({
      defaultProps: { radius: "md", size: "md" },
      styles: { root: { background: "#f1e8df", padding: 4 } },
    }),
    Modal: Modal.extend({ defaultProps: { radius: "lg", centered: true } }),
    Drawer: Drawer.extend({ defaultProps: { radius: "lg" } }),
  },
});

/** Chữ phụ (c="dimmed") nâu nhạt cho hợp nền kem, nền trang kem */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
  variables: {},
  light: {
    "--mantine-color-dimmed": "#8a7565",
    "--mantine-color-body": "#faf6f1",
    "--mantine-color-default-border": "#e6d6c8",
  },
  dark: {},
});

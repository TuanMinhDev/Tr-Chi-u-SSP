import {
  Badge,
  Button,
  Card,
  createTheme,
  Drawer,
  Modal,
  NumberInput,
  PasswordInput,
  SegmentedControl,
  Select,
  Textarea,
  TextInput,
  type MantineColorsTuple,
} from "@mantine/core";

/** Màu trà sữa — `brand` là màu nhấn của cả app */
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

export const theme = createTheme({
  primaryColor: "brand",
  primaryShade: 7,
  colors: { brand },
  fontFamily: "var(--font-sans), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
  headings: { fontFamily: "var(--font-sans), -apple-system, sans-serif", fontWeight: "700" },
  defaultRadius: "md",
  cursorType: "pointer",
  components: {
    Button: Button.extend({ defaultProps: { radius: "xl" } }),
    Badge: Badge.extend({ defaultProps: { radius: "sm", variant: "light" } }),
    Card: Card.extend({
      defaultProps: { radius: "lg", padding: "md", withBorder: true },
      styles: { root: { borderColor: "var(--app-border)" } },
    }),
    // Ô nhập cỡ chữ 16px để iPhone không tự phóng to khi bấm vào
    TextInput: TextInput.extend({ defaultProps: { size: "md" } }),
    PasswordInput: PasswordInput.extend({ defaultProps: { size: "md" } }),
    NumberInput: NumberInput.extend({ defaultProps: { size: "md" } }),
    Select: Select.extend({ defaultProps: { size: "md", checkIconPosition: "right" } }),
    Textarea: Textarea.extend({ defaultProps: { size: "md" } }),
    SegmentedControl: SegmentedControl.extend({ defaultProps: { radius: "xl", size: "md" } }),
    Modal: Modal.extend({ defaultProps: { radius: "lg", centered: true } }),
    Drawer: Drawer.extend({ defaultProps: { radius: "lg" } }),
  },
});

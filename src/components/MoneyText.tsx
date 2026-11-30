import { Text, type TextProps } from "@mantine/core";
import { formatVnd } from "@/lib/money";

/** Số tiền "45.000đ", chữ số thẳng cột */
export function MoneyText({ value, ...props }: TextProps & { value: number }) {
  return (
    <Text component="span" className="tabular-nums" {...props}>
      {formatVnd(value)}
    </Text>
  );
}

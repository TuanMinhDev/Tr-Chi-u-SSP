import { Group, Stack, Text } from "@mantine/core";
import { formatVnd } from "@/lib/money";

interface Props {
  /** Giá gạch trên đơn (0 = không có) */
  listPrice: number;
  /** Giá món thực — giá nhỏ (0 = không rõ) */
  salePrice: number;
  /** Tiền dùng để chia */
  amount: number;
}

/** Có gì để hiện không: có giá gạch, hoặc tiền chia khác giá món (đã tính ship / ưu đãi) */
export function hasItemPrices({ listPrice, salePrice, amount }: Props): boolean {
  return salePrice > 0 && (listPrice > salePrice || salePrice !== amount);
}

/**
 * Giá trên đơn Grab: giá nhỏ (đậm) + giá gạch ngang + % giảm, vd "37.900đ 54.000đ −30%".
 * Tiền chia khác giá món (đơn nhóm Grab đã chia ship + ưu đãi cho từng người) thì ghi chú thêm.
 */
export function ItemPrices(props: Props) {
  const { listPrice, salePrice, amount } = props;
  if (!hasItemPrices(props)) return null;
  const struck = listPrice > salePrice;
  return (
    <Stack gap={0}>
      <Group gap={6} wrap="wrap" className="tabular-nums" style={{ rowGap: 0 }}>
        {!struck && (
          <Text span size="xs" c="dimmed">
            Giá món
          </Text>
        )}
        <Text span size="xs" fw={600}>
          {formatVnd(salePrice)}
        </Text>
        {struck && (
          <>
            <Text span size="xs" c="dimmed" td="line-through">
              {formatVnd(listPrice)}
            </Text>
            <Text span size="xs" fw={600} c="red.7">
              −{Math.round((1 - salePrice / listPrice) * 100)}%
            </Text>
          </>
        )}
      </Group>
      {salePrice !== amount && (
        <Text size="xs" c="dimmed">
          Tiền chia đã gồm ship & ưu đãi
        </Text>
      )}
    </Stack>
  );
}

import { Group, Paper, SimpleGrid, Text } from "@mantine/core";
import { IconArrowDownLeft, IconArrowUpRight, IconCup } from "@tabler/icons-react";
import type { IPaymentSummary } from "@/client/payments/payments.type";
import { AnimatedMoney } from "../AnimatedMoney";
import classes from "./BalanceHero.module.css";

/** Thẻ màu trà: tổng tôi cần trả và tổng người khác cần trả tôi */
export function BalanceHero({ summary }: { summary: IPaymentSummary }) {
  return (
    <Paper radius="xl" p="lg" className={classes.hero}>
      <IconCup className={classes.decor} stroke={1.3} aria-hidden />
      <SimpleGrid cols={2} spacing="md" className={classes.content}>
        <Stat
          icon={<IconArrowUpRight size={16} />}
          label="Bạn cần trả"
          value={summary.totalToPay}
          hint={`${summary.toPay.length} khoản`}
        />
        <Stat
          icon={<IconArrowDownLeft size={16} />}
          label="Bạn sẽ nhận"
          value={summary.totalToReceive}
          hint={`${summary.toReceive.length} khoản`}
        />
      </SimpleGrid>
    </Paper>
  );
}

function Stat({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: number; hint: string }) {
  return (
    <div>
      <Group gap={6} className={classes.label}>
        {icon}
        <Text size="sm" fw={500} c="inherit">
          {label}
        </Text>
      </Group>
      <AnimatedMoney value={value} className={classes.value} />
      <Text size="xs" className={classes.label}>
        {hint}
      </Text>
    </div>
  );
}

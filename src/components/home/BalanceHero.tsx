import { IconChevronRight } from "@tabler/icons-react";
import Link from "next/link";
import type { IPaymentSummary } from "@/client/payments/payments.type";
import { AnimatedMoney } from "../AnimatedMoney";
import classes from "./Home.module.css";

/** Thẻ nâu: tổng tôi cần trả, tổng người khác cần trả tôi + lối vào Hoá đơn & thống kê */
export function BalanceHero({ summary, billsLink }: { summary: IPaymentSummary; billsLink: boolean }) {
  return (
    <section className={classes.bal} aria-label="Số dư">
      <Stat label="Bạn cần trả" value={summary.totalToPay} hint={`${summary.toPay.length} khoản`} />
      <Stat label="Bạn sẽ nhận" value={summary.totalToReceive} hint={`${summary.toReceive.length} khoản`} />
      {billsLink && (
        <Link href="/bills" className={classes.balLink}>
          Hoá đơn & thống kê <IconChevronRight size={15} />
        </Link>
      )}
    </section>
  );
}

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return (
    <div>
      <span className={classes.balLabel}>{label}</span>
      <AnimatedMoney value={value} className={classes.balValue} />
      <span className={classes.balHint}>{hint}</span>
    </div>
  );
}

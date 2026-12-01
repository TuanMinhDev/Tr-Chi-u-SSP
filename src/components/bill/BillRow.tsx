import { Image } from "@mantine/core";
import Link from "next/link";
import type { IBillSummary } from "@/client/bills/bills.type";
import { formatDate } from "@/lib/date";
import { formatVnd } from "@/lib/money";
import { BillStatusBadge, ShareStatusBadge } from "./StatusBadge";
import classes from "./Bills.module.css";

interface Props {
  bill: IBillSummary;
  showRoom?: boolean;
  /** Link khi bấm (mặc định trang hoá đơn; máy tính chia cột thì mở ở cột bên phải) */
  href?: string;
  selected?: boolean;
}

/**
 * Một dòng hoá đơn như tờ biên lai (đặt trong thẻ `tc-list`): ảnh đơn thu nhỏ hoặc chữ cái đầu, tên quán,
 * ngày · ai trả · mấy người, bên phải số tiền (phần của tôi nếu tôi nợ) + trạng thái.
 */
export function BillRow({ bill, showRoom = false, href, selected = false }: Props) {
  const link = href ?? (bill.status === "DRAFT" ? `/bills/${bill.id}/edit` : `/bills/${bill.id}`);
  const mine = bill.myShare && !bill.isPayer && bill.status !== "DRAFT" ? bill.myShare : null;
  const amount = mine ? (mine.outstanding > 0 ? mine.outstanding : mine.amount) : bill.total;

  return (
    <Link href={link} scroll={!href} className={`tc-row ${classes.row}`} data-selected={selected || undefined} aria-current={selected ? "true" : undefined}>
      {bill.hasImage ? (
        <Image src={`/api/bills/${bill.id}/images/0`} alt="" w={40} h={40} radius={12} fit="cover" loading="lazy" className={classes.thumb} />
      ) : (
        <span className={classes.letter} aria-hidden>
          {bill.title.trim().charAt(0).toUpperCase() || "?"}
        </span>
      )}
      <div className="tc-row-text">
        <b>{bill.title}</b>
        <small>
          {formatDate(bill.billDate)}
          {showRoom && ` · ${bill.room.name}`} · {bill.isPayer ? "Bạn trả" : `${bill.payer.displayName} trả`} · {bill.participantCount} người
        </small>
      </div>
      <div className="tc-row-end">
        <span className="tc-money">{formatVnd(amount)}</span>
        {mine ? <ShareStatusBadge status={mine.status} size="sm" /> : <BillStatusBadge status={bill.status} size="sm" />}
      </div>
    </Link>
  );
}

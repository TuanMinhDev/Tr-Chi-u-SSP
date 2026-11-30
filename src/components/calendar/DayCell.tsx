"use client";

import { IconPlus } from "@tabler/icons-react";
import Link from "next/link";
import type { ICalendarDay } from "@/client/history/history.type";
import { DrinkArt } from "@/components/drink/DrinkArt";
import { DRINK_TILE } from "@/components/drink/DrinkIcon";
import { tileIcons } from "@/lib/calendar";
import { drinkKind } from "@/lib/drinkKind";
import { dayHeading } from "@/lib/history";
import classes from "./Calendar.module.css";

interface Props {
  day: string;
  today: string;
  /** Món hôm đó (undefined = không uống gì) */
  data?: ICalendarDay;
  /** Hôm nay chưa uống thì hiện ô "+" để chụp hoá đơn */
  canAdd: boolean;
  onOpen: (day: string) => void;
}

/** Hình món vẽ trong ô: `className` quyết định vị trí (giữa / góc trên trái / góc dưới phải) */
function Art({ name, className }: { name: string; className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={`${classes.icon} ${className}`} aria-hidden>
      <DrinkArt kind={drinkKind(name)} />
    </svg>
  );
}

/** "Thứ Hai 24/11: Trà đào, Trà sữa trân châu ×2" — đọc cho trình đọc màn hình và hiện khi rê chuột */
function describe(day: string, today: string, data: ICalendarDay): string {
  const { weekday, date } = dayHeading(day, today);
  const names = data.items.length > 0 ? data.items.map((i) => (i.portions > 1 ? `${i.name} ×${i.portions}` : i.name)) : data.titles;
  return `${weekday} ${date.slice(0, 5)}: ${names.join(", ")}`;
}

/** Một ô ngày trên lịch: chấm (không uống) · ô icon (1–2 món, hoặc 1 món + "+N") · ô "+" (hôm nay, chưa có gì) */
export function DayCell({ day, today, data, canAdd, onOpen }: Props) {
  if (day > today) return <div className={classes.cell} />;

  if (!data) {
    return (
      <div className={classes.cell}>
        {day === today && canAdd ? (
          <Link href="/bills/new" className={classes.add} aria-label="Hôm nay chưa có gì — chụp hoá đơn">
            <IconPlus size={18} stroke={2.4} />
          </Link>
        ) : (
          <span className={classes.dot} data-today={day === today || undefined} />
        )}
      </div>
    );
  }

  // Ngày có hoá đơn mà không ghi món (vd chỉ có tiền xe) → vẽ theo tên quán
  const names = data.items.length > 0 ? data.items.map((i) => i.name) : data.titles.slice(0, 1);
  const { shown, more } = tileIcons(names);
  const label = describe(day, today, data);

  return (
    <div className={classes.cell}>
      <button
        type="button"
        className={classes.tile}
        style={{ background: DRINK_TILE[drinkKind(names[0])] }}
        data-today={day === today || undefined}
        onClick={() => onOpen(day)}
        aria-label={label}
        title={label}
      >
        {shown.length === 1 && more === 0 && <Art name={shown[0]} className={classes.single} />}
        {shown.length === 2 && (
          <>
            <Art name={shown[0]} className={classes.first} />
            <Art name={shown[1]} className={classes.second} />
          </>
        )}
        {more > 0 && (
          <>
            <Art name={shown[0]} className={classes.first} />
            <span className={classes.more}>+{more}</span>
          </>
        )}
      </button>
    </div>
  );
}

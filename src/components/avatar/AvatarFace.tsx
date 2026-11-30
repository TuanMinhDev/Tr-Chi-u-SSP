import type { CSSProperties } from "react";
import type { AvatarLook } from "@/lib/avatar/look";
import { AvatarFigure } from "./AvatarFigure";

interface Props {
  look: AvatarLook;
  size?: number;
  /** Tên người — đọc cho trình đọc màn hình; bỏ trống nếu tên đã hiện ngay cạnh */
  label?: string;
  className?: string;
  style?: CSSProperties;
}

/** Avatar tròn: cắt phần mặt + vai của nhân vật, nền màu nhạt theo màu áo */
export function AvatarFace({ look, size = 40, label, className, style }: Props) {
  return (
    <svg
      viewBox="6 13 60 60"
      width={size}
      height={size}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{ borderRadius: "50%", background: `${look.shirt}38`, flex: "none", display: "block", ...style }}
    >
      <AvatarFigure look={look} />
    </svg>
  );
}

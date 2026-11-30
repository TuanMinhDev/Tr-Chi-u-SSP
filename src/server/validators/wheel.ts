import { z } from "zod";
import { cleanOpinion, WHEEL_TEXT_MAX } from "@/lib/wheel";

/** Thêm một ý kiến lên vòng quay */
export const wheelEntrySchema = z.object({
  text: z
    .string({ error: "Nhập ý kiến của bạn" })
    .transform(cleanOpinion)
    .pipe(z.string().min(1, "Nhập ý kiến của bạn").max(WHEEL_TEXT_MAX, `Ý kiến tối đa ${WHEEL_TEXT_MAX} ký tự`)),
});

export type WheelEntryInput = z.output<typeof wheelEntrySchema>;

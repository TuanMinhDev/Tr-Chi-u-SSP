import type { listNotifications } from "@/server/services/notifications";

export type INotificationList = Awaited<ReturnType<typeof listNotifications>>;
export type INotification = INotificationList["items"][number];

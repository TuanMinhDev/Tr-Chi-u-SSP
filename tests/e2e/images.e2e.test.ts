import { beforeAll, describe, expect, it } from "vitest";
import { IMAGE_KEEP_DAYS } from "@/lib/constants";
import { deleteExpiredImages } from "@/server/services/imageCleanup";
import {
  adminClient,
  billPayload,
  Client,
  cloudImages,
  createSentBill,
  db,
  form,
  item,
  mainRoom,
  OK_KEY,
  pngImage,
  registerUser,
  scan,
  setGemini,
  shareOf,
  useAiKeys,
  type NewUser,
} from "./support/client";
import { CLOUD_ON } from "./support/env";

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (n: number) => new Date(Date.now() - n * DAY);
const publicId = (stored: string) => stored.replace(/^cld:/, "");

describe.skipIf(!CLOUD_ON)(`UC34 Ảnh lưu Cloudinary, tự xoá sau ${IMAGE_KEEP_DAYS} ngày`, () => {
  let admin: Client;
  let room: Awaited<ReturnType<typeof mainRoom>>;
  let p: NewUser;
  let b: NewUser;
  beforeAll(async () => {
    admin = await adminClient();
    room = await mainRoom(admin);
    p = await registerUser("AnhP", { roomCode: room.joinCode });
    b = await registerUser("AnhB", { roomCode: room.joinCode });
    await useAiKeys(admin, [OK_KEY]);
    await setGemini();
  });

  /** Hoá đơn đã gửi có: ảnh hoá đơn + ảnh xe (chuyến xe 30.000đ cho B) + B báo chuyển khoản kèm ảnh */
  const fullBill = async () => {
    const id = (await scan(p.client, room.id, [await pngImage()])).done.billId as number;
    const ride = (await p.client.post(`/bills/${id}/rides`, form({}, { image: await pngImage("GrabCar") }))).data;
    const payload = billPayload(p.id, [p.id, b.id], [item("Trà", 40000)], {
      rides: [{ name: "GrabCar", amount: 30000, imageId: ride.imageId, riderIds: [b.id] }],
    });
    const bill = (await p.client.post(`/bills/${id}/send`, payload)).data;
    const shareId = shareOf(bill, b.id).id;
    await b.client.post(`/shares/${shareId}/claim`, form({ amount: 50000, method: "proof" }, { image: await pngImage("CK") }));
    const event = await db.shareEvent.findFirstOrThrow({ where: { shareId, type: "CLAIM" } });
    const images = await db.billImage.findMany({ where: { billId: id }, orderBy: { id: "asc" } });
    return { id, rideImageId: ride.imageId as number, event, images };
  };

  it("TC34.1 ảnh hoá đơn, ảnh xe, ảnh bill chuyển khoản đều lên Cloudinary (chế độ riêng tư), app vẫn mở xem được", async () => {
    const { id, rideImageId, event, images } = await fullBill();
    expect(images.map((i) => i.path)).toEqual([expect.stringMatching(/^cld:tcssp\/bills\//), expect.stringMatching(/^cld:tcssp\/bills\//)]);
    expect(event.imagePath).toMatch(/^cld:tcssp\/proofs\//);
    const cloud = await cloudImages();
    for (const stored of [...images.map((i) => i.path), event.imagePath!]) expect(cloud[publicId(stored)]).toBe("authenticated");
    expect(await p.client.fetchRaw(`/bills/${id}/images/0`)).toEqual({ status: 200, type: "image/jpeg" });
    expect(await p.client.fetchRaw(`/bills/${id}/rides/${rideImageId}`)).toEqual({ status: 200, type: "image/jpeg" });
    expect(await p.client.fetchRaw(`/share-events/${event.id}/image`)).toEqual({ status: 200, type: "image/jpeg" });
    // Không có trong storage/ trên máy
    expect(images.every((i) => i.path.startsWith("cld:"))).toBe(true);
  });

  it(`TC34.2 quá ${IMAGE_KEEP_DAYS} ngày → xoá ảnh trên Cloudinary; hoá đơn, chuyến xe, tiền vẫn giữ; ảnh chưa đủ hạn không bị đụng`, async () => {
    const old = await fullBill();
    const fresh = await fullBill();
    await db.billImage.updateMany({ where: { billId: old.id }, data: { createdAt: daysAgo(IMAGE_KEEP_DAYS + 1) } });
    await db.shareEvent.update({ where: { id: old.event.id }, data: { createdAt: daysAgo(IMAGE_KEEP_DAYS + 1) } });
    await db.billImage.updateMany({ where: { billId: fresh.id }, data: { createdAt: daysAgo(IMAGE_KEEP_DAYS - 1) } });

    expect(await deleteExpiredImages()).toBeGreaterThanOrEqual(3);

    const cloud = await cloudImages();
    for (const stored of [...old.images.map((i) => i.path), old.event.imagePath!]) expect(cloud[publicId(stored)]).toBeUndefined();
    for (const stored of fresh.images.map((i) => i.path)) expect(cloud[publicId(stored)]).toBe("authenticated");

    const bill = (await p.client.get(`/bills/${old.id}`)).data;
    expect(bill).toMatchObject({ imageCount: 0, expiredImageCount: 1, total: 70000 });
    expect(bill.rides).toEqual([expect.objectContaining({ amount: 30000, imageId: old.rideImageId })]);
    expect(shareOf(bill, b.id).amount).toBe(50000);
    expect(shareOf(bill, b.id).events.find((e: { id: number }) => e.id === old.event.id).hasImage).toBe(false);
    expect((await p.client.fetchRaw(`/bills/${old.id}/images/0`)).status).toBe(404);
    expect((await p.client.fetchRaw(`/bills/${old.id}/rides/${old.rideImageId}`)).status).toBe(404);
    expect((await p.client.fetchRaw(`/share-events/${old.event.id}/image`)).status).toBe(404);
    expect((await p.client.fetchRaw(`/bills/${fresh.id}/images/0`)).status).toBe(200);
    // Chạy lại: không còn gì để xoá ở hoá đơn cũ
    expect((await db.billImage.findMany({ where: { billId: old.id, deletedAt: null } })).length).toBe(0);
  });

  it("TC34.3 xoá hoá đơn nháp → ảnh trên Cloudinary bị xoá theo", async () => {
    const id = (await scan(p.client, room.id, [await pngImage()])).done.billId as number;
    const stored = (await db.billImage.findFirstOrThrow({ where: { billId: id } })).path;
    expect((await cloudImages())[publicId(stored)]).toBe("authenticated");
    expect((await p.client.del(`/bills/${id}`)).status).toBe(200);
    expect((await cloudImages())[publicId(stored)]).toBeUndefined();
  });
});

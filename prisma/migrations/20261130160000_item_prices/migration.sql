-- Giá gạch (giá gốc) + giá nhỏ (giá món thực) của từng món trên đơn Grab — chỉ để hiện, tiền chia vẫn là "amount"
ALTER TABLE "BillItem" ADD COLUMN "listPrice" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "salePrice" INTEGER NOT NULL DEFAULT 0;

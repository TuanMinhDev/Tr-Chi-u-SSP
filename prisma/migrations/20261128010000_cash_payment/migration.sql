-- Thanh toán tiền mặt: người nợ báo trả tiền mặt / người trả quán ghi nhận đã nhận tiền mặt
ALTER TABLE `ShareEvent` MODIFY `type` ENUM('CLAIM', 'CLAIM_NO_PROOF', 'CLAIM_CASH', 'CONFIRM', 'RECEIVE_CASH', 'AUTO_CONFIRM', 'REJECT', 'REFUND_SENT', 'ADMIN_RESOLVE', 'BILL_REVISED') NOT NULL;

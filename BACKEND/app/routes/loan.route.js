const express = require("express");
const router = express.Router();
const loanController = require("../controllers/loan.controller");
const auth = require("../middlewares/auth.middleware");
const authorize = require("../middlewares/authorize.middleware");

// Tạo phiếu mượn
router.post("/", auth, loanController.borrow);

// Trả sách / Duyệt trả (Nhân viên và Admin đều được phép)
router.patch("/:id/return", auth, authorize("admin", "staff"), loanController.returnBook);

// Chỉ Admin được xác nhận mất sách và giữ toàn bộ tiền cọc
router.patch("/:id/lost", auth, authorize("admin"), loanController.markLost);

// Xem tất cả danh sách mượn/trả để quản lý
router.get("/", auth, authorize("admin", "staff"), loanController.listAll);

// Thống kê các lượt mượn đã được duyệt theo tuần
router.get("/statistics/weekly", auth, authorize("admin", "staff"), loanController.getWeeklyStatistics);

// Lấy lịch sử mượn của đọc giả
router.get("/user/:userId", auth, loanController.getHistoryByUserId);

// Duyệt đơn / Cập nhật trạng thái phiếu mượn (Nhân viên và Admin)
router.put("/:id", auth, authorize("admin", "staff"), loanController.update); 

// Admin/staff can manage loans; readers can cancel their own pending request.
router.delete("/:id", auth, loanController.delete);

module.exports = router;
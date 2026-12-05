// app/routes/reader.route.js
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/reader.controller");
const auth = require("../middlewares/auth.middleware");
const authorize = require("../middlewares/authorize.middleware");

router.get("/test", (req, res) => res.json({ ok: true, route: "readers" }));

// 1.Cả Admin và Nhân viên (Staff) đều được xem danh sách và chi tiết đọc giả để tra cứu khi mượn/trả sách
router.get("/", auth, authorize("admin", "staff"), ctrl.findAll);
router.get("/:id", auth, authorize("admin", "staff"), ctrl.findOne);

// 2.TUYỆT ĐỐI CHỈ ADMIN: Thêm, Sửa, Xóa tài khoản người dùng / đọc giả
router.post("/", auth, authorize("admin","staff"), ctrl.create);
router.put("/:id", auth, authorize("admin"), ctrl.update);
router.patch("/:id", auth, authorize("admin"), ctrl.update);
router.patch("/:id/penalties/reduce", auth, authorize("admin"), ctrl.reducePenalty);
router.delete("/:id", auth, authorize("admin"), ctrl.remove);

module.exports = router;
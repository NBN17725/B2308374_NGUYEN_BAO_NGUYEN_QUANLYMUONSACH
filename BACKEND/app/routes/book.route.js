// app/routes/book.route.js
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/book.controller");
const auth = require("../middlewares/auth.middleware");
const authorize = require("../middlewares/authorize.middleware");

router.get("/test", (req, res) => res.json({ ok: true, route: "books" }));

router.get("/", ctrl.findAll);
router.get("/:id", ctrl.findOne);
router.post("/", auth, authorize("admin", "staff"), ctrl.create);
router.put("/:id", auth, authorize("admin"), ctrl.update);
router.patch("/:id", auth, authorize("admin"), ctrl.update);
router.delete("/:id", auth, authorize("admin"), ctrl.remove);

router.route("/:id/reviews")
  .get(ctrl.findReviews)
  .post(auth, ctrl.addReview);

module.exports = router;
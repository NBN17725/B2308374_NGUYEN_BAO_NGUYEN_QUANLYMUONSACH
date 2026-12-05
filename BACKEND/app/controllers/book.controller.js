// app/controllers/book.controller.js
const ApiError = require("../api-error");
const { getClient, getDb } = require("../../utils/mongodb.util");
const BookService = require("../services/book.service");
const { toApiDocument, toStorageDocument } = require("../utils/mongo-field-map");

exports.create = async (req, res, next) => {
  try {
    // Kiểm tra tên sách bắt buộc (hỗ trợ cả TENSACH hoặc tensach)
    const bookName = req.body?.TENSACH || req.body?.tensach || req.body?.title || req.body?.name;
    if (!bookName) {
      return next(new ApiError(400, "Tên sách (TENSACH) là bắt buộc"));
    }
    await getClient();
    const service = new BookService(getDb());
    const data = await service.create(req.body);
    res.status(201).json(data);
  } catch (e) {
    if (e?.code === 11000) return next(new ApiError(409, "Mã sách đã tồn tại"));
    next(new ApiError(500, e.message || "Không tạo được sách"));
  }
};

exports.findAll = async (req, res, next) => {
  try {
    await getClient();

    const service = new BookService(getDb());
    const { tensach, TENSACH, _id, masach } = req.query;

    const filter = {};

    const searchName = tensach || TENSACH;
    if (searchName) {
      filter.TENSACH = { $regex: searchName, $options: "i" };
    }

    const searchId = _id || masach;
    if (searchId) {
      filter._id = searchId;
    }

    const books = await service.find(filter);

    res.json(books);

  } catch (error) {
    console.error("LỖI FIND ALL BOOKS:", error);
    next(new ApiError(500, error.message || "Không lấy được danh sách sách"));
  }
};

exports.findOne = async (req, res, next) => {
  try {
    await getClient();
    const service = new BookService(getDb());
    const item = await service.findById(req.params.id);
    if (!item) return next(new ApiError(404, "Không tìm thấy sách"));
    res.json(item);
  } catch {
    next(new ApiError(400, "Mã sách không hợp lệ"));
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = req.params.id; // Nhận mã string trực tiếp như "S0001"
    await getClient();
    const service = new BookService(getDb());
    const updated = await service.update(id, req.body);
    if (!updated) {
      return next(new ApiError(404, "Không tìm thấy sách"));
    }
    res.json(updated);
  } catch (e) {
    next(new ApiError(400, e.message || "Cập nhật sách thất bại"));
  }
};

exports.remove = async (req, res, next) => {
  try {
    await getClient();
    const service = new BookService(getDb());
    const r = await service.delete(req.params.id);
    if (!r.deletedCount) return next(new ApiError(404, "Không tìm thấy sách"));
    res.json({ deleted: true });
  } catch {
    next(new ApiError(400, "Xóa sách thất bại"));
  }
};

exports.findReviews = async (req, res, next) => {
  try {
    const bookId = String(req.params.id);
    await getClient();
    const db = getDb();
    const book = await db.collection("books").findOne({ _id: bookId });
    if (!book) return next(new ApiError(404, "Không tìm thấy sách"));

    const reviews = await db.collection("reviews")
      .find({ MaSach: bookId })
      .sort({ NgayTao: -1 })
      .toArray();
    const apiReviews = reviews.map((review) => toApiDocument("reviews", review));
    const totalScore = apiReviews.reduce((sum, review) => sum + Number(review.rating), 0);
    const averageRating = reviews.length
      ? Number((totalScore / reviews.length).toFixed(1))
      : Number(book.DiemDanhGia ?? 5);

    res.json({
      reviews: apiReviews.map((review) => ({
        _id: review._id,
        userName: review.userName || "Đọc giả",
        rating: Number(review.rating),
        content: review.comment || "",
        createdAt: review.createdAt,
      })),
      totalReviews: reviews.length,
      averageRating,
    });
  } catch (error) {
    next(new ApiError(500, error.message || "Không thể tải đánh giá"));
  }
};

// Thêm đánh giá cho sách
exports.addReview = async (req, res, next) => {
  try {
    const bookId = String(req.params.id);
    const rating = Number(req.body?.rating);
    const comment = String(req.body?.comment || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return next(new ApiError(400, "Điểm đánh giá phải là số nguyên từ 1 đến 5"));
    }

    await getClient();
    const db = getDb();
    const book = await db.collection("books").findOne({ _id: bookId });
    if (!book) return next(new ApiError(404, "Không tìm thấy sách"));

    const reader = await db.collection("readers").findOne(
      { _id: String(req.user.sub) },
      { projection: { HoLot: 1, Ten: 1 } }
    );
    const userName = [reader?.HoLot, reader?.Ten].filter(Boolean).join(" ")
      || req.user.email
      || "Đọc giả";

    const reviewDoc = toStorageDocument("reviews", {
      bookId: bookId,
      readerId: String(req.user.sub),
      userName,
      rating,
      comment,
      createdAt: new Date()
    });
    await db.collection("reviews").insertOne(reviewDoc);

    const allReviews = await db.collection("reviews").find({ MaSach: bookId }).toArray();
    const totalScore = allReviews.reduce((sum, item) => sum + Number(item.DiemDanhGia), 0);
    const avgRating = Number((totalScore / allReviews.length).toFixed(1));

    await db.collection("books").updateOne(
      { _id: bookId },
      { $set: { DiemDanhGia: avgRating, SoLuotDanhGia: allReviews.length } }
    );

    return res.json({
      message: "Đánh giá thành công!",
      newRating: avgRating,
      totalReviews: allReviews.length
    });
  } catch (error) {
    return next(new ApiError(500, error.message || "Không thể gửi đánh giá"));
  }
};
// app/controllers/reader.controller.js
const ApiError = require("../api-error");
const { getClient, getDb } = require("../../utils/mongodb.util");
const ReaderService = require("../services/reader.service");

exports.create = async (req, res, next) => {
  try {
    const fullName = String(req.body?.fullName || "").trim();
    const hasLegacyName = req.body?.HoLot !== undefined && req.body?.Ten;
    if (!fullName && !hasLegacyName) {
      return next(new ApiError(400, "Họ tên đọc giả là bắt buộc"));
    }
    await getClient();
    const service = new ReaderService(getDb());
    const data = await service.create(req.body);
    res.status(201).json(data);
  } catch (e) {
    if (e?.code === 11000) return next(new ApiError(409, "Dữ liệu bị trùng lặp"));
    next(new ApiError(500, e.message || "Không tạo được đọc giả"));
  }
};

exports.findAll = async (req, res, next) => {
  try {
    await getClient();
    const service = new ReaderService(getDb());

    const { name, code, phone, phai } = req.query;
    const filter = {};
    
    // Điều chỉnh filter theo tên cột trong CSDL (MaDocGia / DienThoai / Phai / Ten)
    if (code)  filter._id = code;          // code chính là _id (MaDocGia)
    if (phone) filter.DienThoai = phone;
    if (phai !== undefined) filter.Phai = phai;
    if (name)  filter.Ten = { $regex: name, $options: "i" }; // Tìm kiếm theo tên

    const items = await service.find(filter);
    res.json(items);
  } catch {
    next(new ApiError(500, "Không lấy được danh sách đọc giả"));
  }
};

exports.findOne = async (req, res, next) => {
  try {
    // Vì _id là chuỗi (VD: DG000101) nên không dùng ObjectId.isValid nữa
    if (!req.params.id) return next(new ApiError(400, "ID không hợp lệ"));
    await getClient();
    const service = new ReaderService(getDb());
    const item = await service.findById(req.params.id);
    if (!item) return next(new ApiError(404, "Không tìm thấy đọc giả"));
    res.json(item);
  } catch {
    next(new ApiError(500, "Không lấy được đọc giả"));
  }
};

exports.update = async (req, res, next) => {
  try {
    if (!req.params.id) return next(new ApiError(400, "ID không hợp lệ"));
    await getClient();
    const service = new ReaderService(getDb());
    const updated = await service.update(req.params.id, req.body);
    if (!updated) return next(new ApiError(404, "Không tìm thấy đọc giả"));
    res.json(updated);
  } catch (e) {
    next(new ApiError(400, e.message || "Cập nhật đọc giả thất bại"));
  }
};

exports.reducePenalty = async (req, res, next) => {
  try {
    if (!req.params.id) return next(new ApiError(400, "ID không hợp lệ"));
    await getClient();
    const service = new ReaderService(getDb());
    const updated = await service.reducePenalty(req.params.id, req.user.sub);
    if (!updated) return next(new ApiError(404, "Không tìm thấy đọc giả"));
    res.json(updated);
  } catch (e) {
    next(new ApiError(e.statusCode || 500, e.message || "Giảm phiếu phạt thất bại"));
  }
};

exports.remove = async (req, res, next) => {
  try {
    if (!req.params.id) return next(new ApiError(400, "ID không hợp lệ"));
    await getClient();
    const service = new ReaderService(getDb());
    const r = await service.delete(req.params.id);
    if (!r.deletedCount) return next(new ApiError(404, "Không tìm thấy đọc giả"));
    res.json({ deleted: true });
  } catch {
    next(new ApiError(400, "Xóa đọc giả thất bại"));
  }
};
// app/controllers/auth.controller.js
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const ApiError = require("../api-error");
const { getClient, getDb } = require("../../utils/mongodb.util");
const EmployeeService = require("../services/employee.service");
const ReaderService = require("../services/reader.service");
const {
  countPenaltyTickets,
  effectivePenaltyCount,
} = require("../utils/penalty.util");
const { toApiDocument } = require("../utils/mongo-field-map");
const JWT_SECRET = require("../utils/jwt-secret");

const JWT_EXPIRES = "7d";

// 1. Đăng ký đọc giả mới
exports.register = async (req, res, next) => {
  try {
    const HoLot = req.body.HoLot?.trim() || "";
    const Ten = req.body.Ten?.trim() || "";
    const email = req.body.email?.trim() || "";
    const DienThoai = req.body.DienThoai?.trim() || "";
    const DiaChi = String(req.body.DiaChi ?? req.body.address ?? "").trim();
    const Phai = String(req.body.Phai ?? req.body.gender ?? "").trim();
    const phuKhu = req.body.phuKhu || "01";
    const password = req.body.Password || req.body.password;

    if (!HoLot || !Ten || !email || !password || !DiaChi || !Phai) {
      return next(new ApiError(400, "Vui lòng nhập đầy đủ Họ lót, Tên, Email, Địa chỉ, Giới tính và Mật khẩu"));
    }

    await getClient();
    const db = getDb();
    const readerSvc = new ReaderService(db);

    // Kiểm tra trùng email
    const existingEmail = await db.collection("readers").findOne({ Email: email });
    if (existingEmail) {
      return next(new ApiError(409, "Email này đã được đăng ký!"));
    }

    // Kiểm tra trùng số điện thoại (nếu có nhập)
    if (DienThoai) {
      const existingPhone = await db.collection("readers").findOne({ DienThoai: DienThoai });
      if (existingPhone) {
        return next(new ApiError(409, "Số điện thoại này đã được đăng ký!"));
      }
    }

    const newReader = await readerSvc.create({
      HoLot,
      Ten,
      email,
      DienThoai,
      DiaChi,
      Phai,
      phuKhu,
      Password: password
    });

    res.status(201).json({
      readerCode: newReader._id,
      user: { ...newReader, role: "reader" }
    });
  } catch (e) {
    next(new ApiError(500, e.message));
  }
};

// 2. Đăng nhập
exports.login = async (req, res, next) => {
  try {
    const rawInput = req.body.code || req.body.email || req.body.fullname || req.body.username || "";
    const loginInput = rawInput.trim();
    const password = req.body.password;

    if (!loginInput || !password) {
      return next(new ApiError(400, "Vui lòng nhập tài khoản và mật khẩu"));
    }

    await getClient();
    const db = getDb();

    let user = null;
    let role = "";

    // 1. Tìm trong bảng Nhân viên (CHỈ CHO PHÉP ĐĂNG NHẬP BẰNG MSNV HOẶC EMAIL)
    const employeeDocument = await db.collection("employees").findOne({
      $or: [
        { _id: loginInput },
        { MSNV: loginInput },
        { Email: loginInput },
      ],
    });
    const emp = toApiDocument("employees", employeeDocument);

    const empPass = emp?.Password || emp?.passwordHash;
    if (emp && empPass && await bcrypt.compare(password, empPass)) {
      user = emp;
      role = String(emp.ChucVu || emp.role || "").toLowerCase() === "admin" ? "admin" : "staff";
    }

    // 2. Nếu không phải nhân viên, tìm trong bảng Đọc giả (Mã đọc giả, Email, Tên hoặc Họ tên đầy đủ)
    if (!user) {
      const readerDocument = await db.collection("readers").findOne({
        $or: [
          { _id: loginInput },
          { Email: loginInput },
          { Ten: loginInput },
          {
            $expr: {
              $eq: [{ $concat: ["$HoLot", " ", "$Ten"] }, loginInput]
            }
          }
        ]
      });
      const reader = toApiDocument("readers", readerDocument);

      const readerPass = reader?.Password || reader?.passwordHash;
      if (reader && readerPass && await bcrypt.compare(password, readerPass)) {
        user = reader;
        role = "reader";
      }
    }

    if (!user) {
      return next(new ApiError(401, "Sai tài khoản hoặc mật khẩu"));
    }

    if (role === "reader") {
      const penaltyCount = effectivePenaltyCount(
        user,
        await countPenaltyTickets(db.collection("loans"), user._id)
      );
      if (penaltyCount >= 5) {
        return next(new ApiError(403, "Tài khoản đã bị khóa do có đủ 5 phiếu phạt"));
      }
      user.penaltyCount = penaltyCount;
      user.isLocked = false;
    }

    delete user.Password;
    delete user.passwordHash;

    const token = jwt.sign(
      { sub: user._id, email: user.email || user._id, role: role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES }
    );

    res.json({
      token,
      user: { ...user, role }
    });
  } catch (e) {
    next(new ApiError(500, e.message));
  }
};

// 3. Lấy thông tin User hiện tại (Me)
exports.me = async (req, res, next) => {
  try {
    const { sub, role } = req.user;
    await getClient();
    const db = getDb();
    let userFull = null;

    if (role === "reader") {
      const svc = new ReaderService(db);
      userFull = await svc.findById(sub);
    } else {
      const svc = new EmployeeService(db);
      userFull = await svc.findById(sub);
    }

    if (userFull) {
      delete userFull.Password;
      delete userFull.passwordHash;
    }

    res.json({
      user: { ...req.user, ...(userFull || {}) }
    });
  } catch (e) {
    res.json({ user: req.user });
  }
};

// 4. Cập nhật hồ sơ
exports.updateProfile = async (req, res, next) => {
  try {
    const { sub, role } = req.user;
    await getClient();
    const db = getDb();

    let updatedUser = null;

    if (role === "reader") {
      const { HoLot, Ten, DienThoai, DiaChi, Phai, NgaySinh, Password, password, avatar, email } = req.body;
      const updateData = {};

      if (HoLot !== undefined && HoLot.trim() !== "") updateData.HoLot = HoLot.trim();
      if (Ten !== undefined && Ten.trim() !== "") updateData.Ten = Ten.trim();
      if (DienThoai !== undefined) updateData.DienThoai = DienThoai.trim();
      if (DiaChi !== undefined) updateData.DiaChi = DiaChi.trim();
      if (Phai !== undefined) updateData.Phai = Phai;
      if (NgaySinh !== undefined) updateData.NgaySinh = NgaySinh;
      if (email !== undefined) updateData.email = email.trim();
      if (avatar !== undefined) updateData.avatar = avatar;

      const newPass = Password || password;
      if (newPass && newPass.trim() !== "") {
        updateData.Password = newPass;
      }

      const svc = new ReaderService(db);
      updatedUser = await svc.update(sub, updateData);
    } else {
      const svc = new EmployeeService(db);
      const { fullName, address, phone, Password, password } = req.body || {};
      const updateData = {};

      if (fullName !== undefined && String(fullName).trim()) {
        updateData.fullName = String(fullName).trim();
      }
      if (address !== undefined) updateData.address = String(address).trim();
      if (phone !== undefined) updateData.phone = String(phone).trim();

      const newPassword = Password || password;
      if (typeof newPassword === "string" && newPassword.trim()) {
        updateData.Password = newPassword;
      }

      updatedUser = await svc.update(sub, updateData);
    }

    if (!updatedUser) return next(new ApiError(404, "Không tìm thấy người dùng"));

    delete updatedUser.Password;
    delete updatedUser.passwordHash;

    res.json({ message: "Cập nhật thành công", user: { ...updatedUser, role } });
  } catch (error) {
    next(new ApiError(500, error.message));
  }
};
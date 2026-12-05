// app/controllers/employee.controller.js
const bcrypt = require("bcryptjs");
const ApiError = require("../api-error");
const { getClient, getDb } = require("../../utils/mongodb.util");
const EmployeeService = require("../services/employee.service");

exports.create = async (req, res, next) => {
  try {
    // Cho phép nhập tay hoặc để trống để service tự sinh mã NV26120301
    const { MSNV, code, HoTenNV, fullName, Password, password, ChucVu, role = "Nhân viên", DiaChi, address = "", SoDienThoai, phone = "" } = req.body || {};
    
    const name = HoTenNV || fullName;
    const pass = Password || password;

    if (!name || !pass) {
      return next(new ApiError(400, "Vui lòng nhập đầy đủ Tên nhân viên và Mật khẩu"));
    }

    await getClient();
    const service = new EmployeeService(getDb());

    // Nếu có truyền mã MSNV/code thì kiểm tra trùng
    const inputCode = MSNV || code;
    if (inputCode) {
      const existed = await service.findByCode(inputCode);
      if (existed) return next(new ApiError(409, "Mã nhân viên đã tồn tại"));
    }

    const emp = await service.create({
      MSNV: inputCode,
      HoTenNV: name,
      Password: pass,
      ChucVu: ChucVu || role,
      DiaChi: DiaChi || address,
      SoDienThoai: SoDienThoai || phone
    });

    res.status(201).json(emp);
  } catch (e) {
    if (e?.code === 11000) {
      const duplicateFields = Object.keys(e.keyPattern || {});
      const message = duplicateFields.includes("SoDienThoai")
        ? "Số điện thoại đã được sử dụng"
        : duplicateFields.some((field) => ["_id", "MSNV", "code"].includes(field))
          ? "Mã nhân viên đã tồn tại"
          : "Thông tin nhân viên bị trùng lặp";
      return next(new ApiError(409, message));
    }
    next(new ApiError(500, e.message || "Không tạo được nhân viên"));
  }
};

exports.findAll = async (req, res, next) => {
  try {
    await getClient();
    const service = new EmployeeService(getDb());
    
    const { name, msnv, phone } = req.query;
    const filter = {};
    if (msnv)  filter._id = msnv;
    if (phone) filter.SoDienThoai = phone;
    if (name)  filter.HoTenNV = { $regex: name, $options: "i" };

    const list = await service.find(filter);
    // Ẩn mật khẩu trước khi trả về
    const sanitized = list.map(emp => {
      delete emp.Password;
      delete emp.passwordHash;
      return emp;
    });

    res.json(sanitized);
  } catch { 
    next(new ApiError(500, "Không lấy được danh sách nhân viên")); 
  }
};

exports.findOne = async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!id) return next(new ApiError(400, "MSNV không hợp lệ"));

    await getClient();
    const service = new EmployeeService(getDb());
    const emp = await service.findById(id);

    if (!emp) return next(new ApiError(404, "Không tìm thấy nhân viên"));

    delete emp.Password;
    delete emp.passwordHash;
    res.json(emp);
  } catch { 
    next(new ApiError(500, "Không lấy được nhân viên")); 
  }
};

exports.update = async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!id) {
      return next(new ApiError(400, "MSNV không hợp lệ"));
    }

    await getClient();
    const service = new EmployeeService(getDb());

    const { HoTenNV, fullName, ChucVu, role, DiaChi, address, SoDienThoai, phone, Password, password } = req.body || {};
    const updatePayload = {};

    if (HoTenNV !== undefined || fullName !== undefined) updatePayload.HoTenNV = HoTenNV ?? fullName;
    if (DiaChi !== undefined || address !== undefined) updatePayload.DiaChi = DiaChi ?? address;
    if (SoDienThoai !== undefined || phone !== undefined) updatePayload.SoDienThoai = SoDienThoai ?? phone;
    
    const newPass = Password || password;
    if (newPass) updatePayload.Password = newPass;

    // BẢO MẬT: Chỉ Admin mới được phép đổi chức vụ (ChucVu / role) của nhân viên
    const newRole = ChucVu || role;
    if (newRole !== undefined) {
      if (req.user && (req.user.role === "admin" || req.user.ChucVu === "Admin")) {
        updatePayload.ChucVu = newRole;
      } else {
        return next(new ApiError(403, "Bạn không có quyền thay đổi chức vụ"));
      }
    }

    const updatedDoc = await service.update(id, updatePayload);
    if (!updatedDoc) {
        return next(new ApiError(404, "Không tìm thấy nhân viên trong DB"));
    }

    delete updatedDoc.Password;
    delete updatedDoc.passwordHash;
    res.json(updatedDoc);
  } catch (e) {
    console.error("Lỗi Update:", e);
    next(new ApiError(400, e.message || "Cập nhật nhân viên thất bại"));
  }
};

exports.remove = async (req, res, next) => {
  try {
    const id = req.params.id;
    if (!id) return next(new ApiError(400, "MSNV không hợp lệ"));

    await getClient();
    const service = new EmployeeService(getDb());
    const r = await service.delete(id);

    if (!r.deletedCount) return next(new ApiError(404, "Không tìm thấy nhân viên"));
    res.json({ deleted: true });
  } catch { 
    next(new ApiError(400, "Xóa nhân viên thất bại")); 
  }
};
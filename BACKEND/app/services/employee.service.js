// app/services/employee.service.js
const bcrypt = require("bcryptjs");
const { toApiDocument, toStorageDocument } = require("../utils/mongo-field-map");

const normalizeEmployee = (employee) => {
  if (!employee) return null;
  employee = toApiDocument("employees", employee);

  const rawRole = String(employee.ChucVu ?? employee.role ?? "").toLowerCase();
  return {
    ...employee,
    code: employee.MSNV ?? employee.code ?? String(employee._id),
    fullName: employee.HoTenNV ?? employee.fullName ?? "",
    role: rawRole === "admin" ? "admin" : "staff",
    phone: employee.SoDienThoai ?? employee.phone ?? "",
    address: employee.DiaChi ?? employee.address ?? "",
    createdAt: employee.CreatedAt ?? employee.createdAt ?? null,
  };
};

class EmployeeService {
  constructor(db) {
    this.col = db.collection("employees");
    this.col.createIndex({ HoTenNV: "text" }).catch(() => {});
    this.col.createIndex({ MaTaiKhoan: 1 }, { unique: true, sparse: true }).catch(() => {});
    this.col.createIndex({ SoDienThoai: 1 }, { unique: true, sparse: true }).catch(() => {});
  }

  async find(filter = {}) {
    const employees = await this.col.find(filter).toArray();
    return employees.map(normalizeEmployee);
  }

  async findById(id) {
    return normalizeEmployee(await this.col.findOne({ _id: String(id) }));
  }

  async findByCode(msnv) {
    return normalizeEmployee(await this.col.findOne({ _id: String(msnv) }));
  }

  // Tự động sinh mã NV theo định dạng: NV + YYMMDD + XX (2 số cuối năm, tháng, ngày, 2 số thứ tự)
  async generateEmployeeId() {
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    
    const prefix = `NV${yy}${mm}${dd}`;

    // Tìm nhân viên cuối cùng trong ngày hôm nay
    const lastEmpToday = await this.col.findOne(
      { _id: new RegExp(`^${prefix}\\d{2}$`) },
      { sort: { _id: -1 } }
    );

    let nextNumber = 1;
    if (lastEmpToday && lastEmpToday._id) {
      const numericPart = lastEmpToday._id.slice(-2);
      nextNumber = parseInt(numericPart, 10) + 1;
    }

    return `${prefix}${String(nextNumber).padStart(2, "0")}`;
  }

  async create(payload) {
    const msnv = payload.MSNV || payload.code || payload._id || await this.generateEmployeeId();
    const rawPassword = payload.Password || payload.password || "";
    const passwordHash = rawPassword ? await bcrypt.hash(rawPassword, 10) : "";
    const phone = String(payload.SoDienThoai ?? payload.phone ?? "").trim();

    const doc = toStorageDocument("employees", {
      _id: String(msnv),
      MSNV: String(msnv),
      code: String(msnv),
      HoTenNV: payload.HoTenNV || payload.fullName || "",
      Password: passwordHash,
      ChucVu: payload.ChucVu || payload.role || "Nhân viên",
      email: payload.email || "",
      CreatedAt: new Date(),
    });
    const address = String(payload.DiaChi ?? payload.address ?? "").trim();
    if (address) doc.DiaChi = address;
    if (phone) doc.SoDienThoai = phone;

    await this.col.insertOne(doc);
    const employee = await this.col.findOne(
      { _id: String(msnv) },
      { projection: { MatKhau: 0 } }
    );
    return normalizeEmployee(employee);
  }

  async update(id, payload) {
    const $set = {};
    if (payload.HoTenNV !== undefined || payload.fullName !== undefined) {
      $set.HoTenNV = payload.HoTenNV ?? payload.fullName;
    }
    if (payload.ChucVu !== undefined || payload.role !== undefined) {
      $set.ChucVu = payload.ChucVu ?? payload.role;
    }
    if (payload.DiaChi !== undefined || payload.address !== undefined) {
      $set.DiaChi = payload.DiaChi ?? payload.address;
    }
    if (payload.SoDienThoai !== undefined || payload.phone !== undefined) {
      $set.SoDienThoai = payload.SoDienThoai ?? payload.phone;
    }
    if (payload.email !== undefined) {
      $set.email = payload.email;
    }

    const newPassword = payload.Password || payload.password;
    if (newPassword !== undefined && newPassword.trim() !== "") {
      $set.Password = await bcrypt.hash(newPassword, 10);
    }

    if (Object.keys($set).length === 0) return this.findById(id);

    const r = await this.col.updateOne(
      { _id: String(id) },
      { $set: toStorageDocument("employees", $set) }
    );
    if (r.matchedCount === 0) return null;
    return this.findById(id);
  }

  delete(id) {
    return this.col.deleteOne({ _id: String(id) });
  }
}

module.exports = EmployeeService;
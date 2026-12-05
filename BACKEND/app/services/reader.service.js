// app/services/reader.service.js
const bcrypt = require("bcryptjs");
const {
  countPenaltyTickets,
  countPenaltyTicketsByReader,
  effectivePenaltyCount,
} = require("../utils/penalty.util");
const { toApiDocument, toStorageDocument } = require("../utils/mongo-field-map");

function dateOnly(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.toISOString().slice(0, 10);
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

function normalizeGender(value) {
  if (value === 1 || value === "1") return 1;
  if (value === 0 || value === "0") return 0;
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "nam" || normalized === "male") return 1;
  if (normalized === "nữ" || normalized === "nu" || normalized === "female") return 0;
  return null;
}

function genderForStorage(value) {
  const gender = normalizeGender(value);
  if (gender === 1) return "Nam";
  if (gender === 0) return "Nữ";
  return value ?? "";
}

function splitFullName(value) {
  const parts = String(value || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return { HoLot: "", Ten: "" };
  return {
    HoLot: parts.length > 1 ? parts.slice(0, -1).join(" ") : "",
    Ten: parts[parts.length - 1],
  };
}

function birthDateForStorage(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error("Ngày sinh không hợp lệ");
    return value;
  }
  const match = String(value).match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) throw new Error("Ngày sinh không hợp lệ");
  const date = new Date(`${match[1]}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) {
    throw new Error("Ngày sinh không hợp lệ");
  }
  return date;
}

function normalizeReader(reader) {
  if (!reader) return null;
  reader = toApiDocument("readers", reader);
  const fullName =
    reader.fullName ??
    reader.HoTen ??
    [reader.HoLot, reader.Ten].filter(Boolean).join(" ").trim();
  const createdAt = reader.CreatedAt ?? reader.createdAt ?? null;

  return {
    ...reader,
    fullName,
    gender: normalizeGender(reader.Phai ?? reader.gender),
    dob: dateOnly(reader.NgaySinh ?? reader.dob),
    address: reader.DiaChi ?? reader.address ?? "",
    phone: reader.DienThoai ?? reader.phone ?? "",
    createdAt,
    penaltyCount: effectivePenaltyCount(reader),
    isLocked: effectivePenaltyCount(reader) >= 5,
    overdueLoanCount: Number(reader.overdueLoanCount) || 0,
  };
}

async function overdueLoanCountsByReader(loans, readerIds) {
  if (!readerIds.length) return new Map();

  const now = new Date();
  const today = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
  const todayStart = new Date(`${today}T00:00:00.000Z`);
  const rows = await loans.aggregate([
    {
      $match: {
        MADOCGIA: { $in: readerIds.map(String) },
        TrangThai: { $in: ["Đang mượn", "borrowing", "Quá hạn", "overdue"] },
        NGAYTRA: { $in: [null, ""] },
        NgayHenTra: { $exists: true, $ne: null },
      },
    },
    {
      $addFields: {
        parsedDueDate: {
          $convert: {
            input: "$NgayHenTra",
            to: "date",
            onError: null,
            onNull: null,
          },
        },
      },
    },
    { $match: { parsedDueDate: { $type: "date", $lt: todayStart } } },
    { $group: { _id: "$MADOCGIA", count: { $sum: 1 } } },
  ]).toArray();

  return new Map(rows.map((row) => [String(row._id), row.count]));
}

class ReaderService {
  constructor(db) {
    this.collection = db.collection("readers");
    this.loans = db.collection("loans");
    this.collection.createIndex({ Ten: "text" }).catch(() => {});
    this.collection.createIndex({ DienThoai: 1 }, { unique: true, sparse: true }).catch(() => {});
    this.collection.createIndex({ Email: 1 }, { unique: true, sparse: true }).catch(() => {});
  }

  find(filter = {}) {
    return this.collection
      .find(filter, { projection: { MatKhau: 0 } })
      .toArray()
      .then(async (readers) => {
        const readerIds = readers.map((reader) => reader._id);
        const [penaltyCounts, overdueCounts] = await Promise.all([
          countPenaltyTicketsByReader(this.loans, readerIds),
          overdueLoanCountsByReader(this.loans, readerIds),
        ]);
        return readers.map((reader) => {
          const penaltyCount = effectivePenaltyCount(
            reader,
            penaltyCounts.get(String(reader._id)) || 0
          );
          return normalizeReader({
            ...reader,
            penaltyCount,
            isLocked: penaltyCount >= 5,
            overdueLoanCount: overdueCounts.get(String(reader._id)) || 0,
          });
        });
      });
  }

  async findById(id) {
    const reader = await this.collection.findOne(
      { _id: String(id) },
      { projection: { MatKhau: 0 } }
    );
    if (!reader) return null;
    const [recordedTickets, overdueCounts] = await Promise.all([
      countPenaltyTickets(this.loans, id),
      overdueLoanCountsByReader(this.loans, [id]),
    ]);
    const penaltyCount = effectivePenaltyCount(reader, recordedTickets);
    return normalizeReader({
      ...reader,
      penaltyCount,
      isLocked: penaltyCount >= 5,
      overdueLoanCount: overdueCounts.get(String(id)) || 0,
    });
  }

  // Hàm tự động sinh mã đọc giả theo định dạng: DG + 4 số thứ tự + 2 số phân khu (VD: DG000101)
  async generateReaderId(phuKhu = "01") {
    const lastReader = await this.collection.findOne(
      { _id: new RegExp(`^DG.*${phuKhu}$`) },
      { sort: { _id: -1 } }
    );

    let nextNumber = 1;
    if (lastReader && lastReader._id) {
      const numericPart = lastReader._id.substring(2, lastReader._id.length - 2);
      nextNumber = parseInt(numericPart, 10) + 1;
    }

    const formattedNumber = String(nextNumber).padStart(4, '0');
    return `DG${formattedNumber}${phuKhu}`;
  }

  async create(payload) {
    const phuKhu = payload.phuKhu || "01";
    const newReaderId = await this.generateReaderId(phuKhu);
    const nameParts = payload.fullName
      ? splitFullName(payload.fullName)
      : { HoLot: payload.HoLot ?? "", Ten: payload.Ten ?? "" };
    if (!nameParts.Ten) throw new Error("Họ tên đọc giả là bắt buộc");

    // Mã hóa mật khẩu trước khi lưu
    const rawPassword = payload.Password || payload.password || newReaderId;
    const passwordHash = await bcrypt.hash(String(rawPassword), 10);

    const doc = toStorageDocument("readers", {
      _id: newReaderId, // MaDocGia làm khóa chính tự gán dạng chuỗi
      HoLot: nameParts.HoLot,
      Ten: nameParts.Ten,
      NgaySinh: birthDateForStorage(payload.dob ?? payload.NgaySinh) ?? null,
      Phai: genderForStorage(payload.gender ?? payload.Phai),
      DiaChi: payload.address ?? payload.DiaChi ?? "",
      DienThoai: payload.phone ?? payload.DienThoai ?? "",
      email: payload.email ?? "",
      Password: passwordHash, 
      CreatedAt: new Date(),
      penaltyCount: 0,
      isLocked: false,
    });

    await this.collection.insertOne(doc);
    return this.findById(newReaderId);
  }

  async update(id, payload) {
    const $set = {};
    if (payload.fullName !== undefined) {
      const nameParts = splitFullName(payload.fullName);
      if (!nameParts.Ten) throw new Error("Họ tên đọc giả là bắt buộc");
      $set.HoLot = nameParts.HoLot;
      $set.Ten = nameParts.Ten;
    } else {
      if (payload.HoLot !== undefined) $set.HoLot = payload.HoLot;
      if (payload.Ten !== undefined) $set.Ten = payload.Ten;
    }

    if (payload.dob !== undefined || payload.NgaySinh !== undefined) {
      $set.NgaySinh = birthDateForStorage(payload.dob ?? payload.NgaySinh);
    }
    if (payload.gender !== undefined || payload.Phai !== undefined) {
      $set.Phai = genderForStorage(payload.gender ?? payload.Phai);
    }
    if (payload.address !== undefined || payload.DiaChi !== undefined) {
      $set.DiaChi = payload.address ?? payload.DiaChi;
    }
    if (payload.phone !== undefined || payload.DienThoai !== undefined) {
      $set.DienThoai = payload.phone ?? payload.DienThoai;
    }

    const newPassword = payload.Password || payload.password;
    if (newPassword !== undefined) {
        $set.Password = await bcrypt.hash(newPassword, 10);
    }
    if (Object.keys($set).length === 0) return this.findById(id);

    const r = await this.collection.updateOne(
      { _id: String(id) },
      { $set: toStorageDocument("readers", $set) }
    );
    if (r.matchedCount === 0) return null;
    return this.findById(id);
  }

  async reducePenalty(id, adminId) {
    const readerId = String(id);
    const storedReader = await this.collection.findOne({ _id: readerId });
    if (!storedReader) return null;
    const reader = toApiDocument("readers", storedReader);

    const now = new Date();
    const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    if (reader.lastPenaltyReductionMonth === month) {
      const error = new Error("Đọc giả này đã được giảm phiếu phạt trong tháng hiện tại");
      error.statusCode = 409;
      throw error;
    }

    const recordedTickets = await countPenaltyTickets(this.loans, readerId);
    const currentCount = effectivePenaltyCount(reader, recordedTickets);
    if (currentCount < 1) {
      const error = new Error("Đọc giả không có phiếu phạt để giảm");
      error.statusCode = 400;
      throw error;
    }

    const penaltyCount = currentCount - 1;
    const result = await this.collection.updateOne(
      { _id: readerId, ThangGiamPhieuCuoi: { $ne: month } },
      {
        $set: toStorageDocument("readers", {
          penaltyCount,
          isLocked: penaltyCount >= 5,
          lastPenaltyReductionMonth: month,
          lastPenaltyReducedAt: new Date(),
          lastPenaltyReducedBy: String(adminId),
        }),
      }
    );
    if (result.matchedCount === 0) {
      const error = new Error("Đọc giả này đã được giảm phiếu phạt trong tháng hiện tại");
      error.statusCode = 409;
      throw error;
    }
    return this.findById(readerId);
  }

  delete(id) {
    return this.collection.deleteOne({ _id: String(id) });
  }
}

module.exports = ReaderService;
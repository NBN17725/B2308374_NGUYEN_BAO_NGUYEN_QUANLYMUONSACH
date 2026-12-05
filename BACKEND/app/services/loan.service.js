// app/services/loan.service.js

const { randomUUID } = require("crypto");
const {
  calculateLatePenalty,
  countPenaltyTickets,
  effectivePenaltyCount,
} = require("../utils/penalty.util");
const { toApiDocument, toStorageDocument } = require("../utils/mongo-field-map");

const activeStatuses = ["Đang mượn", "Chờ duyệt", "borrowing", "pending"];

function normalizeStatus(status) {
  const normalized = String(status || "").trim().toLowerCase();
  const statuses = {
    "chờ duyệt": "pending",
    pending: "pending",
    "đang mượn": "borrowing",
    borrowing: "borrowing",
    "đã trả": "returned",
    returned: "returned",
    "quá hạn": "overdue",
    overdue: "overdue",
    "mất sách": "lost",
    lost: "lost",
    "đã hủy": "cancel",
    cancel: "cancel",
  };
  return statuses[normalized] || status || "";
}

function dateOnly(value) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error("Ngày không hợp lệ");
    return value.toISOString().slice(0, 10);
  }

  const match = String(value || "").match(/^(\d{4}-\d{2}-\d{2})/);
  if (!match) throw new Error("Ngày không hợp lệ");

  const date = new Date(`${match[1]}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== match[1]) {
    throw new Error("Ngày không hợp lệ");
  }
  return match[1];
}

function todayDateOnly() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

function formatLocalDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function startOfWeek(date) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  return start;
}

function addDays(date, days) {
  const result = new Date(`${date}T00:00:00.000Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

function daysBetweenDateOnly(startDate, endDate) {
  const start = Date.parse(`${dateOnly(startDate)}T00:00:00.000Z`);
  const end = Date.parse(`${dateOnly(endDate)}T00:00:00.000Z`);
  return Math.max(0, Math.floor((end - start) / 86400000));
}

function normalizeLoan(loan) {
  if (!loan) return null;
  loan = toApiDocument("loans", loan);
  const dateValue = (value) => {
    if (value instanceof Date) return value.toISOString().slice(0, 10);
    if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value)) {
      return value.slice(0, 10);
    }
    return value || null;
  };

  return {
    ...loan,
    borrowDate: dateValue(loan.NGAYMUON ?? loan.borrowDate),
    returnDate: dateValue(loan.NGAYTRA ?? loan.returnDate),
    dueDate: dateValue(loan.dueDate),
    status: normalizeStatus(loan.TrangThai ?? loan.status),
  };
}

class LoanService {
  constructor(db) {
    this.loans = db.collection("loans");
    this.books = db.collection("books");
    this.readers = db.collection("readers");

    // Tạo Index hỗ trợ tìm kiếm nhanh
    this.loans.createIndex({ MADOCGIA: 1, TrangThai: 1 }).catch(() => {});
    this.loans.createIndex({ MASACH: 1, TrangThai: 1 }).catch(() => {});
  }
  
  async find(filter = {}) {
    const docs = await this.loans.find(toStorageDocument("loans", filter)).toArray();
    return docs.map(normalizeLoan);
  }

  async findById(id) {
    return normalizeLoan(await this.loans.findOne({ _id: String(id) }));
  }

  async borrow({ MASACH, MADOCGIA, borrowDate, NGAYMUON, dueDate, initialStatus = "pending" }) {
    console.log(`\n--- 🔍 BẮT ĐẦU KIỂM TRA MƯỢN SÁCH [${MASACH}] ---`);
    
    const maSach = String(MASACH); 
    const maDocGia = String(MADOCGIA);

    // 1. Kiểm tra Sách & Đọc giả tồn tại
    const book = await this.books.findOne({ _id: maSach });
    if (!book) throw new Error("Không tìm thấy sách");
    
    const storedReader = await this.readers.findOne({ _id: maDocGia });
    if (!storedReader) throw new Error("Không tìm thấy đọc giả");
    const reader = toApiDocument("readers", storedReader);

    const recordedTickets = await countPenaltyTickets(this.loans, maDocGia);
    const penaltyCount = effectivePenaltyCount(reader, recordedTickets);
    if (penaltyCount >= 5) {
      throw new Error("Tài khoản đã bị khóa do có đủ 5 phiếu phạt.");
    }

    const hasBorrowRestrictions = penaltyCount >= 3;
    const bookPrice = Number(book.DONGIA ?? book.dongia ?? book.price ?? 0);
    if (hasBorrowRestrictions && bookPrice > 100000) {
      throw new Error("Bạn có từ 3 phiếu phạt nên không thể mượn sách có giá trên 100.000đ.");
    }

    // --- LOGIC CHẶN MƯỢN TRÙNG LẶP ---
    const duplicate = await this.loans.findOne({
        MADOCGIA: maDocGia,
        MASACH: maSach,
        TrangThai: { $in: activeStatuses }
    });

    if (duplicate) {
        throw new Error(`Bạn đã mượn hoặc đang có yêu cầu chờ duyệt với cuốn "${book.TENSACH || book.tensach}" rồi.`);
    }

    // Kiểm tra giới hạn số lượng (Tối đa 5 cuốn)
    const MAX_BOOKS = 5; 
    const currentCount = await this.loans.countDocuments({
        MADOCGIA: maDocGia,
        TrangThai: { $in: activeStatuses }
    });

    if (currentCount >= MAX_BOOKS) {
        throw new Error(`Bạn chỉ được mượn tối đa ${MAX_BOOKS} cuốn. Bạn hiện đang có ${currentCount} sách.`);
    }

    // 2. Kiểm tra kho sách (SOQUYEN)
    const availableQty = Number(book.SOQUYEN ?? book.soquyen ?? 0);
    if (availableQty <= 0) {
        throw new Error("Sách trong kho đã hết.");
    }

    // 3. Xử lý ngày mượn và ngày hẹn trả
    const borrowDateValue = dateOnly(borrowDate || NGAYMUON || todayDateOnly());
    const maxLoanDays = hasBorrowRestrictions ? 7 : 14;
    const dueDateValue = dueDate
      ? dateOnly(dueDate)
      : addDays(borrowDateValue, maxLoanDays);
    if (dueDateValue < borrowDateValue) {
      throw new Error("Ngày hẹn trả không được trước ngày mượn");
    }
    if (daysBetweenDateOnly(borrowDateValue, dueDateValue) > maxLoanDays) {
      throw new Error(`Thời hạn mượn tối đa của bạn là ${maxLoanDays} ngày.`);
    }

    const depositAmount = 50000;

    // A unique suffix allows a reader to create another loan for the same book and day later.
    const loanId = `${maDocGia}_${maSach}_${borrowDateValue}_${randomUUID()}`;
    const loanDoc = toStorageDocument("loans", {
        _id: loanId,
        MADOCGIA: maDocGia,
        MASACH: maSach,
        NGAYMUON: borrowDateValue,
        NGAYTRA: null,
        dueDate: dueDateValue,
        depositAmount: depositAmount,
        penaltyAmount: 0,
        refundAmount: depositAmount,
        TrangThai: initialStatus === "borrowing" ? "Đang mượn" : "Chờ duyệt",
        CreatedAt: new Date(),
    });

    await this.loans.insertOne(loanDoc);
  
    // Cập nhật kho (Trừ số lượng quyển sách đi 1)
    await this.books.updateOne(
        { _id: maSach },
        { $inc: { SOQUYEN: -1 } }
    );
    console.log("✅ TẠO PHIẾU MƯỢN THÀNH CÔNG:", loanId);
    
    return this.findById(loanId);
  }

  async update(id, payload = {}) {
    const loan = await this.loans.findOne({ _id: String(id) });
    if (!loan) return null;

    const updates = {};
    const borrowDateInput = payload.borrowDate ?? payload.NGAYMUON;
    const dueDateInput = payload.dueDate;

    if (borrowDateInput !== undefined) updates.NGAYMUON = dateOnly(borrowDateInput);
    if (dueDateInput !== undefined) updates.dueDate = dateOnly(dueDateInput);

    const finalBorrowDate = updates.NGAYMUON ?? dateOnly(loan.NGAYMUON || todayDateOnly());
    const finalDueDate = updates.dueDate ?? dateOnly(loan.dueDate || addDays(finalBorrowDate, 14));
    if (finalDueDate < finalBorrowDate) {
      throw new Error("Ngày hẹn trả không được trước ngày mượn");
    }

    const requestedStatus = payload.status ?? payload.TrangThai;
    if (requestedStatus !== undefined) {
      const currentStatus = normalizeStatus(loan.TrangThai);
      const nextStatus = normalizeStatus(requestedStatus);
      if (nextStatus === "borrowing" && currentStatus === "pending") {
        updates.TrangThai = "Đang mượn";
      } else if (nextStatus !== currentStatus) {
        throw new Error("Trạng thái phiếu mượn không hợp lệ");
      }
    }

    if (Object.keys(updates).length === 0) return normalizeLoan(loan);
    updates.UpdatedAt = new Date();

    const result = await this.loans.findOneAndUpdate(
      { _id: String(id) },
      { $set: toStorageDocument("loans", updates) },
      { returnDocument: "after", includeResultMetadata: false }
    );
    return normalizeLoan(result);
  }

  // Trả sách
  async returnLoan(loanId) {
    const storedLoan = await this.loans.findOne({ _id: String(loanId) });
    if (!storedLoan) return null;
    const loan = toApiDocument("loans", storedLoan);
    if (normalizeStatus(loan.TrangThai) === "returned") return normalizeLoan(loan);
    if (normalizeStatus(loan.TrangThai) !== "borrowing") {
      throw new Error("Chỉ có thể xác nhận trả sách đang được mượn");
    }

    const now = new Date();
    const returnDate = todayDateOnly();
    const dueDate = dateOnly(loan.dueDate || returnDate);
    const lateDays = daysBetweenDateOnly(dueDate, returnDate);
    const depositAmount = loan.depositAmount == null ? 50000 : Number(loan.depositAmount);
    let finePercent = 0;
    let penalty = 0;
    let bookValue;
    if (lateDays > 0) {
      const book = await this.books.findOne({ _id: String(loan.MASACH) });
      bookValue = Number(book?.DONGIA ?? book?.dongia ?? book?.price);
      ({ finePercent, amount: penalty } = calculateLatePenalty(bookValue, lateDays));
    }
    const depositApplied = Math.min(depositAmount, penalty);
    const refundAmount = Math.max(0, depositAmount - penalty);
    const amountDue = Math.max(0, penalty - depositAmount);
    const penaltySlip = lateDays > 0 ? {
      number: `PP-${loan._id}`,
      overdueDays: lateDays,
      finePercent,
      calculationBasis: "bookPrice",
      bookValue,
      amount: penalty,
      depositAmount,
      depositApplied,
      refundAmount,
      amountDue,
      issuedAt: now,
      paymentMethod: amountDue > 0 ? "Tiền cọc và khoản thu thêm" : "Tiền cọc",
    } : null;

    const r = await this.loans.findOneAndUpdate(
      { _id: String(loanId), TrangThai: loan.TrangThai },
      {
        $set: toStorageDocument("loans", {
          TrangThai: "Đã trả", 
          NGAYTRA: returnDate,
          lateDays,
          penaltyAmount: penalty,
          depositApplied,
          refundAmount,
          amountDue,
          penaltySlip,
          UpdatedAt: now,
        })
      },
      { returnDocument: "after", includeResultMetadata: false }
    );
  
    if (r) {
        if (lateDays > 0) {
            const [recordedTickets, storedReader] = await Promise.all([
                countPenaltyTickets(this.loans, loan.MADOCGIA),
                this.readers.findOne({ _id: String(loan.MADOCGIA) }),
            ]);
            const reader = toApiDocument("readers", storedReader);
            const penaltyCount =
              effectivePenaltyCount(reader, Math.max(0, recordedTickets - 1)) + 1;
            await this.readers.updateOne(
                { _id: String(loan.MADOCGIA) },
                {
                    $set: toStorageDocument("readers", {
                      penaltyCount,
                      isLocked: penaltyCount >= 5,
                    }),
                    $inc: toStorageDocument("readers", {
                      creditScore: -10,
                      point: -5,
                    }),
                }
            );
        }
        await this.books.updateOne(
            { _id: r.MASACH },
            { $inc: { SOQUYEN: 1 } }
        );
        console.log(`✅ Đã trả sách thành công. Phạt: ${penalty}đ, Hoàn cọc: ${refundAmount}đ`);
    }
    return normalizeLoan(r);
  }

  async markLost(loanId) {
    const id = String(loanId);
    const storedLoan = await this.loans.findOne({ _id: id });
    if (!storedLoan) return null;
    const loan = toApiDocument("loans", storedLoan);

    if (
      !["borrowing", "overdue"].includes(normalizeStatus(loan.TrangThai)) ||
      loan.NGAYTRA
    ) {
      const error = new Error("Chỉ có thể xác nhận mất sách đang được mượn");
      error.statusCode = 409;
      throw error;
    }

    const readerId = String(loan.MADOCGIA);
    const storedReader = await this.readers.findOne({ _id: readerId });
    if (!storedReader) {
      const error = new Error("Không tìm thấy đọc giả của phiếu mượn");
      error.statusCode = 409;
      throw error;
    }
    const reader = toApiDocument("readers", storedReader);
    const book = toApiDocument(
      "books",
      await this.books.findOne({ _id: String(loan.MASACH) })
    );
    const bookValue = Number(book?.DONGIA ?? book?.dongia ?? book?.price);
    if (!book || !Number.isFinite(bookValue) || bookValue <= 0) {
      const error = new Error("Không xác định được giá trị hợp lệ của sách để tính bồi thường");
      error.statusCode = 409;
      throw error;
    }

    const recordedTickets = await countPenaltyTickets(this.loans, readerId);
    const nextPenaltyCount = effectivePenaltyCount(reader, recordedTickets) + 1;
    const depositAmount = loan.depositAmount == null
      ? 50000
      : Math.max(0, Number(loan.depositAmount) || 0);
    const depositApplied = Math.min(depositAmount, bookValue);
    const refundAmount = Math.max(0, depositAmount - bookValue);
    const amountDue = Math.max(0, bookValue - depositAmount);
    const now = new Date();
    const lossSlip = {
      number: `MS-${loan._id}`,
      type: "lost",
      reason: "Xác nhận sách bị mất/không trả",
      amount: bookValue,
      bookValue,
      depositApplied,
      depositAmount,
      refundAmount,
      amountDue,
      confirmedAt: now,
      issuedAt: now,
      paymentMethod: amountDue > 0
        ? "Tiền cọc và khoản thu thêm"
        : refundAmount > 0
          ? "Tiền cọc, hoàn phần dư"
          : "Tiền cọc",
    };

    const updatedLoan = await this.loans.findOneAndUpdate(
      { _id: id, TrangThai: loan.TrangThai, NGAYTRA: { $in: [null, ""] } },
      {
        $set: toStorageDocument("loans", {
          TrangThai: "Mất sách",
          bookValue,
          penaltyAmount: bookValue,
          depositApplied,
          refundAmount,
          amountDue,
          penaltySlip: lossSlip,
          lossSlip,
          lossConfirmedAt: now,
          UpdatedAt: now,
        }),
      },
      { returnDocument: "after", includeResultMetadata: false }
    );
    if (!updatedLoan) {
      const error = new Error("Phiếu mượn đã thay đổi; hãy tải lại danh sách");
      error.statusCode = 409;
      throw error;
    }

    try {
      const readerUpdate = reader.penaltyCount === undefined || reader.penaltyCount === null
        ? await this.readers.updateOne(
          { _id: readerId },
          {
            $set: {
        SoPhieuPhat: nextPenaltyCount,
        TaiKhoanBiKhoa: nextPenaltyCount >= 5,
            },
          }
        )
        : await this.readers.updateOne(
          { _id: readerId },
          [
            {
              $set: {
                SoPhieuPhat: { $add: [{ $ifNull: ["$SoPhieuPhat", 0] }, 1] },
              },
            },
            {
              $set: {
                TaiKhoanBiKhoa: { $gte: ["$SoPhieuPhat", 5] },
              },
            },
          ]
        );
      if (readerUpdate.matchedCount !== 1) {
        throw new Error("Không thể cập nhật số phiếu phạt của đọc giả");
      }
    } catch (error) {
      const restoreSet = { TrangThai: loan.TrangThai };
      const restoreUnset = {};
      for (const field of [
        "penaltyAmount",
        "bookValue",
        "depositApplied",
        "refundAmount",
        "amountDue",
        "penaltySlip",
        "lossSlip",
        "lossConfirmedAt",
        "UpdatedAt",
      ]) {
        if (Object.prototype.hasOwnProperty.call(loan, field)) {
          restoreSet[field] = loan[field];
        } else {
          restoreUnset[field] = "";
        }
      }
      await this.loans.updateOne(
        { _id: id, TrangThai: "Mất sách" },
        {
          $set: toStorageDocument("loans", restoreSet),
          $unset: toStorageDocument("loans", restoreUnset),
        }
      );
      throw error;
    }

    return normalizeLoan(updatedLoan);
  }

  // Lấy tất cả danh sách mượn (Kết hợp thông tin Sách và Đọc giả)
  listAll() {
    return this.loans
      .aggregate([
        {
          $lookup: {
            from: "books",
            localField: "MASACH",
            foreignField: "_id",
            as: "book"
          }
        },
        {
          $lookup: {
            from: "readers",
            localField: "MADOCGIA",
            foreignField: "_id",
            as: "reader"
          }
        },
        { $unwind: { path: "$book", preserveNullAndEmptyArrays: true } },
        { $unwind: { path: "$reader", preserveNullAndEmptyArrays: true } },

        { $sort: { NgayTao: -1 } },
        {
          $project: {
            _id: 1,
            MADOCGIA: 1,
            MASACH: 1,
            readerName: { $concat: ["$reader.HoLot", " ", "$reader.Ten"] },
            bookTitle: "$book.TENSACH", 
            bookPrice: {
              $ifNull: ["$book.DONGIA", { $ifNull: ["$book.dongia", "$book.price"] }],
            },
            NGAYMUON: 1,
            NGAYTRA: 1,
            dueDate: "$NgayHenTra",
            depositAmount: "$TienCoc",
            penaltyAmount: "$TienPhat",
            bookValue: "$GiaTriSach",
            depositApplied: "$TienCocDaKhauTru",
            amountDue: "$TienConPhaiThu",
            lateDays: "$SoNgayTre",
            penaltySlip: "$PhieuPhat",
            lossSlip: "$PhieuBoiThuong",
            lossConfirmedAt: "$NgayXacNhanMat",
            refundAmount: "$TienHoanTra",
            TrangThai: 1,
            CreatedAt: "$NgayTao"
          }
        }
      ])
      .toArray()
      .then((loans) => loans.map(normalizeLoan));
  }

  async getWeeklyStatistics() {
    const approvedStatuses = [
      "Đang mượn",
      "Đã trả",
      "Quá hạn",
      "Mất sách",
      "borrowing",
      "returned",
      "overdue",
      "lost",
    ];
    const [weeklyCounts, bookSummary] = await Promise.all([
      this.loans.aggregate([
        {
          $match: {
            TrangThai: { $in: approvedStatuses },
            NGAYMUON: { $lte: todayDateOnly() },
          },
        },
        {
          $addFields: {
            ngayMuonDate: {
              $dateFromString: {
                dateString: "$NGAYMUON",
                onError: null,
                onNull: null,
              },
            },
          },
        },
        { $match: { ngayMuonDate: { $ne: null } } },
        {
          $group: {
            _id: {
              $dateTrunc: {
                date: "$ngayMuonDate",
                unit: "week",
                startOfWeek: "monday",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]).toArray(),
      this.loans.aggregate([
        {
          $match: {
            TrangThai: { $in: approvedStatuses },
            NGAYMUON: { $lte: todayDateOnly() },
          },
        },
        { $group: { _id: "$MASACH", count: { $sum: 1 } } },
        {
          $lookup: {
            from: "books",
            localField: "_id",
            foreignField: "_id",
            as: "book",
          },
        },
        { $unwind: { path: "$book", preserveNullAndEmptyArrays: true } },
        {
          $project: {
            _id: 0,
            bookId: "$_id",
            title: "$book.TENSACH",
            author: "$book.NGUONGOC/TACGIA",
            category: "$book.TheLoai",
            price: "$book.DONGIA",
            availableQuantity: "$book.SOQUYEN",
            image: "$book.AnhBia",
            count: 1,
          },
        },
        { $sort: { count: -1, title: 1 } },
      ]).toArray(),
    ]);

    const countsByWeek = new Map(
      weeklyCounts.map((week) => [week._id.toISOString().slice(0, 10), week.count])
    );
    const currentWeekStart = startOfWeek(new Date());
    const firstWeekStart = weeklyCounts.length
      ? new Date(weeklyCounts[0]._id)
      : currentWeekStart;
    const weeks = [];

    for (
      const weekStart = new Date(firstWeekStart);
      weekStart <= currentWeekStart;
      weekStart.setDate(weekStart.getDate() + 7)
    ) {
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);
      const weekStartKey = formatLocalDate(weekStart);

      weeks.push({
        weekStart: weekStartKey,
        weekEnd: formatLocalDate(weekEnd),
        count: countsByWeek.get(weekStartKey) || 0,
      });
    }

    return { weeks, books: bookSummary };
  }
  
  // Hủy phiếu mượn
  async delete(id) {
      const loan = await this.loans.findOne({ _id: String(id) });
      if (!loan) return false;

      if (
        loan.MASACH &&
        ["pending", "borrowing"].includes(normalizeStatus(loan.TrangThai))
      ) {
          await this.books.updateOne(
              { _id: loan.MASACH },
              { $inc: { SOQUYEN: 1 } }
          );
      }

      const result = await this.loans.deleteOne({ _id: String(id) });
      return result.deletedCount > 0;
  }
    
  async findByReaderId(readerId) {
      const loans = await this.loans.aggregate([
          {
              $match: { 
                  MADOCGIA: String(readerId) 
              }
          },
          {
              $lookup: {
                  from: "books",
                  localField: "MASACH",   
                  foreignField: "_id",    
                  as: "bookDetails"
              }
          },
          {
              $unwind: {
                  path: "$bookDetails",
                  preserveNullAndEmptyArrays: true
              }
          },
          {
              $project: {
                  _id: 1,
                  MADOCGIA: 1,
                  MASACH: 1,
                  NGAYMUON: 1,
                  NGAYTRA: 1,
                  dueDate: "$NgayHenTra",
                  depositAmount: "$TienCoc",
                  penaltyAmount: "$TienPhat",
                  bookValue: "$GiaTriSach",
                  depositApplied: "$TienCocDaKhauTru",
                  amountDue: "$TienConPhaiThu",
                  lateDays: "$SoNgayTre",
                  penaltySlip: "$PhieuPhat",
                  lossSlip: "$PhieuBoiThuong",
                  lossConfirmedAt: "$NgayXacNhanMat",
                  refundAmount: "$TienHoanTra",
                  TrangThai: 1,
                  tensach: "$bookDetails.TENSACH",
                  image: "$bookDetails.AnhBia",
                  tacgia: "$bookDetails.NGUONGOC/TACGIA",
                  dongia: "$bookDetails.DONGIA"
              }
          },
          {
              $sort: { NGAYMUON: -1 } 
          }
      ]).toArray();
      return loans.map(normalizeLoan);
  }
}

module.exports = LoanService;

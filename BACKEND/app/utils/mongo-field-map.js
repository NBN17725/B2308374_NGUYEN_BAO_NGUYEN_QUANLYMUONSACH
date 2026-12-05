const fieldMaps = {
  books: {
    code: "MASACH",
    title: "TENSACH",
    author: "NGUONGOC/TACGIA",
    price: "DONGIA",
    quantity: "SOQUYEN",
    qty: "SoLuongNhapBanDau",
    publisherId: "MANXB",
    yearOfPublication: "NAMXUATBAN",
    category: "TheLoai",
    description: "TomTat",
    image: "AnhBia",
    borrowCount: "SoLuotMuon",
    rating: "DiemDanhGia",
    reviewCount: "SoLuotDanhGia",
    createdAt: "NgayTao",
  },
  employees: {
    code: "MaTaiKhoan",
    fullName: "HoTenNV",
    role: "ChucVu",
    email: "Email",
    Password: "MatKhau",
    password: "MatKhau",
    passwordHash: "MatKhau",
    address: "DiaChi",
    phone: "SoDienThoai",
    createdAt: "NgayTao",
    CreatedAt: "NgayTao",
  },
  loans: {
    borrowDate: "NGAYMUON",
    returnDate: "NGAYTRA",
    dueDate: "NgayHenTra",
    status: "TrangThai",
    depositAmount: "TienCoc",
    penaltyAmount: "TienPhat",
    depositApplied: "TienCocDaKhauTru",
    refundAmount: "TienHoanTra",
    amountDue: "TienConPhaiThu",
    lateDays: "SoNgayTre",
    penaltySlip: "PhieuPhat",
    lossSlip: "PhieuBoiThuong",
    bookValue: "GiaTriSach",
    lossConfirmedAt: "NgayXacNhanMat",
    demoTag: "NhanDemo",
    createdAt: "NgayTao",
    CreatedAt: "NgayTao",
    updatedAt: "NgayCapNhat",
    UpdatedAt: "NgayCapNhat",
  },
  publishers: {
    code: "MaNXB",
    name: "TENNXB",
    address: "DIACHI",
    createdAt: "NgayTao",
    CreatedAt: "NgayTao",
  },
  readers: {
    fullName: "HoTen",
    email: "Email",
    Password: "MatKhau",
    password: "MatKhau",
    passwordHash: "MatKhau",
    gender: "Phai",
    dob: "NgaySinh",
    address: "DiaChi",
    phone: "DienThoai",
    avatar: "AnhDaiDien",
    penaltyCount: "SoPhieuPhat",
    isLocked: "TaiKhoanBiKhoa",
    creditScore: "DiemUyTin",
    point: "Diem",
    createdAt: "NgayTao",
    CreatedAt: "NgayTao",
    lastPenaltyReductionMonth: "ThangGiamPhieuCuoi",
    lastPenaltyReducedAt: "NgayGiamPhieuCuoi",
    lastPenaltyReducedBy: "NguoiGiamPhieuCuoi",
    demoTag: "NhanDemo",
  },
  reviews: {
    bookId: "MaSach",
    readerId: "MaDocGia",
    userName: "TenNguoiDanhGia",
    rating: "DiemDanhGia",
    comment: "NoiDung",
    createdAt: "NgayTao",
  },
};

const apiFieldMaps = {
  books: {
    AnhBia: "image",
    TomTat: "description",
    SoLuongNhapBanDau: "qty",
    SoLuotMuon: "borrowCount",
    DiemDanhGia: "rating",
    SoLuotDanhGia: "reviewCount",
    NgayTao: "createdAt",
  },
  employees: {
    MaTaiKhoan: "code",
    Email: "email",
    MatKhau: "Password",
    NgayTao: "CreatedAt",
  },
  loans: {
    NgayHenTra: "dueDate",
    TienCoc: "depositAmount",
    TienPhat: "penaltyAmount",
    TienCocDaKhauTru: "depositApplied",
    TienHoanTra: "refundAmount",
    TienConPhaiThu: "amountDue",
    SoNgayTre: "lateDays",
    PhieuPhat: "penaltySlip",
    PhieuBoiThuong: "lossSlip",
    GiaTriSach: "bookValue",
    NgayXacNhanMat: "lossConfirmedAt",
    NhanDemo: "demoTag",
    NgayTao: "CreatedAt",
    NgayCapNhat: "UpdatedAt",
  },
  publishers: {
    MaNXB: "code",
    NgayTao: "CreatedAt",
  },
  readers: {
    HoTen: "fullName",
    Email: "email",
    MatKhau: "Password",
    AnhDaiDien: "avatar",
    SoPhieuPhat: "penaltyCount",
    TaiKhoanBiKhoa: "isLocked",
    DiemUyTin: "creditScore",
    Diem: "point",
    NgayTao: "CreatedAt",
    ThangGiamPhieuCuoi: "lastPenaltyReductionMonth",
    NgayGiamPhieuCuoi: "lastPenaltyReducedAt",
    NguoiGiamPhieuCuoi: "lastPenaltyReducedBy",
    NhanDemo: "demoTag",
  },
  reviews: {
    MaSach: "bookId",
    MaDocGia: "readerId",
    TenNguoiDanhGia: "userName",
    DiemDanhGia: "rating",
    NoiDung: "comment",
    NgayTao: "createdAt",
  },
};

const embeddedFieldMaps = {
  loans: {
    number: "SoPhieu",
    type: "Loai",
    reason: "LyDo",
    overdueDays: "SoNgayTre",
    finePercent: "PhanTramPhat",
    calculationBasis: "CoSoTinh",
    amount: "SoTien",
    bookValue: "GiaTriSach",
    depositAmount: "TienCoc",
    depositApplied: "TienCocDaKhauTru",
    refundAmount: "TienHoanTra",
    amountDue: "TienConPhaiThu",
    issuedAt: "NgayLap",
    confirmedAt: "NgayXacNhan",
    paymentMethod: "PhuongThucThanhToan",
  },
};

function reverseMap(mapping) {
  return Object.fromEntries(
    Object.entries(mapping).map(([legacyName, storageName]) => [storageName, legacyName])
  );
}

function translateObject(value, mapping) {
  if (!value || typeof value !== "object" || value instanceof Date || Array.isArray(value)) {
    return value;
  }

  const result = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    if (!mapping[key]) result[key] = nestedValue;
  }
  for (const [key, nestedValue] of Object.entries(value)) {
    const targetKey = mapping[key];
    if (targetKey && !Object.prototype.hasOwnProperty.call(result, targetKey)) {
      result[targetKey] = nestedValue;
    }
  }
  return result;
}

function toStorageDocument(collectionName, document) {
  if (!document) return document;
  const mapping = fieldMaps[collectionName] || {};
  const converted = translateObject(document, mapping);
  if (collectionName === "loans") {
    for (const field of ["PhieuPhat", "PhieuBoiThuong"]) {
      if (converted[field]) {
        converted[field] = translateObject(converted[field], embeddedFieldMaps.loans);
      }
    }
  }
  return converted;
}

function toApiDocument(collectionName, document) {
  if (!document) return document;
  const mapping = apiFieldMaps[collectionName] || {};
  const converted = translateObject(document, mapping);
  if (collectionName === "loans") {
    for (const field of ["penaltySlip", "lossSlip"]) {
      if (converted[field]) {
        converted[field] = translateObject(
          converted[field],
          reverseMap(embeddedFieldMaps.loans)
        );
      }
    }
  }
  return converted;
}

module.exports = {
  embeddedFieldMaps,
  fieldMaps,
  toApiDocument,
  toStorageDocument,
};

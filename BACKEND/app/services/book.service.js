// app/services/book.service.js

const { toApiDocument, toStorageDocument } = require("../utils/mongo-field-map");

const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null);

const normalizeBook = (book) => {
  if (!book) return null;
  book = toApiDocument("books", book);

  const title = firstDefined(book.TENSACH, book.tensach, book.title, "");
  const author = firstDefined(book["NGUONGOC/TACGIA"], book.tacgia, book.author, "");
  const price = Number(firstDefined(book.DONGIA, book.dongia, book.price, 0));
  const quantity = Number(firstDefined(book.SOQUYEN, book.soquyen, book.quantity, book.qty, 0));
  const publisherId = firstDefined(book.MANXB, book.manxb, book.publisherId, "");
  const year = firstDefined(book.NAMXUATBAN, book.namxuatban, book.yearOfPublication, "");

  return {
    ...book,
    MASACH: firstDefined(book.MASACH, String(book._id)),
    code: firstDefined(book.code, book.MASACH, String(book._id)),
    TENSACH: title,
    tensach: title,
    title,
    "NGUONGOC/TACGIA": author,
    tacgia: author,
    author,
    DONGIA: price,
    dongia: price,
    price,
    SOQUYEN: quantity,
    soquyen: quantity,
    quantity,
    qty: quantity,
    MANXB: publisherId,
    publisherId,
    NAMXUATBAN: year,
    namxuatban: year,
    yearOfPublication: year,
    reviewCount: Number(book.reviewCount ?? 0),
  };
};

class BookService {
  constructor(db) {
    this.collection = db.collection("books");
    this.publishers = db.collection("publishers");
    this.collection.createIndex({ TENSACH: "text" }).catch(() => {});
  }

  async find(filter = {}) {
    const books = await this.collection.find(filter).toArray();
    return books.map(normalizeBook);
  }

  async findById(id) {
    const book = await this.collection.findOne({ _id: String(id) });
    if (!book) return null;

    const normalizedBook = normalizeBook(book);
    if (!normalizedBook.publisherId) {
      return { ...normalizedBook, publisherName: "" };
    }

    const publisher = await this.publishers.findOne(
      { _id: String(normalizedBook.publisherId) },
      { projection: { TENNXB: 1, TenNXB: 1, name: 1 } }
    );
    return {
      ...normalizedBook,
      publisherName: publisher?.TENNXB ?? publisher?.TenNXB ?? publisher?.name ?? "",
    };
  }

  // Tự động sinh mã sách theo định dạng S0001, S0002...
  async generateBookId() {
    const lastBook = await this.collection.findOne(
      { _id: /^S\d{4}$/ },
      { sort: { _id: -1 } }
    );

    let nextNumber = 1;
    if (lastBook && lastBook._id) {
      const numericPart = lastBook._id.substring(1);
      nextNumber = parseInt(numericPart, 10) + 1;
    }

    return `S${String(nextNumber).padStart(4, "0")}`;
  }

  async create(payload) {
    const bookId = payload._id || payload.MASACH || payload.code || await this.generateBookId();

    const doc = toStorageDocument("books", {
      _id: String(bookId),
      MASACH: String(bookId),
      TENSACH: firstDefined(payload.TENSACH, payload.tensach, payload.title, payload.name, ""),
      DONGIA: Number(firstDefined(payload.DONGIA, payload.dongia, payload.price, 0)),
      SOQUYEN: Number(firstDefined(payload.SOQUYEN, payload.soquyen, payload.quantity, payload.qty, 0)),
      NAMXUATBAN: String(firstDefined(payload.NAMXUATBAN, payload.namxuatban, payload.yearOfPublication, new Date().getFullYear())),
      MANXB: String(firstDefined(payload.MANXB, payload.manxb, payload.publisherId, "")),
      "NGUONGOC/TACGIA": firstDefined(payload["NGUONGOC/TACGIA"], payload.tacgia, payload.author, ""),
      TheLoai: firstDefined(payload.TheLoai, payload.category, ""),
      description: String(payload.description ?? ""),
      image: payload.image ?? "",
      borrowCount: payload.borrowCount !== undefined ? Number(payload.borrowCount) : 0,
      rating: payload.rating !== undefined ? Number(payload.rating) : 5.0,
      reviewCount: payload.reviewCount !== undefined ? Number(payload.reviewCount) : 0,
      createdAt: new Date(),
    });

    await this.collection.insertOne(doc);
    return this.findById(bookId);
  }

  async update(id, payload) {
    const filter = { _id: String(id) };

    const $set = {};
    if (["TENSACH", "tensach", "title", "name"].some((key) => payload[key] !== undefined)) {
      $set.TENSACH = firstDefined(payload.TENSACH, payload.tensach, payload.title, payload.name);
    }
    if (["NGUONGOC/TACGIA", "tacgia", "author"].some((key) => payload[key] !== undefined)) {
      $set["NGUONGOC/TACGIA"] = firstDefined(payload["NGUONGOC/TACGIA"], payload.tacgia, payload.author);
    }
    if (["DONGIA", "dongia", "price"].some((key) => payload[key] !== undefined)) {
      $set.DONGIA = Number(firstDefined(payload.DONGIA, payload.dongia, payload.price));
    }
    if (["SOQUYEN", "soquyen", "quantity", "qty"].some((key) => payload[key] !== undefined)) {
      $set.SOQUYEN = Number(firstDefined(payload.SOQUYEN, payload.soquyen, payload.quantity, payload.qty));
    }
    if (["MANXB", "manxb", "publisherId"].some((key) => payload[key] !== undefined)) {
      $set.MANXB = String(firstDefined(payload.MANXB, payload.manxb, payload.publisherId));
    }
    if (["NAMXUATBAN", "namxuatban", "yearOfPublication"].some((key) => payload[key] !== undefined)) {
      $set.NAMXUATBAN = String(firstDefined(payload.NAMXUATBAN, payload.namxuatban, payload.yearOfPublication));
    }
    if (payload.TheLoai !== undefined || payload.category !== undefined) {
      $set.TheLoai = firstDefined(payload.TheLoai, payload.category);
    }
    if (payload.description !== undefined) {
      $set.description = String(payload.description);
    }
    if (payload.image !== undefined) {
      $set.image = payload.image;
    }

    if (Object.keys($set).length === 0) {
      return this.findById(id);
    }

    const r = await this.collection.updateOne(
      filter,
      { $set: toStorageDocument("books", $set) }
    );
    if (r.matchedCount === 0) return null;
    
    return this.findById(id);
  }                                    

  delete(id) {
    return this.collection.deleteOne({ _id: String(id) });
  }

  async incrementBorrowCount(id) {
    const result = await this.collection.updateOne(
      { _id: String(id) },
      { $inc: { SoLuotMuon: 1 } }
    );
    return result.matchedCount > 0 ? this.findById(id) : null;
  }

  async updateRating(id, newRating) {
    const result = await this.collection.updateOne(
      { _id: String(id) },
      { $set: { DiemDanhGia: Number(newRating) } }
    );
    return result.matchedCount > 0 ? this.findById(id) : null;
  }
}

module.exports = BookService;
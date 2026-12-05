// app/services/publisher.service.js
const { toApiDocument, toStorageDocument } = require("../utils/mongo-field-map");

const normalizePublisher = (publisher) => {
  if (!publisher) return null;
  publisher = toApiDocument("publishers", publisher);

  return {
    ...publisher,
    code: publisher.MaNXB || publisher.MANXB || String(publisher._id),
    name: publisher.TENNXB ?? publisher.TenNXB ?? publisher.name ?? "",
    address: publisher.DIACHI ?? publisher.DiaChi ?? publisher.address ?? "",
    createdAt: publisher.CreatedAt ?? publisher.createdAt ?? null,
  };
};

class PublisherService {
  constructor(db) {
    this.collection = db.collection("publishers");
    this.collection.createIndex({ TENNXB: "text" }).catch(() => {});
  }

  async find(filter = {}) {
    const publishers = await this.collection.find(filter).toArray();
    return publishers.map(normalizePublisher);
  }

  async findById(id) {
    return normalizePublisher(await this.collection.findOne({ _id: String(id) }));
  }

  // Tự động sinh mã NXB (VD: NXB01, NXB02...) nếu không truyền mã thủ công
  async generatePublisherId() {
    const lastPub = await this.collection.findOne(
      { _id: /^NXB\d+$/ },
      { sort: { _id: -1 } }
    );

    let nextNumber = 1;
    if (lastPub && lastPub._id) {
      const numericPart = lastPub._id.substring(3);
      nextNumber = parseInt(numericPart, 10) + 1;
    }

    return `NXB${String(nextNumber).padStart(2, "0")}`;
  }

  async create(payload) {
    const maNXB = payload.MaNXB || payload.code || payload._id || await this.generatePublisherId();
    
    const doc = toStorageDocument("publishers", {
      _id: String(maNXB),
      TENNXB: payload.TENNXB || payload.TenNXB || payload.name || "",
      DIACHI: payload.DIACHI || payload.DiaChi || payload.address || "",
      CreatedAt: new Date(),
    });

    await this.collection.insertOne(doc);
    return this.findById(maNXB);
  }

  async update(id, payload) {
    const filter = { _id: String(id) };
    const $set = {};
    
    if (payload.TENNXB !== undefined || payload.TenNXB !== undefined || payload.name !== undefined) {
      $set.TENNXB = payload.TENNXB ?? payload.TenNXB ?? payload.name;
    }
    if (payload.DIACHI !== undefined || payload.DiaChi !== undefined || payload.address !== undefined) {
      $set.DIACHI = payload.DIACHI ?? payload.DiaChi ?? payload.address;
    }

    if (Object.keys($set).length === 0) {
      return this.findById(id);
    }

    const r = await this.collection.updateOne(
      filter,
      { $set: toStorageDocument("publishers", $set) }
    );
    if (r.matchedCount === 0) return null; // => 404

    return this.findById(id);
  }

  delete(id) {
    return this.collection.deleteOne({ _id: String(id) });
  }
}

module.exports = PublisherService;
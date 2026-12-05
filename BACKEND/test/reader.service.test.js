const test = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const ReaderService = require("../app/services/reader.service");

function createReaderService() {
  let insertedReader;
  const readers = {
    createIndex: () => Promise.resolve(),
    findOne: async (filter, options) => {
      if (filter._id instanceof RegExp) return null;
      if (!insertedReader) return null;
      const reader = { ...insertedReader };
      if (options?.projection?.MatKhau === 0) delete reader.MatKhau;
      return reader;
    },
    insertOne: async (reader) => {
      insertedReader = reader;
    },
  };
  const loans = {
    createIndex: () => Promise.resolve(),
    countDocuments: async () => 0,
    aggregate: () => ({ toArray: async () => [] }),
  };
  const db = {
    collection: (name) => (name === "readers" ? readers : loans),
  };

  return {
    service: new ReaderService(db),
    getInsertedReader: () => insertedReader,
  };
}

test("reader created without a password uses its generated reader ID as password", async () => {
  const { service, getInsertedReader } = createReaderService();
  const reader = await service.create({ fullName: "Nguyen Van A" });

  assert.equal(reader._id, "DG000101");
  assert.equal(await bcrypt.compare("DG000101", getInsertedReader().MatKhau), true);
  assert.equal(reader.MatKhau, undefined);
});

test("an explicitly provided password is preserved", async () => {
  const { service, getInsertedReader } = createReaderService();
  await service.create({ fullName: "Nguyen Van B", Password: "custom-password" });

  assert.equal(await bcrypt.compare("custom-password", getInsertedReader().MatKhau), true);
});

const test = require("node:test");
const assert = require("node:assert/strict");
const { toApiDocument, toStorageDocument } = require("../app/utils/mongo-field-map");

test("book summaries use Vietnamese MongoDB fields and preserve the API field", () => {
  const stored = toStorageDocument("books", {
    description: "Nội dung tóm tắt",
  });

  assert.deepEqual(stored, { TomTat: "Nội dung tóm tắt" });
  assert.deepEqual(toApiDocument("books", stored), {
    description: "Nội dung tóm tắt",
  });
});

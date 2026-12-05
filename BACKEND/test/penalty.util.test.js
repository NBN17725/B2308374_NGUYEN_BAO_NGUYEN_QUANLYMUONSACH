const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateLatePenalty } = require("../app/utils/penalty.util");

test("late penalty is 10% of book price for one day", () => {
  assert.deepEqual(calculateLatePenalty(100000, 1), {
    finePercent: 10,
    amount: 10000,
  });
});

test("late penalty accumulates by 10% of book price per day", () => {
  assert.deepEqual(calculateLatePenalty(100000, 3), {
    finePercent: 30,
    amount: 30000,
  });
});

test("no-late returns no penalty and invalid inputs are rejected", () => {
  assert.deepEqual(calculateLatePenalty(100000, 0), {
    finePercent: 0,
    amount: 0,
  });
  assert.throws(() => calculateLatePenalty(0, 1), /Giá sách không hợp lệ/);
  assert.throws(() => calculateLatePenalty(100000, -1), /Số ngày trễ không hợp lệ/);
});

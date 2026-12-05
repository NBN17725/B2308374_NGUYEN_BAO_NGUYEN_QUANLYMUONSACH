function penaltyTicketConditions() {
  return {
    $or: [
      { PhieuPhat: { $exists: true, $ne: null } },
      { TienPhat: { $gt: 0 } },
    ],
  };
}

function penaltyTicketFilter(readerId) {
  return { MADOCGIA: String(readerId), ...penaltyTicketConditions() };
}

function countPenaltyTickets(loans, readerId) {
  return loans.countDocuments(penaltyTicketFilter(readerId));
}

function effectivePenaltyCount(reader, recordedTickets = 0) {
  const storedCount = reader?.SoPhieuPhat ?? reader?.penaltyCount;
  if (storedCount !== undefined && storedCount !== null) {
    return Math.max(0, Number(storedCount) || 0);
  }
  return recordedTickets;
}

function calculateLatePenalty(bookPrice, lateDays) {
  const days = Number(lateDays);
  if (!Number.isInteger(days) || days < 0) {
    throw new Error("Số ngày trễ không hợp lệ");
  }
  if (days === 0) return { finePercent: 0, amount: 0 };

  const price = Number(bookPrice);
  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("Giá sách không hợp lệ để tính tiền phạt");
  }

  const finePercent = days * 10;
  return {
    finePercent,
    amount: Math.round((price * finePercent) / 100),
  };
}

async function countPenaltyTicketsByReader(loans, readerIds) {
  if (!readerIds.length) return new Map();
  const rows = await loans.aggregate([
    {
      $match: {
        MADOCGIA: { $in: readerIds.map(String) },
        ...penaltyTicketConditions(),
      },
    },
    { $group: { _id: "$MADOCGIA", count: { $sum: 1 } } },
  ]).toArray();
  return new Map(rows.map((row) => [String(row._id), row.count]));
}

module.exports = {
  calculateLatePenalty,
  countPenaltyTickets,
  countPenaltyTicketsByReader,
  effectivePenaltyCount,
  penaltyTicketFilter,
};

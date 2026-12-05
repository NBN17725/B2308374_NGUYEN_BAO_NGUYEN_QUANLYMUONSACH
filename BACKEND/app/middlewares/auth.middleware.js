const jwt = require("jsonwebtoken");
const { getClient, getDb } = require("../../utils/mongodb.util");
const ApiError = require("../api-error");
const {
  countPenaltyTickets,
  effectivePenaltyCount,
} = require("../utils/penalty.util");
const JWT_SECRET = require("../utils/jwt-secret");

module.exports = async (req, _res, next) => {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (!token) return next(new ApiError(401, "Thiếu token"));

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    
    await getClient();
    const db = getDb();
    
    const userId = decoded.id || decoded.sub || decoded._id;
    const collectionNames = {
      reader: ["readers"],
      staff: ["employees"],
      admin: ["employees"],
    }[decoded.role];

    if (!userId || !collectionNames) {
      return next(new ApiError(401, "Token không hợp lệ"));
    }

    let userExists = null;
    for (const collectionName of collectionNames) {
      userExists = await db.collection(collectionName).findOne({
        _id: String(userId),
      });
      if (userExists) break;
    }

    // Nếu tài khoản đã bị admin xóa khỏi database -> từ chối truy cập ngay lập tức
    if (!userExists) {
      return next(new ApiError(401, "Tài khoản không tồn tại hoặc đã bị xóa"));
    }

    if (decoded.role === "reader") {
      const penaltyCount = effectivePenaltyCount(
        userExists,
        await countPenaltyTickets(db.collection("loans"), userId)
      );
      if (penaltyCount >= 5) {
        return next(new ApiError(403, "Tài khoản đã bị khóa do có đủ 5 phiếu phạt"));
      }
    }

    req.user = decoded;
    next();
  } catch (error) {
    return next(new ApiError(401, "Token không hợp lệ hoặc đã hết hạn"));
  }
};
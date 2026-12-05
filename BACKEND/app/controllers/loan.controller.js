// app/controllers/loan.controller.js
const ApiError = require("../api-error");
const { getClient, getDb } = require("../../utils/mongodb.util");
const LoanService = require("../services/loan.service");

function stringifyDoc(doc) {
  if (!doc) return doc;
  return JSON.parse(JSON.stringify(doc));
}

exports.borrow = async (req, res, next) => {
  try {
    const { bookId, MASACH, readerId, MADOCGIA } = req.body || {};
    
    const bId = bookId || MASACH;
    const requestedReaderId = readerId || MADOCGIA;
    const isReader = req.user?.role === "reader";
    const authenticatedReaderId = String(req.user?.sub || "");

    if (
      isReader &&
      requestedReaderId &&
      String(requestedReaderId) !== authenticatedReaderId
    ) {
      return next(new ApiError(403, "Bạn chỉ có thể tạo yêu cầu mượn cho tài khoản của mình"));
    }

    const rId = isReader ? authenticatedReaderId : requestedReaderId;

    // 1. Validation cơ bản
    if (!bId || !rId) {
      return next(new ApiError(400, "Thiếu mã sách (bookId/MASACH) hoặc mã đọc giả (readerId/MADOCGIA)"));
    }
    
    await getClient();
    const service = new LoanService(getDb());
    
    const doc = await service.borrow({
      ...req.body,
      MASACH: bId,
      MADOCGIA: rId,
      initialStatus: isReader ? "pending" : "borrowing",
    });
    
    res.status(201).json(stringifyDoc(doc)); 
  } catch (e) {
    next(new ApiError(400, e.message || "Mượn sách thất bại"));
  }
};

exports.returnBook = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!id) return next(new ApiError(400, "Mã phiếu mượn không hợp lệ"));

    await getClient();
    const service = new LoanService(getDb());
    const doc = await service.returnLoan(id);
    
    if (!doc) {
      return next(new ApiError(404, "Không tìm thấy phiếu mượn hợp lệ để trả"));
    }

    res.json(doc);
  } catch (e) {
    next(new ApiError(400, e.message || "Trả sách thất bại"));
  }
};

exports.markLost = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) return next(new ApiError(400, "Mã phiếu mượn không hợp lệ"));

        await getClient();
        const service = new LoanService(getDb());
        const doc = await service.markLost(id);
        if (!doc) return next(new ApiError(404, "Không tìm thấy phiếu mượn"));
        res.json(doc);
    } catch (error) {
        next(new ApiError(error.statusCode || 500, error.message || "Xác nhận mất sách thất bại"));
    }
};

exports.listAll = async (_req, res, next) => {
  try {
    await getClient();
    const service = new LoanService(getDb());
    const items = await service.listAll();
    res.json(items);
  } catch (e) {
    next(new ApiError(500, "Không lấy được danh sách mượn – trả"));
  }
};

exports.getWeeklyStatistics = async (_req, res, next) => {
  try {
    await getClient();
    const service = new LoanService(getDb());
    res.json(await service.getWeeklyStatistics());
  } catch (error) {
    next(new ApiError(500, error.message || "Không lấy được thống kê lượt mượn theo tuần"));
  }
};

exports.getHistoryByUserId = async (req, res, next) => {
    try {
        const { userId } = req.params;

        if (!userId) {
            return next(new ApiError(400, "Mã đọc giả không hợp lệ"));
        }
        if (req.user?.role === "reader" && String(req.user.sub) !== String(userId)) {
            return next(new ApiError(403, "Bạn chỉ có thể xem lịch sử mượn của mình"));
        }

        await getClient(); 
        const loanService = new LoanService(getDb()); 
        
        const documents = await loanService.findByReaderId(userId);
        return res.send(documents);
    } catch (error) {
        return next(new ApiError(500, "Lỗi Server: " + error.message));
    }
};

exports.delete = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            return next(new ApiError(400, "Mã phiếu mượn không hợp lệ"));
        }

        await getClient();
        const loanService = new LoanService(getDb());

        const loan = await loanService.findById(id);
        if (!loan) return next(new ApiError(404, "Không tìm thấy phiếu mượn"));

        const isStaff = ["admin", "staff"].includes(req.user?.role);
        const isOwnerReader =
          req.user?.role === "reader" &&
          String(loan.MADOCGIA) === String(req.user.sub);
        if (!isStaff && !isOwnerReader) {
            return next(new ApiError(403, "Bạn không có quyền hủy phiếu mượn này"));
        }
        if (isOwnerReader && loan.status !== "pending") {
            return next(new ApiError(403, "Chỉ có thể hủy yêu cầu đang chờ duyệt"));
        }

        const deleted = await loanService.delete(id);
        
        if (!deleted) return next(new ApiError(404, "Không tìm thấy phiếu mượn"));
        return res.send({ message: "Đã hủy phiếu thành công" });
    } catch (error) {
        return next(new ApiError(500, "Lỗi khi hủy phiếu: " + error.message));
    }
};

exports.update = async (req, res, next) => {
    try {
        const { id } = req.params;
        if (!id) {
            return next(new ApiError(400, "Mã phiếu mượn không hợp lệ"));
        }

        if (Object.keys(req.body).length === 0) {
            return next(new ApiError(400, "Dữ liệu cập nhật không được để trống"));
        }

        await getClient();
        const loanService = new LoanService(getDb());

        const updatedDoc = await loanService.update(id, req.body);

        if (!updatedDoc) {
            return next(new ApiError(404, "Không tìm thấy phiếu mượn để cập nhật"));
        }

        return res.send({ message: "Cập nhật thành công", document: updatedDoc });
    } catch (error) {
        return next(new ApiError(400, "Lỗi khi cập nhật phiếu mượn: " + error.message));
    }
};
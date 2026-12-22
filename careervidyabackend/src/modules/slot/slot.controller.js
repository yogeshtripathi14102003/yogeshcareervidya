import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { slotService } from "./slot.service.js";

export const listAvailable = asyncHandler(async (_req, res) => sendSuccess(res, { data: await slotService.listAvailable() }));
export const listAll = asyncHandler(async (_req, res) => sendSuccess(res, { data: await slotService.listAll() }));

export const create = asyncHandler(async (req, res) =>
  created(res, { message: "Slot added successfully", data: await slotService.create(req.body) })
);
export const update = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Slot updated successfully", data: await slotService.update(req.params.id, req.body) })
);
export const remove = asyncHandler(async (req, res) => {
  await slotService.remove(req.params.id);
  sendSuccess(res, { message: "Slot deleted successfully" });
});

export const book = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Slot booked successfully! Awaiting confirmation from our team.", data: await slotService.book(req.params.id, req.body) })
);
export const approve = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Slot approved and confirmation email sent", data: await slotService.approve(req.params.id, req.body) })
);
export const reject = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Booking rejected, seat freed, and student notified", data: await slotService.reject(req.params.id, req.body) })
);

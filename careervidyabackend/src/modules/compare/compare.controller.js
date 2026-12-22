import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../common/utils/ApiResponse.js";
import { compareService } from "./compare.service.js";

export const compare = asyncHandler(async (req, res) => {
  const data = await compareService.universities(req.query.ids);
  sendSuccess(res, { data, extra: { count: data.length } });
});

import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess } from "../../common/utils/ApiResponse.js";
import { reportService } from "./report.service.js";
import { toSpreadsheet, pipePdf } from "./report.export.js";

const fileName = (q, ext) => `report-${q.from && q.to ? "custom" : q.period}-${Date.now()}.${ext}`;
const attach = (res, type, name) => {
  res.setHeader("Content-Type", type);
  res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
};

export const preview = asyncHandler(async (req, res) => sendSuccess(res, { data: await reportService.build(req.query) }));

export const spreadsheet = asyncHandler(async (req, res) => {
  const { body, type, ext } = toSpreadsheet(await reportService.build(req.query), req.query.format || "xlsx");
  attach(res, type, fileName(req.query, ext));
  res.send(body);
});

export const pdf = asyncHandler(async (req, res) => {
  const report = await reportService.build(req.query); // build BEFORE headers, so errors still return JSON
  attach(res, "application/pdf", fileName(req.query, "pdf"));
  pipePdf(report, res);
});

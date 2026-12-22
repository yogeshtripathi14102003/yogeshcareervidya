import { generateReport } from "../../../utilities/reportGenerator.js";

export const reportService = {
  // custom range wins over a period, same as before
  build: ({ period, from, to }) => generateReport(from && to ? { from, to } : { period }),
};

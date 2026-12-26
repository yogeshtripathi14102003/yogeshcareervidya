// `npm run smoke` — boots the Express app WITHOUT a database and checks that
// security-critical routes respond as expected. Used by CI.
process.env.MESSAGING_DRY_RUN = "true";
const { createApp } = await import("../src/app.js");

const server = createApp().listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
const cases = [
  ["GET", "/ping", null, 200],
  ["GET", "/api/v1/callback/all", null, 401],
  ["DELETE", "/api/v1/callback/66aa00000000000000000000", null, 401],
  ["POST", "/api/v1/callback/request", { fullName: "A" }, 400],
  ["POST", "/api/v1/videos/add", { title: "x" }, 401],
  ["POST", "/api/v1/otp/send", { to: "12" }, 400],
  ["POST", "/api/v1/otp/send", { to: "9876543210", channel: "sms" }, 200],
  ["POST", "/api/v1/otp/verify", { to: "9876543210", code: "000000" }, 400],
  ["GET", "/api/v1/employees", null, 401],
  ["GET", "/api/v1/suggest", null, 401],
  ["GET", "/api/v1/suggest/66aa00000000000000000000", null, 401],
  ["POST", "/api/v1/suggest", { course: "x" }, 400],
  ["GET", "/api/v1/suggest/result/nope", null, 400],
  ["POST", "/api/v1/offer", { type: "offer", title: "x" }, 401],
  ["GET", "/api/v1/offer/type/bogus", null, 400],
  ["GET", "/api/v1/offer/not-an-id", null, 400],
  ["POST", "/api/v1/notifications", { title: "x", description: "y" }, 401],
  ["GET", "/api/v1/notifications/66aa00000000000000000000", null, 401],
  ["POST", "/api/v1/getintouch", { name: "A" }, 400],
  ["GET", "/api/v1/getintouch", null, 401],
  ["POST", "/api/v1/banner", {}, 401],
  ["GET", "/api/v1/banner/active?position=SIDEBAR", null, 400],
  ["POST", "/api/v1/ourstudent", {}, 401],
  ["DELETE", "/api/v1/ourstudent/66aa00000000000000000000", null, 401],
  ["PUT", "/api/v1/slot/book/66aa00000000000000000000", { studentName: "A" }, 400],
  ["PUT", "/api/v1/slot/book/not-an-id", {}, 400],
  ["POST", "/api/v1/slot/add", { date: "2030-01-01", time: "10:00" }, 401],
  ["PUT", "/api/v1/slot/admin/reject/66aa00000000000000000000", {}, 401],
  // coupons: admin routes used to be completely open
  ["POST", "/api/v1/coupons", { course: "66aa00000000000000000000", university: "66aa00000000000000000000", discountValue: 100 }, 401],
  ["GET", "/api/v1/coupons", null, 401],
  ["DELETE", "/api/v1/coupons/66aa00000000000000000000", null, 401],
  ["PATCH", "/api/v1/coupons/66aa00000000000000000000/toggle", null, 401],
  ["GET", "/api/v1/coupons/66aa00000000000000000000/usage", null, 401],
  ["POST", "/api/v1/coupons/apply", { code: "CVXXXX" }, 401],
  ["GET", "/api/v1/coupons/public?course=bad", null, 400],
  ["GET", "/api/v1/qa/questions", null, 401],
  ["POST", "/api/v1/qa/questions", { title: "x", body: "y" }, 401],
  ["POST", "/api/v1/addjob", { title: "x" }, 401],
  ["PUT", "/api/v1/addjob/JOB-00001", { title: "x" }, 401],
  ["GET", "/api/v1/addjob/bad$id", null, 400],
  ["POST", "/api/v1/resume", { name: "A" }, 400], // JSON, no resume → validation error (no upload)
  ["GET", "/api/v1/resume", null, 401],
  ["PATCH", "/api/v1/resume/66aa00000000000000000000/status", { status: "Hired" }, 401],
  ["GET", "/api/v1/tickat", null, 401],
  ["PUT", "/api/v1/tickat/66aa00000000000000000000/resolve", {}, 401],
  ["POST", "/api/v1/tickat/notify-all", { message: "x" }, 401],
  ["GET", "/api/v1/admissionfess/all", null, 401],
  ["POST", "/api/v1/admissionfess/bulk-upload", [], 401],
  ["POST", "/api/v1/bulk-upload", [{ state: "X", districts: [] }], 401],
  ["GET", "/api/v1/?ids=66aa00000000000000000000", null, 400], // compare needs 2+
  ["GET", "/api/v1/?ids=a,b", null, 400],
  ["POST", "/api/v1/track", { page: "x".repeat(400) }, 400],
  ["GET", "/api/v1/unique", null, 401],
  ["GET", "/api/v1/total", null, 401],
  ["GET", "/api/v1/visitor/66aa00000000000000000000", null, 401],
  ["PUT", "/api/v1/security-config", { inactivityLimitMinutes: 99999 }, 401],
  ["GET", "/api/v1/employees/stats", null, 401],
  ["POST", "/api/v1/employees/upload", null, 401],
  ["GET", "/api/v1/reports/preview?period=daily", null, 401],
  ["GET", "/api/v1/reports/export/spreadsheet?format=csv&period=daily", null, 401],
];

let failed = 0;
for (const [method, path, body, expected] of cases) {
  const r = await fetch(base + path, { method, headers: { "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const ok = r.status === expected;
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${method} ${path} → ${r.status} (expected ${expected})`);
}
server.close();
process.exit(failed ? 1 : 0);

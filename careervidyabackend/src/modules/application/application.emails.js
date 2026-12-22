import { escapeHtml as e } from "../../common/utils/html.js";

const SUBJECTS = {
  Reviewed: "Your application has been reviewed",
  "Interview Scheduled": "Interview scheduled",
  Rejected: "Update on your application",
  Hired: "Congratulations! You're hired",
  Pending: "Application update",
};

export const statusEmail = (app, status, message) => ({
  to: app.email,
  subject: `${SUBJECTS[status] || "Application update"} — Career Vidya`,
  html: `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
  <div style="background:#05347f;padding:20px 28px"><h2 style="color:#fff;margin:0;font-size:20px">Career Vidya — Careers</h2></div>
  <div style="padding:28px;font-size:14px;color:#334155;line-height:1.6">
    <p>Hi <b>${e(app.name)}</b>,</p>
    <p>Your application status is now: <b>${e(status)}</b>.</p>
    ${message ? `<div style="white-space:pre-line;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 18px">${e(message)}</div>` : ""}
    <p style="color:#64748b">— HR Team, Career Vidya</p>
  </div>
</div>`,
});

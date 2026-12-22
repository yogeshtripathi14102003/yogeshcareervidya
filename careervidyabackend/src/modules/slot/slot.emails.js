// Slot e-mails. Every interpolated value is escaped (names/reasons come from users).
import { escapeHtml as e } from "../../common/utils/html.js";
import { SITE_URL } from "./slot.constants.js";

const shell = (body) => `
<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden">
  <div style="background:#05347f;padding:24px 28px">
    <h2 style="color:#fff;margin:0;font-size:20px">Career Vidya</h2>
    <p style="color:rgba(255,255,255,.8);margin:4px 0 0;font-size:13px">Free Career Counseling</p>
  </div>
  <div style="padding:28px">${body}</div>
  <div style="background:#f8fafc;padding:14px 28px;border-top:1px solid #e2e8f0">
    <p style="font-size:12px;color:#94a3b8;margin:0">© ${new Date().getFullYear()} Career Vidya. All rights reserved.</p>
  </div>
</div>`;

const row = (k, v) => `<tr><td style="padding:6px 0;color:#94a3b8;width:130px">${k}</td><td style="color:#0f172a;font-weight:500">${e(v)}</td></tr>`;

export const approvalEmail = (slot, b) => ({
  to: b.studentEmail,
  subject: "✅ Your Counseling Session is Confirmed — Career Vidya",
  html: shell(`
    <p style="font-size:15px;color:#0f172a">Hi <b>${e(b.studentName)}</b>,</p>
    <p style="font-size:14px;color:#475569;line-height:1.6">Great news! Your free career counseling session has been <b style="color:#16a34a">confirmed</b>.</p>
    <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 20px;margin:16px 0">
      <table style="width:100%;font-size:14px;color:#475569;border-collapse:collapse">
        ${row("Date", slot.date)}${row("Time", slot.time)}${row("Course", b.course)}${row("Specialization", b.branch)}${row("Mode", "Online (link will be shared)")}
      </table>
    </div>
    <p style="font-size:13px;color:#64748b;line-height:1.6">Our expert counselor will call you on <b>${e(b.studentMobile)}</b> at the scheduled time. Please be available and keep your queries ready.</p>
    <p style="font-size:13px;color:#94a3b8">Need to reschedule? Reply to this email or call <b>9289712364</b></p>`),
});

export const rejectionEmail = (slot, b, reason) => ({
  to: b.studentEmail,
  subject: "Your Counseling Request — Career Vidya",
  html: shell(`
    <p style="font-size:15px;color:#0f172a">Hi <b>${e(b.studentName)}</b>,</p>
    <p style="font-size:14px;color:#475569;line-height:1.6">Unfortunately we could not confirm your slot for <b>${e(slot.date)}</b> at <b>${e(slot.time)}</b>.</p>
    ${reason ? `<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:14px 18px;margin:12px 0"><p style="font-size:13px;color:#991b1b;margin:0"><b>Reason:</b> ${e(reason)}</p></div>` : ""}
    <p style="font-size:13px;color:#64748b;line-height:1.6">Please visit our website to book another available slot.</p>
    <a href="${e(SITE_URL)}" style="display:inline-block;background:#c15304;color:#fff;padding:10px 22px;border-radius:8px;font-size:13px;font-weight:500;text-decoration:none">Book Another Slot →</a>`),
});

import { ENDPOINTS } from "@/lib/api";
import { http } from "./http.js";

export const authService = {
  /** Student OTP login/register. purpose: "login" | "register" */
  /** contacts: for sign-up, the student's { email, mobileNumber } so a duplicate is caught before a code is sent. */
  sendOtp: (emailOrPhone, purpose, contacts = {}) => http.post(ENDPOINTS.auth.sendOtp, { emailOrPhone, purpose, ...contacts }),
  verifyOtp: (payload) => http.post(ENDPOINTS.auth.verifyOtp, payload),
  logout: () => http.post(ENDPOINTS.auth.logout),
  adminProfile: () => http.get(ENDPOINTS.auth.me),
  studentProfile: () => http.get(ENDPOINTS.students.me),

  counselorLogin: (credentials) => http.post(ENDPOINTS.counselor.login, credentials),
  counselorForgotPassword: (body) => http.post(ENDPOINTS.counselor.forgotPassword, body),
  counselorResetPassword: (body) => http.post(ENDPOINTS.counselor.resetPassword, body),
};

export default authService;

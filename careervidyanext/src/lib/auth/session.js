// Browser session storage contract — the ONLY code that touches these keys.
// Pages must use useAuth() (or session.isLoggedIn()) instead of reading
// localStorage directly; that's how the "coupon page thinks you're logged out"
// bug happened (it read "token" while login writes "accessToken").
import Cookies from "js-cookie";

const KEYS = { token: "accessToken", user: "authUser", role: "authRole" };
const LEGACY_KEYS = ["admintoken", "usertoken", "user", "token", "authToken", "refreshToken"];
const isBrowser = () => typeof window !== "undefined";

export const roleCookieOptions = () => {
  const isLocal = isBrowser() && ["localhost", "127.0.0.1"].includes(window.location.hostname);
  return { expires: 7, path: "/", secure: !isLocal, sameSite: "lax", domain: isLocal ? undefined : ".careervidya.in" };
};

const read = (k) => (isBrowser() ? localStorage.getItem(k) : null);

export const session = {
  getToken: () => read(KEYS.token),
  setToken: (t) => isBrowser() && localStorage.setItem(KEYS.token, t),
  getRole: () => read(KEYS.role),
  getUser: () => {
    try {
      return JSON.parse(read(KEYS.user) || "null");
    } catch {
      return null;
    }
  },
  isLoggedIn: () => Boolean(read(KEYS.token)),

  save({ accessToken, user, role }) {
    if (!isBrowser()) return;
    localStorage.setItem(KEYS.token, accessToken);
    localStorage.setItem(KEYS.user, JSON.stringify(user));
    localStorage.setItem(KEYS.role, role);
    Cookies.set("userRole", role, roleCookieOptions()); // read by src/middleware.js for route gating only
  },

  saveUser(user) {
    if (isBrowser()) localStorage.setItem(KEYS.user, JSON.stringify(user));
  },

  clear() {
    if (!isBrowser()) return;
    [...Object.values(KEYS), ...LEGACY_KEYS].forEach((k) => localStorage.removeItem(k));
    Cookies.remove("userRole", roleCookieOptions());
    Cookies.remove("userRole", { path: "/" });
    Cookies.remove("admintoken", roleCookieOptions());
    Cookies.remove("usertoken", roleCookieOptions());
  },

  KEYS,
};

export const dashboardPathFor = (role) =>
  role === "admin" || role === "subadmin" ? "/admin" : role === "counselor" ? "/counsellor-dashboard" : "/user";

export default session;

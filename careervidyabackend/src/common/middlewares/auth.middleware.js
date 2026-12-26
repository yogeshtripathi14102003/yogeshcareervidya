// Canonical auth middleware. The legacy file middelware/authMiddleware.js
// re-exports from here, so old routers and new modules share one code path.
import jwt from "jsonwebtoken";
import userModel from "../../../models/user/AuthModel.js";
import counselorModel from "../../../models/counselor/Counselor.js";
import { getSecurityConfig } from "../../../utilities/securityConfig.js";
import { env } from "../../config/env.js";
import { cookieOptions } from "../../config/cors.js";
import { logger } from "../../config/logger.js";
import { effectiveRole } from "../utils/roles.js";

const THROTTLE_LIMIT = 60 * 1000; // update lastActivity at most once per minute
const INACTIVITY_ROLES = new Set(["subadmin", "counselor"]);

const extractToken = (req) => {
  const header = req.headers.authorization;
  return header?.startsWith("Bearer ") ? header.slice(7).trim() : null;
};

const loadPrincipal = async (decoded) => {
  if (decoded.role === "counselor") {
    const counselor = await counselorModel.findById(decoded.id).select("-password -__v").lean();
    if (!counselor) return { error: [401, "User no longer exists"] };
    if (counselor.status && counselor.status !== "active") {
      return { error: [403, "Counselor account is not active"] };
    }
    return { user: { ...counselor, role: "counselor" } };
  }
  const user = await userModel.findById(decoded.id).select("-password -__v").lean();
  if (!user) return { error: [401, "User no longer exists"] };
  return { user: { ...user, role: effectiveRole(user.role) } };
};

// Subadmins/counselors are logged out after the configured idle period.
const enforceInactivity = async (user, res) => {
  if (!INACTIVITY_ROLES.has(user.role)) return true;

  const now = Date.now();
  const lastSeen = user.lastActivity ? new Date(user.lastActivity).getTime() : 0;
  const { inactivityLimitMinutes } = await getSecurityConfig();
  const model = user.role === "counselor" ? counselorModel : userModel;

  if (lastSeen && now - lastSeen > inactivityLimitMinutes * 60 * 1000) {
    await model.updateOne({ _id: user._id }, { $set: { lastActivity: null } });
    res.clearCookie("refreshToken", cookieOptions());
    res.clearCookie("userRole", cookieOptions({ httpOnly: false }));
    res.status(401).json({ msg: "Session expired due to inactivity", code: "INACTIVITY_LOGOUT" });
    return false;
  }
  if (now - lastSeen > THROTTLE_LIMIT) {
    await model.updateOne({ _id: user._id }, { $set: { lastActivity: now } });
  }
  return true;
};

export const authenticate = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (!token) return res.status(401).json({ msg: "Unauthorized: No token found" });

    let decoded;
    try {
      decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
    } catch {
      return res.status(403).json({ msg: "Token expired", code: "TOKEN_EXPIRED" });
    }

    const { user, error } = await loadPrincipal(decoded);
    if (error) return res.status(error[0]).json({ msg: error[1] });

    if (!(await enforceInactivity(user, res))) return;

    req.user = user;
    next();
  } catch (err) {
    logger.error("Auth middleware error", { err: err.message });
    return res.status(500).json({ msg: "Server error" });
  }
};

// Attaches req.user when a valid token is present, but never blocks.
export const optionalAuth = async (req, _res, next) => {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ["HS256"] });
    const { user } = await loadPrincipal(decoded);
    if (user) req.user = user;
  } catch {
    // ignore — treated as anonymous
  }
  next();
};

export default authenticate;

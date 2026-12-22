import { authenticate } from "./auth.middleware.js";

export const ROLES = Object.freeze({
  ADMIN: "admin",
  SUBADMIN: "subadmin",
  COUNSELOR: "counselor",
  USER: "user",
});

export const requireRole = (roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return res.status(403).json({ msg: "Access denied: insufficient role" });
  }
  next();
};

const hasPerms = (req, perms, mode) => {
  if (req.user?.role === ROLES.ADMIN) return true; // super admin bypasses granular checks
  const owned = req.user?.permissions || [];
  return mode === "all" ? perms.every((p) => owned.includes(p)) : perms.some((p) => owned.includes(p));
};

export const requirePermissions = (...perms) => (req, res, next) =>
  hasPerms(req, perms, "all") ? next() : res.status(403).json({ error: "Forbidden: Missing Permissions" });

export const requireAnyPermission = (...perms) => (req, res, next) =>
  hasPerms(req, perms, "any") ? next() : res.status(403).json({ error: "Forbidden: Missing Permissions" });

// Ready-made guard chains — spread them into a route: router.get("/", ...guards.admin, handler)
export const guards = Object.freeze({
  authed: [authenticate],
  admin: [authenticate, requireRole([ROLES.ADMIN, ROLES.SUBADMIN])],
  superAdmin: [authenticate, requireRole([ROLES.ADMIN])],
  staff: [authenticate, requireRole([ROLES.ADMIN, ROLES.SUBADMIN, ROLES.COUNSELOR])],
  counselor: [authenticate, requireRole([ROLES.COUNSELOR])],
  student: [authenticate, requireRole([ROLES.USER])],
});

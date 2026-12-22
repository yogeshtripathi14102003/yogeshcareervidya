import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { couponService as svc } from "./coupon.service.js";

export const listPublic = asyncHandler(async (req, res) => {
  const data = await svc.listPublic(req.query);
  res.set("Cache-Control", "public, max-age=60");
  sendSuccess(res, { data, extra: { count: data.length } });
});

export const list = asyncHandler(async (req, res) => {
  const { data, pagination } = await svc.list(req.query);
  sendSuccess(res, { data, extra: { pagination } });
});

export const listByCourse = asyncHandler(async (req, res) => {
  const data = await svc.listByCourse(req.params.courseId);
  sendSuccess(res, { data, extra: { count: data.length } });
});

export const getById = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.getById(req.params.id) }));
export const create = asyncHandler(async (req, res) => created(res, { message: "Coupon created", data: await svc.create(req.body, req.user?._id) }));
export const update = asyncHandler(async (req, res) => sendSuccess(res, { message: "Coupon updated", data: await svc.update(req.params.id, req.body) }));

export const remove = asyncHandler(async (req, res) => {
  await svc.remove(req.params.id);
  sendSuccess(res, { message: "Coupon deleted" });
});

export const toggle = asyncHandler(async (req, res) => sendSuccess(res, { extra: { isActive: await svc.toggle(req.params.id) } }));

export const usage = asyncHandler(async (req, res) => {
  const { data, pagination } = await svc.usage(req.params.id, req.query);
  sendSuccess(res, { data, extra: { pagination } });
});

export const validate = asyncHandler(async (req, res) => sendSuccess(res, { extra: await svc.quote(req.body, req.user._id) }));
export const apply = asyncHandler(async (req, res) => sendSuccess(res, { extra: await svc.apply(req.body, req.user._id) }));

// Website: check a code typed in the sign-up form / coupons page.
export const lookup = asyncHandler(async (req, res) => sendSuccess(res, { data: await svc.lookup(req.query.code) }));
// Logged-in student: attach a coupon to their profile (and their lead).
export const claim = asyncHandler(async (req, res) =>
  sendSuccess(res, { message: "Coupon applied to your profile", data: await svc.claim(req.body.code, req.user._id) })
);

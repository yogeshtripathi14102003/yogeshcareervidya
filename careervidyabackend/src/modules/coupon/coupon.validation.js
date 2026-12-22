import { z, objectId, optional, formDate } from "../../common/utils/zod.js";

export { idParam } from "../../common/utils/zod.js";

const DISCOUNT_TYPES = ["percentage", "flat"];
const discountType = z.enum(DISCOUNT_TYPES, { error: "discountType percentage ya flat hona chahiye" });
const positive = (label) => z.coerce.number({ error: `${label} sahi number hona chahiye` }).min(1, `${label} kam se kam 1 hona chahiye`);
const positiveInt = (label) => positive(label).int(`${label} poora number hona chahiye`);
// "" / null mean "unlimited / not set"
const nullable = (schema) => z.preprocess((v) => (v === "" ? null : v), schema.nullable().optional()).optional();

export const createSchema = z
  .object({
    course: objectId,
    university: objectId,
    discountType: discountType.default("percentage"),
    discountValue: positive("Discount"),
    maxDiscountAmount: optional(positive("Max discount")),
    usageLimit: nullable(positiveInt("Usage limit")),
    perUserLimit: optional(positiveInt("Per user limit")),
  })
  .refine((v) => v.discountType !== "percentage" || v.discountValue <= 100, { message: "Discount 100 se zyada nahi ho sakta", path: ["discountValue"] });

// code, course, university, usedCount, usedBy are never editable.
export const updateSchema = z
  .object({
    discountType: discountType.optional(),
    discountValue: positive("Discount").optional(),
    maxDiscountAmount: nullable(positive("Max discount")),
    usageLimit: nullable(positiveInt("Usage limit")),
    perUserLimit: positiveInt("Per user limit").optional(),
    validUntil: optional(formDate),
  })
  .refine((v) => Object.keys(v).length > 0, "Update karne ke liye koi valid field nahi mili");

const STATUSES = ["active", "expired", "disabled"];
export const listQuery = z.object({
  course: optional(objectId),
  university: optional(objectId),
  status: optional(z.enum(STATUSES, { error: "status active, expired ya disabled hona chahiye" })),
  search: optional(z.string().trim().max(30)),
  page: optional(z.coerce.number().int().min(1)),
  limit: optional(z.coerce.number().int().min(1).max(100)),
});

export const publicQuery = z.object({
  course: optional(objectId),
  university: optional(objectId),
  limit: optional(z.coerce.number().int().min(1).max(50)),
});

export const pageQuery = z.object({
  page: optional(z.coerce.number().int().min(1)),
  limit: optional(z.coerce.number().int().min(1).max(100)),
});

export const courseParam = z.object({ courseId: objectId });

export const checkoutSchema = z.object({
  code: z.string({ error: "Coupon code required hai" }).trim().toUpperCase().min(4, "Coupon code required hai").max(30),
  courseId: objectId,
  universityId: objectId,
  price: positive("Price"),
  orderId: optional(objectId),
});

const code = z.string({ error: "Coupon code required hai" }).trim().toUpperCase().regex(/^[A-Z0-9-]{4,30}$/, "Please enter a valid coupon code");
export const lookupQuery = z.object({ code });
export const claimSchema = z.object({ code });

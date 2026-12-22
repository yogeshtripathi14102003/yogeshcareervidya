import { Router } from "express";
import { guards } from "../../common/middlewares/role.middleware.js";
import { validate } from "../../common/middlewares/validate.middleware.js";
import { cacheResponse } from "../../common/services/cache.service.js";
import { imageUpload, firstFile } from "../../common/middlewares/upload.middleware.js";
import { ApiError } from "../../common/utils/ApiError.js";
import * as ctrl from "./catalog.controller.js";
import * as v from "./catalog.validation.js";

// /api/v1/catalog — the connected catalog: domains, courses, universities, specializations,
// blogs and coupons, plus search, filters and compare. Writes invalidate these caches.
const router = Router();
const pub = (ttl) => cacheResponse(ttl);
const byId = validate({ params: v.idParam });

// ---------- public
router.get("/search", validate({ query: v.searchQuery }), pub(120), ctrl.searchAll);
router.get("/suggest", validate({ query: v.searchQuery }), pub(120), ctrl.suggestAll);
router.get("/domains", pub(300), ctrl.domains);
router.get("/courses", validate({ query: v.listCoursesQuery }), pub(120), ctrl.courses);
router.get("/universities", validate({ query: v.listUniversitiesQuery }), pub(120), ctrl.universities);
router.get("/specializations", validate({ query: v.listSpecializationsQuery }), pub(120), ctrl.specializations);
router.get("/specializations/paths", pub(300), ctrl.specializationPaths);
router.get("/courses/:slug/graph", validate({ params: v.slugParam }), pub(300), ctrl.courseGraph);
router.get("/courses/:course/specializations/:slug", validate({ params: v.specParams }), pub(300), ctrl.specializationPage);
router.get("/universities/:slug/graph", validate({ params: v.slugParam }), pub(300), ctrl.universityGraph);
router.get("/compare", validate({ query: v.compareQuery }), pub(300), ctrl.compare);
router.get("/blogs/:slug/links", validate({ params: v.slugParam }), pub(300), ctrl.blogLinks);

// ---------- admin
const admin = guards.admin;
router.get("/admin/report", ...admin, ctrl.report);
router.get("/admin/pickers", ...admin, ctrl.pickers);

router.get("/admin/domains", ...admin, ctrl.adminDomains);
router.post("/admin/domains", ...admin, validate({ body: v.domainBody }), ctrl.createDomain);
router.put("/admin/domains/:id", ...admin, byId, validate({ body: v.domainBody.partial() }), ctrl.updateDomain);
router.delete("/admin/domains/:id", ...admin, byId, ctrl.removeDomain);

router.get("/admin/specializations", ...admin, validate({ query: v.adminSpecQuery }), ctrl.adminSpecializations);
router.get("/admin/specializations/:id", ...admin, byId, ctrl.getSpecialization);
router.post("/admin/specializations", ...admin, validate({ body: v.specializationBody }), ctrl.createSpecialization);
router.put("/admin/specializations/:id", ...admin, byId, validate({ body: v.specializationUpdate }), ctrl.updateSpecialization);
router.delete("/admin/specializations/:id", ...admin, byId, ctrl.removeSpecialization);

router.get("/admin/offerings", ...admin, validate({ query: v.offeringQuery }), ctrl.adminOfferings);
router.put("/admin/offerings", ...admin, validate({ body: v.offeringBody }), ctrl.saveOffering);
router.delete("/admin/offerings/:id", ...admin, byId, ctrl.removeOffering);

router.put("/admin/courses/:id/domain", ...admin, byId, validate({ body: v.courseDomainBody }), ctrl.setCourseDomain);
router.get("/admin/pages/:kind/:id", ...admin, validate({ params: v.pageParams }), ctrl.getPage);
router.put("/admin/pages/:kind/:id", ...admin, validate({ params: v.pageParams, body: v.pageBody }), ctrl.savePage);
router.put("/admin/blogs/:id/links", ...admin, byId, validate({ body: v.blogLinksBody }), ctrl.saveBlogLinks);
router.post("/admin/sync/university/:id", ...admin, byId, ctrl.resyncUniversity);
// Page-builder images (cards, image + text, specialization image): one image → its URL.
router.post("/admin/upload-image", ...admin, imageUpload({ folder: "catalog", fields: ["image"], maxFileSizeMB: 3 }), (req, res, next) => {
  const f = firstFile(req, "image");
  if (!f) return next(ApiError.badRequest("Choose an image (jpg, png or webp)"));
  res.status(201).json({ success: true, data: { url: f.path } });
});

export default router;

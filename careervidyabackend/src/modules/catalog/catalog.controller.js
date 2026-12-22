import { asyncHandler } from "../../common/utils/asyncHandler.js";
import { sendSuccess, created } from "../../common/utils/ApiResponse.js";
import { catalogService as svc } from "./catalog.service.js";
import { search, suggest } from "./catalog.search.js";
import * as sync from "./catalog.sync.js";

const ok = (fn) => asyncHandler(async (req, res) => sendSuccess(res, { data: await fn(req) }));
const paged = (fn) => asyncHandler(async (req, res) => {
  const { data, pagination, ...rest } = await fn(req);
  sendSuccess(res, { data, extra: { pagination, ...rest } });
});

// ---------- public
export const searchAll = ok((req) => search(req.query));
export const suggestAll = ok((req) => suggest(req.query));
export const domains = ok(() => svc.domains());
export const courses = paged((req) => svc.listCourses(req.query));
export const universities = paged((req) => svc.listUniversities(req.query));
export const specializations = paged((req) => svc.listSpecializations(req.query));
export const courseGraph = ok((req) => svc.courseGraph(req.params.slug));
export const universityGraph = ok((req) => svc.universityGraph(req.params.slug));
export const specializationPage = ok((req) => svc.specializationPage(req.params.course, req.params.slug));
export const specializationPaths = ok(() => svc.specializationPaths());
export const compare = ok((req) => svc.compare(req.query));
export const blogLinks = ok((req) => svc.blogLinks(req.params.slug));

// ---------- admin
export const report = ok(() => svc.linkReport());
export const pickers = ok(() => svc.pickers());

export const adminDomains = ok(() => svc.adminDomains());
export const createDomain = asyncHandler(async (req, res) => created(res, { message: "Domain created", data: await svc.saveDomain(null, req.body) }));
export const updateDomain = asyncHandler(async (req, res) => sendSuccess(res, { message: "Domain saved", data: await svc.saveDomain(req.params.id, req.body) }));
export const removeDomain = asyncHandler(async (req, res) => { await svc.removeDomain(req.params.id); sendSuccess(res, { message: "Domain deleted" }); });

export const adminSpecializations = paged((req) => svc.adminSpecializations(req.query));
export const getSpecialization = ok((req) => svc.getSpecialization(req.params.id));
export const createSpecialization = asyncHandler(async (req, res) => created(res, { message: "Specialization created", data: await svc.saveSpecialization(null, req.body) }));
export const updateSpecialization = asyncHandler(async (req, res) => sendSuccess(res, { message: "Specialization saved", data: await svc.saveSpecialization(req.params.id, req.body) }));
export const removeSpecialization = asyncHandler(async (req, res) => { await svc.removeSpecialization(req.params.id); sendSuccess(res, { message: "Specialization deleted" }); });

export const adminOfferings = ok((req) => svc.adminOfferings(req.query));
export const saveOffering = asyncHandler(async (req, res) => sendSuccess(res, { message: "Saved — course and university pages updated", data: await sync.saveOffering(req.body) }));
export const removeOffering = asyncHandler(async (req, res) => { await sync.removeOffering(req.params.id); sendSuccess(res, { message: "Removed" }); });

export const getPage = ok((req) => svc.getPage(req.params.kind, req.params.id));
export const savePage = asyncHandler(async (req, res) => sendSuccess(res, { message: "Page saved", data: await svc.savePage(req.params.kind, req.params.id, req.body) }));
export const saveBlogLinks = asyncHandler(async (req, res) => sendSuccess(res, { message: "Links saved", data: await svc.saveBlogLinks(req.params.id, req.body) }));

export const resyncUniversity = ok((req) => sync.syncFromUniversity(req.params.id));
export const setCourseDomain = asyncHandler(async (req, res) => sendSuccess(res, { message: "Domain saved", data: await svc.setCourseDomain(req.params.id, req.body.domain) }));

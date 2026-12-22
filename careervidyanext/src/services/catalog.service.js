// Courses, universities, specializations, blogs, reviews, coupons.
import { ENDPOINTS } from "@/lib/api";
import { http, crud } from "./http.js";

const { course, university, blog, coupons, content, catalog } = ENDPOINTS;
const data = (p) => p.then((r) => r?.data);

/** The connected catalog (search, filters, linked page data, compare) + its admin. */
export const catalogService = {
  search: (params) => data(http.get(catalog.search, params)),
  suggest: (q, params) => data(http.get(catalog.suggest, { q, ...params })),
  domains: () => data(http.get(catalog.domains)),
  courses: (params) => http.get(catalog.courses, params), // { data, pagination }
  universities: (params) => http.get(catalog.universities, params), // { data, facets, course, pagination }
  specializations: (params) => http.get(catalog.specializations, params),
  courseGraph: (slug) => data(http.get(catalog.courseGraph(slug))),
  specialization: (course, slug) => data(http.get(catalog.specialization(course, slug))),
  universityGraph: (slug) => data(http.get(catalog.universityGraph(slug))),
  compare: (ids, course) => data(http.get(catalog.compare, { ids: ids.join(","), ...(course && { course }) })),
  blogLinks: (slug) => data(http.get(catalog.blogLinks(slug))),
  admin: {
    report: () => data(http.get(catalog.admin.report)),
    pickers: () => data(http.get(catalog.admin.pickers)),
    domains: () => data(http.get(catalog.admin.domains)),
    saveDomain: (id, body) => (id ? http.put(catalog.admin.domain(id), body) : http.post(catalog.admin.domains, body)),
    removeDomain: (id) => http.delete(catalog.admin.domain(id)),
    specializations: (params) => http.get(catalog.admin.specializations, params),
    specialization: (id) => data(http.get(catalog.admin.specialization(id))),
    saveSpecialization: (id, body) => (id ? http.put(catalog.admin.specialization(id), body) : http.post(catalog.admin.specializations, body)),
    removeSpecialization: (id) => http.delete(catalog.admin.specialization(id)),
    offerings: (params) => data(http.get(catalog.admin.offerings, params)),
    saveOffering: (body) => http.put(catalog.admin.offerings, body),
    removeOffering: (id) => http.delete(catalog.admin.offering(id)),
    page: (kind, id) => data(http.get(catalog.admin.page(kind, id))),
    savePage: (kind, id, body) => http.put(catalog.admin.page(kind, id), body),
    saveBlogLinks: (id, body) => http.put(catalog.admin.blogLinks(id), body),
    resyncUniversity: (id) => data(http.post(catalog.admin.resyncUniversity(id))),
    setCourseDomain: (id, domain) => http.put(catalog.admin.courseDomain(id), { domain: domain || null }),
    uploadImage: (file) => {
      const fd = new FormData();
      fd.append("image", file);
      return data(http.upload(catalog.admin.uploadImage, fd)).then((d) => d?.url);
    },
  },
};

export const courseService = {
  ...crud({ list: course.root, byId: course.byId }),
  short: () => http.get(course.short),
  bySlug: (slug) => http.get(course.bySlug(slug)),
  search: (q, params) => http.get(course.search, { q, ...params }),
  setUniversities: (id, universities) => http.put(course.universities(id), { universities }),
};

export const universityService = {
  ...crud({ list: university.root, byId: university.byId }),
  bySlug: (slug) => http.get(university.bySlug(slug)),
  /** Light list for dropdowns: [{ _id, name, slug, courses: [names] }] */
  options: () => http.get(university.options).then((r) => r?.data || []),
  search: (q, params) => http.get(university.search, { q, ...params }),
};

export const blogService = {
  ...crud({ list: blog.root, byId: blog.byId }),
  bySlug: (slug) => http.get(blog.bySlug(slug)),
};

export const couponService = {
  public: (params) => http.get(coupons.public, params),
  /** Details of one code (course, university, discount); rejects when invalid/expired. */
  lookup: (code) => http.get(coupons.lookup, { code }).then((r) => r?.data),
  /** Logged-in student: save the coupon on their profile. */
  claim: (code) => http.post(coupons.claim, { code }).then((r) => r?.data),
  // admin
  list: (params) => http.get(coupons.root, params),
  byCourse: (courseId) => http.get(coupons.byCourse(courseId)),
  create: (body) => http.post(coupons.root, body),
  update: (id, body) => http.patch(`${coupons.root}/${id}`, body),
  remove: (id) => http.delete(`${coupons.root}/${id}`),
  toggle: (id) => http.patch(coupons.toggle(id)),
  usage: (id, params) => http.get(coupons.usage(id), params),
  // checkout (logged-in)
  quote: (body) => http.post(`${coupons.root}/validate`, body),
  apply: (body) => http.post(`${coupons.root}/apply`, body),
};

export const reviewService = {
  submit: (payload) => http.post(content.reviews, payload),
  byUniversity: (id) => http.get(content.reviewsByUniversity(id)),
  byCourse: (courseId, universityId) => http.get(content.reviewsByCourse(courseId, universityId)),
};

// Courses, universities, specializations, blogs, reviews, coupons.
import { ENDPOINTS } from "@/lib/api";
import { http, crud } from "./http.js";

const { course, university, blog, coupons, content } = ENDPOINTS;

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

import api from "@/lib/api";
import { ENDPOINTS } from "@/lib/api/endpoints.js";

/** @returns {Promise<import("../types/blog.types.js").BlogListResponse>} */
export const fetchBlogs = async ({ page, limit, search, category } = {}) => {
  const res = await api.get(ENDPOINTS.blog.root, {
    params: { page, limit, search: search || undefined, category: category || undefined },
  });
  return res.data;
};

export const fetchBlogBySlug = async (slug) => {
  const res = await api.get(ENDPOINTS.blog.bySlug(slug));
  return res.data;
};

export const createBlog = async (formData) => {
  const res = await api.post(ENDPOINTS.blog.root, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateBlog = async (id, formData) => {
  const res = await api.put(ENDPOINTS.blog.byId(id), formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const deleteBlog = async (id) => {
  const res = await api.delete(ENDPOINTS.blog.byId(id));
  return res.data;
};

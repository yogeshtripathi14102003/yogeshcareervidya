import { z } from "zod";

export const idParam = z.object({ id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid id") });

const url = z.string().trim().url("Must be a valid URL").max(500);

export const createVideoSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required").max(200),
    description: z.string().trim().max(2000).optional(),
    youtubeUrl: url.optional().or(z.literal("")),
    videoUrl: url.optional().or(z.literal("")),
    category: z.string().trim().max(100).optional(),
    thumbnail: url.optional().or(z.literal("")),
    duration: z.string().trim().max(20).optional(),
  })
  .refine((v) => v.youtubeUrl || v.videoUrl, { message: "YouTube URL or Local URL required", path: ["youtubeUrl"] });

"use client";
// React Query wrappers with consistent error toasts.
//
//   const { data, isLoading } = useApiQuery(["videos"], videoService.list);
//   const save = useApiMutation(videoService.create, { success: "Video added", invalidate: [["videos"]] });
//   save.mutate(form);
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api";

export function useApiQuery(key, fn, options = {}) {
  return useQuery({ queryKey: Array.isArray(key) ? key : [key], queryFn: fn, ...options });
}

export function useApiMutation(fn, { success, error: errorMsg, invalidate = [], onSuccess, onError, silent = false, ...options } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (data, vars, ctx) => {
      await Promise.all(invalidate.map((k) => qc.invalidateQueries({ queryKey: k })));
      if (success && !silent) toast.success(typeof success === "function" ? success(data) : success);
      onSuccess?.(data, vars, ctx);
    },
    onError: (err, vars, ctx) => {
      if (!silent) toast.error(errorMsg || err?.userMessage || getErrorMessage(err));
      onError?.(err, vars, ctx);
    },
    ...options,
  });
}

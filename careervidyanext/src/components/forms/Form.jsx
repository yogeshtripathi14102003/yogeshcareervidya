"use client";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api";

export default function Form({ schema, defaultValues, onSubmit, children, className = "space-y-4", resetOnSuccess = false, ...rest }) {
  const methods = useForm({
    resolver: schema ? zodResolver(schema) : undefined,
    defaultValues,
    mode: "onTouched",
  });

  const handle = methods.handleSubmit(async (values) => {
    try {
      await onSubmit?.(values, methods);
      if (resetOnSuccess) methods.reset(defaultValues);
    } catch (err) {
      // Backend validation (validate.middleware) returns { errors: [{ field, message }] }
      const fieldErrors = err?.response?.data?.errors;
      if (Array.isArray(fieldErrors)) {
        fieldErrors.forEach(({ field, message }) => field && methods.setError(field, { message }));
      }
      toast.error(getErrorMessage(err));
    }
  });

  return (
    <FormProvider {...methods}>
      <form onSubmit={handle} noValidate className={className} {...rest}>
        {children}
      </form>
    </FormProvider>
  );
}

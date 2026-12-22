"use client";
// Design-system form fields wired to react-hook-form via context.
// Same look everywhere: label, input, hint, error — accessible by default.
import { useId, useRef } from "react";
import { useFormContext, Controller } from "react-hook-form";
import Button from "@/components/ui/Button.jsx";

const base =
  "w-full rounded-lg border bg-white text-sm text-slate-800 placeholder:text-slate-400 outline-none transition " +
  "focus:ring-2 disabled:bg-slate-50 disabled:text-slate-400";
const ok = "border-slate-300 focus:border-primary focus:ring-primary-light";
const bad = "border-red-400 focus:border-red-500 focus:ring-red-100";

const getError = (errors, name) => name.split(".").reduce((o, k) => o?.[k], errors)?.message;

export function FieldShell({ id, label, required, hint, error, children, className = "" }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-red-600">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function TextField({ name, label, hint, required, className, icon, type = "text", ...props }) {
  const id = useId();
  const { register, formState: { errors } } = useFormContext();
  const error = getError(errors, name);
  return (
    <FieldShell id={id} label={label} hint={hint} required={required} error={error} className={className}>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>}
        <input
          id={id}
          type={type}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${base} ${error ? bad : ok} py-2.5 ${icon ? "pl-9 pr-3" : "px-3"}`}
          {...register(name)}
          {...props}
        />
      </div>
    </FieldShell>
  );
}

export function TextareaField({ name, label, hint, required, className, rows = 4, ...props }) {
  const id = useId();
  const { register, formState: { errors } } = useFormContext();
  const error = getError(errors, name);
  return (
    <FieldShell id={id} label={label} hint={hint} required={required} error={error} className={className}>
      <textarea id={id} rows={rows} aria-invalid={!!error} className={`${base} ${error ? bad : ok} px-3 py-2.5`} {...register(name)} {...props} />
    </FieldShell>
  );
}

export function SelectField({ name, label, hint, required, className, options = [], placeholder = "Select…", ...props }) {
  const id = useId();
  const { register, formState: { errors } } = useFormContext();
  const error = getError(errors, name);
  return (
    <FieldShell id={id} label={label} hint={hint} required={required} error={error} className={className}>
      <select id={id} aria-invalid={!!error} className={`${base} ${error ? bad : ok} px-3 py-2.5`} {...register(name)} {...props}>
        {placeholder !== null && <option value="">{placeholder}</option>}
        {options.map((o) => {
          const { value, label: l } = typeof o === "string" ? { value: o, label: o } : o;
          return <option key={value} value={value}>{l}</option>;
        })}
      </select>
    </FieldShell>
  );
}

/** Indian mobile number with fixed +91 prefix; stores the 10 digits only. */
export function PhoneField({ name = "mobileNumber", label = "Mobile number", required = true, className, prefix = "+91", ...props }) {
  const id = useId();
  const { register, formState: { errors } } = useFormContext();
  const error = getError(errors, name);
  return (
    <FieldShell id={id} label={label} required={required} error={error} className={className}>
      <div className={`flex overflow-hidden rounded-lg border ${error ? "border-red-400" : "border-slate-300"} focus-within:ring-2 ${error ? "focus-within:ring-red-100" : "focus-within:border-primary focus-within:ring-primary"}`}>
        <span className="flex items-center bg-slate-50 px-3 text-sm text-slate-600 border-r border-slate-200">{prefix}</span>
        <input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          placeholder="98765 43210"
          aria-invalid={!!error}
          className="w-full px-3 py-2.5 text-sm outline-none"
          {...register(name, { setValueAs: (v) => String(v || "").replace(/\D/g, "").slice(-10) })}
          {...props}
        />
      </div>
    </FieldShell>
  );
}

/** 6-box OTP input with paste + auto-advance support. Works inside <Form> via `name`. */
export function OtpField({ name = "otp", length = 6, label = "Verification code", className }) {
  const { control } = useFormContext();
  const refs = useRef([]);
  const id = useId();
  return (
    <Controller
      name={name}
      control={control}
      render={({ field, fieldState }) => {
        const value = String(field.value || "").replace(/\D/g, "").slice(0, length);
        const setAt = (i, d) => {
          const next = d ? (value.slice(0, i) + d + value.slice(i + 1)).slice(0, length) : value.slice(0, i) + value.slice(i + 1);
          field.onChange(next);
        };
        const chars = Array.from({ length }, (_, i) => value[i] || "");
        return (
          <FieldShell id={id} label={label} error={fieldState.error?.message} className={className}>
            <div className="flex gap-2" onPaste={(e) => {
              const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
              if (digits) {
                e.preventDefault();
                field.onChange(digits);
                refs.current[Math.min(digits.length, length - 1)]?.focus();
              }
            }}>
              {chars.map((c, i) => (
                <input
                  key={i}
                  id={i === 0 ? id : undefined}
                  ref={(el) => (refs.current[i] = el)}
                  inputMode="numeric"
                  autoComplete={i === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Digit ${i + 1}`}
                  value={c}
                  onChange={(e) => {
                    const d = e.target.value.replace(/\D/g, "").slice(-1);
                    setAt(i, d);
                    if (d) refs.current[i + 1]?.focus();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Backspace" && !c) refs.current[i - 1]?.focus();
                  }}
                  className={`h-11 w-11 rounded-lg border text-center text-lg font-semibold outline-none focus:ring-2 ${fieldState.error ? bad : ok}`}
                />
              ))}
            </div>
          </FieldShell>
        );
      }}
    />
  );
}

export function SubmitButton({ children = "Submit", className = "w-full", ...props }) {
  const { formState: { isSubmitting } } = useFormContext();
  return (
    <Button type="submit" size="lg" loading={isSubmitting} className={className} {...props}>
      {children}
    </Button>
  );
}

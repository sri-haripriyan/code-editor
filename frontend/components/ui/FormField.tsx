import React from "react";
import { cn } from "@/lib/utils";

export interface FormFieldProps extends React.HTMLAttributes<HTMLDivElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  required,
  className,
  children,
  ...props
}) => {
  return (
    <div className={cn("flex flex-col gap-1.5", className)} {...props}>
      {label && (
        <label className="text-xs font-semibold uppercase tracking-wider text-slate-400 select-none">
          {label}
          {required && <span className="text-red-450 ml-1 text-red-500">*</span>}
        </label>
      )}
      {children}
      {error && (
        <p className="text-xs font-medium text-red-400 select-none">
          {error}
        </p>
      )}
    </div>
  );
};

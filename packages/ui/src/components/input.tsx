import * as React from 'react';
import { cn } from '@ofs/utils';

export const Label: React.FC<React.LabelHTMLAttributes<HTMLLabelElement>> = ({
  className,
  ...props
}) => (
  <label
    className={cn(
      'text-xs font-bold uppercase tracking-[0.08em] text-[#101010]',
      className
    )}
    {...props}
  />
);

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasError?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, hasError, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full h-11 px-3.5 text-sm bg-white text-[#101010] placeholder:text-[#737373] border rounded-[2px] transition-colors focus:outline-none',
        hasError
          ? 'border-[#D90429] focus:border-[#D90429]'
          : 'border-neutral-300 focus:border-[#101010]',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export interface SelectProps
  extends React.SelectHTMLAttributes<HTMLSelectElement> {
  hasError?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, hasError, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full h-11 px-3 text-sm bg-white text-[#101010] border rounded-[2px] transition-colors focus:outline-none cursor-pointer',
        hasError
          ? 'border-[#D90429] focus:border-[#D90429]'
          : 'border-neutral-300 focus:border-[#101010]',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  hasError?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, hasError, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full p-3.5 text-sm bg-white text-[#101010] placeholder:text-[#737373] border rounded-[2px] transition-colors focus:outline-none',
        hasError
          ? 'border-[#D90429] focus:border-[#D90429]'
          : 'border-neutral-300 focus:border-[#101010]',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

interface FormFieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  error,
  hint,
  required,
  children,
}) => (
  <div className="flex flex-col gap-1.5">
    <Label htmlFor={htmlFor}>
      {label}
      {required && <span className="text-[#D90429] ml-0.5">*</span>}
    </Label>
    {children}
    {error ? (
      <p className="text-xs font-medium text-[#D90429]" role="alert">
        {error}
      </p>
    ) : hint ? (
      <p className="text-xs text-[#525252]">{hint}</p>
    ) : null}
  </div>
);

interface RadioOption {
  value: string;
  label: string;
  description?: string;
  badge?: string;
}

interface RadioGroupProps {
  name: string;
  value: string;
  onChange: (value: string) => void;
  options: RadioOption[];
}

export const RadioGroup: React.FC<RadioGroupProps> = ({
  name,
  value,
  onChange,
  options,
}) => (
  <div className="grid gap-2.5">
    {options.map((opt) => {
      const checked = value === opt.value;
      return (
        <label
          key={opt.value}
          className={cn(
            'flex items-start gap-3 p-3.5 border rounded-[2px] cursor-pointer transition-colors',
            checked
              ? 'border-[#101010] bg-[#F5F5F5]'
              : 'border-neutral-300 bg-white hover:border-neutral-500'
          )}
        >
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={checked}
            onChange={() => onChange(opt.value)}
            className="mt-0.5 accent-[#D90429]"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#101010]">
                {opt.label}
              </span>
              {opt.badge && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 bg-[#FFB703] text-[#101010]">
                  {opt.badge}
                </span>
              )}
            </div>
            {opt.description && (
              <p className="text-xs text-[#525252] mt-0.5">{opt.description}</p>
            )}
          </div>
        </label>
      );
    })}
  </div>
);

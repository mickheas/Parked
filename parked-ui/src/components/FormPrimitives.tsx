import React from 'react';

// ── Input ────────────────────────────────────────────────────────────────────

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  error?: boolean;
}

export function Input({ icon, iconRight, error, className = '', style, ...props }: InputProps) {
  const baseClass = icon ? 'input-with-icon' : 'input';
  const errorStyle = error
    ? { borderColor: 'var(--alert)', boxShadow: '0 0 0 3px rgba(239,68,68,0.12)' }
    : {};

  return (
    <div className="relative">
      {icon && (
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-faint)] pointer-events-none">
          {icon}
        </span>
      )}
      <input
        {...props}
        className={`${baseClass} ${className}`}
        style={{ ...errorStyle, ...style }}
      />
      {iconRight && (
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--ink-faint)]">
          {iconRight}
        </span>
      )}
    </div>
  );
}

// ── Label ────────────────────────────────────────────────────────────────────

export function Label({ children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className="label" {...props}>
      {children}
    </label>
  );
}

// ── Field (label + input wrapper) ────────────────────────────────────────────

interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}

export function Field({ label, hint, error, children }: FieldProps) {
  return (
    <div className="field">
      {label && <Label>{label}</Label>}
      {children}
      {error && (
        <p className="text-[12px] mt-1" style={{ color: 'var(--alert)' }}>{error}</p>
      )}
      {!error && hint && (
        <p className="text-[11px] mt-1" style={{ color: 'var(--ink-faint)' }}>{hint}</p>
      )}
    </div>
  );
}

// ── Textarea ─────────────────────────────────────────────────────────────────

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function Textarea({ error, className = '', style, ...props }: TextareaProps) {
  const errorStyle = error
    ? { borderColor: 'var(--alert)', boxShadow: '0 0 0 3px rgba(239,68,68,0.12)' }
    : {};
  return (
    <textarea
      {...props}
      className={`input h-auto py-2 resize-y ${className}`}
      style={{ minHeight: '80px', ...errorStyle, ...style }}
    />
  );
}

// ── Select ───────────────────────────────────────────────────────────────────

export function Select({ className = '', ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`input cursor-pointer ${className}`}
    />
  );
}

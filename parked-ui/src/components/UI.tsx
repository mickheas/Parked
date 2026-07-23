import React from 'react';
import { X } from 'lucide-react';

// ── Card ─────────────────────────────────────────────────────────────────────

interface CardProps {
  children: React.ReactNode;
  className?: string;
  subtle?: boolean;
  style?: React.CSSProperties;
  onClick?: () => void;
}

export function Card({ children, className = '', subtle = false, style, onClick }: CardProps) {
  return (
    <div
      className={`${subtle ? 'card-subtle' : 'card'} ${className}`}
      style={style}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
    >
      {children}
    </div>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
  fullScreen?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'max-w-md',
  fullScreen = false,
}: ModalProps) {
  if (!open) return null;

  return (
    <div
      className="modal-backdrop animate-fade-in"
      onMouseDown={onClose}
    >
      <div
        className={`modal-panel ${maxWidth} ${fullScreen ? 'w-full h-full max-w-none rounded-none' : 'w-full'} animate-slide-up`}
        onMouseDown={e => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1 rounded-[var(--radius-sm)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--surface-sunken)] transition"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        {/* Header */}
        {(title || description) && (
          <div className="mb-5 pr-6">
            {title && (
              <h2 className="text-[16px] font-semibold" style={{ color: 'var(--ink)' }}>
                {title}
              </h2>
            )}
            {description && (
              <p className="text-[13px] mt-1" style={{ color: 'var(--ink-muted)' }}>
                {description}
              </p>
            )}
          </div>
        )}

        {/* Content */}
        {children}
      </div>
    </div>
  );
}

// ── Divider ──────────────────────────────────────────────────────────────────

export function Divider({ className = '' }: { className?: string }) {
  return <hr className={`divider ${className}`} />;
}

// ── Empty state ───────────────────────────────────────────────────────────────

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center gap-3">
      {icon && (
        <div style={{ color: 'var(--ink-faint)', opacity: 0.5 }}>
          {icon}
        </div>
      )}
      <p className="text-[14px] font-medium" style={{ color: 'var(--ink)' }}>{title}</p>
      {description && (
        <p className="text-[13px]" style={{ color: 'var(--ink-muted)' }}>{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ── Spinner ───────────────────────────────────────────────────────────────────

export function Spinner({ size = 24 }: { size?: number }) {
  return (
    <div
      className="spinner"
      style={{ width: size, height: size, borderWidth: 2 }}
    />
  );
}

// ── LoadingPage ───────────────────────────────────────────────────────────────

export function LoadingPage() {
  return (
    <div className="flex h-[60vh] items-center justify-center">
      <Spinner size={28} />
    </div>
  );
}

// ── ErrorBanner ───────────────────────────────────────────────────────────────

export function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="alert-error">
      <span>{message}</span>
    </div>
  );
}

// ── SuccessBanner ─────────────────────────────────────────────────────────────

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div className="alert-success">
      <span>{message}</span>
    </div>
  );
}

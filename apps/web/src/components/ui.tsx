'use client';

import React from 'react';
import { X } from 'lucide-react';

export function Card({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-2xl border border-[#D6DDD4] bg-white p-4 shadow-[0_2px_10px_rgba(20,33,26,0.04)] sm:p-5 ${className}`}
    >
      {children}
    </section>
  );
}

export function Badge({
  children,
  tone = 'green',
}: {
  children: React.ReactNode;
  tone?: 'green' | 'orange' | 'red' | 'blue' | 'gray' | 'gold';
}) {
  const styles: Record<string, string> = {
    green: 'bg-[#E4F5EB] text-[#155E34] border-[#BFE6CE]',
    orange: 'bg-[#FDEEE4] text-[#B34F15] border-[#F6CFB5]',
    red: 'bg-[#FCE8E6] text-[#A42218] border-[#F4C4BE]',
    blue: 'bg-[#E8F1FD] text-[#174EA6] border-[#C4DBF9]',
    gray: 'bg-[#EFF2EA] text-[#4A5B52] border-[#D6DDD4]',
    gold: 'bg-[#FAF3DC] text-[#8A6500] border-[#EAD694]',
  };
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[0.78rem] font-bold leading-snug ${styles[tone]}`}
    >
      {children}
    </span>
  );
}

export function BigButton({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  disabled = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  variant?: 'primary' | 'secondary' | 'accent' | 'outline' | 'danger';
  disabled?: boolean;
  className?: string;
}) {
  const styles: Record<string, string> = {
    primary:
      'bg-[#1B5E3A] text-white hover:bg-[#124229] active:scale-[0.99] shadow-sm',
    secondary:
      'bg-[#E6F2EB] text-[#124229] hover:bg-[#CFE6D8] active:scale-[0.99]',
    accent:
      'bg-[#D96B27] text-white hover:bg-[#BE5B1D] active:scale-[0.99] shadow-sm',
    outline:
      'border-2 border-[#B6C3B3] bg-white text-[#14211A] hover:bg-[#EFF2EA]',
    danger:
      'bg-[#FCE8E6] text-[#B42318] border border-[#F4C4BE] hover:bg-[#F8D4D0]',
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex min-h-[3.1rem] cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[0.95rem] font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#D6DDD4] pb-3">
          <h2 className="text-[1.15rem] font-extrabold text-[#14211A]">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#EFF2EA] text-[#14211A] hover:bg-[#DFE5D8]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[0.9rem] font-bold text-[#14211A]"
    >
      {children}
    </label>
  );
}

export const inputClassName =
  'w-full min-h-[3rem] rounded-xl border-2 border-[#C8D2C5] bg-white px-3.5 py-2.5 text-[0.95rem] font-medium text-[#14211A] placeholder:text-[#78887F] focus:border-[#1B5E3A] focus:outline-none';

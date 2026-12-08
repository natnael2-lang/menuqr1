"use client";

import { Flame, Leaf, Star, X } from "lucide-react";
import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import type { Tag } from "@/lib/types";
import { useT } from "@/lib/i18n";

type Variant = "primary" | "turmeric" | "outline" | "ghost" | "danger" | "darkOutline";

const base =
  "inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-paper hover:bg-leaf",
  turmeric: "bg-turmeric text-ink hover:bg-[#ffc44d]",
  outline: "border border-ink/20 text-ink hover:bg-ink/5",
  darkOutline: "border border-paper/30 text-paper hover:bg-paper/10",
  ghost: "text-ink hover:bg-ink/5",
  danger: "text-chili hover:bg-chili/10",
};

export const buttonClass = (variant: Variant = "primary", extra = "") =>
  `${base} ${variants[variant]} ${extra}`;

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}

export function IconButton({
  label,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex size-10 cursor-pointer items-center justify-center rounded-full text-ink/70 transition-colors hover:bg-ink/5 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40 ${className}`}
      {...props}
    />
  );
}

export const inputCls =
  "h-12 w-full rounded-xl border border-mist bg-white px-4 text-base text-ink placeholder:text-muted/60 focus:border-leaf focus:outline-none";
export const textareaCls =
  "min-h-24 w-full rounded-xl border border-mist bg-white px-4 py-3 text-base text-ink placeholder:text-muted/60 focus:border-leaf focus:outline-none";

export function Field({
  label,
  hint,
  optional,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const { t } = useT();
  return (
    <div className={className}>
      <label className="block">
        <span className="mb-1.5 flex items-baseline gap-2 text-sm font-semibold">
          {label}
          {optional && <span className="font-normal text-muted">{t("optional")}</span>}
        </span>
        {children}
      </label>
      {hint && <p className="mt-1.5 text-sm text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-chili/10 px-4 py-3 text-sm font-medium text-chili">
      {children}
    </p>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useT();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="m-0 mt-auto max-h-[92vh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-paper p-0 text-ink sm:m-auto sm:max-w-xl sm:rounded-3xl"
    >
      {open && (
        <div className="p-5 sm:p-7">
          <div className="mb-5 flex items-start justify-between gap-4">
            <h2 className="font-display text-2xl">{title}</h2>
            <IconButton label={t("close")} onClick={onClose} className="-mr-2 -mt-1">
              <X size={20} />
            </IconButton>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors ${
        checked ? "bg-leaf" : "bg-ink/20"
      }`}
    >
      <span
        className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-[left] ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

const tagStyle: Record<Tag, string> = {
  fasting: "bg-turmeric-soft text-[#6b4a00]",
  vegetarian: "bg-leaf-soft text-leaf",
  spicy: "bg-chili/10 text-chili",
  popular: "bg-ink text-paper",
};

export function TagChip({ tag }: { tag: Tag }) {
  const { t } = useT();
  const Icon = tag === "spicy" ? Flame : tag === "vegetarian" ? Leaf : tag === "popular" ? Star : null;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tagStyle[tag]}`}
    >
      {Icon && <Icon size={12} aria-hidden="true" />}
      {t(`tag_${tag}`)}
    </span>
  );
}

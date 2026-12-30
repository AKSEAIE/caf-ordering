import type { ComponentProps } from "react";

const VARIANTS = {
  primary: "bg-ink text-white hover:bg-ink-hover",
  secondary: "border border-line-strong bg-white text-ink hover:bg-wash",
  danger: "bg-alert text-white hover:bg-alert-hover",
  success: "bg-go text-white hover:bg-go-hover",
  // On the dark top bar.
  bar: "border border-white/50 text-white hover:bg-ink-hover",
} as const;

const SIZES = {
  md: "min-h-11 px-4 text-base",
  lg: "min-h-14 px-5 text-lg",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: keyof typeof SIZES = "md",
  extra = "",
) {
  return `inline-flex items-center justify-center gap-2 rounded font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

type Props = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
};

export function Button({ variant, size, className = "", type = "button", ...props }: Props) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

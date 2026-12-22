import type { ComponentProps } from "react";

// Button variants from the Figma "Components" frame.
const VARIANTS = {
  primary: "bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-300",
  secondary: "border border-neutral-300 bg-white text-neutral-900 hover:bg-neutral-50 disabled:text-neutral-400",
  danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300",
  success: "bg-green-600 text-white hover:bg-green-700 disabled:bg-green-300",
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
  return `inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${extra}`;
}

type Props = ComponentProps<"button"> & {
  variant?: ButtonVariant;
  size?: keyof typeof SIZES;
};

export function Button({ variant, size, className = "", type = "button", ...props }: Props) {
  return <button type={type} className={buttonClasses(variant, size, className)} {...props} />;
}

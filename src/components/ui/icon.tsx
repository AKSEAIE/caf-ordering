// The app's own icons: 24px grid, 2px stroke, drawn in the text colour.
const PATHS = {
  check: "M4 12.5 9.5 18 20 6.5",
  cross: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  back: "M20 12H4M10 6l-6 6 6 6",
  next: "M9 5l7 7-7 7",
  bell: "M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",
  cash: "M2 6h20v12H2zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M5.5 12h.01M18.5 12h.01",
  card: "M6 2h12v20H6zM9 5.5h6v4H9zM9.5 13.5h.01M12 13.5h.01M14.5 13.5h.01M9.5 17.5h.01M12 17.5h.01M14.5 17.5h.01",
  scooter:
    "M5.5 15a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18.5 15a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8 17.5h6.5c.3-2.5 1-4 2.5-5.5L14.5 5H12M3 13c.5-1.5 2-2 3.5-2H11l2 6.5M4 8h6",
  phone: "M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z",
  book: "M5 3h14v18H5zM9 3v18M12.5 8H16M12.5 12H16",
  download: "M12 4v11M7 10.5l5 5 5-5M4 20h16",
  pin: "M12 21s-7-6.5-7-11.5a7 7 0 0 1 14 0C19 14.5 12 21 12 21zM12 7.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
  menu: "M4 6h10M4 12h10M4 18h10M18 6h2M18 12h2M18 18h2",
  repeat: "M4 11V9a3 3 0 0 1 3-3h12M16 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H5M8 21l-3-3 3-3",
  qr: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 20h2",
} as const;

export type IconName = keyof typeof PATHS;

// Direction icons point the reading way, so they flip in Arabic and Urdu.
const FLIPS: ReadonlySet<IconName> = new Set(["back", "next", "scooter"]);

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className={`shrink-0 ${FLIPS.has(name) ? "rtl:-scale-x-100" : ""} ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

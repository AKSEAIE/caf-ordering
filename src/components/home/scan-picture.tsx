// A phone reading a cafeteria's poster: same line style as the icons.
export function ScanPicture() {
  return (
    <svg viewBox="0 0 240 132" aria-hidden className="h-auto w-full max-w-72 self-center text-ink">
      {/* The poster, under a striped awning */}
      <rect x="22" y="22" width="92" height="106" rx="4" className="fill-white stroke-ink" strokeWidth="3" />
      <path d="M14 6h108v18H14z" className="fill-ink" />
      <path d="M30 6h15v18H30zM60 6h16v18H60zM91 6h15v18H91z" className="fill-white" />
      <path d="M14 6h108v18H14z" fill="none" stroke="currentColor" strokeWidth="3" />
      <Code x={42} y={40} size={52} />
      <path d="M44 106h48M54 116h28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      {/* The phone, with the same code on its screen */}
      <rect x="158" y="18" width="62" height="110" rx="9" className="fill-ink" />
      <rect x="164" y="28" width="50" height="88" rx="3" className="fill-white" />
      <Code x={175} y={56} size={28} />
      <path
        d="M170 60v-9h9M208 60v-9h-9M170 80v9h9M208 80v9h-9"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M124 70h24" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 8" />
    </svg>
  );
}

// Looks like a QR code, but doesn't scan.
function Code({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 13 13">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M0 0h5v5H0zM1 1v3h3V1zM8 0h5v5H8zM9 1v3h3V1zM0 8h5v5H0zM1 9v3h3V9zM2 2h1v1H2zM10 2h1v1h-1zM2 10h1v1H2zM6 0h1v2H6zM6 3h1v3H6zM0 6h2v1H0zM3 6h2v1H3zM8 6h1v2H8zM10 6h3v1h-3zM6 8h1v2H6zM8 9h2v1H8zM11 8h1v2h-1zM6 11h2v2H6zM9 11h1v2H9zM11 11h2v1h-2z"
      />
    </svg>
  );
}

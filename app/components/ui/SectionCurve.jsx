/**
 * Soft curved edge between two sections of different colour.
 * `from` is the colour above, `to` the colour below. Decorative only.
 */
export default function SectionCurve({ from, to, flip = false }) {
  const d = flip
    ? "M0 0h1440v34C1180 82 900 96 720 70S260 20 0 58z"
    : "M0 0h1440v58C1180 20 900 44 720 70S260 92 0 34z";
  return (
    <div aria-hidden="true" style={{ background: to }} className="-mt-px">
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="section-curve" style={{ color: from }}>
        <path d={d} fill="currentColor" />
      </svg>
    </div>
  );
}

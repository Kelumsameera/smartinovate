/**
 * Small decorative illustration per service (aria-hidden). Abstract shapes only:
 * they suggest the kind of work, never a client system or a result.
 */
const C = { cyan: "#00BFE7", blue: "#0878D1", green: "#00B86B", lime: "#70D600", line: "rgb(255 255 255 / 0.22)", soft: "rgb(255 255 255 / 0.08)" };

const art = {
  "custom-software-development": (
    <>
      <rect x="18" y="14" width="124" height="72" rx="8" fill={C.soft} stroke={C.line} />
      <path d="M48 40 36 50l12 10M112 40l12 10-12 10" stroke={C.cyan} strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M86 34 74 66" stroke={C.green} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  "web-development": (
    <>
      <rect x="14" y="14" width="132" height="74" rx="8" fill={C.soft} stroke={C.line} />
      <path d="M14 28h132" stroke={C.line} />
      <circle cx="24" cy="21" r="2.5" fill={C.cyan} /><circle cx="32" cy="21" r="2.5" fill={C.green} />
      <rect x="24" y="38" width="62" height="8" rx="4" fill={C.blue} />
      <rect x="24" y="52" width="44" height="5" rx="2.5" fill={C.line} />
      <rect x="96" y="38" width="40" height="38" rx="5" fill={C.cyan} opacity="0.35" />
      <rect x="24" y="66" width="30" height="10" rx="5" fill={C.green} />
    </>
  ),
  "mobile-app-development": (
    <>
      <rect x="58" y="6" width="44" height="88" rx="10" fill={C.soft} stroke={C.line} />
      <rect x="74" y="11" width="12" height="3" rx="1.5" fill={C.line} />
      <rect x="64" y="22" width="32" height="20" rx="4" fill={C.blue} />
      {[50, 62, 74].map((y) => <rect key={y} x="64" y={y} width="32" height="7" rx="3.5" fill={C.line} />)}
      <circle cx="122" cy="30" r="10" fill={C.green} opacity="0.5" /><circle cx="36" cy="66" r="8" fill={C.cyan} opacity="0.5" />
    </>
  ),
  "ecommerce-solutions": (
    <>
      {[20, 62, 104].map((x, i) => (
        <g key={x}>
          <rect x={x} y="16" width="36" height="52" rx="6" fill={C.soft} stroke={C.line} />
          <rect x={x + 6} y="22" width="24" height="22" rx="4" fill={[C.blue, C.cyan, C.green][i]} opacity="0.7" />
          <rect x={x + 6} y="50" width="18" height="4" rx="2" fill={C.line} />
        </g>
      ))}
      <path d="M58 80h44" stroke={C.green} strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  "erp-pos-systems": (
    <>
      <rect x="16" y="14" width="128" height="72" rx="8" fill={C.soft} stroke={C.line} />
      {[0, 1, 2, 3].map((r) => [0, 1, 2].map((c) => (
        <rect key={`${r}${c}`} x={26 + c * 40} y={24 + r * 15} width="32" height="9" rx="2" fill={r === 0 ? C.blue : C.line} opacity={r === 0 ? 0.9 : 1} />
      )))}
    </>
  ),
  "industrial-automation": (
    <>
      <circle cx="58" cy="52" r="22" fill="none" stroke={C.cyan} strokeWidth="6" strokeDasharray="8 6" />
      <circle cx="58" cy="52" r="8" fill={C.cyan} />
      <circle cx="104" cy="40" r="14" fill="none" stroke={C.green} strokeWidth="5" strokeDasharray="6 5" />
      <circle cx="104" cy="40" r="5" fill={C.green} />
      <path d="M20 86h120" stroke={C.line} strokeWidth="2" />
    </>
  ),
  "iot-home-automation": (
    <>
      <rect x="62" y="34" width="36" height="32" rx="6" fill={C.soft} stroke={C.cyan} />
      {[40, 50, 60].map((y) => <path key={y} d={`M62 ${y}h-8M98 ${y}h8`} stroke={C.cyan} strokeWidth="2" />)}
      {[[24, 20], [136, 22], [26, 82], [134, 80]].map(([x, y]) => (
        <g key={x + y}><path d={`M80 50 ${x} ${y}`} stroke={C.line} strokeDasharray="3 4" /><circle cx={x} cy={y} r="6" fill={C.green} /></g>
      ))}
    </>
  ),
  "cloud-solutions": (
    <>
      <path d="M46 66a18 18 0 0 1 3-35 24 24 0 0 1 45-6 18 18 0 0 1 20 41z" fill={C.soft} stroke={C.cyan} strokeWidth="2" />
      {[56, 80, 104].map((x) => <path key={x} d={`M${x} 66v16`} stroke={C.line} strokeWidth="2" />)}
      {[56, 80, 104].map((x, i) => <rect key={x} x={x - 9} y="82" width="18" height="8" rx="2" fill={[C.blue, C.green, C.cyan][i]} />)}
    </>
  ),
  "it-consulting": (
    <>
      <circle cx="80" cy="50" r="34" fill={C.soft} stroke={C.line} />
      <path d="m80 26 9 24-9 24-9-24z" fill={C.cyan} opacity="0.8" />
      <path d="m80 50 9 24-9-24" fill={C.green} />
      {[[120, 22], [132, 70], [30, 30]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill={C.blue} />)}
    </>
  ),
  "ai-solutions": (
    <>
      {[[30, 30], [30, 70], [80, 20], [80, 50], [80, 80], [130, 40], [130, 64]].map(([x, y], i, a) => (
        <g key={i}>
          {i < 2 && a.slice(2, 5).map(([x2, y2]) => <path key={x2 + y2} d={`M${x} ${y}L${x2} ${y2}`} stroke={C.line} />)}
          {i >= 2 && i < 5 && a.slice(5).map(([x2, y2]) => <path key={x2 + y2} d={`M${x} ${y}L${x2} ${y2}`} stroke={C.line} />)}
        </g>
      ))}
      {[[30, 30], [30, 70], [80, 20], [80, 50], [80, 80], [130, 40], [130, 64]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i >= 5 ? 7 : 5.5} fill={i >= 5 ? C.green : i >= 2 ? C.cyan : C.blue} />
      ))}
    </>
  ),
  "network-monitoring": (
    <>
      <rect x="66" y="10" width="28" height="14" rx="3" fill={C.blue} />
      {[26, 80, 134].map((x) => (
        <g key={x}>
          <path d={`M80 24V38H${x}V52`} stroke={C.line} fill="none" />
          <rect x={x - 12} y="52" width="24" height="12" rx="3" fill={C.soft} stroke={C.cyan} />
        </g>
      ))}
      <path d="M14 86c14-12 22 6 34-4s18-14 30 0 22 2 34-6 20 2 34 4" stroke={C.green} strokeWidth="2.5" fill="none" />
    </>
  ),
  "learning-management-systems": (
    <>
      <path d="m80 18 54 22-54 22-54-22z" fill={C.soft} stroke={C.cyan} strokeWidth="2" />
      <path d="M50 52v16c0 8 60 8 60 0V52" stroke={C.cyan} strokeWidth="2" fill="none" />
      <path d="M128 42v26" stroke={C.green} strokeWidth="3" strokeLinecap="round" />
      <rect x="30" y="80" width="100" height="6" rx="3" fill={C.line} />
      <rect x="30" y="80" width="64" height="6" rx="3" fill={C.green} />
    </>
  ),
};

export default function ServiceVisual({ slug, className = "" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 100" className={className} fill="none">
      {art[slug] ?? art["custom-software-development"]}
    </svg>
  );
}

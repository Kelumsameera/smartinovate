import {
  Code2, Globe, Smartphone, ShoppingCart, Boxes, Factory, Cpu, Cloud, Compass,
  GraduationCap, Activity, Building2, ShieldCheck, Layers, Users, Eye, LifeBuoy,
  Search, ClipboardList, PenTool, Terminal, FlaskConical, Rocket, Wrench, Sparkles, Network,
} from "lucide-react";

const map = {
  code: Code2, globe: Globe, smartphone: Smartphone, cart: ShoppingCart, boxes: Boxes,
  factory: Factory, cpu: Cpu, cloud: Cloud, compass: Compass, graduation: GraduationCap,
  activity: Activity, building: Building2, shield: ShieldCheck, layers: Layers, users: Users,
  eye: Eye, support: LifeBuoy, search: Search, clipboard: ClipboardList, pen: PenTool,
  terminal: Terminal, flask: FlaskConical, rocket: Rocket, wrench: Wrench,
  sparkles: Sparkles, network: Network,
};

const accents = {
  blue: "from-brand-blue/12 to-brand-cyan/10 text-brand-blue ring-brand-blue/15",
  cyan: "from-brand-cyan/15 to-brand-blue/8 text-[#0583a0] ring-brand-cyan/25",
  green: "from-brand-emerald/14 to-brand-lime/10 text-brand-emerald-dark ring-brand-emerald/20",
  navy: "from-navy-900/10 to-brand-blue/8 text-navy-800 ring-navy-900/12",
};

export function Icon({ name, className = "size-5", ...props }) {
  const Cmp = map[name] || Code2;
  return <Cmp aria-hidden="true" className={className} strokeWidth={1.75} {...props} />;
}

/** Rounded tile used for service and feature icons. */
export function IconTile({ name, accent = "blue", size = "md" }) {
  const dims = size === "lg" ? "size-14 rounded-2xl" : "size-12 rounded-xl";
  const icon = size === "lg" ? "size-7" : "size-6";
  return (
    <span className={`inline-flex shrink-0 items-center justify-center bg-linear-to-br ring-1 ${dims} ${accents[accent] || accents.blue}`}>
      <Icon name={name} className={icon} />
    </span>
  );
}

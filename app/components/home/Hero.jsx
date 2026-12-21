import { ArrowRight, Check, Cpu, Factory, Gauge, Radio } from "lucide-react";
import TrackedLink from "@/app/components/TrackedLink";
import { Laptop, Monitor, Phone, Screen } from "@/app/components/ui/Devices";
import HeroScene from "./HeroScene";
import { shot } from "@/app/lib/projects";

const highlights = ["Software & web platforms", "Mobile apps", "IoT & industrial automation"];

// Real screens from SmartInnovate projects (see app/lib/projects.js for sources and notes).
const screens = {
  monitor: shot("network-vision-enterprise", "floor-plan"),
  laptop: shot("gate-pass-management-system", "dashboard"),
  phone: shot("learning-management-system", "mobile-home", "phone"),
  twin: shot("network-vision-enterprise", "digital-twin"),
};

/** Capability chips for industrial work. Labels only: no readings or results are implied. */
const industrial = [
  { icon: Cpu, label: "PLC" },
  { icon: Radio, label: "Gateways" },
  { icon: Gauge, label: "Sensors" },
  { icon: Factory, label: "Production" },
];

/** `content` (optional) comes from Admin > Website and overrides the default copy. */
export default function Hero({ content }) {
  return (
    <section className="on-dark relative isolate overflow-hidden bg-navy-950 pt-32 pb-16 text-white sm:pt-36 lg:pt-44 lg:pb-28">
      {/* Static backdrop: always present, and the only backdrop without WebGL */}
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(60rem_40rem_at_75%_35%,rgb(8_120_209/0.35),transparent_60%),radial-gradient(40rem_30rem_at_10%_90%,rgb(0_184_107/0.18),transparent_60%)]" />
        <div className="grid-pattern-dark absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_60%_40%,black,transparent_70%)]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-b from-transparent to-navy-950" />
      </div>

      <div className="container-site grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-8">
        <div className="relative z-10 hero-enter">
          <p className="eyebrow">{content?.eyebrow || "Intelligent Innovation Solutions"}</p>
          <h1 className="mt-4 text-[2.35rem] leading-[1.08] font-extrabold text-white sm:text-5xl lg:text-[3.5rem]">
            {content?.title ? content.title : <>Building <span className="text-gradient">Intelligent Digital Solutions</span> for Modern Businesses</>}
          </h1>
          <p className="on-dark-muted mt-6 max-w-xl text-lg leading-relaxed sm:text-xl">
            {content?.subtitle ||
              "We design and develop powerful software, websites, mobile applications, IoT systems, and industrial automation solutions tailored to your business."}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <TrackedLink href="/get-started" event="quote_start" params={{ location: "hero" }} className="btn btn-primary">
              Request a Free Consultation <ArrowRight aria-hidden="true" className="size-4" />
            </TrackedLink>
            <TrackedLink href="/projects" className="btn btn-ghost-light">
              Explore Our Projects
            </TrackedLink>
          </div>
          <ul className="on-dark-muted mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            {highlights.map((h) => (
              <li key={h} className="flex items-center gap-2">
                <Check aria-hidden="true" className="size-4 text-brand-emerald" /> {h}
              </li>
            ))}
          </ul>
        </div>

        {/* Device composition. Same layout at every width, scaled to fit; minor panels drop on small screens. */}
        <HeroScene>
          <div className="hero-rig mx-auto aspect-[10/8.4] w-full max-w-[40rem] lg:max-w-none">
            <div aria-hidden="true" className="hero-glow absolute top-[10%] left-[20%] h-[70%] w-[70%]" />

            <div className="hero-layer hero-enter absolute top-0 right-0 w-[80%]" style={{ "--z": "0px", "--p": 0.6, "--d": "150ms" }}>
              <Monitor
                shot={screens.monitor}
                alt="SmartInnovate Network Vision Enterprise floor plan designer, shown with a fictional demo site"
                sizes="(min-width: 1024px) 520px, 78vw"
                priority
                glass="16/9.4"
              />
            </div>

            <div className="hero-layer hero-enter absolute bottom-[3%] left-0 w-[64%]" style={{ "--z": "90px", "--p": 1.4, "--d": "350ms" }}>
              <Laptop
                shot={screens.laptop}
                alt="Enterprise Gate Pass Management System dashboard with development test data"
                sizes="(min-width: 1024px) 400px, 62vw"
              />
            </div>

            <div className="hero-layer hero-enter absolute right-[3%] bottom-0 w-[21%]" style={{ "--z": "150px", "--p": 2.2, "--d": "550ms" }}>
              <Phone shot={screens.phone} alt="Sipsara Knowledge Hub learning platform on a phone" sizes="(min-width: 1024px) 140px, 21vw" />
            </div>

            <div aria-hidden="true" className="hero-layer hero-enter absolute top-[4%] left-[-2%] hidden w-[30%] sm:block" style={{ "--z": "120px", "--p": 2.6, "--d": "750ms" }}>
              <div className="hero-panel">
                <Screen shot={screens.twin} alt="" sizes="200px" className="aspect-[16/9] object-cover" />
                <p className="px-3 py-2 text-[11px] font-semibold text-slate-200">3D digital twin · Network Vision</p>
              </div>
            </div>

            <div className="hero-layer hero-enter absolute top-[-6%] right-[-3%] hidden w-[31%] md:block" style={{ "--z": "200px", "--p": 3, "--d": "900ms" }}>
              <div className="hero-panel p-3">
                <p className="text-[11px] font-semibold tracking-wide text-slate-300 uppercase">Industrial &amp; IoT</p>
                <ul className="mt-2 grid grid-cols-2 gap-1.5">
                  {industrial.map(({ icon: I, label }) => (
                    <li key={label} className="flex items-center gap-1.5 rounded-md bg-white/6 px-2 py-1.5 text-[11px] text-slate-100 ring-1 ring-white/10">
                      <I aria-hidden="true" className="size-3.5 text-brand-cyan" /> {label}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </HeroScene>
      </div>
    </section>
  );
}

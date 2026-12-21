import Link from "next/link";
import { db } from "@/app/lib/server/db";
import { portalContext } from "@/app/lib/server/portal";
import { PageHeader, Panel, Pill, Progress, Empty, fmtDate, Filters } from "@/app/components/app/ui";

export const metadata = { title: "My projects" };
const STATUSES = ["PLANNING", "DESIGN", "DEVELOPMENT", "TESTING", "CLIENT_REVIEW", "DEPLOYMENT", "COMPLETED", "ON_HOLD", "CANCELLED"];

export default async function MyProjects({ searchParams }) {
  const { customer } = await portalContext("/portal/projects");
  const sp = await searchParams;
  const status = STATUSES.includes(sp.status) ? sp.status : undefined;
  const projects = await db.project.findMany({
    where: { customerId: customer.id, deletedAt: null, status: status || { not: "DRAFT" }, ...(sp.q ? { name: { contains: String(sp.q).slice(0, 80), mode: "insensitive" } } : {}) },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <>
      <PageHeader title="My projects" crumbs={[{ label: "Portal", href: "/portal" }, { label: "Projects" }]} />
      <Panel pad={false}>
        <Filters q={sp.q} selects={[{ name: "status", label: "Status", value: status, options: STATUSES }]} />
        {projects.length ? (
          <ul className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <li key={p.id}>
                <Link href={`/portal/projects/${p.id}`} className="block h-full rounded-[1.25rem] border border-black/5 p-5 transition hover:-translate-y-0.5 hover:shadow-lg dark:border-white/10">
                  <div className="flex items-start justify-between gap-3"><p className="font-semibold">{p.name}</p><Pill status={p.status} /></div>
                  <p className="mt-1 text-xs text-slate-500">{p.code} · {p.category || "Project"}</p>
                  <div className="mt-4"><Progress value={p.progress} /></div>
                  <p className="mt-3 text-xs text-slate-500">Start {fmtDate(p.startDate)} · Due {fmtDate(p.dueDate)}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : <Empty title="No projects found" text="Projects we deliver for you are listed here." />}
      </Panel>
    </>
  );
}

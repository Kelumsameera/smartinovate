import { notFound } from "next/navigation";
import { db } from "@/app/lib/server/db";
import { requirePage } from "@/app/lib/server/session";
import { PageHeader, Panel, Pill } from "@/app/components/app/ui";
import BlogForm from "../BlogForm";

export const metadata = { title: "Edit post" };

export default async function EditPost({ params }) {
  await requirePage("content.write", "/admin/blog");
  const { id } = await params;
  const [post, media] = await Promise.all([db.blogPost.findUnique({ where: { id } }), db.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: 100 })]);
  if (!post) notFound();
  return (
    <>
      <PageHeader title={post.title} crumbs={[{ label: "Admin", href: "/admin" }, { label: "Blog", href: "/admin/blog" }, { label: post.title }]} actions={<><Pill status={post.status} /><a className="btn btn-sm btn-secondary" target="_blank" rel="noopener" href={`/blog/${post.slug}${post.status === "PUBLISHED" ? "" : "?preview=1"}`}>{post.status === "PUBLISHED" ? "View live" : "Preview draft"}</a></>} />
      <Panel className="max-w-4xl"><BlogForm post={post} media={media} /></Panel>
    </>
  );
}

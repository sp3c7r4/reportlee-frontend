import { BlogPreview } from "@/components/admin/blog-preview";

export default async function AdminPreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BlogPreview id={id} />;
}

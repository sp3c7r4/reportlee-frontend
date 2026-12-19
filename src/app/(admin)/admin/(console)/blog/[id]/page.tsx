import { BlogEditor } from "@/components/admin/blog-editor";

export default async function AdminPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BlogEditor id={id} />;
}

import { remove } from "@/lib/api";

export async function DELETE(request: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const { id } = await ctx.params;
  return remove(request, "post", id);
}

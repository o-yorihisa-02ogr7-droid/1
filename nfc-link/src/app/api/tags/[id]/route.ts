import { assertSameOriginMutation, isAuthenticated } from "@/lib/auth";
import { deleteTag, updateTag } from "@/lib/tags";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const blocked = assertSameOriginMutation(request);
  if (blocked) return blocked;
  if (!(await isAuthenticated())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  let body: { label?: string; destinationUrl?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  const result = await updateTag(id, {
    label: String(body.label ?? ""),
    destinationUrl: String(body.destinationUrl ?? ""),
  });
  if (result.error || !result.tag) {
    return Response.json({ error: result.error ?? "更新に失敗しました" }, { status: 400 });
  }
  return Response.json(
    { tag: result.tag },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function DELETE(request: Request, { params }: Params) {
  const blocked = assertSameOriginMutation(request);
  if (blocked) return blocked;
  if (!(await isAuthenticated())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const result = await deleteTag(id);
  if (result.error) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  return new Response(null, {
    status: 204,
    headers: { "cache-control": "private, no-store" },
  });
}

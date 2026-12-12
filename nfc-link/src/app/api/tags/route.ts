import { assertSameOriginMutation, isAuthenticated } from "@/lib/auth";
import { createTag, listTags } from "@/lib/tags";

export async function GET() {
  if (!(await isAuthenticated())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const tags = await listTags();
  return Response.json(
    { tags },
    { headers: { "cache-control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const blocked = assertSameOriginMutation(request);
  if (blocked) return blocked;
  if (!(await isAuthenticated())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { label?: string; destinationUrl?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  const result = await createTag({
    label: String(body.label ?? ""),
    destinationUrl: String(body.destinationUrl ?? ""),
  });
  if (result.error || !result.tag) {
    return Response.json({ error: result.error ?? "作成に失敗しました" }, { status: 400 });
  }
  return Response.json(
    { tag: result.tag },
    { status: 201, headers: { "cache-control": "private, no-store" } },
  );
}

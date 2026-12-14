import { recordTapAndGetDestination } from "@/lib/tags";

type Params = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { code } = await params;
  const destination = await recordTapAndGetDestination(code.toLowerCase());
  if (!destination) {
    return new Response(
      `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>かざリンク</title><style>body{font-family:system-ui,sans-serif;background:#eef6f3;color:#12352c;display:grid;place-items:center;min-height:100vh;margin:0;padding:24px;text-align:center}h1{font-size:1.4rem;margin:0 0 .5rem}p{opacity:.75;margin:0}</style></head><body><div><h1>このタグは未設定です</h1><p>管理画面でリンクを登録してください。</p></div></body></html>`,
      {
        status: 404,
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "no-store",
        },
      },
    );
  }

  return Response.redirect(destination, 302);
}

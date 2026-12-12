import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  assertSameOriginMutation,
  createSessionToken,
  getAdminPassword,
  passwordsMatch,
} from "@/lib/auth";

export async function POST(request: Request) {
  const blocked = assertSameOriginMutation(request);
  if (blocked) return blocked;

  if (!(await getAdminPassword())) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD が未設定です。公開アプリのシークレットを設定してください。" },
      { status: 503 },
    );
  }

  let body: { password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "不正なリクエストです" }, { status: 400 });
  }

  if (!(await passwordsMatch(String(body.password ?? "")))) {
    return NextResponse.json({ error: "パスワードが違います" }, { status: 401 });
  }

  const token = await createSessionToken();
  if (!token) {
    return NextResponse.json({ error: "ログインに失敗しました" }, { status: 503 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

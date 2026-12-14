"use client";

import { useState, type FormEvent } from "react";

type Props = {
  samplePasswordHint: string | null;
};

export function LoginForm({ samplePasswordHint }: Props) {
  const [password, setPassword] = useState(samplePasswordHint ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || "ログインに失敗しました");
        return;
      }
      window.location.reload();
    } catch {
      setError("通信に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="animate-rise-delay flex w-full max-w-md flex-col gap-4">
      {samplePasswordHint ? (
        <p className="rounded-xl border border-sun/40 bg-sun/20 px-4 py-3 text-sm text-ink-soft">
          ローカル試用モードです。パスワードは{" "}
          <code className="font-mono">{samplePasswordHint}</code> です。公開時はシークレット{" "}
          <code className="font-mono">ADMIN_PASSWORD</code> を設定してください。
        </p>
      ) : null}
      <label className="flex flex-col gap-2 text-sm text-ink-soft">
        管理パスワード
        <input
          className="field"
          type="password"
          name="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </label>
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <button className="btn btn-primary" type="submit" disabled={busy}>
        {busy ? "確認中…" : "管理画面を開く"}
      </button>
    </form>
  );
}

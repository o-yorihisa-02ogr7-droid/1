"use client";

import { useMemo, useState, type FormEvent } from "react";
import type { Tag } from "@/lib/tags";

type Props = {
  initialTags: Tag[];
  sampleMode: boolean;
};

function tagUrl(code: string): string {
  if (typeof window === "undefined") return `/t/${code}`;
  return `${window.location.origin}/t/${code}`;
}

export function AdminDashboard({ initialTags, sampleMode }: Props) {
  const [tags, setTags] = useState(initialTags);
  const [label, setLabel] = useState("");
  const [destinationUrl, setDestinationUrl] = useState("https://");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const countLabel = useMemo(() => `${tags.length} 件のタグ`, [tags.length]);

  async function refresh() {
    const res = await fetch("/api/tags", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { tags: Tag[] };
    setTags(data.tags);
  }

  async function onCreate(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/tags", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label, destinationUrl }),
      });
      const data = (await res.json()) as { tag?: Tag; error?: string };
      if (!res.ok || !data.tag) {
        setError(data.error || "作成に失敗しました");
        return;
      }
      setTags((prev) => [data.tag!, ...prev]);
      setLabel("");
      setDestinationUrl("https://");
      setMessage(`タグ「${data.tag.code}」を作成しました。下のNFC用URLをタグに書き込んでください。`);
      setCopiedCode(data.tag.code);
    } catch {
      setError("通信に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  async function onSave(tag: Tag, nextLabel: string, nextUrl: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch(`/api/tags/${tag.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ label: nextLabel, destinationUrl: nextUrl }),
      });
      const data = (await res.json()) as { tag?: Tag; error?: string };
      if (!res.ok || !data.tag) {
        setError(data.error || "更新に失敗しました");
        return;
      }
      setTags((prev) => prev.map((item) => (item.id === tag.id ? data.tag! : item)));
      setMessage("リンク先を更新しました。NFCタグの書き換えは不要です。");
    } catch {
      setError("通信に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(tag: Tag) {
    if (!window.confirm(`タグ「${tag.label || tag.code}」を削除しますか？`)) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/tags/${tag.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(data?.error || "削除に失敗しました");
        return;
      }
      setTags((prev) => prev.filter((item) => item.id !== tag.id));
      setMessage("タグを削除しました");
    } catch {
      setError("通信に失敗しました");
    } finally {
      setBusy(false);
    }
  }

  async function copyUrl(code: string) {
    const url = tagUrl(code);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setMessage("NFC用URLをコピーしました");
    } catch {
      setError("コピーに失敗しました。URLを手動で選択してください。");
    }
  }

  async function logout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.reload();
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-5 py-10 sm:px-8">
      <header className="animate-rise flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-display text-sm tracking-[0.22em] text-leaf uppercase">KazaLink</p>
          <h1 className="font-display mt-2 text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
            かざリンク
          </h1>
          <p className="mt-3 max-w-xl text-ink-soft">
            NFCタグには短い固定URLだけ書き込み、飛び先はこの画面からいつでも変更できます。
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-ink-soft">{countLabel}</span>
          <button className="btn btn-ghost" type="button" onClick={() => void logout()}>
            ログアウト
          </button>
        </div>
      </header>

      {sampleMode ? (
        <p className="animate-rise-delay rounded-xl border border-sun/40 bg-sun/20 px-4 py-3 text-sm text-ink-soft">
          サンプルデータ環境です。公開後は Postgres に保存され、パスワードは
          <code className="mx-1 font-mono">ADMIN_PASSWORD</code>
          で保護されます。
        </p>
      ) : null}

      <section className="panel animate-rise-delay p-6 sm:p-8">
        <h2 className="font-display text-2xl text-ink">新しいタグを作る</h2>
        <p className="mt-2 text-sm text-ink-soft">
          作成後に表示される <code className="font-mono">/t/xxxx</code> を NFC タグへ書き込みます。
        </p>
        <form onSubmit={onCreate} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-2 text-sm text-ink-soft sm:col-span-1">
            ラベル（任意）
            <input
              className="field"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="名刺 / 玄関 / チラシ"
              maxLength={80}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm text-ink-soft sm:col-span-1">
            飛び先URL
            <input
              className="field"
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              placeholder="https://example.com"
              required
            />
          </label>
          <div className="sm:col-span-2">
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "作成中…" : "タグを作成"}
            </button>
          </div>
        </form>
        {message ? <p className="mt-4 text-sm text-leaf-deep">{message}</p> : null}
        {error ? <p className="mt-4 text-sm text-red-700">{error}</p> : null}
      </section>

      <section className="animate-rise-delay-2 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl text-ink">登録済みタグ</h2>
          <button className="btn btn-ghost" type="button" onClick={() => void refresh()}>
            再読み込み
          </button>
        </div>

        {tags.length === 0 ? (
          <p className="panel px-6 py-10 text-ink-soft">まだタグがありません。上のフォームから作成してください。</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {tags.map((tag) => (
              <TagRow
                key={tag.id}
                tag={tag}
                copied={copiedCode === tag.code}
                busy={busy}
                onCopy={() => void copyUrl(tag.code)}
                onSave={(nextLabel, nextUrl) => void onSave(tag, nextLabel, nextUrl)}
                onDelete={() => void onDelete(tag)}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="panel p-6 sm:p-8">
        <h2 className="font-display text-2xl text-ink">NFCタグへの書き方</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-5 text-ink-soft">
          <li>
            市販の <strong className="font-semibold text-ink">NTAG213 / NTAG215</strong> などの NFC
            タグを用意します（スマホ対応）。
          </li>
          <li>
            スマホに <strong className="font-semibold text-ink">NFC Tools</strong> などの書き込みアプリを入れます。
          </li>
          <li>
            上でコピーした <code className="font-mono text-ink">/t/xxxx</code>{" "}
            のURLを「URL / URI」レコードとしてタグに書き込みます。
          </li>
          <li>タグをかざすと、管理画面で設定した飛び先へ自動で移動します。飛び先の変更にタグの書き換えは不要です。</li>
        </ol>
      </section>
    </div>
  );
}

function TagRow({
  tag,
  copied,
  busy,
  onCopy,
  onSave,
  onDelete,
}: {
  tag: Tag;
  copied: boolean;
  busy: boolean;
  onCopy: () => void;
  onSave: (label: string, destinationUrl: string) => void;
  onDelete: () => void;
}) {
  const [label, setLabel] = useState(tag.label);
  const [destinationUrl, setDestinationUrl] = useState(tag.destination_url);
  const nfcUrl = typeof window !== "undefined" ? tagUrl(tag.code) : `/t/${tag.code}`;

  return (
    <li className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono text-sm text-leaf">{tag.code}</p>
          <p className="mt-1 break-all text-sm text-ink-soft">{nfcUrl}</p>
          <p className="mt-2 text-xs text-ink-soft">タップ数: {tag.tap_count}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" type="button" onClick={onCopy}>
            {copied ? "コピー済み" : "NFC用URLをコピー"}
          </button>
          <button className="btn btn-danger" type="button" disabled={busy} onClick={onDelete}>
            削除
          </button>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[1fr_2fr_auto]">
        <input
          className="field"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="ラベル"
          maxLength={80}
        />
        <input
          className="field"
          value={destinationUrl}
          onChange={(e) => setDestinationUrl(e.target.value)}
          placeholder="https://..."
        />
        <button
          className="btn btn-primary"
          type="button"
          disabled={busy}
          onClick={() => onSave(label, destinationUrl)}
        >
          保存
        </button>
      </div>
    </li>
  );
}

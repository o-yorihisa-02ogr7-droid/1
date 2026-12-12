import { sql } from "./db";
import { createTagCode, isSafeRedirectUrl, normalizeDestinationUrl } from "./urls";

export type Tag = {
  id: string;
  code: string;
  label: string;
  destination_url: string;
  tap_count: string;
  created_at: string;
  updated_at: string;
};

export async function listTags(): Promise<Tag[]> {
  return sql<Tag>(
    `select id::text, code, label, destination_url, tap_count::text,
            created_at::text, updated_at::text
     from tags
     order by updated_at desc, id desc`,
  );
}

export async function getTagByCode(code: string): Promise<Tag | null> {
  const rows = await sql<Tag>(
    `select id::text, code, label, destination_url, tap_count::text,
            created_at::text, updated_at::text
     from tags where code = $1 limit 1`,
    [code],
  );
  return rows[0] ?? null;
}

export async function createTag(input: {
  label: string;
  destinationUrl: string;
}): Promise<{ tag?: Tag; error?: string }> {
  const destination = normalizeDestinationUrl(input.destinationUrl);
  if (!destination) return { error: "有効な http(s) URL を入力してください" };
  const label = input.label.trim().slice(0, 80);

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = createTagCode();
    try {
      const rows = await sql<Tag>(
        `insert into tags (code, label, destination_url)
         values ($1, $2, $3)
         returning id::text, code, label, destination_url, tap_count::text,
                   created_at::text, updated_at::text`,
        [code, label, destination],
      );
      return { tag: rows[0] };
    } catch {
      // retry on rare code collision
    }
  }
  return { error: "タグの作成に失敗しました。もう一度試してください" };
}

export async function updateTag(
  id: string,
  input: { label: string; destinationUrl: string },
): Promise<{ tag?: Tag; error?: string }> {
  if (!/^\d+$/.test(id)) return { error: "不正なIDです" };
  const destination = normalizeDestinationUrl(input.destinationUrl);
  if (!destination) return { error: "有効な http(s) URL を入力してください" };
  const label = input.label.trim().slice(0, 80);
  const rows = await sql<Tag>(
    `update tags
     set label = $2, destination_url = $3, updated_at = now()
     where id = $1
     returning id::text, code, label, destination_url, tap_count::text,
               created_at::text, updated_at::text`,
    [id, label, destination],
  );
  if (!rows[0]) return { error: "タグが見つかりません" };
  return { tag: rows[0] };
}

export async function deleteTag(id: string): Promise<{ ok?: true; error?: string }> {
  if (!/^\d+$/.test(id)) return { error: "不正なIDです" };
  const rows = await sql<{ id: string }>(
    `delete from tags where id = $1 returning id::text`,
    [id],
  );
  if (!rows[0]) return { error: "タグが見つかりません" };
  return { ok: true };
}

export async function recordTapAndGetDestination(code: string): Promise<string | null> {
  if (!/^[a-z0-9]{4,32}$/.test(code)) return null;
  const rows = await sql<{ destination_url: string }>(
    `update tags
     set tap_count = tap_count + 1
     where code = $1
     returning destination_url`,
    [code],
  );
  const destination = rows[0]?.destination_url;
  if (!destination || !isSafeRedirectUrl(destination)) return null;
  return destination;
}

import { getChatGPTUser } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { letters as L, favorites as F } from "../../../db/schema";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { day, isLocked } from "../../model";
export const dynamic = "force-dynamic";
const response = (value: unknown, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const fail = (error: string, status = 400) => response({ error }, status);
async function viewer() {
  const user = await getChatGPTUser();
  return (
    user?.userId ||
    (process.env.NODE_ENV === "development" ? "development-desk" : null)
  );
}
const index = z.number().int().min(0).max(4);
const content = z.object({
  place: z.number().int().min(0).max(11).optional(),
  rtl: z.boolean().optional(),
  opener: z.string().max(60).optional(),
  closer: z.string().max(90).optional(),
  body: z.string().max(20000),
  from: z.string().max(80),
  paper: index,
  face: index,
  ink: index,
  vertical: z.boolean(),
  guide: z.string().max(250),
  strokes: z
    .array(
      z.object({
        color: index,
        size: z.union([z.literal(2), z.literal(4), z.literal(7)]),
        line: z
          .string()
          .max(160000)
          .regex(/^M[0-9 ,L.Q]+$/),
      }),
    )
    .max(3500),
});
const letter = content.extend({
  id: z.string().uuid(),
  recipient: z.string().max(100),
  kind: index.max(3),
  unlock: z.string().max(10),
  sealed: index.max(1),
  modified: z.number().int().nonnegative(),
});
const actions = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), letter }),
  z.object({ action: z.literal("remove"), id: z.string().uuid() }),
  z.object({
    action: z.literal("heart"),
    poem: z.number().int().min(0).max(1000),
    on: z.boolean(),
  }),
]);
const meta = {
  id: L.id,
  recipient: L.recipient,
  kind: L.kind,
  created: L.created,
  modified: L.modified,
  unlock: L.unlock,
  sealed: L.sealed,
};
export async function GET(request: Request) {
  const owner = await viewer();
  if (!owner) return fail("请先登录，再打开信匣。", 401);
  const db = getDb(),
    id = new URL(request.url).searchParams.get("id");
  if (id) {
    const [row] = await db
      .select({ ...meta, content: L.content })
      .from(L)
      .where(and(eq(L.owner, owner), eq(L.id, id)));
    if (!row) return fail("信件已移走。", 404);
    if (isLocked(row)) return fail("还没有到启封的日子。", 423);
    const { content: raw, ...details } = row;
    return response({ ...details, ...JSON.parse(raw) });
  }
  const [items, stars] = await Promise.all([
    db.select(meta).from(L).where(eq(L.owner, owner)).orderBy(desc(L.modified)),
    db.select({ poem: F.poem }).from(F).where(eq(F.owner, owner)),
  ]);
  return response({ items, stars: stars.map((x) => x.poem), today: day() });
}
export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("请检查输入。");
  const owner = await viewer();
  if (!owner) return fail("请先登录，再保存信件。", 401);
  const parsed = actions.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("内容过长或格式有误，请精简后再试。");
  const db = getDb(),
    op = parsed.data;
  if (op.action === "heart") {
    if (op.on)
      await db.insert(F).values({ owner, poem: op.poem }).onConflictDoNothing();
    else await db.delete(F).where(and(eq(F.owner, owner), eq(F.poem, op.poem)));
    return response({ ok: true });
  }
  if (op.action === "remove") {
    await db.delete(L).where(and(eq(L.owner, owner), eq(L.id, op.id)));
    return response({ ok: true });
  }
  const l = op.letter,
    raw = JSON.stringify(content.parse(l));
  if (raw.length > 500000) return fail("手写笔画过多，请减少一些笔画。");
  if (
    l.sealed &&
    ((!l.body.trim() && !l.strokes.length) || !l.recipient.trim())
  )
    return fail("请写下收信人和想说的话。");
  const unlock = l.kind === 3 ? l.unlock : "";
  if (
    l.sealed &&
    l.kind === 3 &&
    (!/^\d{4}-\d\d-\d\d$/.test(unlock) ||
      unlock <= day() ||
      !Number.isFinite(Date.parse(unlock)) ||
      new Date(unlock).toISOString().slice(0, 10) !== unlock)
  )
    return fail("请选一个未来的日期。");
  const now = Date.now(),
    data = {
      recipient: l.recipient,
      kind: l.kind,
      sealed: l.sealed,
      modified: Math.max(now, l.modified + 1),
      content: raw,
      unlock,
    };
  const [row] = l.modified
    ? await db
        .update(L)
        .set(data)
        .where(
          and(
            eq(L.owner, owner),
            eq(L.id, l.id),
            eq(L.sealed, 0),
            eq(L.modified, l.modified),
          ),
        )
        .returning(meta)
    : await db
        .insert(L)
        .values({ ...data, owner, id: l.id, created: now })
        .onConflictDoNothing()
        .returning(meta);
  if (!row)
    return fail(
      "这封信已有更新。请复制文字后刷新，避免覆盖另一页的内容。",
      409,
    );
  return response(row);
}

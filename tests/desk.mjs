import { build } from "esbuild";
import { DatabaseSync } from "node:sqlite";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { renderToString } from "react-dom/server";
import React from "react";
import { strict as a } from "node:assert";
const sqlite = new DatabaseSync(":memory:");
sqlite.exec(
  readFileSync(
    "drizzle/" + readdirSync("drizzle").find((a) => a.endsWith(".sql")),
    "utf8",
  ),
);
globalThis.db = drizzle(async (q, p, m) => {
  const stmt = sqlite.prepare(q);
  stmt.setReturnArrays(true);
  if (m === "run") {
    stmt.run(...p);
    return { rows: [] };
  }
  return { rows: stmt.all(...p) };
});
await build({
  entryPoints: [
    "app/api/desk/route.ts",
    "app/model.ts",
    "app/places.ts",
    "app/atlas.tsx",
    "app/anthology.ts",
    "app/page.tsx",
    "app/write.tsx",
  ],
  outdir: ".sites-runtime/qacheck",
  platform: "node",
  format: "esm",
  bundle: true,
  jsx: "automatic",
  packages: "external",
  plugins: [
    {
      name: "transport",
      setup(b) {
        b.onResolve({ filter: /\/chatgpt-auth$|\/db$/ }, (args) => ({
          path: args.path,
          namespace: "test",
        }));
        b.onLoad({ filter: /.*/, namespace: "test" }, (args) => ({
          contents:
            "export async function getChatGPTUser(){return globalThis.user} export function getDb(){return globalThis.db}",
        }));
      },
    },
  ],
});
const { GET, POST } =
  await import("../.sites-runtime/qacheck/api/desk/route.js");
const { day, fresh } = await import("../.sites-runtime/qacheck/model.js");
const { poems, journey } =
  await import("../.sites-runtime/qacheck/anthology.js");
const home = (await import("../.sites-runtime/qacheck/page.js")).default;
const { Read, Editor } = await import("../.sites-runtime/qacheck/write.js");
const root = "https://local.invalid/api/desk",
  get = (id = "") => GET(new Request(root + (id ? "?id=" + id : ""))),
  post = (data) =>
    POST(
      new Request(root, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      }),
    );
const html = renderToString(React.createElement(home));
for (const s of [
  "写一封信",
  "写给远方",
  "世界诗笺",
  "我的信匣",
  "文字长河",
  "时光信箱",
  "过去的自己",
  "此刻的自己",
  "未来的自己",
])
  a(html.includes(s), s);
a.equal(new Set(poems.map((p) => p.lang)).size, 13);
a.equal(poems.length, 24);
a.equal(journey.length, 6);
for (const path of html.matchAll(/src="(\/art\/[^"]+)"/g))
  a(existsSync("public" + path[1]));
console.log(
  "SSR home, illustration paths, 24 selections, 13 languages and six chapters verified",
);
a.equal((await get()).status, 401);
globalThis.user = { userId: "a" };
const d = fresh(3, "", "只属于未来，今日は。 ♥", 3);
d.strokes = [{ size: 2, color: 1, line: "M1,2L1.1,2Q1,2 3.5,6L12,8" }];
const save = (letter) => post({ action: "save", letter });
const draft = await (await save(d)).json();
a(draft.modified, JSON.stringify(draft));
a.equal(draft.sealed, 0);
a.equal((await save(d)).status, 409);
a.equal((await (await get(d.id)).json()).body, d.body);
a.deepEqual((await (await get(d.id)).json()).strokes, d.strokes);
a.equal((await save({ ...d, ...draft, sealed: 1, unlock: day() })).status, 400);
const sealed = await (await save({ ...d, ...draft, sealed: 1 })).json();
a.equal(sealed.sealed, 1);
a.equal((await get(d.id)).status, 423);
a.equal((await save({ ...d, ...sealed, sealed: 0 })).status, 409);
a(!(await (await get()).text()).includes("只属于未来"));
console.log(
  "Validated conflict detection, date validation, locked content, handwritten paths, rejection of draft reversion",
);
const now = Date.now;
Date.now = () => Date.parse(d.unlock + "T00:00:00+08:00") - 1;
a.equal((await get(d.id)).status, 423);
Date.now = () => Date.parse(d.unlock + "T00:00:00+08:00");
a.equal((await (await get(d.id)).json()).body, d.body);
Date.now = now;
const friend = {
  ...fresh(0),
  body: "长风破浪会有时",
  recipient: "小陈",
  sealed: 1,
};
a.equal((await save(friend)).status, 200);
a.equal((await (await get(friend.id)).json()).body, friend.body);
await post({ action: "heart", poem: 9, on: true });
a.deepEqual((await (await get()).json()).stars, [9]);
globalThis.user = { userId: "b" };
a.equal((await get(d.id)).status, 404);
a.equal((await (await get()).json()).items.length, 0);
a.deepEqual((await (await get()).json()).stars, []);
await post({ action: "remove", id: d.id });
globalThis.user = { userId: "a" };
a.equal((await get(d.id)).status, 423);
await post({ action: "remove", id: d.id });
a.equal((await get(d.id)).status, 404);
await post({ action: "heart", poem: 9, on: false });
a.deepEqual((await (await get()).json()).stars, []);
console.log(
  "Unlock at the Shanghai midnight boundary, saving letters, account isolation, favorite toggle and deletion verified",
);
const view = renderToString(
  React.createElement(Read, { l: friend, close() {} }),
);
a(view.includes(friend.body));
for (let i = 0; i < 4; i++) {
  const editor = renderToString(
    React.createElement(Editor, { initial: fresh(i), finish() {} }),
  );
  a(editor.includes("亲笔手写"));
  a(editor.includes("摘录诗句"));
  a.equal(editor.includes("启封日"), i === 3);
}
console.log("Reading and composing states verified");
const { places, localDate, usePaper } =
  await import("../.sites-runtime/qacheck/places.js");
const { Atlas, FromAfar } = await import("../.sites-runtime/qacheck/atlas.js");
a.equal(new Set(places.map((p) => p.region)).size, 6);
a.equal(places.length, 12);
a(renderToString(React.createElement(Atlas, {})).includes("书信"));
for (const p of places) {
  const content = renderToString(React.createElement(FromAfar, { p }));
  a(
    content.includes(p.city) &&
      content.includes("原创短笺") &&
      content.includes("书信往事"),
  );
  const ll = {
    ...fresh(0),
    ...usePaper(p),
    body: p.original,
    recipient: "月",
    sealed: 1,
  };
  const result = await save(ll);
  a.equal(result.status, 200);
  const ret = await (await get(ll.id)).json();
  a.equal(ret.place, p.id);
  a.equal(ret.opener, p.open);
  a.equal(ret.closer, p.close);
  a.equal(ret.rtl, ll.rtl);
  a.equal(ret.vertical, ll.vertical);
  const view = renderToString(
    React.createElement(Read, { l: ret, close() {} }),
  );
  a(view.includes(localDate(p, ret.created)));
  a(view.includes("place" + p.id + ".webp"));
  a(existsSync("public/art/place" + p.id + ".webp"));
  a(ret.rtl ? view.includes("read-rtl") : true);
}
console.log(
  "12 dispatches and associated essays, regional dates, saved type and paper settings, six continental groups and original text passed",
);

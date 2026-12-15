import {
  useState,
  useEffect,
  useRef,
  type PointerEvent as PenEvent,
} from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronLeft,
  Download,
  Eye,
  Feather,
  PenLine,
  Printer,
  Redo2,
  Save,
  Share2,
  Stamp,
  Undo2,
  X,
} from "lucide-react";
import {
  people,
  day,
  pretty,
  prompts,
  inks,
  inkNames,
  types,
  typeface,
  papers,
  hasText,
  type Letter,
  type Stroke,
  type Meta,
} from "./model";
import { poems, credit } from "./anthology";
import { api, errorText, Modal } from "./ui";
import { makeImage, download } from "./export";
import {
  places,
  usePaper,
  placeOf,
  stamp,
  localDate,
  type Place,
} from "./places";
type Change = (x: Partial<Letter>) => void;
function Drawing({ l, change }: { l: Letter; change?: Change }) {
  const [width, widthTo] = useState(4),
    [undo, store] = useState<Stroke[]>([]),
    [current, put] = useState("");
  const active = useRef<{
    id: number;
    points: number[][];
    path: string;
  } | null>(null);
  function point(e: PenEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.min(
        680,
        Math.max(0, Math.round(((e.clientX - r.left) / r.width) * 680)),
      ),
      Math.min(
        330,
        Math.max(0, Math.round(((e.clientY - r.top) / r.height) * 330)),
      ),
    ];
  }
  function start(e: PenEvent<SVGSVGElement>) {
    if (!change || active.current || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    const v = point(e);
    const path = "M" + v.join(",") + "L" + v[0] + ".1," + v[1];
    active.current = { id: e.pointerId, points: [v], path };
    put(path);
  }
  function move(e: PenEvent<SVGSVGElement>) {
    const now = active.current;
    if (!now || now.id !== e.pointerId) return;
    const v = point(e),
      prev = now.points.at(-1)!;
    if (Math.hypot(v[0] - prev[0], v[1] - prev[1]) < 1.5) return;
    now.path +=
      "Q" +
      prev.join(",") +
      " " +
      [(prev[0] + v[0]) / 2, (prev[1] + v[1]) / 2].join(",");
    now.points.push(v);
    put(now.path);
  }
  function end(e: PenEvent<SVGSVGElement>) {
    const now = active.current;
    if (!change || !now || now.id !== e.pointerId) return;
    const line = now.path + "L" + now.points.at(-1)!.join(",");
    change({ strokes: [...l.strokes, { color: l.ink, size: width, line }] });
    put("");
    store([]);
    active.current = null;
  }
  return (
    <div className={"drawing " + (change ? "drawing-live" : "")}>
      <div className="draw-area">
        {change && !l.strokes.length && !current && (
          <span>用手指、鼠标或笔，在这里写字作画</span>
        )}
        <svg
          aria-label="亲笔手写区"
          viewBox="0 0 680 330"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          onPointerDown={start}
          onPointerMove={move}
          onLostPointerCapture={end}
          onPointerUp={end}
          onPointerCancel={end}
        >
          {l.strokes.map((s, i) => (
            <path
              d={s.line}
              stroke={inks[s.color]}
              strokeWidth={s.size}
              key={i}
            />
          ))}
          {current && (
            <path d={current} stroke={inks[l.ink]} strokeWidth={width} />
          )}
        </svg>
      </div>
      {change && (
        <div className="draw-tools">
          <span>笔触</span>
          {[2, 4, 7].map((s, i) => (
            <button
              key={s}
              className={"icon " + (s === width ? "chosen" : "")}
              aria-label={["细笔", "中笔", "粗笔"][i]}
              onClick={() => widthTo(s)}
            >
              <b
                style={{ width: s + 3, height: s + 3, background: inks[l.ink] }}
              />
            </button>
          ))}
          <button
            className="icon"
            aria-label="撤销一笔"
            disabled={!l.strokes.length}
            onClick={() => {
              store([...undo, l.strokes.at(-1)!]);
              change({ strokes: l.strokes.slice(0, -1) });
            }}
          >
            <Undo2 />
          </button>
          <button
            className="icon"
            aria-label="重做一笔"
            disabled={!undo.length}
            onClick={() => {
              change({ strokes: [...l.strokes, undo.at(-1)!] });
              store(undo.slice(0, -1));
            }}
          >
            <Redo2 />
          </button>
        </div>
      )}
    </div>
  );
}
function Text({
  l,
  change,
  inked,
  input,
}: {
  l: Letter;
  change?: Change;
  inked?: boolean;
  input?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const area = useRef<HTMLTextAreaElement>(null);
  const ref = input || area;
  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const grow = () => {
      if (l.vertical) {
        a.style.height = "";
        a.style.width = "1px";
        a.style.width =
          Math.max(a.parentElement!.clientWidth, a.scrollWidth + 2) + "px";
      } else {
        a.style.width = "100%";
        a.style.height = "1px";
        a.style.height = a.scrollHeight + "px";
      }
    };
    grow();
    let alive = true;
    document.fonts.ready.then(() => alive && grow());
    window.addEventListener("resize", grow);
    return () => {
      alive = false;
      window.removeEventListener("resize", grow);
    };
  }, [l.vertical, l.body, l.face, ref, inked]);
  const writable = !!change;
  const p = placeOf(l);
  const dir = l.vertical ? "ltr" : l.rtl ? "rtl" : "auto";
  return (
    <article
      className={
        "sheet paper" +
        l.paper +
        (l.vertical ? " vertical" : "") +
        (inked ? " inked" : "") +
        (p ? " painted" : "") +
        (p && l.face === 4 ? " scripted" : "") +
        (l.rtl ? " read-rtl" : "")
      }
      lang={p?.locale}
      style={{
        color: inks[l.ink],
        fontFamily: typeface(l),
        ...(p ? { backgroundColor: p.tone } : {}),
      }}
    >
      {p && <img src={stamp(p)} alt="" className="paint-foot" />}
      <div className="stationery" dir={l.rtl ? "rtl" : "ltr"}>
        {p ? (
          <span className="origin" lang={p.locale}>
            {p.name}
          </span>
        ) : (
          <span>尺素</span>
        )}
        <time>{p ? localDate(p, l.created) : pretty(day(l.created))}</time>
      </div>
      <div className="to" dir={l.rtl ? "rtl" : "ltr"}>
        {p ? <bdi>{l.opener}</bdi> : "致　"}
        {writable ? (
          <input
            aria-label="收信人"
            maxLength={100}
            placeholder="收信人的名字"
            dir="auto"
            value={l.recipient}
            onChange={(e) => change({ recipient: e.target.value })}
          />
        ) : (
          <bdi>{l.recipient}</bdi>
        )}
      </div>
      {(writable || l.body) && (
        <div
          className="lines"
          key={String(l.vertical)}
          dir={l.vertical || l.rtl ? "rtl" : "ltr"}
        >
          {writable ? (
            <textarea
              ref={ref}
              aria-label="信的正文"
              dir={dir}
              maxLength={20000}
              placeholder={inked ? "也可以在这里打字……" : prompts[l.kind]}
              value={l.body}
              onChange={(e) => change({ body: e.target.value })}
            />
          ) : (
            <div className="finaltext" dir={dir}>
              {l.body}
            </div>
          )}
        </div>
      )}
      {(inked || !!l.strokes.length) && (
        <Drawing l={l} change={inked ? change : undefined} />
      )}
      <div className="signature" dir={l.rtl ? "rtl" : "ltr"}>
        {p && l.closer && <div>{l.closer}</div>}
        {writable ? (
          <input
            value={l.from}
            aria-label="署名"
            maxLength={80}
            onChange={(e) => change({ from: e.target.value })}
            placeholder="落款（可选）"
          />
        ) : (
          <bdi>{l.from}</bdi>
        )}
      </div>
    </article>
  );
}
const symbols = [
  "♡",
  "♥",
  "✽",
  "❀",
  "☾",
  "✧",
  "✦",
  "∞",
  "♪",
  "☼",
  "❦",
  "✉",
  "「」",
  "『』",
  "——",
  "……",
];
function Insert({
  close,
  add,
}: {
  close: () => void;
  add: (s: string) => void;
}) {
  const [s, set] = useState(""),
    [source, only] = useState(false);
  const filtered = poems.filter((p) =>
    [p.author, p.lang, p.cn, p.original, p.title]
      .join("")
      .toLowerCase()
      .includes(s.trim().toLowerCase()),
  );
  return (
    <Modal close={close} label="摘录诗句" wide="insert">
      <h2>摘录诗句</h2>
      <div className="insertbar">
        <input
          placeholder="搜索语言、诗句或诗人"
          value={s}
          onChange={(e) => set(e.target.value)}
        />
        <label className="check">
          <input
            type="checkbox"
            checked={source}
            onChange={(e) => only(e.target.checked)}
          />
          仅原文
        </label>
      </div>
      {filtered.map((p) => (
        <button
          key={p.id}
          className="pluck"
          onClick={() =>
            add(
              p.original +
                (p.cn && !source ? "\n" + p.cn : "") +
                "\n—— " +
                credit(p) +
                "\n\n",
            )
          }
        >
          <span dir="auto">{p.original}</span>
          {p.cn && !source && <p>{p.cn}</p>}
          <cite>{credit(p)}</cite>
        </button>
      ))}
      {!filtered.length && (
        <div className="note">没有找到诗句，换一个词试试。</div>
      )}
    </Modal>
  );
}
function Top({
  back,
  label,
  children,
}: {
  back: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="editbar">
      <div>
        <button className="quiet" onClick={back}>
          <ChevronLeft />
          {label}
        </button>
        <div className="edit-actions">{children}</div>
      </div>
    </div>
  );
}
function useOverlayKeys(close: () => void, active = true) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" &&
        !document.querySelector("dialog[open]") &&
        active
      )
        close();
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [close, active]);
}
export function Editor({
  initial,
  finish,
}: {
  initial: Letter;
  finish: (l?: Letter) => void;
}) {
  const [choosing, choose] = useState(false);
  const [l, set] = useState(initial),
    [status, notify] = useState(initial.modified ? "草稿已保存" : ""),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  const [stage, view] = useState<"write" | "look" | "seal">("write"),
    [insert, toggle] = useState(false),
    [inked, hand] = useState(!!l.strokes.length),
    [discard, ask] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null),
    screen = useRef<HTMLDivElement>(null);
  const version = useRef(l.modified),
    created = useRef(l.created),
    saved = useRef<Letter | null>(initial.modified ? initial : null),
    serial = useRef(Promise.resolve()),
    sending = useRef(false);
  const p = placeOf(l);
  const meaningful = (d: Letter) =>
    !!(
      version.current ||
      hasText(d) ||
      d.recipient.trim() !== (d.kind ? people[d.kind] : "") ||
      d.from !== initial.from
    );
  function change(p: Partial<Letter>) {
    if (sending.current) return;
    set((prev) => ({ ...prev, ...p }));
    notify("");
    err("");
  }
  function switchKind(kind: number) {
    const replace = l.recipient === "" || l.recipient === people[l.kind];
    change({
      kind,
      recipient: replace ? (kind ? people[kind] : "") : l.recipient,
      unlock: kind === 3 ? l.unlock || day(Date.now() + 365 * 86400000) : "",
      guide: p?.ask || "",
    });
  }
  async function persist(d: Letter, sealed = false) {
    let result: Meta | undefined;
    const task = serial.current.then(async () => {
      if (!sealed && saved.current === d) return;
      notify("正在保存…");
      result = await api<Meta>({
        action: "save",
        letter: { ...d, modified: version.current, sealed: Number(sealed) },
      });
      version.current = result.modified;
      created.current = result.created;
      saved.current = d;
      notify(sealed ? "已封缄" : "草稿已保存");
      err("");
    });
    serial.current = task.catch(() => {
      notify("未保存");
    });
    await task;
    return result;
  }
  useEffect(() => {
    if (!meaningful(l) || busy || saved.current === l) return;
    const t = window.setTimeout(() => {
      if (!sending.current) persist(l).catch((e) => err(errorText(e)));
    }, 950);
    return () => window.clearTimeout(t);
  }, [l, busy]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (meaningful(l) && saved.current !== l) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    const hide = () => {
      if (
        document.hidden &&
        meaningful(l) &&
        !sending.current &&
        saved.current !== l
      )
        persist(l).catch((e) => err(errorText(e)));
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [l]);
  async function leave(sealed = false, explicit = false) {
    if (sending.current) return;
    if (!meaningful(l) && !explicit && !sealed) {
      finish();
      return;
    }
    wait(true);
    sending.current = true;
    try {
      const meta = await persist(l, sealed);
      finish({
        ...l,
        modified: version.current,
        created: created.current,
        ...meta,
      });
    } catch (e) {
      err(errorText(e));
      sending.current = false;
      wait(false);
      if (sealed) view("look");
    }
  }
  function add(s: string) {
    const start = area.current?.selectionStart ?? l.body.length,
      end = area.current?.selectionEnd ?? start;
    const body = l.body.slice(0, start) + s + l.body.slice(end);
    toggle(false);
    if (body.length > 20000) {
      err("信件已达两万字，请另起一封。");
      return;
    }
    change({ body });
    requestAnimationFrame(() => {
      area.current?.focus();
      area.current?.setSelectionRange(start + s.length, start + s.length);
    });
  }
  function look() {
    if (!l.recipient.trim()) {
      err("请在信笺上写下收信人的名字。");
      return;
    }
    if (!hasText(l)) {
      err("信笺还是空的，写几个字再预览吧。");
      return;
    }
    if (l.kind === 3 && (!l.unlock || l.unlock <= day())) {
      err("请为未来的自己选一个启封日。");
      return;
    }
    view("look");
    screen.current?.scrollTo(0, 0);
  }
  function back() {
    if (stage === "write") {
      if (error) ask(true);
      else leave();
    } else {
      view("write");
      screen.current?.scrollTo(0, 0);
    }
  }
  useOverlayKeys(
    back,
    !insert && !choosing && !discard && stage !== "seal" && !busy,
  );
  useEffect(() => {
    screen.current?.focus();
  }, []);
  const s = l.kind === 3;
  return (
    <div
      className="writing"
      role="dialog"
      aria-modal="true"
      aria-label="写信"
      ref={screen}
      tabIndex={-1}
    >
      <Top back={back} label={stage === "write" ? "返回" : "继续修改"}>
        {stage === "write" ? (
          <>
            <span className="saveinfo">{status}</span>
            <button
              className="quiet"
              disabled={busy}
              onClick={() => leave(false, true)}
            >
              <Save />
              存草稿
            </button>
            <button className="primary" disabled={busy} onClick={look}>
              <Eye />
              预览<span>与封缄</span>
            </button>
          </>
        ) : (
          <button
            className="primary"
            disabled={busy}
            onClick={() => view("seal")}
          >
            <Stamp />
            封缄入匣
          </button>
        )}
      </Top>
      {error && (
        <div className="problem" role="alert">
          {error}
          <button onClick={() => err("")}>
            <X size={17} />
          </button>
        </div>
      )}
      {stage === "write" ? (
        <div className="studio">
          <div className="aim">
            {people.map((t, i) => (
              <button
                key={t}
                className={i === l.kind ? "chosen" : ""}
                onClick={() => l.kind !== i && switchKind(i)}
              >
                {t}
              </button>
            ))}
          </div>
          {s && (
            <div className="when">
              <label>
                启封日　
                <input
                  type="date"
                  aria-label="启封日"
                  min={day(Date.now() + 86400000)}
                  max="9999-12-31"
                  value={l.unlock}
                  onChange={(e) => change({ unlock: e.target.value })}
                />
              </label>
              {[30, 365, 1825].map((n, i) => (
                <button
                  key={n}
                  onClick={() => {
                    const d = new Date(day() + "T00:00:00Z");
                    if (i === 0) d.setUTCDate(d.getUTCDate() + 30);
                    else
                      d.setUTCFullYear(d.getUTCFullYear() + (i === 1 ? 1 : 5));
                    change({ unlock: day(d.getTime()) });
                  }}
                >
                  {["三十天后", "一年后", "五年后"][i]}
                </button>
              ))}
            </div>
          )}
          {l.guide && (
            <div className="guide">
              {l.guide}
              <button
                className="icon"
                aria-label="收起提示"
                onClick={() => change({ guide: "" })}
              >
                <X />
              </button>
            </div>
          )}
          <div className="choose-country">
            <button className="choose-scenery" onClick={() => choose(true)}>
              <img src={p ? stamp(p) : "/art/voyage.webp"} alt="" />
              <span>{p ? p.city + " · " + p.lang : "世界信笺"}</span>
              <ChevronDown size={16} />
            </button>
            {p && (
              <details className="addresses">
                <summary>称呼与落款</summary>
                <label>
                  称呼
                  <input
                    dir="auto"
                    value={l.opener || ""}
                    maxLength={60}
                    onChange={(e) => change({ opener: e.target.value })}
                  />
                </label>
                <label>
                  祝语
                  <input
                    dir="auto"
                    value={l.closer || ""}
                    maxLength={90}
                    onChange={(e) => change({ closer: e.target.value })}
                  />
                </label>
                <small>{p.meaning}，可修改或留空。</small>
              </details>
            )}
          </div>
          <div className="bench">
            <div className="tools">
              <div>
                <h3>信纸</h3>
                <div className="paperlist">
                  {papers.map((p, i) => (
                    <button
                      key={p}
                      className={!p && i === l.paper ? "on" : ""}
                      onClick={() =>
                        change({
                          paper: i,
                          place: undefined,
                          opener: undefined,
                          closer: undefined,
                          guide: p ? "" : l.guide,
                          ...(i === 3 ? { vertical: true } : {}),
                        })
                      }
                    >
                      <i className={"paper" + i} />
                      {p}
                    </button>
                  ))}
                </div>
              </div>
              <div className="typeline">
                <label className="select">
                  <select
                    aria-label="字体"
                    value={l.face}
                    onChange={(e) => change({ face: +e.target.value })}
                  >
                    {types.map((t, i) => (
                      <option key={t} value={i}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <ChevronDown />
                </label>
                <div className="orientation">
                  {["横排", "竖排", "右起"].map((t, i) => (
                    <button
                      className={
                        (l.vertical ? 1 : l.rtl ? 2 : 0) === i ? "chosen" : ""
                      }
                      key={t}
                      onClick={() =>
                        change({ vertical: i === 1, rtl: i === 2 })
                      }
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div className="inkline">
                <h3>墨色</h3>
                {inks.map((color, i) => (
                  <button
                    key={color}
                    className={l.ink === i ? "selected" : ""}
                    style={{ background: color, color }}
                    aria-label={inkNames[i]}
                    title={inkNames[i]}
                    onClick={() => change({ ink: i })}
                  />
                ))}
              </div>
              <div className="extras">
                <button onClick={() => toggle(true)}>
                  <BookOpen />
                  摘录诗句
                </button>
                <button
                  className={inked ? "active" : ""}
                  onClick={() => {
                    hand(!inked);
                    if (!inked)
                      setTimeout(
                        () =>
                          document.querySelector(".drawing")?.scrollIntoView({
                            block: "center",
                            behavior: "smooth",
                          }),
                        80,
                      );
                  }}
                >
                  <PenLine />
                  {inked ? "收起笔触" : "亲笔手写"}
                </button>
              </div>
              <details>
                <summary>符号与花押</summary>
                <div className="glyphs">
                  {symbols.map((t) => (
                    <button
                      key={t}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => add(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </details>
              <p className="count">
                {Array.from(l.body).length} 字　{l.strokes.length} 笔
              </p>
            </div>
            <Text l={l} inked={inked} change={change} input={area} />
          </div>
        </div>
      ) : (
        <div className="reader">
          <p className="intro">
            {s
              ? "将在 " + l.unlock + " 启封，封缄后无法提前阅读。"
              : "封缄后收入私人信匣，可下载信笺图片亲自转交。"}
          </p>
          <Text l={l} />
          <button className="primary" onClick={() => view("seal")}>
            <Stamp />
            封缄入匣
          </button>
        </div>
      )}
      {stage === "seal" && (
        <Modal
          label="封缄入匣"
          close={() => !busy && view("look")}
          wide="centered"
        >
          <img
            className="lockart"
            src={"/art/letter" + (l.kind ? l.kind - 1 : 0) + ".webp"}
            alt=""
          />
          <h2>{s ? "约定启封的日子" : "给信盖上印记"}</h2>
          <p className="gentle">
            {s
              ? "封缄后，直到 " +
                pretty(l.unlock) +
                " 北京时间零点才可拆阅。请届时回到「我的信匣」查收。"
              : "致 " +
                l.recipient +
                " 的信封缄后将无法修改。你可以随时从信匣重读或导出，不会自动发给对方。"}
          </p>
          <div className="decision">
            <button
              disabled={busy}
              className="quiet"
              onClick={() => view("look")}
            >
              再看一遍
            </button>
            <button
              className="primary"
              disabled={busy}
              onClick={() => leave(true)}
            >
              <Stamp />
              {busy ? "封缄中…" : "确认封缄"}
            </button>
          </div>
        </Modal>
      )}
      {choosing && (
        <Modal
          close={() => choose(false)}
          label="世界信笺"
          wide="country-picker"
        >
          <h2>借一页远方</h2>
          <p className="note">
            选择一处风景，换上当地的称呼、祝语和笔墨。你写下的正文和手绘会保留。
          </p>
          <div>
            {places.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  change(usePaper(t));
                  choose(false);
                }}
              >
                <img src={stamp(t)} alt="" />
                <span>{t.city}</span>
                <small>{t.lang}</small>
              </button>
            ))}
          </div>
        </Modal>
      )}
      {insert && <Insert close={() => toggle(false)} add={add} />}
      {discard && (
        <Modal label="保存失败" close={() => ask(false)}>
          <h2>还有改动未保存</h2>
          <p className="gentle">退出会丢失未保存的文字和笔迹。</p>
          <div className="decision">
            <button className="quiet" onClick={() => finish()}>
              放弃改动
            </button>
            <button className="primary" onClick={() => ask(false)}>
              继续写信
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
export function Read({
  l,
  close,
  reply,
}: {
  l: Letter;
  close: () => void;
  reply: () => void;
}) {
  const welcome = l.id === "welcome";
  const [info, tell] = useState(""),
    [busy, wait] = useState(false),
    [canShare, shareable] = useState(false);
  const file = useRef<File | null>(null);
  useEffect(() => {
    shareable(
      !!navigator.canShare?.({
        files: [new File(["x"], "letter.png", { type: "image/png" })],
      }),
    );
  }, []);
  async function send(share = false) {
    wait(true);
    tell("正在铺纸…");
    try {
      const f = file.current || (await makeImage(l));
      file.current = f;
      if (share) {
        await navigator.share({ files: [f], title: "见字如晤" });
        tell("");
      } else {
        download(f);
        tell("信笺已生成，可将下载的图片转交给对方。");
      }
    } catch (e) {
      tell(
        e instanceof DOMException && e.name === "AbortError"
          ? ""
          : errorText(e),
      );
    } finally {
      wait(false);
    }
  }
  useOverlayKeys(close);
  return (
    <div
      className="writing viewing"
      role="dialog"
      aria-modal="true"
      aria-label="拆信"
    >
      <Top label="信匣" back={close}>
        <button className="quiet" onClick={() => window.print()}>
          <Printer />
          打印
        </button>
        {canShare && (
          <button className="quiet" disabled={busy} onClick={() => send(true)}>
            <Share2 />
            分享
          </button>
        )}
        <button className="primary" disabled={busy} onClick={() => send()}>
          <Download />
          保存图片
        </button>
      </Top>
      <div className="reader fade">
        <p className="intro">
          {welcome
            ? "一封来自尺素的信"
            : l.kind === 3
              ? "如约而至　·　" + l.unlock + " 启封"
              : "已封缄　·　仅自己可见"}
        </p>
        <Text l={l} />
        {(welcome || l.kind > 0) && (
          <button className="primary" onClick={reply}>
            <Feather />
            {welcome ? "写我的第一封信" : "给那时的自己回信"}
          </button>
        )}
      </div>
      {!!info && (
        <button
          className="toast"
          style={{ pointerEvents: "auto" }}
          onClick={() => tell("")}
        >
          {info}
        </button>
      )}
    </div>
  );
}

"use client";
import { useState, useEffect, useRef } from "react";
import {
  Feather,
  BookOpen,
  MailOpen,
  Heart,
  RefreshCw,
  ChevronRight,
  Search,
  Trash2,
  LockKeyhole,
  Clock3,
  PenLine,
  ChevronDown,
} from "lucide-react";
import { api, Modal, errorText, Signature, Sound } from "./ui";
import {
  people,
  greeting,
  day,
  pretty,
  fresh,
  isLocked,
  type Meta,
  type Letter,
} from "./model";
import { poems, journey, credit, type Poem } from "./anthology";
import { Editor, Read } from "./write";
import { Atlas, Shelf, Voyage, FromAfar } from "./atlas";
import { type Place, usePaper } from "./places";
const tabs = ["desk", "atlas", "poems", "letters", "story"],
  nav = ["书桌", "远方来信", "世界诗笺", "我的信匣", "文字长河"];
const todayPoems = [
  2, 4, 9, 7, 8, 0, 13, 5, 10, 11, 12, 16, 21, 18, 3, 17, 23, 14, 19, 22, 6, 1,
  15, 20,
];
const motto = ["回望来时的路", "珍藏这一刻", "约定重逢的日子"];
const iconProps = { size: 21, strokeWidth: 1.6 };
function Header({
  page,
  go,
  profile,
}: {
  page: string;
  go: (s: string) => void;
  profile: () => void;
}) {
  return (
    <header>
      <div className="header-in">
        <button
          className="brand"
          onClick={() => go("desk")}
          aria-label="尺素书桌 · Letters"
        >
          <img src="/favicon.svg" alt="" />
          尺素
        </button>
        <nav>
          {tabs.map((t, i) => (
            <button
              key={t}
              aria-current={page === t ? "page" : undefined}
              onClick={() => go(t)}
            >
              {nav[i]}
            </button>
          ))}
        </nav>
        <div className="head-right">
          <Sound />
          <i />
          <button
            onClick={profile}
            className="profile"
            title="书桌设置"
            aria-label="书桌设置"
          />
        </div>
      </div>
    </header>
  );
}
type Actions = {
  write: (kind?: number, guide?: string, body?: string, paper?: number) => void;
  pick: (p: Poem) => void;
  heart: (p: Poem) => void;
  stars: number[];
};
function Love({
  p,
  stars,
  heart,
}: { p: Poem } & Pick<Actions, "stars" | "heart">) {
  const on = stars.includes(p.id);
  return (
    <button
      className={"icon love " + (on ? "active" : "")}
      title={on ? "取消收藏" : "收藏诗笺"}
      aria-label={on ? "取消收藏" : "收藏诗笺"}
      aria-pressed={on}
      onClick={() => heart(p)}
    >
      <Heart fill={on ? "currentColor" : "none"} />
    </button>
  );
}
function Desk(a: Actions & { visit: (p: Place) => void; all: () => void }) {
  const [i, change] = useState(todayPoems[0]);
  useEffect(() => {
    const epoch = Date.parse("2026-12-12"),
      d = Math.floor((Date.parse(day()) - epoch) / 86400000);
    change(todayPoems[((d % 24) + 24) % 24]);
  }, []);
  const p = poems[i];
  return (
    <main>
      <Voyage start={() => a.write()} visit={a.visit} />
      <Shelf all={a.all} visit={a.visit} />
      <div className="wrap below">
        <section className="daily">
          <div className="sectionhead">
            <h2>
              <BookOpen {...iconProps} />
              今日诗笺
            </h2>
            <button
              className="small withicon"
              onClick={() => change((i + 1) % poems.length)}
            >
              <RefreshCw size={15} />
              换一首
            </button>
          </div>
          <article className="postcard">
            <button
              key={i}
              className={"poem-front fade " + (p.cn ? "foreign" : "")}
              onClick={() => a.pick(p)}
            >
              <bdi className="home-original" dir="auto">
                {!p.cn
                  ? p.original
                  : p.original.replaceAll("\n", p.lang === "日语" ? "　" : " ")}
              </bdi>
              {p.cn && <span>{p.cn}</span>}
              <cite>—　{credit(p)}</cite>
            </button>
            <div className="post-actions">
              <Love p={p} {...a} />
              <i />
              <button
                className="withicon"
                onClick={() => a.write(0, p.ask, verse(p), 1)}
              >
                <PenLine size={17} />
                摘入信中
              </button>
            </div>
          </article>
        </section>
        <section className="self">
          <div className="sectionhead">
            <h2>
              <Clock3 {...iconProps} />
              时光信箱
            </h2>
          </div>
          <div className="letters-home">
            {motto.map((v, i) => (
              <button
                className="selfitem"
                key={v}
                onClick={() => a.write(i + 1, "", "", [2, 1, 4][i])}
              >
                <img src={"/art/letter" + i + ".webp"} alt="" />
                <span>
                  写给{people[i + 1]}
                  <small>{v}</small>
                </span>
                <ChevronRight size={18} />
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
function verse(p: Poem, only = false) {
  return (
    p.original +
    (p.cn && !only ? "\n" + p.cn : "") +
    "\n—— " +
    credit(p) +
    "\n\n"
  );
}
function LibraryView(a: Actions) {
  const [mood, filter] = useState("全部"),
    [lang, setLang] = useState("所有语言"),
    [term, search] = useState("");
  const shown = poems.filter(
    (p) =>
      (mood === "全部" ||
        p.mood === mood ||
        (mood === "收藏" && a.stars.includes(p.id))) &&
      (lang === "所有语言" || p.lang === lang) &&
      [p.original, p.author, p.title, p.cn]
        .join("")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  return (
    <main className="wrap content fade">
      <div className="folio-title">
        <h1>世界诗笺</h1>
        <p>在另一种语言里，遇见自己的心事。</p>
      </div>
      <div className="bar">
        <div className="filters">
          {["全部", "想念", "相爱", "此刻", "勇气", "收藏"].map((m) => (
            <button
              key={m}
              className={m === mood ? "chosen" : ""}
              onClick={() => filter(m)}
            >
              {m === "收藏" && <Heart size={16} />}
              {m}
            </button>
          ))}
        </div>
        <div className="queries">
          <label className="select">
            <select
              value={lang}
              aria-label="诗歌语言"
              onChange={(e) => setLang(e.target.value)}
            >
              {["所有语言", ...new Set(poems.map((p) => p.lang))].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <ChevronDown />
          </label>
          <label className="search">
            <Search />
            <input
              placeholder="诗名、诗人或诗句"
              type="search"
              aria-label="搜索诗笺"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          </label>
        </div>
      </div>
      {shown.length === 0 && (
        <div className="empty">
          <BookOpen />
          <h3>
            {mood === "收藏" && !a.stars.length
              ? "还没有收藏的诗笺"
              : "未找到相合的诗句"}
          </h3>
          <button
            className="outline"
            onClick={() => {
              filter("全部");
              setLang("所有语言");
              search("");
            }}
          >
            浏览全部诗笺
          </button>
        </div>
      )}
      <div className="poem-grid">
        {shown.map((p) => (
          <article className="leaf" key={p.id}>
            <div className="leaf-top">
              <span>
                {p.lang}　·　{p.mood}
              </span>
              <Love p={p} {...a} />
            </div>
            <button className="leaf-main" onClick={() => a.pick(p)}>
              <div className="original" dir="auto">
                {p.original}
              </div>
              {p.cn && <p>{p.cn}</p>}
              <cite>— {credit(p)}</cite>
            </button>
          </article>
        ))}
      </div>
      <p className="annotation">诗笺选摘自经典诗作，外语诗附尺素中文试译。</p>
    </main>
  );
}
function PoemView({
  p,
  close,
  ...a
}: Actions & { p: Poem; close: () => void }) {
  const [only, mode] = useState(false);
  return (
    <Modal close={close} label={p.title} wide="reading">
      <div className="leaf-top">
        <span>
          {p.lang}　·　{p.mood}
        </span>
        <Love p={p} {...a} />
      </div>
      <div dir="auto" className="original">
        {p.original}
      </div>
      {p.cn && <p className="translated">{p.cn}</p>}
      <cite>— {credit(p)}　选句</cite>
      <div className="seed">{p.ask}</div>
      <div className="decision">
        {p.cn && (
          <label className="check">
            <input
              type="checkbox"
              checked={only}
              onChange={(e) => mode(e.target.checked)}
            />
            仅摘原文
          </label>
        )}
        <button
          className="primary"
          onClick={() => a.write(0, p.ask, verse(p, only), 1)}
        >
          <Feather />
          摘入信中
        </button>
      </div>
    </Modal>
  );
}
function HistoryView({ write }: Pick<Actions, "write">) {
  const [i, set] = useState(0);
  const j = journey[i];
  return (
    <main className="wrap content fade">
      <div className="folio-title">
        <h1>文字长河</h1>
        <p>从一枚泥板到眼前的屏幕，走近六个书写的瞬间。</p>
      </div>
      <div className="era">
        {journey.map((t, n) => (
          <button
            key={t.label}
            className={i === n ? "chosen" : ""}
            onClick={() => set(n)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <article className="story fade" key={i}>
        <figure>
          <img src={"/art/history" + i + ".webp"} alt={j.label + "意象插画"} />
          <figcaption>书写意象插画</figcaption>
        </figure>
        <div>
          <span className="rust">{j.time}</span>
          <h2>{j.title}</h2>
          <p>{j.story}</p>
          <p>{j.idea}</p>
          <a href={j.url} target="_blank" rel="noreferrer">
            史料出处　{j.source}
          </a>
          <div className="seed">{j.question}</div>
          <div className="decision">
            <button
              className="primary"
              onClick={() =>
                write(i === 5 ? 3 : 0, j.question, "", [0, 3, 0, 1, 2, 4][i])
              }
            >
              <Feather />
              从这里写起
            </button>
            {i < 5 && (
              <button className="quiet" onClick={() => set(i + 1)}>
                下一篇
              </button>
            )}
          </div>
        </div>
      </article>
    </main>
  );
}
function Mailbox({
  items,
  today,
  open,
  remove,
  write,
  fail,
  reload,
  welcome,
}: {
  welcome: () => void;
  items: Meta[];
  today: string;
  open: (l: Meta) => void;
  remove: (l: Meta) => void;
  fail: string;
  reload: () => void;
} & Pick<Actions, "write">) {
  const [i, set] = useState(0),
    [term, search] = useState("");
  const shown = items.filter(
    (l) =>
      [true, !l.sealed, l.sealed && !isLocked(l, today), isLocked(l, today)][
        i
      ] && l.recipient.toLowerCase().includes(term.trim().toLowerCase()),
  );
  return (
    <main className="wrap content fade">
      <div className="folio-title">
        <h1>我的信匣</h1>
        <p>收好那些写过的话，等一个合适的日子，再次打开。</p>
      </div>
      <div className="bar">
        <div className="filters">
          {["全部", "草稿", "可阅", "待启封"].map((t, n) => (
            <button
              className={i === n ? "chosen" : ""}
              key={t}
              onClick={() => set(n)}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="queries">
          <label className="search">
            <Search />
            <input
              placeholder="搜索收信人"
              type="search"
              aria-label="搜索收信人"
              value={term}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <button className="primary" onClick={() => write()}>
            <Feather />
            写信
          </button>
        </div>
      </div>
      {fail ? (
        <div className="empty">
          {fail}
          <button className="outline" onClick={reload}>
            重试
          </button>
        </div>
      ) : !shown.length ? (
        <div className="empty">
          <img alt="" src="/art/letter1.webp" />
          <h3>
            {term
              ? "没有找到这位收信人"
              : i === 3
                ? "没有等待启封的信"
                : i === 1
                  ? "没有未完成的草稿"
                  : i === 2
                    ? "还没有可以重读的信"
                    : "信匣里还没有信"}
          </h3>
          <button className="outline" onClick={() => write(i === 3 ? 3 : 0)}>
            {i === 3 ? "写给未来的自己" : "写一封信"}
          </button>
        </div>
      ) : (
        <div className="rows">
          {shown.map((l) => {
            const lock = isLocked(l, today);
            return (
              <div key={l.id} className="mailrow">
                <button onClick={() => open(l)}>
                  <img
                    src={"/art/letter" + (l.kind ? l.kind - 1 : 0) + ".webp"}
                    alt=""
                  />
                  <span>
                    <strong>致　{l.recipient || "未署名的收信人"}</strong>
                    <small>
                      {day(l.created).replaceAll("-", " . ")}　
                      {l.kind ? "时光信" : "私人信"}
                    </small>
                  </span>
                  <span className="status">
                    {lock ? (
                      <>
                        <LockKeyhole />
                        {l.unlock} 启封
                      </>
                    ) : l.sealed ? (
                      <>
                        <MailOpen />
                        拆阅
                      </>
                    ) : (
                      <>
                        <PenLine />
                        续写
                      </>
                    )}
                  </span>
                </button>
                <button
                  className="icon"
                  aria-label="删除这封信"
                  onClick={() => remove(l)}
                >
                  <Trash2 />
                </button>
              </div>
            );
          })}
        </div>
      )}
      <button className="invite withicon" onClick={welcome}>
        <MailOpen size={20} />
        拆开尺素的见面信
      </button>
    </main>
  );
}
export default function App() {
  const [place, visit] = useState<Place | null>(null);
  const [tab, tabTo] = useState("desk"),
    [items, update] = useState<Meta[]>([]),
    [stars, keep] = useState<number[]>([]),
    [today, tick] = useState(""),
    [fail, err] = useState("");
  const [poem, pick] = useState<Poem | null>(null),
    [detail, show] = useState<Letter | null>(null),
    [draft, edit] = useState<Letter | null>(null),
    [deleting, remove] = useState<Meta | null>(null),
    [locked, lock] = useState<Meta | null>(null);
  const [settings, configure] = useState(false),
    [sign, saveSign] = useState(""),
    [message, say] = useState("");
  const timer = useRef(0),
    busy = useRef(false);
  function toast(s: string) {
    clearTimeout(timer.current);
    say(s);
    timer.current = window.setTimeout(() => say(""), 3400);
  }
  async function load() {
    try {
      const box = await api<{
        items: Meta[];
        stars: number[];
        today: string;
      }>();
      update(box.items);
      keep(box.stars);
      tick(box.today);
      err("");
    } catch (e) {
      err(errorText(e));
    }
  }
  useEffect(() => {
    function page() {
      const t = location.hash.slice(1);
      tabTo(tabs.includes(t) ? t : "desk");
      window.scrollTo(0, 0);
    }
    page();
    load();
    try {
      saveSign(localStorage.getItem("chisu-sign") || "");
    } catch {}
    window.addEventListener("hashchange", page);
    window.addEventListener("focus", load);
    const clock = window.setInterval(() => {
      if (!document.hidden) load();
    }, 60000);
    return () => {
      window.clearInterval(clock);
      window.removeEventListener("hashchange", page);
      window.removeEventListener("focus", load);
    };
  }, []);
  function go(t: string) {
    window.location.hash = t;
    tabTo(t);
    window.scrollTo(0, 0);
    if (t === "letters") load();
  }
  function write(kind = 0, guide = "", body = "", paper = 0) {
    pick(null);
    const l = fresh(kind, guide, body, paper);
    edit({ ...l, from: sign });
  }
  async function heart(p: Poem) {
    if (busy.current) return;
    busy.current = true;
    const on = !stars.includes(p.id);
    try {
      await api({ action: "heart", poem: p.id, on });
      keep((s) => (on ? [...s, p.id] : s.filter((id) => id !== p.id)));
      toast(on ? "已收入「世界诗笺」的收藏" : "已取消收藏");
    } catch (e) {
      toast(errorText(e));
    } finally {
      busy.current = false;
    }
  }
  async function open(l: Meta) {
    if (isLocked(l, today)) {
      lock(l);
      return;
    }
    try {
      const doc = await api<Letter>(undefined, "?id=" + l.id);
      if (l.sealed) show(doc);
      else edit(doc);
    } catch (e) {
      toast(errorText(e));
      load();
    }
  }
  async function erase() {
    try {
      await api({ action: "remove", id: deleting?.id });
      remove(null);
      load();
      toast("信件已删除");
    } catch (e) {
      toast(errorText(e));
    }
  }
  function finish(l?: Letter) {
    edit(null);
    load();
    if (l?.sealed) {
      go("letters");
      if (isLocked(l, today || day())) {
        const { id, recipient, kind, unlock, created, modified, sealed } = l;
        lock({ id, recipient, kind, unlock, created, modified, sealed });
      } else {
        show(l);
        toast("已封缄，收入我的信匣");
      }
    } else if (l) toast("草稿已收入信匣");
  }
  const a = { write, heart, pick, stars };
  return (
    <>
      <div className="site-content" inert={!!(draft || detail)}>
        <Header page={tab} go={go} profile={() => configure(true)} />
        {tab === "desk" ? (
          <Desk {...a} visit={visit} all={() => go("atlas")} />
        ) : tab === "atlas" ? (
          <Atlas visit={visit} />
        ) : tab === "poems" ? (
          <LibraryView {...a} />
        ) : tab === "story" ? (
          <HistoryView write={write} />
        ) : (
          <Mailbox
            items={items}
            welcome={() => show(greeting(today))}
            open={open}
            write={write}
            today={today}
            remove={remove}
            fail={fail}
            reload={load}
          />
        )}
        <footer>
          <span>尺素</span>
          <i />
          Letters to the World
        </footer>
      </div>
      {place && (
        <FromAfar
          key={place.id}
          p={place}
          visit={visit}
          close={() => visit(null)}
          write={(p) => {
            visit(null);
            edit({ ...fresh(0), ...usePaper(p), from: sign });
          }}
        />
      )}
      {settings && (
        <Signature
          sign={sign}
          update={(v) => {
            saveSign(v);
            try {
              localStorage.setItem("chisu-sign", v);
              toast("已保存落款");
            } catch {
              toast("本次访问中使用此落款");
            }
          }}
          onClose={() => configure(false)}
        />
      )}
      {poem && <PoemView p={poem} {...a} close={() => pick(null)} />}
      {draft && <Editor initial={draft} finish={finish} />}
      {detail && (
        <Read
          l={detail}
          close={() => show(null)}
          reply={() => {
            show(null);
            if (detail.id === "welcome")
              write(0, "如果今天遇到一件小事，你最想讲给谁听？");
            else
              write(
                1,
                "回信给 " +
                  day(detail.created) +
                  " 的你。读到当年的文字，你想告诉那时的自己什么？",
                "",
                2,
              );
          }}
        />
      )}
      {locked && (
        <Modal label="等待启封" close={() => lock(null)} wide="centered">
          <img className="lockart" src="/art/letter2.webp" alt="" />
          <h2>与未来有约</h2>
          <p className="gentle">
            致 {locked.recipient}
            <br />
            {pretty(locked.unlock)}，北京时间零点起，
            <br />
            请回到「我的信匣」拆阅。
          </p>
          <button className="outline" onClick={() => lock(null)}>
            收好这封信
          </button>
        </Modal>
      )}
      {deleting && (
        <Modal label="确认删除" close={() => remove(null)}>
          <h2>删除这封信？</h2>
          <p className="gentle">
            致 {deleting.recipient || "未署名的收信人"} 的
            {deleting.sealed ? "信" : "草稿"}将永久删除，无法找回。
          </p>
          <div className="decision">
            <button className="outline" onClick={() => remove(null)}>
              保留
            </button>
            <button className="primary" onClick={erase}>
              确认删除
            </button>
          </div>
        </Modal>
      )}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </>
  );
}

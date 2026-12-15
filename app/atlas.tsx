import { useState, useEffect, useRef } from "react";
import {
  Globe2,
  Feather,
  MailOpen,
  Wind,
  ChevronLeft,
  ChevronRight,
  Clock3,
  BookOpen,
  GalleryHorizontal,
  Volume2,
  Pause,
} from "lucide-react";
import { places, stamp, type Place } from "./places";
import { Modal } from "./ui";

export function wander(except = -1) {
  const list = places.filter((p) => p.id !== except);
  return list[Math.floor(Math.random() * list.length)];
}
type Visit = (p: Place) => void;
export function Voyage({ start, visit }: { start: () => void; visit: Visit }) {
  return (
    <section className="voyage">
      <div className="sky">
        <img
          alt="月光下，信纸折的小船驶过海面，纸鸟飞成了燕子。"
          fetchPriority="high"
          src="/art/voyage.webp"
        />
        <div className="sparkles">
          {[...Array(13)].map((_, i) => (
            <i
              key={i}
              style={{
                left: 44 + i * 4.5 + "%",
                top: 72 + Math.sin(i * 2.16) * 11 + (i % 3) * 3 + "%",
                animationDelay: i * 1.31 + "s",
              }}
            />
          ))}
        </div>
      </div>
      <div className="wrap sail">
        <p lang="en">Letters to the World</p>
        <h1>写给远方</h1>
        <div className="invitation">寄给想念的人，也寄给时光里的自己。</div>
        <div className="voyage-buttons">
          <button className="primary" onClick={start}>
            <Feather />
            写一封信
          </button>
          <button className="bywind" onClick={() => visit(wander())}>
            <Wind />
            随风拆信
          </button>
        </div>
      </div>
    </section>
  );
}
function Folio({ p, visit }: { p: Place; visit: Visit }) {
  return (
    <button
      className="folio"
      onClick={() => visit(p)}
      aria-label={"读来自" + p.city + "的信 · " + p.title}
    >
      <div className="watercolor">
        <img alt="" src={stamp(p)} width={474} height={262} />
        <div className="marklines" aria-hidden="true">
          <svg viewBox="0 0 78 43" fill="none" stroke="currentColor">
            {[0, 5, 10].map((i) => (
              <path key={i} d={"M1 " + (14 + i) + "q10 -5 21 0t22 0"} />
            ))}
            <circle cx="56" cy="21" r="19" />
            <circle cx="56" cy="21" r="15" />
            <path d="M44 21h24M48 16h16M48 26h16" />
          </svg>
        </div>
      </div>
      <div className="foliolabel">
        <h3>{p.city}</h3>
        <bdi lang={p.locale}>{p.name}</bdi>
      </div>
      <div className="subtitle">{p.title}</div>
    </button>
  );
}
export function Shelf({ visit, all }: { visit: Visit; all: () => void }) {
  const [begin, set] = useState(0);
  return (
    <section className="shelf wrap">
      <div className="shelfbar">
        <h2>远方来信</h2>
        <span lang="en">From afar</span>
        <div className="finerule" />
        <button className="maplink" onClick={all}>
          <Globe2 size={17} />
          书信地图
        </button>
        <button
          className="icon round"
          onClick={() => set((begin + 8) % 12)}
          aria-label="上一组信"
        >
          <ChevronLeft />
        </button>
        <button
          className="icon round"
          onClick={() => set((begin + 4) % 12)}
          aria-label="下一组信"
        >
          <ChevronRight />
        </button>
      </div>
      <div className="shelfgrid fade" key={begin}>
        {places.slice(begin, begin + 4).map((p) => (
          <Folio key={p.id} p={p} visit={visit} />
        ))}
      </div>
    </section>
  );
}
function TimeHere({ p }: { p: Place }) {
  const [now, tick] = useState(0);
  useEffect(() => {
    tick(Date.now());
    const id = window.setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(id);
  }, []);
  return (
    <span className="clock">
      <Clock3 size={14} />
      当地{" "}
      {now
        ? new Intl.DateTimeFormat("zh-CN", {
            timeZone: p.tz,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          }).format(now)
        : "—"}
    </span>
  );
}
export function Atlas({ visit }: { visit: Visit }) {
  const [region, setRegion] = useState("全部"),
    [sel, select] = useState(0),
    [map, toggle] = useState(true);
  const sea = useRef<HTMLDivElement>(null);
  const selected = places[sel];
  useEffect(() => {
    const el = sea.current;
    if (el)
      el.scrollLeft =
        ((selected.lon + 180) / 360) * el.scrollWidth - el.clientWidth / 2;
  }, [selected, map]);
  const stops = places.filter((p) => region === "全部" || p.region === region);
  return (
    <main className="atlas wrap content fade">
      <div className="folio-title">
        <h1>远方来信</h1>
        <p>同一刻，世界上有十二扇不同的窗。</p>
      </div>
      <div className="atlas-filters">
        <div className="filters">
          {["全部", "亚洲", "非洲", "欧洲", "北美洲", "南美洲", "大洋洲"].map(
            (r) => (
              <button
                key={r}
                className={r === region ? "chosen" : ""}
                onClick={() => {
                  setRegion(r);
                  select(
                    r === "全部" ? 0 : places.find((p) => p.region === r)!.id,
                  );
                }}
              >
                {r}
              </button>
            ),
          )}
        </div>
        <button className="maplink" onClick={() => toggle(!map)}>
          {map ? <GalleryHorizontal /> : <Globe2 />}
          {map ? "收起地图" : "展开地图"}
        </button>
      </div>
      {map && (
        <div className="world-map">
          <div className="seas" ref={sea}>
            <div className="continents">
              {stops.map((p) => (
                <button
                  key={p.id}
                  aria-label={p.city}
                  title={p.city}
                  aria-pressed={sel === p.id}
                  className={"pin pin-" + p.id}
                  style={{
                    left: (p.lon + 180) / 3.6 + "%",
                    top: ((90 - p.lat) * 300) / 466 + "%",
                  }}
                  onClick={() => select(p.id)}
                >
                  <i />
                  {sel === p.id && <span>{p.city}</span>}
                </button>
              ))}
            </div>
          </div>
          <aside className="brief fade" key={sel}>
            <img src={stamp(selected)} alt="" />
            <div>
              <div className="spaced">
                <span>
                  {selected.country} · {selected.city}
                </span>
                <TimeHere p={selected} />
              </div>
              <h2>{selected.title}</h2>
              <p lang={selected.locale} dir="auto">
                {selected.original.split("\n")[0]}
              </p>
              <button className="primary" onClick={() => visit(selected)}>
                <MailOpen />
                拆开来信
              </button>
            </div>
          </aside>
        </div>
      )}
      <div className="shelfgrid">
        {stops.map((p) => (
          <Folio key={p.id} p={p} visit={visit} />
        ))}
      </div>
      <p className="annotation">
        短笺为尺素原创。随信附有真实书信的馆藏或研究资料。
        {map && "地图底图来自 Natural Earth，位置为示意。"}
      </p>
    </main>
  );
}
function Voice({ p }: { p: Place }) {
  const [voice, choose] = useState<SpeechSynthesisVoice | null>(null),
    [on, play] = useState(false);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const ss = window.speechSynthesis;
    function find() {
      const voices = ss.getVoices().filter((v) => v.localService);
      choose(
        voices.find((v) => v.lang === p.locale) ||
          voices.find((v) => v.lang.split("-")[0] === p.locale.split("-")[0]) ||
          null,
      );
    }
    find();
    ss.addEventListener("voiceschanged", find);
    return () => {
      ss.removeEventListener("voiceschanged", find);
      ss.cancel();
    };
  }, [p]);
  if (!voice) return null;
  return (
    <button
      className="listen"
      onClick={() => {
        if (on) {
          window.speechSynthesis.cancel();
          play(false);
          return;
        }
        const v = new SpeechSynthesisUtterance(p.original);
        v.voice = voice;
        v.lang = voice.lang;
        v.rate = 0.87;
        v.onend = v.onerror = () => play(false);
        play(true);
        window.speechSynthesis.speak(v);
      }}
    >
      {on ? <Pause /> : <Volume2 />}
      {on ? "停下" : "听原文"}
    </button>
  );
}
export function FromAfar({
  p,
  close,
  write,
  visit,
}: {
  p: Place;
  close: () => void;
  write: Visit;
  visit: Visit;
}) {
  const [history, flip] = useState(false);
  return (
    <Modal label={p.city + "的来信"} close={close} wide="faraway">
      <img className="far-img" src={stamp(p)} alt={p.city + "的水彩画"} />
      <div className="fartext">
        <div className="spaced">
          <span>
            {p.country} · {p.city}
          </span>
          <TimeHere p={p} />
        </div>
        <h2>{p.title}</h2>
        <div className="far-tabs">
          <button
            className={!history ? "current" : ""}
            onClick={() => flip(false)}
          >
            原创短笺
          </button>
          <button
            className={history ? "current" : ""}
            onClick={() => flip(true)}
          >
            书信往事
          </button>
          {!history && <Voice p={p} />}
        </div>
        {history ? (
          <div className="past fade">
            <p>{p.past}</p>
            <a target="_blank" rel="noreferrer" href={p.link}>
              <BookOpen size={16} />
              {p.reference}
            </a>
            <div className="seed">{p.ask}</div>
          </div>
        ) : (
          <div className="verso fade">
            <div className="genuine" lang={p.locale} dir="auto">
              {p.original}
            </div>
            {p.cn && <p>{p.cn}</p>}
            <small>
              {p.lang}
              {p.cn ? " · 附中文译文" : ""}
            </small>
          </div>
        )}
        <div className="far-actions">
          <button onClick={() => visit(wander(p.id))}>
            <Wind size={18} />
            再拆一封
          </button>
          <button className="primary" onClick={() => write(p)}>
            <Feather />
            用这张信笺写信
          </button>
        </div>
      </div>
    </Modal>
  );
}

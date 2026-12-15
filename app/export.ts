import { placeOf, localDate } from "./places";
import { type Letter, typeface, inks, day, pretty } from "./model";
async function picture(path: string) {
  const im = new Image();
  im.src = "/art/" + path;
  await im.decode();
  return im;
}
const group =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
const chars = (s: string) =>
  group ? Array.from(group.segment(s), (x) => x.segment) : Array.from(s);
const splitter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "word" })
    : null;
function words(s: string) {
  return splitter
    ? Array.from(splitter.segment(s), (v) => v.segment)
    : s.split(/(\s+)/);
}
const bg = ["#fcf8ea", "#fff6ed", "#fffaf1", "#e9c691", "#e9f1f4"];
const rtl = (s: string) => /^[^\p{L}]*[\u0590-\u08ff]/u.test(s);
export async function makeImage(l: Letter) {
  const width = 820,
    pad = 76,
    leading = 50,
    size = l.place != null && l.face === 4 ? 32 : l.rtl ? 30 : 25;
  const c = document.createElement("canvas"),
    g = c.getContext("2d")!;
  const p = placeOf(l);
  const family = typeface(l);
  const [art, noise] = await Promise.all([
    p
      ? picture("place" + p.id + ".webp")
      : l.paper === 1
        ? picture("blossom.webp")
        : l.paper === 2
          ? picture("river.webp")
          : null,
    picture("grain.svg"),
  ]);
  const date = p ? localDate(p, l.created) : pretty(day(l.created));
  const metaFont = "PenLatin,Song,Extended,Naskh,Bengali,JP,serif";
  const dateFont = "Song,Extended,Naskh,Bengali,JP,serif";
  await Promise.all([
    document.fonts.load(
      size + "px " + family,
      l.body + l.recipient + l.from + (l.opener || "") + (l.closer || ""),
    ),
    document.fonts.load("18px " + dateFont, date),
    document.fonts.load("30px " + metaFont, p?.name || "尺素"),
    document.fonts.load("26px Ma", "尺素"),
  ]);
  g.font = size + "px " + family;
  const wrap = (s: string, len: number) => {
    const out: string[] = [];
    for (const para of s.split("\n")) {
      let line = "";
      for (const token of words(para)) {
        if (
          g.measureText(line + token).width > len &&
          line &&
          !/^[，、。！；：？,.!;?）」』》]/.test(token)
        ) {
          out.push(line);
          line = "";
        }
        if (g.measureText(token).width > len) {
          for (const ch of chars(token)) {
            if (g.measureText(line + ch).width > len) {
              out.push(line);
              line = "";
            }
            line += ch;
          }
        } else line += token;
      }
      out.push(line);
    }
    return out;
  };
  const to = wrap(
      p
        ? [l.opener, l.recipient].filter(Boolean).join(" ")
        : "致　" + l.recipient,
      width - 2 * pad,
    ),
    from = [p && l.closer, l.from]
      .filter(Boolean)
      .flatMap((t) => wrap(String(t), width - 2 * pad));
  const lines = l.vertical
    ? l.body.split("\n").flatMap((para) => {
        const a = chars(para);
        return Array.from(
          { length: Math.max(1, Math.ceil(a.length / 24)) },
          (_, i) => a.slice(i * 24, i * 24 + 24).join(""),
        );
      })
    : wrap(l.body, width - 2 * pad - 8);
  const pages = l.vertical ? Math.ceil(lines.length / 13) : 0;
  const shortest = Math.max(
    10,
    ...lines.slice((pages - 1) * 13).map((s) => chars(s).length),
  );
  const tail = Math.min(756, shortest * 29 + 60);
  const textH = l.vertical ? (pages - 1) * 756 + tail : lines.length * leading;
  const h = Math.max(
    1030,
    170 +
      to.length * leading +
      textH +
      from.length * leading +
      (l.strokes.length ? 350 : 0) +
      (p ? 305 : 175),
  );
  const scale = Math.min(2, 14500 / h, Math.sqrt(15000000 / (width * h)));
  if (scale < 0.68) throw new Error("信很长，请用「打印」保存为多页 PDF。");
  c.width = width * scale;
  c.height = h * scale;
  g.scale(scale, scale);
  g.fillStyle = p?.tone || bg[l.paper];
  g.fillRect(0, 0, width, h);
  if (l.paper === 3) {
    for (let x = 0; x < width; x += 50) {
      const b = g.createLinearGradient(x, 0, x + 50, 0);
      b.addColorStop(0, "#76502c42");
      b.addColorStop(0.08, "#fff9d525");
      b.addColorStop(0.93, "#7a501308");
      b.addColorStop(1, "#643c2c52");
      g.fillStyle = b;
      g.fillRect(x, 0, 50, h);
    }
  }
  g.globalCompositeOperation = "multiply";
  g.fillStyle = g.createPattern(noise, "repeat")!;
  g.fillRect(0, 0, width, h);
  if (art) {
    const ah = Math.round((width * art.height) / art.width);
    const wash = document.createElement("canvas");
    wash.width = width * 2;
    wash.height = ah * 2;
    const w = wash.getContext("2d")!;
    w.drawImage(art, 0, 0, wash.width, wash.height);
    w.globalCompositeOperation = "destination-in";
    const fade = w.createLinearGradient(0, 0, 0, wash.height);
    fade.addColorStop(0, "rgba(0,0,0,0)");
    fade.addColorStop(0.45, p ? "rgba(0,0,0,.24)" : "rgba(0,0,0,.38)");
    fade.addColorStop(1, "rgba(0,0,0,.85)");
    w.fillStyle = fade;
    w.fillRect(0, 0, wash.width, wash.height);
    g.drawImage(wash, 0, h - ah, width, ah);
  }
  g.globalCompositeOperation = "source-over";
  g.strokeStyle = "#8c674c44";
  g.lineWidth = 1;
  g.strokeRect(32, 32, width - 64, h - 64);
  g.fillStyle = p ? "#49617b" : "#9a392b";
  g.font = p ? "32px " + metaFont : "26px Ma";
  g.textAlign = l.rtl ? "right" : "left";
  g.direction = l.rtl ? "rtl" : "ltr";
  g.fillText(p?.name || "尺素", l.rtl ? width - pad : pad, 97, 320);
  g.fillStyle = "#6e6151";
  g.font = "18px " + dateFont;
  g.textAlign = l.rtl ? "left" : "right";
  g.fillText(date, l.rtl ? pad : width - pad, 96, 310);
  const color = inks[l.ink];
  g.fillStyle = color;
  g.font = size + "px " + family;
  function draw(s: string, y: number, sign = false) {
    const right = sign ? !l.rtl : l.rtl || rtl(s);
    g.textAlign = right ? "right" : "left";
    g.direction = l.rtl || rtl(s) ? "rtl" : "ltr";
    g.fillText(s, right ? width - pad : pad, y, width - 2 * pad);
  }
  let y = 162;
  for (const s of to) {
    draw(s, y);
    y += leading;
  }
  y += 18;
  g.strokeStyle = "#846a502c";
  g.lineWidth = 1;
  if (!l.vertical) {
    for (const row of lines) {
      g.beginPath();
      g.moveTo(pad, y + 14);
      g.lineTo(width - pad, y + 14);
      g.stroke();
      draw(row, y);
      y += leading;
    }
  } else {
    g.textAlign = "center";
    g.direction = "ltr";
    lines.forEach((row, i) => {
      const x = width - pad - 22 - (i % 13) * 50,
        top = y + 756 * Math.floor(i / 13);
      g.beginPath();
      g.moveTo(x - 25, top - 25);
      g.lineTo(
        x - 25,
        top + (Math.floor(i / 13) === pages - 1 ? tail : 756) - 55,
      );
      g.stroke();
      chars(row).forEach((c, j) => g.fillText(c, x, top + j * 29));
    });
    y += textH;
  }
  if (l.strokes.length) {
    g.save();
    g.translate(pad, y - 15);
    g.scale((width - pad * 2) / 680, (width - pad * 2) / 680);
    g.lineCap = "round";
    g.lineJoin = "round";
    for (const st of l.strokes) {
      g.strokeStyle = inks[st.color];
      g.lineWidth = st.size;
      g.stroke(new Path2D(st.line));
    }
    g.restore();
    y += 340;
  }
  y += 22;
  for (const s of from) {
    draw(s, y, true);
    y += leading;
  }
  const file = await new Promise<Blob | null>((resolve) =>
    c.toBlob(resolve, "image/png"),
  );
  if (!file) throw new Error("图片生成失败，请尝试打印保存。");
  return new File([file], "尺素-" + day(l.created) + ".png", {
    type: "image/png",
  });
}
export function download(f: File) {
  const url = URL.createObjectURL(f),
    a = document.createElement("a");
  a.href = url;
  a.download = f.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

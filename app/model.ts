export const people = ["所爱之人", "过去的自己", "此刻的自己", "未来的自己"];
export const prompts = [
  "今天，有件小事想讲给你听……",
  "那一天的你，还不知道后来发生了什么。",
  "此刻，窗外是什么样子？",
  "当你读到这封信，我们的愿望实现了吗？",
];
export const papers = ["素宣", "花笺", "山水", "竹简", "蓝笺"];
export const inks = ["#2e2c29", "#95402f", "#245e59", "#364f78", "#7a5272"];
export const inkNames = ["松烟", "朱砂", "黛绿", "靛青", "藕荷"];
export const types = ["楷书", "行书", "宋体", "黑体", "西文手写"];
export const fonts = [
  "Wenkai,WorldSerif,Extended,Marks,Naskh,Bengali,JP,KaiTi,serif",
  "Ma,Extended,Marks,Naskh,Bengali,JP,KaiTi,serif",
  "Song,Extended,Marks,Naskh,Bengali,JP,serif",
  "Hei,Extended,Marks,Naskh,Bengali,JP,sans-serif",
  "PenLatin,WorldSerif,Wenkai,Extended,Marks,Naskh,Bengali,JP,cursive",
];
export function typeface(l: Letter) {
  return l.place == null && l.face === 4
    ? "Dance,Wenkai,Extended,Marks,Naskh,Bengali,JP,cursive"
    : fonts[l.face];
}
export type Stroke = { color: number; size: number; line: string };
export interface Content {
  place?: number;
  rtl?: boolean;
  opener?: string;
  closer?: string;
  body: string;
  from: string;
  paper: number;
  face: number;
  ink: number;
  vertical: boolean;
  strokes: Stroke[];
  guide: string;
}
export interface Meta {
  id: string;
  recipient: string;
  kind: number;
  unlock: string;
  sealed: number;
  created: number;
  modified: number;
}
export type Letter = Meta & Content;
export function day(t = Date.now()) {
  return new Date(t + 28800000).toISOString().slice(0, 10);
}
export function pretty(d: string) {
  return d.replace("-", " 年 ").replace("-", " 月 ") + " 日";
}
export function isLocked(l: Meta, today = day()) {
  return !!l.sealed && l.unlock > today;
}
export function hasText(l: Letter) {
  return !!(l.body.trim() || l.strokes.length);
}
export function fresh(kind: number, guide = "", body = "", paper = 0): Letter {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    created: now,
    modified: 0,
    recipient: kind ? people[kind] : "",
    kind,
    sealed: 0,
    unlock: kind === 3 ? day(now + 365 * 86400000) : "",
    from: "",
    body,
    guide,
    paper,
    face: 0,
    ink: 0,
    vertical: paper === 3,
    strokes: [],
  };
}
export function greeting(today: string): Letter {
  const l = fresh(0, "", "", 1);
  const date = Date.parse(today || day());
  return {
    ...l,
    id: "welcome",
    created: date,
    modified: date,
    recipient: "在这里停下来的你",
    from: "尺素　敬上",
    sealed: 1,
    body: "见字如晤。\n\n你说，想给缓慢的真情留一个空间。我便把这张书桌安放在海边。一转身，是用许多种语言写成的远方。\n\n一封信是从什么时候开始写的呢？\n\n也许是路过菜场，忽然看见一筐青梅。你拎着菜，在人声里站了一会儿，心想，要是那个人在，一定会买上两斤。\n\n那一刻，信就已经起了头。\n\n我们常常等到有了大事，才郑重地拿起笔。可我想，若有一天能再收到故人的信，多希望里面只写着，青梅上市了。你往年腌梅子的那只玻璃罐，还在我这里。\n\n愿你今天想起的那件小事，有人知道。",
  };
}

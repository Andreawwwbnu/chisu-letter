import { useState, useEffect, useRef, type ReactNode } from "react";
import {
  X,
  AudioLines,
  Pause,
  Volume2,
  CloudRain,
  Waves,
  Music2,
  Check,
} from "lucide-react";

export async function api<T>(body?: object, params = ""): Promise<T> {
  const r = await fetch("/api/desk" + params, {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  });
  const data = await r.json().catch(() => null);
  if (!r.ok || !data)
    throw new Error(
      (data as { error?: string } | null)?.error ||
        "暂时连不上信匣，请稍后再试。",
    );
  return data as T;
}
export const errorText = (error: unknown) =>
  error instanceof TypeError
    ? "网络暂时中断，请稍后重试。"
    : error instanceof Error
      ? error.message
      : "未能完成，请重试";
export function Modal({
  close,
  children,
  wide = "",
  label,
}: {
  close: () => void;
  children: ReactNode;
  wide?: string;
  label: string;
}) {
  const ele = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ele.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={"modal " + wide}
      aria-label={label}
      ref={ele}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ele.current) close();
      }}
    >
      <div className="modal-body">
        <button aria-label="关闭" className="dismiss icon" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
export function Sound() {
  const [open, show] = useState(false),
    [mode, set] = useState(-1),
    [level, levelTo] = useState(36);
  const box = useRef<HTMLDivElement>(null),
    current = useRef<{
      ctx: AudioContext;
      timer: number;
      volume: GainNode;
    } | null>(null);
  function stop() {
    const player = current.current;
    if (player) {
      window.clearInterval(player.timer);
      player.ctx.close();
      current.current = null;
    }
    set(-1);
  }
  useEffect(() => {
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) show(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") show(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", esc);
      stop();
    };
  }, []);
  function play(i: number) {
    stop();
    if (i === mode) return;
    const ctx = new AudioContext(),
      volume = ctx.createGain();
    volume.gain.value = level * 0.01;
    volume.connect(ctx.destination);
    ctx.resume();
    const noise = (
      freq: number,
      gain: number,
      type: BiquadFilterType,
      lfo = 0,
    ) => {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 7, ctx.sampleRate);
      const buffer = buf.getChannelData(0);
      for (let j = 0; j < buffer.length; j++) buffer[j] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filt = ctx.createBiquadFilter();
      filt.type = type;
      filt.frequency.value = freq;
      filt.Q.value = 0.45;
      const g = ctx.createGain();
      g.gain.value = gain;
      src.connect(filt).connect(g).connect(volume);
      src.start();
      if (lfo) {
        const osc = ctx.createOscillator();
        osc.frequency.value = lfo;
        const scale = ctx.createGain();
        scale.gain.value = gain * 0.76;
        osc.connect(scale).connect(g.gain);
        osc.start();
      }
    };
    let timer = 0;
    if (i === 0) {
      noise(540, 0.44, "lowpass", 0.046);
      noise(3300, 0.104, "bandpass", 0.027);
    }
    if (i === 1) {
      noise(220, 0.72, "lowpass", 0.115);
      noise(680, 0.29, "lowpass", 0.112);
      noise(1650, 0.093, "bandpass", 0.108);
    }
    if (i === 2) {
      let note = 0;
      const chime = () => {
        const f = [
          293.66, 440, 493.88, 369.99, 329.63, 293.66, 220, 246.94, 329.63, 440,
          587.33, 493.88, 440, 329.63, 293.66, 220,
        ][note++ % 16];
        [1, 2, 3.006].forEach((mul, j) => {
          const t = ctx.currentTime,
            osc = ctx.createOscillator(),
            g = ctx.createGain();
          osc.frequency.value = f * mul;
          g.gain.setValueAtTime(0, t);
          g.gain.linearRampToValueAtTime(0.23 / (j * j * 4 + 1), t + 0.046);
          g.gain.exponentialRampToValueAtTime(0.00001, t + 5 - j);
          osc.connect(g).connect(volume);
          osc.start();
          osc.stop(t + 5);
        });
      };
      chime();
      timer = window.setInterval(chime, 1750);
    }
    current.current = { ctx, volume, timer };
    set(i);
  }
  return (
    <div className="sound" ref={box}>
      <button
        className={"sound-toggle " + (mode >= 0 ? "playing" : "")}
        aria-label="环境声音"
        title="环境声音"
        aria-expanded={open}
        onClick={() => show(!open)}
      >
        <AudioLines size={22} />
        <span>{mode < 0 ? "听音" : ["檐雨", "海潮", "晚钟"][mode]}</span>
      </button>
      {open && (
        <div className="options lift">
          <h3>书桌声景</h3>
          {[CloudRain, Waves, Music2].map((Icon, i) => (
            <button
              key={i}
              className={i === mode ? "active" : ""}
              onClick={() => play(i)}
            >
              <Icon />
              {["檐下听雨", "海边潮声", "远处晚钟"][i]}
              {i === mode ? <Pause /> : null}
            </button>
          ))}
          <label>
            <Volume2 />
            <input
              type="range"
              min={0}
              max={100}
              value={level}
              aria-label="音量"
              onChange={(e) => {
                levelTo(+e.target.value);
                if (current.current)
                  current.current.volume.gain.value = +e.target.value * 0.01;
              }}
            />
          </label>
          {mode >= 0 && (
            <button className="small" onClick={stop}>
              关闭声音
            </button>
          )}
        </div>
      )}
    </div>
  );
}
export function Signature({
  onClose,
  sign,
  update,
}: {
  onClose: () => void;
  sign: string;
  update: (v: string) => void;
}) {
  const [v, change] = useState(sign);
  return (
    <Modal close={onClose} label="我的书桌">
      <h2>我的书桌</h2>
      <p className="gentle">留一个常用的落款，下一封信会自动署上这个名字。</p>
      <label className="field">
        默认落款
        <input
          maxLength={50}
          placeholder="你的名字或笔名"
          value={v}
          onChange={(e) => change(e.target.value)}
        />
      </label>
      <p className="note">
        落款仅保存在本机。信件与收藏保存在当前账号的私人信匣。写给未来的信依北京时间启封，届时请回到信匣查收。
      </p>
      <button
        className="primary"
        onClick={() => {
          update(v.trim());
          onClose();
        }}
      >
        <Check />
        保存落款
      </button>
    </Modal>
  );
}

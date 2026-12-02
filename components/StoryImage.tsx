"use client";
import { useEffect, useState } from "react";
import { GIFT_OPEN_DATE } from "@/lib/config";

const W = 1080;
const H = 1920;
// Instagram/Facebook story-ийн дээд, доод 250px-д апп-ийн товч давхардана — гол агуулгыг дунд нь байрлуулна
const SAFE_TOP = 260;
const SAFE_BOTTOM = H - 260;

/** Зурагт хөдөлгөөнгүй үед зөв харагдах хамгийн бага стиль (хуудасны CSS SVG-тэй хамт очдоггүй). */
const SVG_STYLE = `
  .glint, .ripple, .slot { display: none; }
  .garland { fill: none; stroke-width: 3; stroke-linecap: round; stroke-dasharray: 0 6.5; }
`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Гацуурын зургийг уншиж чадсангүй."));
    img.src = src;
  });
}

type StoryOpts = { name: string; count: number; url: string; fontHand: string; fontUi: string };

/** Гацуурын SVG-г өгөгдсөн нэмэлт стиль, хэмжээтэйгээр зураг болгох бэлтгэл. */
function prepareSvg(svgEl: SVGSVGElement, css: string) {
  const vb = svgEl.viewBox.baseVal;
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.removeAttribute("style");
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = css;
  clone.insertBefore(style, clone.firstChild);
  return { vb, clone, style };
}

function svgUrl(clone: SVGSVGElement, w: number, h: number) {
  clone.setAttribute("width", String(Math.round(w)));
  clone.setAttribute("height", String(Math.round(h)));
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
}

/** Цасны ширхгүүд (тогтмол seed — зураг бүр ижил). */
const FLAKES = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 140 }, () => ({ x: rnd() * W, y: rnd() * H, r: 1.5 + rnd() * 4.5, a: 0.25 + rnd() * 0.6, sway: rnd() * Math.PI * 2 }));
})();

function drawSnow(ctx: CanvasRenderingContext2D, t: number) {
  ctx.fillStyle = "#fff";
  for (const f of FLAKES) {
    // Том ширхэг хурдан унана (гүний мэдрэмж)
    const y = (((f.y + t * (40 + f.r * 22)) % H) + H) % H;
    const x = f.x + Math.sin(t * 1.3 + f.sway) * 14;
    ctx.globalAlpha = f.a;
    ctx.beginPath();
    ctx.arc(x, y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Story-ийн суурь давхарга (тэнгэр + бичвэр) ба гацуурын байрлалыг тооцно. */
function layout(vb: DOMRect, opts: StoryOpts) {
  const bgC = document.createElement("canvas");
  bgC.width = W;
  bgC.height = H;
  const bgx = bgC.getContext("2d")!;
  const bg = bgx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#3a0306");
  bg.addColorStop(0.45, "#8e0d14");
  bg.addColorStop(1, "#c4060c");
  bgx.fillStyle = bg;
  bgx.fillRect(0, 0, W, H);

  // Бичвэрүүд тусдаа давхаргад (цасны дээр зурагдана)
  const txC = document.createElement("canvas");
  txC.width = W;
  txC.height = H;
  const ctx = txC.getContext("2d")!;

  // Гарчиг
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffffcc";
  ctx.font = `700 40px ${opts.fontUi}`;
  ctx.fillText("Шинэ жилийн гацуур", W / 2, SAFE_TOP + 40);
  ctx.fillStyle = "#fff";
  let size = 130;
  ctx.font = `700 ${size}px ${opts.fontHand}`;
  while (ctx.measureText(opts.name).width > W - 120 && size > 60) ctx.font = `700 ${(size -= 6)}px ${opts.fontHand}`;
  ctx.shadowColor = "#0006";
  ctx.shadowBlur = 18;
  ctx.fillText(opts.name, W / 2, SAFE_TOP + 40 + size);
  ctx.shadowBlur = 0;

  // Гацуур — үлдсэн зайд багтаана
  const top = SAFE_TOP + 40 + size + 50;
  const bottom = SAFE_BOTTOM - 210;
  const scale = Math.min((W - 80) / vb.width, (bottom - top) / vb.height);
  const tw = vb.width * scale;
  const th = vb.height * scale;
  const tx = (W - tw) / 2;
  const ty = top + (bottom - top - th) / 2;

  // Тоо, задлах өдөр
  const pill = (text: string, y: number, fill: string, color: string, font: string) => {
    ctx.font = font;
    const w = ctx.measureText(text).width + 64;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect((W - w) / 2, y - 46, w, 70, 35);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.fillText(text, W / 2, y);
  };
  pill(`🎁 ${opts.count} бэлэг чимэглэл өлгөгдсөн`, bottom + 70, "#ffffff26", "#fff", `800 36px ${opts.fontUi}`);
  pill(`Бэлгүүдийг ${GIFT_OPEN_DATE}-нд задална`, bottom + 160, "#ffd36b", "#5a3a00", `800 34px ${opts.fontUi}`);

  // Холбоос
  ctx.fillStyle = "#ffffffd9";
  ctx.font = `700 32px ${opts.fontUi}`;
  ctx.fillText("Миний гацуурт бэлэг өлгөөрэй 🎄", W / 2, SAFE_BOTTOM + 70);
  ctx.font = `800 34px ${opts.fontUi}`;
  ctx.fillStyle = "#ffe7a0";
  ctx.fillText(opts.url.replace(/^https?:\/\//, ""), W / 2, SAFE_BOTTOM + 120);

  return { bg: bgC, text: txC, tw, th, tx, ty };
}

function drawGlow(ctx: CanvasRenderingContext2D, L: { tw: number; th: number; ty: number }, pulse: number) {
  const glow = ctx.createRadialGradient(W / 2, L.ty + L.th * 0.5, 10, W / 2, L.ty + L.th * 0.5, L.tw * (0.7 + 0.06 * pulse));
  glow.addColorStop(0, `rgba(255,217,138,${0.33 + 0.12 * pulse})`);
  glow.addColorStop(1, "#ffd98a00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, L.ty - 100, W, L.th + 200);
}

/** Гацуурын одоогийн SVG-г (чимэглэл, загвартай нь) 1080×1920 story зураг болгоно. */
export async function renderStory(svgEl: SVGSVGElement, opts: StoryOpts) {
  await document.fonts?.ready;
  const { vb, clone } = prepareSvg(svgEl, SVG_STYLE);
  const L = layout(vb, opts);
  const tree = await loadImage(svgUrl(clone, L.tw, L.th));

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.drawImage(L.bg, 0, 0);
  drawSnow(ctx, 0);
  drawGlow(ctx, L, 0);
  ctx.drawImage(tree, L.tx, L.ty, L.tw, L.th);
  ctx.drawImage(L.text, 0, 0);

  return new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Зураг үүсгэж чадсангүй."))), "image/png"));
}

/* ---------------- Хөдөлгөөнт story (видео) ---------------- */

const VIDEO_SECONDS = 7;
const VIDEO_TYPES = ["video/mp4;codecs=avc1.42E01F", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];

export function videoType() {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined" || !HTMLCanvasElement.prototype.captureStream) return null;
  return VIDEO_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

/** Хуудасны гацуурын хөдөлгөөний CSS (keyframes + .tree-art дүрэм) — SVG зурагт хамт оруулна. */
function treeAnimationCss() {
  const out: string[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const r of Array.from(rules)) {
      if (r instanceof CSSKeyframesRule) out.push(r.cssText);
      // Зөвхөн SVG доторх элементийн дүрэм (`.tree-art .x`, `svg .x`); үндэс svg-ийн хэмжээ, :hover-ийг алгасна
      else if (r instanceof CSSStyleRule && /(\.tree-art|(^|,\s*)svg)\s+[.#\w[]/.test(r.selectorText) && !r.selectorText.includes(":hover"))
        out.push(r.cssText.replace(/\.tree-art\s+/g, ""));
    }
  }
  return out.join("\n");
}

/**
 * Хөдөлгөөнийг тухайн агшинд «зогсоох»: элемент бүрийн animation-delay-г `--t` хувьсагчаар хойш шилжүүлнэ.
 * Ингэснээр кадр бүрт зөвхөн `--t`-г өөрчилж SVG-г дахин зурна.
 */
function freezeAt(live: SVGSVGElement, clone: SVGSVGElement, injected: Element) {
  const a = [live, ...Array.from(live.querySelectorAll<SVGElement>("*"))];
  const b = [clone, ...Array.from(clone.querySelectorAll<SVGElement>("*"))].filter((el) => el !== injected);
  a.forEach((el, i) => {
    const target = b[i];
    if (!target) return;
    const cs = getComputedStyle(el);
    const delays = cs.animationDelay.split(",").map((d) => d.trim() || "0s");
    target.style.setProperty("animation-delay", delays.map((d) => `calc(${d} - var(--t))`).join(", "));
    target.style.setProperty("animation-play-state", "paused");
  });
}

/** Гацуурын хөдөлгөөн (гэрэл анивчих, чимэглэл найгах, од гялалзах) + унах цастай 1080×1920 богино видео. */
export async function renderStoryVideo(svgEl: SVGSVGElement, opts: StoryOpts, onProgress?: (p: number) => void) {
  const mime = videoType();
  if (!mime) throw new Error("Энэ хөтөч видео үүсгэхийг дэмжихгүй байна. Зураг татаж болно.");
  await document.fonts?.ready;
  const { vb, clone, style: styleEl } = prepareSvg(svgEl, `${treeAnimationCss()}\n.slot { display: none; }\n.garland { fill: none; stroke-width: 3; stroke-linecap: round; stroke-dasharray: 0 6.5; }`);
  freezeAt(svgEl, clone, styleEl);
  const L = layout(vb, opts);
  const baseCss = styleEl.textContent;
  const frameAt = (t: number) => {
    styleEl.textContent = `svg { --t: ${t.toFixed(3)}s; }\n${baseCss}`;
    return loadImage(svgUrl(clone, L.tw, L.th));
  };
  // Эхний кадрыг урьдчилан ачаална (бичлэг эхлэхэд хоосон харагдахгүй)
  let tree = await frameAt(0);

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const draw = (t: number) => {
    ctx.drawImage(L.bg, 0, 0);
    drawSnow(ctx, t);
    drawGlow(ctx, L, (Math.sin(t * 2.4) + 1) / 2);
    ctx.drawImage(tree, L.tx, L.ty, L.tw, L.th);
    ctx.drawImage(L.text, 0, 0);
  };
  draw(0);

  const stream = c.captureStream(30);
  const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const done = new Promise<Blob>((resolve, reject) => {
    rec.onstop = () => (chunks.length ? resolve(new Blob(chunks, { type: mime.split(";")[0] })) : reject(new Error("Видео үүсгэж чадсангүй.")));
    rec.onerror = () => reject(new Error("Видео үүсгэж чадсангүй."));
  });
  rec.start(500);

  // Бодит цагаар явна: кадр удаан зурагдсан ч видеоны хурд зөв байна
  const start = performance.now();
  let pending: Promise<HTMLImageElement> | null = null;
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      if (t >= VIDEO_SECONDS) return resolve();
      onProgress?.(t / VIDEO_SECONDS);
      // Гацуурын дараагийн кадрыг арын горимд бэлдэнэ, цас ба гэрэл кадр бүрт шинэчлэгдэнэ
      if (!pending) pending = frameAt(t).then((img) => (tree = img)).finally(() => (pending = null));
      draw(t);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  rec.stop();
  stream.getTracks().forEach((tr) => tr.stop());
  onProgress?.(1);
  return done;
}

type Made = { blob: Blob; src: string; video: boolean };

/** «Story зураг / видео» товчнууд + урьдчилан харах цонх (хуваалцах / татах). */
export default function StoryButton({ getSvg, name, count, url }: { getSvg: () => SVGSVGElement | null; name: string; count: number; url: string }) {
  const [busy, setBusy] = useState<"" | "img" | "video">("");
  const [progress, setProgress] = useState(0);
  const [made, setMade] = useState<Made | null>(null);
  const [err, setErr] = useState("");
  const [canVideo, setCanVideo] = useState(false);
  useEffect(() => setCanVideo(!!videoType()), []);

  const ext = made?.video ? (made.blob.type.includes("mp4") ? "mp4" : "webm") : "png";
  const fileName = `gatsuur-story.${ext}`;
  const file = made ? new File([made.blob], fileName, { type: made.blob.type }) : null;
  const canShare = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });

  useEffect(() => () => {
    if (made) URL.revokeObjectURL(made.src);
  }, [made]);

  async function make(video: boolean) {
    const svg = getSvg();
    if (!svg || busy) return;
    setBusy(video ? "video" : "img");
    setProgress(0);
    setErr("");
    try {
      const css = getComputedStyle(document.body);
      const opts = {
        name,
        count,
        url,
        fontHand: css.getPropertyValue("--f-hand") || "cursive",
        fontUi: css.getPropertyValue("--f-ui") || "sans-serif",
      };
      const blob = video ? await renderStoryVideo(svg, opts, setProgress) : await renderStory(svg, opts);
      setMade({ blob, src: URL.createObjectURL(blob), video });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Зураг үүсгэж чадсангүй.");
    } finally {
      setBusy("");
    }
  }

  async function share() {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: `${name} · Шинэ жилийн гацуур` });
    } catch {
      /* хэрэглэгч цуцалсан */
    }
  }

  return (
    <>
      <div className="story-btns">
        <button className="btn secondary story-btn" onClick={() => make(false)} disabled={!!busy}>
          {busy === "img" ? "Зураг бэлдэж байна…" : "📸 Story зураг"}
        </button>
        {canVideo && (
          <button className="btn secondary story-btn" onClick={() => make(true)} disabled={!!busy}>
            {busy === "video" ? `Бичиж байна… ${Math.round(progress * 100)}%` : "🎬 Хөдөлгөөнт story"}
          </button>
        )}
      </div>
      {err && <div className="err">{err}</div>}
      {made && (
        <div className="reader" onClick={() => setMade(null)}>
          <div className="story-modal" onClick={(e) => e.stopPropagation()}>
            {made.video ? (
              <video src={made.src} className="story-preview" autoPlay loop muted playsInline />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={made.src} alt="Гацуурын story зураг" className="story-preview" />
            )}
            <div className="story-actions">
              {canShare && (
                <button className="btn festive" onClick={share}>
                  📤 Instagram / Facebook-т хуваалцах
                </button>
              )}
              <a className="btn primary" href={made.src} download={fileName}>
                ⬇️ {made.video ? "Видео татах" : "Зураг татах"}
              </a>
              <button className="btn secondary small" onClick={() => setMade(null)}>
                Хаах
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

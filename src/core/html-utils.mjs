export function escapeAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function number(value) {
  return Number(value).toFixed(3).replace(/\.?0+$/, "");
}

export function cssLength(value, fallback = 0) {
  if (typeof value === "string") return value;
  if (Number.isFinite(Number(value))) return `${Number(value)}px`;
  return `${fallback}px`;
}

export function percent(value, fallback = 0) {
  if (typeof value === "string" && value.endsWith("%")) return value;
  if (Number.isFinite(Number(value))) return `${Number(value)}%`;
  return `${fallback}%`;
}

const ANCHORS = {
  center: ["50%", "50%", "-50%", "-50%"],
  left: ["24%", "50%", "-50%", "-50%"],
  right: ["76%", "50%", "-50%", "-50%"],
  top: ["50%", "24%", "-50%", "-50%"],
  bottom: ["50%", "76%", "-50%", "-50%"],
  "left-third": ["33%", "50%", "-50%", "-50%"],
  "right-third": ["67%", "50%", "-50%", "-50%"],
  "top-left": ["24%", "28%", "-50%", "-50%"],
  "top-right": ["76%", "28%", "-50%", "-50%"],
  "bottom-left": ["24%", "72%", "-50%", "-50%"],
  "bottom-right": ["76%", "72%", "-50%", "-50%"],
};

export function anchorPoint(anchor = "center") {
  const [left, top] = ANCHORS[anchor] || ANCHORS.center;
  return { left, top };
}

export function anchorStyle(anchor = "center", x = 0, y = 0) {
  const [left, top, tx, ty] = ANCHORS[anchor] || ANCHORS.center;
  // Keep anchor centering outside `transform`: GSAP owns transform during
  // animation and may otherwise replace the authored translate percentage.
  return `left:calc(${left} + ${cssLength(x)});top:calc(${top} + ${cssLength(y)});translate:${tx} ${ty};`;
}

export function layerTiming(item, beat) {
  return {
    start: number(item.start ?? 0),
    duration: number(item.duration ?? Math.max(0.1, beat.duration - (item.start ?? 0))),
  };
}

// Scroll film, text and demos of a page. <body data-scenes="/home.js"> names the module with the scenes.
import { clamp, film, soft } from "/film.js";

const $ = (s) => document.querySelector(s);

async function show() {
  const root = document.documentElement; if (!root.classList.contains("film")) return;
  const scenes = [...document.querySelectorAll(".scene")], tabs = [...document.querySelectorAll(".dock a")];
  const beats = scenes.map((s) => [...s.querySelectorAll(".beat")]), hero = $(".hero .copy"); let now = -1;
  // Each part of a scene gets an equal share of the scroll; the first is there from the start, the last stays to the end.
  const gap = (of) => Math.min(0.02, 0.07 / of), fade = (of) => Math.min(0.06, 0.2 / of), from = (n, of) => (n ? n / of + gap(of) : -9), to = (n, of) => (n === of - 1 ? 1.12 : (n + 1) / of - gap(of));
  const put = (el, a, y) => { el.style.opacity = a; el.style.transform = `translateY(${y}px)`; el.style.pointerEvents = a > 0.5 ? "" : "none"; };
  const made = film($("#film"), scenes, (await import(document.body.dataset.scenes)).default, (ps, i) => {
    const h = clamp(ps[0] / 0.42, 0, 1); put(hero, 1 - h, -h * 60);
    for (let k = Math.max(1, i - 1); k <= Math.min(ps.length - 1, i + 1); k++) beats[k].forEach((el, n, { length }) => {
      const p = ps[k], f = fade(length), into = soft(clamp((p - from(n, length)) / f)), gone = soft(clamp((p - to(n, length) + f) / f)); put(el, into * (1 - gone), (1 - into) * 44 - gone * 44);
    });
    const at = ps.at(-1) > 1.15 ? "" : scenes[i].id; if (at !== now) { now = at; const t = tabs.find((a) => a.hash === "#" + at); $(".dock")?.classList.toggle("on", !!t); tabs.forEach((a) => (a === t ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"))); }
  });
  if (!made) { root.classList.remove("film"); return; }
  $("#film").addEventListener("webglcontextlost", () => root.classList.remove("film"));
  // Links in a part that is not on the screen yet: bring that part up when it gets the focus.
  beats.forEach((list, i) => list.forEach((el, n, { length }) => el.addEventListener("focusin", () => { if (+el.style.opacity < 0.5) scrollTo({ top: made.place(i, (n + 0.5) / length) }); })));
}
function dialogs() {
  for (const b of document.querySelectorAll("[data-open]")) b.addEventListener("click", () => { document.getElementById(b.dataset.open).showModal(); dispatchEvent(new Event("resize")); });
  for (const d of document.querySelectorAll("dialog")) { d.querySelector(".close").addEventListener("click", () => d.close()); d.addEventListener("click", (e) => { if (e.target === d) d.close(); }); }
}

for (const f of [show, dialogs]) Promise.resolve().then(f).catch((e) => console.error(f.name, e));
if ($("dialog, .machine")) import("/demos.js");

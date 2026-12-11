// Oriel site: evening, Still, each film's emblem, the film players, the carousel strip, the contents.

const root = document.documentElement;
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private window: the choice lasts this page */ } },
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)");

// Evening: the cross-site dark ground, a toggle whose pressed state is the evening, persisted in localStorage.
const theme = document.querySelector(".theme");
const isEvening = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
if (theme) {
  const show = () => theme.setAttribute("aria-pressed", String(isEvening()));
  show();
  theme.addEventListener("click", () => {
    const flip = () => {
      root.dataset.theme = isEvening() ? "light" : "dark";
      store.set("oriel-theme", root.dataset.theme);
      show();
    };
    // day turns to evening as a change of light, where the browser can (oriel.css, view transitions)
    if (document.startViewTransition && !reduced.matches) document.startViewTransition(flip); else flip();
  });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", show);
}

// Still: brings every moving picture to rest at once (SI-3, WCAG 2.2.2), remembered on this device.
const still = document.querySelector(".still");
const isStill = () => root.dataset.still === "1" || reduced.matches;
if (still) {
  still.setAttribute("aria-pressed", String(root.dataset.still === "1"));
  still.addEventListener("click", () => {
    const on = root.dataset.still !== "1";
    if (on) root.dataset.still = "1"; else delete root.dataset.still;
    store.set("oriel-still", on ? "1" : "0");
    still.setAttribute("aria-pressed", String(on));
  });
}

// Emblems. Each film's picture moves the way its idea moves (SI-2), at a drawn 24 frames a second (SI-5),
// and comes to rest when the reader attends to it (SI-3).
const FPS = 24;
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(Math.max(x, 0), 1));
// coming to rest: eases in, overshoots slightly and settles back (SI-5)
const back = (x) => { const t = Math.min(Math.max(x, 0), 1), c = 1.4; return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2; };

const motions = {
  // Seneca, Letters 3.6: "she has created both day and night". The sun goes down as the moon comes up, and back;
  // at rest the two hang level, the balance he asks for.
  "day-and-night"(el) {
    const sun = el.querySelector(".sun"), moon = el.querySelector(".moon");
    const PERIOD = 28; // seconds for a whole day and night
    return (time, rest) => {
      const s = (1 - Math.cos((2 * Math.PI * time) / PERIOD)) / 2; // 0: day, 1: night, eased at both turns
      const k = s + (0.5 - s) * rest; // rest pulls both to the middle
      const h = el.clientHeight;
      // the sky's horizon sits at about 0.6 of its height: the sun sinks to it, the moon climbs from it
      sun.style.transform = `translateY(${(0.08 + 0.34 * k) * h}px)`;
      moon.style.transform = `translateY(${(0.42 - 0.34 * k) * h}px)`;
    };
  },
  // Film 2, after Seneca, On Anger 2.28.6. A friend's house seen from outside: curtains drawn, door shut, and the light
  // on inside all along. Now and then a curtain parts a crack, or the door opens a little, and shuts again; given
  // attention, the curtains part and the door opens on the lit rooms. "two-fronts" sets your own house, lit in every
  // window, beside hers.
  "closed-front": (el) => closedFront(el, EMBLEM_GEO["closed-front"]),
  "two-fronts": (el) => closedFront(el, EMBLEM_GEO["two-fronts"]),
  // Film 3: a soulmate is made, one knot at a time, each one a small thing two people have come to know. A red cord with
  // two knots in it; beside them a loop of its thread stands up and sways, and now and then nearly closes. Given
  // attention, it is pulled tight into one more knot (src/posts/soulmates/SiteFigures.tsx, THE EMBLEM).
  knot: (el) => knot(el),
  // Film 4, "two-kinds" (Bhagavad Gita 17.20 and 17.21; src/posts/being-nice/SiteFigures.tsx, THE EMBLEM): the free gift
  // flies off and the grudging one comes home to roost. A spare of you folds into a bird that glides off for good, while
  // the bird on your head flies out with it, turns back and lands on you again; given attention, the grudging bird is
  // home on your head and the free one is leaving over the edge.
  "two-kinds": (el) => twoKinds(el),
};

// Film 3's cord is chalk on paper: it moves as the film moves it, by one drawing replacing the next on twos (12 a second),
// with stillness between moves. One of six drawings shows at a time.
function knot(el) {
  const names = ["loop-a", "loop-b", "loop-c", "half", "squeeze", "tight"];
  const imgs = Object.fromEntries(names.map((n) => [n, el.querySelector(`.${n}`)]));
  let shown = null;
  const show = (n) => {
    if (n === shown) return;
    for (const k of names) imgs[k].style.visibility = k === n ? "visible" : "hidden";
    shown = n;
  };
  const PERIOD = 14; // seconds: the loop sways at 4 s and back at 6.5 s; it nearly closes at 9.5 s
  const ambient = (t) =>
    t < 4 ? "loop-a" : t < 4.25 ? "loop-b" : t < 6.5 ? "loop-c" : t < 6.75 ? "loop-b" : t < 9.5 ? "loop-a" : t < 10 ? "half" : "loop-a";
  return (time, rest) => {
    const t = (Math.floor(time * 12) / 12) % PERIOD;
    // attention ties it: the loop drawn smaller, the knot with its wrap still open, the knot pulled tight
    show(rest > 0.8 ? "tight" : rest > 0.55 ? "squeeze" : rest > 0.3 ? "half" : ambient(t));
  };
}

// Film 4's paper birds. As the film moves them (src/film/being-nice/film/cast.tsx): a white bird glides on a path through
// timed keys, placed on twos (12 a second), facing the way it flies, seen edge-on for the frames it turns, its nose with
// the climb up to 18 degrees, closing its wings as it lands; a sheet folds in drawings held four frames each. The flight
// keeps a drawn boil: the bird rocks between three poses on every third frame (8 a second). Held pieces never boil, as
// the film's cut paper never does. Every canvas is 900 x 680 px; a moving bird is drawn centred on (450, 340).
// Given attention, a bird is never pulled back: the film's time runs forward, up to twice as fast and passing quickly
// over its pauses, to the moment that completes the idea, and holds there; when attention leaves, it carries on from
// that moment, so a bird that has left never returns. Under reduced motion, and with Still, that moment shows at once.
function keyPath(keys) {
  return (t) => {
    const n = keys.length;
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (keys[i + 1][0] <= t) i++;
    const u = (t - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
    const p0 = keys[Math.max(0, i - 1)][1], p1 = keys[i][1], p2 = keys[i + 1][1], p3 = keys[Math.min(n - 1, i + 2)][1];
    const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (-a + 3 * b - 3 * c + d) * u * u * u);
    return [cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1])];
  };
}
const TWO = 1 / 12;
const twos = (t) => Math.floor(t * 12 + 1e-6) / 12;
// a gliding bird `t` seconds along its path (cast.tsx Glider)
function glideAt(img, path, t, closing = false) {
  const tt = twos(t);
  const side = (g) => (path(g + 0.25)[0] - path(g - 0.25)[0] >= 0 ? 1 : -1);
  const dir = side(tt + TWO), edge = side(tt - TWO) !== dir;
  const a = path(tt - TWO), b = path(tt + TWO), p = path(tt);
  const climb = Math.max(-18, Math.min(18, (Math.atan2(b[1] - a[1], Math.abs(b[0] - a[0]) + 1e-3) * 180) / Math.PI));
  const [rock, lift] = [[0, 1], [1.2, 0.97], [-0.8, 1]][Math.floor(tt * 8 + 1e-6) % 3];
  img.style.transform = `translate(${((p[0] - 450) / 9).toFixed(3)}%, ${((p[1] - 340) / 6.8).toFixed(3)}%) ` +
    `rotate(${edge ? 0 : (climb * dir + rock).toFixed(2)}deg) scale(${dir * (edge ? 0.35 : 1)}, ${((closing ? 0.55 : 1) * lift).toFixed(3)})`;
  return img;
}
// the film's time for an emblem of `period` seconds: its own clock until attention comes, then forward to the moment
// `still` and held there (see above); `pauses`: spans the forward run passes over quickly
function forwardTo(period, still, pauses) {
  const weight = (t) => (pauses.some(([a, b]) => t >= a && t < b) ? 0.04 : 1);
  const wrap = (t) => ((t % period) + period) % period;
  let off = 0, lastRest = 0, last = 0, run = null;
  const latch = (t0, w0) => {
    const d = wrap(still - wrap(t0));
    const n = Math.ceil(d * FPS), ts = [0], es = [0];
    for (let i = 1; i <= n; i++) {
      ts.push(Math.min(d, i / FPS));
      es.push(es[i - 1] + weight(wrap(t0 + (i - 0.5) / FPS)) * (ts[i] - ts[i - 1]));
    }
    const len = es[n], dur = Math.min(1.8, len / 2); // at most twice the film's speed, and done within 1.8 s
    return (w) => {
      if (w === undefined || w0 === undefined || dur <= 0) return t0 + d;
      const e = ease((w - w0) / dur) * len;
      let i = 1;
      while (i < n && es[i] < e) i++;
      const f = es[i] > es[i - 1] ? (e - es[i - 1]) / (es[i] - es[i - 1]) : 1;
      return t0 + ts[i - 1] + f * (ts[i] - ts[i - 1]);
    };
  };
  return (time, rest, wall) => {
    if (rest > lastRest && !run) run = latch(time + off, wall);
    else if (rest < lastRest && rest < 0.999 && run) { off = last - time; run = null; }
    last = run ? run(wall) : time + off;
    lastRest = rest;
    return wrap(last);
  };
}
// one drawing of each named layer shows or hides
function paperLayers(el, names) {
  const imgs = Object.fromEntries(names.map((n) => [n, el.querySelector(`.${n}`)]));
  return (shown) => { for (const n of names) imgs[n].style.visibility = shown.has(n) ? "visible" : "hidden"; return imgs; };
}
// a spare of you swinging out like a page from `at` (edge-on, half, full on twos), and back in from `back`
const swingAt = (t, at, back = Infinity) =>
  t < at ? null : t >= back + 0.25 ? null : t >= back ? ["full", "half", "edge"][Math.floor((t - back) * 12 + 1e-6)] : ["edge", "half", "full"][Math.min(2, Math.floor((t - at) * 12 + 1e-6))];
// a spare folding into a bird from `at`: creased, half folded, the bird rising, four frames each
const foldAt = (t, at) => ["creased", "folding", "bird"][Math.floor((t - at) * 6 + 1e-6)];

// B: a spare swings out (1.5 s) and folds into a bird (3.5 s); the free bird glides off at the top left (4 s) as the
// bird on your head lifts with it, turns back and lands home (7.17 s)
function twoKinds(el) {
  const show = paperLayers(el, ["spare-edge", "spare-half", "spare-full", "creased", "folding", "bird", "perch", "lift", "glide-free", "glide-home"]);
  const free = keyPath([[0, [511, 490]], [0.8, [400, 378]], [1.8, [230, 222]], [2.6, [95, 105]], [3.17, [24, 40]], [3.8, [-130, -80]]]);
  const home = keyPath([[0, [643, 251]], [0.6, [560, 192]], [1.2, [430, 165]], [1.75, [330, 205]], [2.25, [410, 300]], [2.65, [545, 298]], [3.0, [643, 251]]]);
  const clock = forwardTo(16, 7.17, [[0, 1.5], [1.75, 3.5], [7.8, 16]]);
  return (time, rest, wall) => {
    const t = clock(time, rest, wall);
    const on = new Set();
    const sw = t < 3.5 ? swingAt(t, 1.5) : null;
    if (sw) on.add(`spare-${sw}`);
    if (t >= 3.5 && t < 4) on.add(foldAt(t, 3.5));
    if (t >= 4 && t < 7.8) on.add("glide-free");
    if (t < 4 || t >= 7.167) on.add("perch");
    else if (t < 4.167) on.add("lift");
    else on.add("glide-home");
    const imgs = show(on);
    if (on.has("glide-free")) glideAt(imgs["glide-free"], free, t - 4);
    if (on.has("glide-home")) glideAt(imgs["glide-home"], home, t - 4.167, t >= 7.083);
  };
}
// Film 2's emblem geometry, in % of its canvas (src/posts/difficult-one/SiteFigures.tsx, EMBLEM and EMBLEM_NINA): Nina's
// two window holes [left, top, width, height] and her door's hinge. Every layer is the canvas's full size, stacked in
// register.
const EMBLEM_GEO = {
  "closed-front": { holes: [[40.833, 37.5, 7.444, 12.353], [51.722, 37.5, 7.444, 12.353]], hinge: 45.167 },
  "two-fronts": { holes: [[60.833, 37.5, 7.444, 12.353], [71.722, 37.5, 7.444, 12.353]], hinge: 65.167 },
};
// Cut paper moves as the film moves it (docs/difficult-one/style.md): rigid pieces sliding on twos (12 positions a
// second), a door that swings in steps, and stillness between moves.
function closedFront(el, geo) {
  const SLIDE = 4; // % of the canvas a curtain half travels to clear its window (36 of 900 px)
  const halves = ["la", "lb", "ra", "rb"].map((k) => ({
    img: el.querySelector(`.curtain-${k}`), hole: geo.holes[k[0] === "l" ? 0 : 1], dir: k[1] === "a" ? -1 : 1, left: k[0] === "l",
  }));
  const door = el.querySelector(".door");
  door.style.transformOrigin = `${geo.hinge}% 50%`;
  const PERIOD = 16; // seconds: the left curtains part a crack at 4 s, the door opens a little at 10 s
  // 0 shut, eased up to 1 over `len` seconds from `at`, held, eased back
  const bump = (t, at, hold, len = 0.5) =>
    t < at ? 0 : t < at + len ? ease((t - at) / len) : t < at + len + hold ? 1 : ease(1 - (t - at - len - hold) / len);
  return (time, rest) => {
    const t = (Math.floor(time * 12) / 12) % PERIOD;
    const r = Math.round(rest * 12) / 12; // coming to rest on twos as well
    const peek = 0.3 * bump(t, 4, 1.6);
    for (const h of halves) {
      const o = (h.left ? peek : 0) * (1 - Math.min(r, 1)) + r; // 1: clear of the window
      const dx = h.dir * SLIDE * o;
      const [x, y, w, hh] = h.hole;
      h.img.style.transform = `translateX(${dx}%)`;
      // only what is inside the window shows: the hole, in the moving layer's own box
      h.img.style.clipPath = `inset(${y}% ${100 - (x + w - dx)}% ${100 - y - hh}% ${x - dx}%)`;
    }
    const ajar = t >= 10 && t < 11.5 ? 0.62 : 1; // one step open and back, as the film's doors swing
    const open = Math.min(r, 1);
    door.style.transform = `scaleX(${Math.max(0.09, ajar + (0.09 - ajar) * open)})`;
  };
}

for (const el of document.querySelectorAll("[data-emblem]")) {
  const make = motions[el.dataset.emblem];
  if (!make) continue;
  const draw = make(el);
  let clock = 0, wall = 0, last = null, rest = 0, restFrom = 0, restTo = 0, restStart = 0, attending = false, visible = true, frame = 0;
  const target = () => (attending || isStill() ? 1 : 0);
  const tick = (now) => {
    frame = requestAnimationFrame(tick);
    if (last === null) last = now;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (target() !== restTo) { restFrom = rest; restTo = target(); restStart = now; }
    const p = (now - restStart) / 1200;
    rest = restFrom + (restTo - restFrom) * (restTo > restFrom ? back(p) : ease(p));
    clock += dt * (1 - Math.min(rest, 1)); // time slows to a stop as it rests
    wall += dt; // the reader's own time, for a motion that completes its idea on attention (film 4)
    const q = Math.floor(clock * FPS) / FPS; // drawn rhythm
    draw(q, rest, Math.floor(wall * FPS) / FPS);
  };
  // reduced motion: never started, even when the emblem scrolls into view (it shows its resting state only)
  const start = () => { if (!frame && visible && !reduced.matches) { last = null; frame = requestAnimationFrame(tick); } };
  const stop = () => { cancelAnimationFrame(frame); frame = 0; };
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }).observe(el);
  const card = el.closest(".film-entry") || el;
  card.addEventListener("pointerenter", () => { attending = true; });
  card.addEventListener("pointerleave", () => { attending = false; });
  card.addEventListener("focusin", () => { attending = true; });
  card.addEventListener("focusout", () => { attending = false; });
  if (isStill()) { rest = restFrom = restTo = 1; } // at rest from the first frame, with no dip as the page's clock starts
  draw(0, rest);
  if (reduced.matches) { addEventListener("load", () => draw(0, 1)); continue; } // reduced motion: the resting state only
  start();
}

// Players: the poster stays until the reader presses play; only then does YouTube load.
for (const p of document.querySelectorAll(".player[data-youtube]")) {
  p.querySelector(".play").addEventListener("click", () => {
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(p.dataset.youtube)}?autoplay=1&rel=0`;
    f.title = p.dataset.title;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    p.replaceChildren(f);
    f.focus();
  });
}

// The carousel strip: swipe, scroll, the arrows, or the arrow, Home and End keys. The count names the slide being
// read. Where the strip shows several slides at once it cannot scroll each one to its left edge, so the reading point
// runs from the strip's left edge (at the start) to its right edge (at the end): every slide, the last ones too, comes
// under it in turn, and the count reaches the last at every width.
for (const block of document.querySelectorAll(".carousel")) {
  const strip = block.querySelector(".strip");
  if (!strip) continue;
  const slides = [...strip.querySelectorAll("li")];
  const prev = block.querySelector(".prev"), next = block.querySelector(".next"), count = block.querySelector(".count");
  const max = () => Math.max(1, strip.scrollWidth - strip.clientWidth);
  const centre = (i) => slides[i].offsetLeft - slides[0].offsetLeft + slides[i].offsetWidth / 2;
  // the reading point for a scroll position, and the scroll position that puts slide i under it
  const point = (s) => s + strip.clientWidth * (s / max());
  const scrollFor = (i) => Math.min(max(), Math.max(0, centre(i) / (1 + strip.clientWidth / max())));
  let current = 0, target = null;
  const nearest = () => {
    const x = point(strip.scrollLeft);
    let best = 0;
    slides.forEach((_, i) => { if (Math.abs(centre(i) - x) < Math.abs(centre(best) - x)) best = i; });
    return best;
  };
  const show = () => {
    count.textContent = `${current + 1} of ${slides.length}`;
    prev.disabled = current === 0;
    next.disabled = current === slides.length - 1;
  };
  const go = (i) => {
    current = Math.min(Math.max(i, 0), slides.length - 1);
    target = current;
    strip.scrollTo({ left: scrollFor(current), behavior: reduced.matches ? "auto" : "smooth" });
    show();
  };
  prev.addEventListener("click", () => go(current - 1));
  next.addEventListener("click", () => go(current + 1));
  strip.addEventListener("keydown", (ev) => {
    const k = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: slides.length - 1 }[ev.key];
    if (k === undefined) return;
    ev.preventDefault();
    go(k);
  });
  let queued = false;
  strip.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      // while the strip glides to a chosen slide, keep that slide; a reader's own scroll takes over after
      if (target !== null) { if (Math.abs(strip.scrollLeft - scrollFor(target)) < 2) target = null; else return; }
      current = nearest();
      show();
    });
  }, { passive: true });
  strip.addEventListener("pointerdown", () => { target = null; });
  strip.addEventListener("wheel", () => { target = null; }, { passive: true });
  show();
}

// Every film and post (the home page's strip): the arrows scroll by the cards in view; an edge fades only while there
// is more beyond it; with nothing to scroll the arrows go. Keys and touch scroll the strip natively, snapping to cards.
for (const block of document.querySelectorAll(".shelf")) {
  const scroller = block.querySelector(".shelf-scroll");
  const nav = block.querySelector(".shelf-nav");
  const prev = nav.querySelector(".prev"), next = nav.querySelector(".next");
  const edges = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    const start = scroller.scrollLeft <= 2, end = scroller.scrollLeft >= max - 2;
    scroller.classList.toggle("at-start", start);
    scroller.classList.toggle("at-end", end);
    prev.disabled = start;
    next.disabled = end;
    nav.hidden = max <= 2;
  };
  const step = (dir) => {
    const card = scroller.querySelector(".shelf-card");
    const w = card ? card.offsetWidth + 12 : 240;
    const by = Math.max(w, Math.floor(scroller.clientWidth / w) * w);
    scroller.scrollBy({ left: dir * by, behavior: reduced.matches ? "auto" : "smooth" });
  };
  prev.addEventListener("click", () => step(-1));
  next.addEventListener("click", () => step(1));
  let queued = false;
  scroller.addEventListener("scroll", () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; edges(); });
  }, { passive: true });
  addEventListener("resize", edges, { passive: true });
  edges();
}

// Wallpaper: the device, then its model or orientation, set the one download. The reader's own screen is chosen
// first, from its size, shape and pixel ratio.
const ownScreen = () => {
  const dpr = devicePixelRatio || 1, w = screen.width * dpr, h = screen.height * dpr;
  const long = Math.max(w, h), short = Math.min(w, h), ratio = long / short, portrait = h >= w;
  const ua = navigator.userAgent, touch = navigator.maxTouchPoints > 1;
  if (/iPhone|iPod/.test(ua)) return "phone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return portrait ? "tablet-portrait" : "tablet-landscape";
  if (/Android/.test(ua)) {
    if (/Mobile/.test(ua)) return ratio > 2.35 ? "fold-cover" : ratio < 1.45 ? "fold-inner" : "android";
    return portrait ? "tablet-portrait" : "tablet-landscape";
  }
  if (ratio > 2.1) return "ultrawide";
  return long >= 5000 ? "desktop-5k" : "desktop-4k";
};
for (const block of document.querySelectorAll(".wallpaper .choose")) {
  const devices = [...block.querySelectorAll(".devices.screens input")];
  const designs = [...block.querySelectorAll(".devices.designs input")];
  const design = () => (designs.find((d) => d.checked) || designs[0])?.value;
  const variants = [...block.querySelectorAll(".variants label")];
  const a = block.querySelector(".download a"), label = a.querySelector(".device"), file = block.querySelector(".download .file");
  const frame = block.closest(".wallpaper").querySelector(".device-frame"), shot = frame?.querySelector("img");
  const pickFormat = (input) => {
    input.checked = true;
    // each screen carries every design's preview and file; the chosen design picks one
    const all = JSON.parse(input.dataset.designs), d = all[design()] || Object.values(all)[0];
    if (shot && d.preview) {
      frame.className = `device-frame ${input.dataset.shape}`;
      void frame.offsetWidth; frame.classList.add("swap");  // restart the settle-in (oriel.css)
      shot.srcset = d.preview;
      shot.src = d.preview.split(" ")[0];  // the first width, for browsers without srcset
      const chosen = designs.find((x) => x.checked);
      if (chosen) shot.alt = chosen.dataset.alt;
      // the frame's size comes from the screen's shape; the box around it never changes size
      shot.width = +input.dataset.cw;
      shot.height = +input.dataset.ch;
      shot.style.width = `${input.dataset.cw}px`;
      shot.style.height = `${input.dataset.ch}px`;
      shot.sizes = `${input.dataset.cw}px`;
    }
    a.href = d.href;
    a.setAttribute("download", d.name);
    label.textContent = input.dataset.label;
    file.textContent = d.detail;
  };
  const pickDevice = (device, format) => {
    const mine = variants.filter((l) => l.dataset.device === device);
    variants.forEach((l) => { l.hidden = l.dataset.device !== device; });
    devices.forEach((d) => { d.checked = d.value === device; });
    const chosen = mine.find((l) => l.querySelector("input").value === format) || mine[0];
    pickFormat(chosen.querySelector("input"));
  };
  devices.forEach((d) => d.addEventListener("change", () => pickDevice(d.value)));
  designs.forEach((d) => d.addEventListener("change", () => pickFormat(block.querySelector(".variants input:checked"))));
  variants.forEach((l) => l.querySelector("input").addEventListener("change", (ev) => pickFormat(ev.target)));
  const own = ownScreen();
  const ownLabel = variants.find((l) => l.querySelector("input").value === own) || variants[0];
  pickDevice(ownLabel.dataset.device, own);
}

// Contents: mark the section being read.
const links = [...document.querySelectorAll(".contents a")];
if (links.length) {
  const sections = links.map((a) => document.getElementById(a.hash.slice(1))).filter(Boolean);
  let queued = false;
  const update = () => {
    queued = false;
    let i = 0;
    sections.forEach((s, j) => { if (s.getBoundingClientRect().top < innerHeight / 3) i = j; });
    links.forEach((a, j) => a.setAttribute("aria-current", String(j === i)));
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
  update();
}

// Reading progress hairline on essay pages.
const bar = document.querySelector(".read-progress span");
const essayProse = document.querySelector(".essay-prose");
if (bar && essayProse) {
  let queued = false;
  const draw = () => {
    queued = false;
    const rect = essayProse.getBoundingClientRect();
    const total = Math.max(1, essayProse.offsetHeight - innerHeight * 0.65);
    const done = Math.min(1, Math.max(0, (-rect.top + innerHeight * 0.2) / total));
    bar.style.transform = `scaleX(${done.toFixed(4)})`;
    bar.parentElement.style.setProperty("--p", done.toFixed(4));
    bar.parentElement.classList.toggle("going", done > 0.004 && done < 0.999);
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(draw); } }, { passive: true });
  addEventListener("resize", draw, { passive: true });
  draw();
}

// Essay theme filter chips (/essays/).
const filterChips = [...document.querySelectorAll(".filter-chip")];
const essayRows = [...document.querySelectorAll(".essay-row")];
if (filterChips.length && essayRows.length) {
  const apply = (tag) => {
    filterChips.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === tag)));
    essayRows.forEach((row) => { row.hidden = tag !== "all" && row.dataset.themeTag !== tag; });
  };
  filterChips.forEach((b) => b.addEventListener("click", () => apply(b.dataset.filter)));
}

// Copy link button on essay headers.
const copyBtn = document.querySelector(".copy-link");
if (copyBtn && navigator.clipboard) {
  let resetTimer = 0;
  const idle = copyBtn.textContent;
  copyBtn.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.url || location.href);
      copyBtn.textContent = "copied";
      copyBtn.classList.add("did");
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => { copyBtn.textContent = idle; copyBtn.classList.remove("did"); }, 1800);
    } catch { /* clipboard unavailable */ }
  });
}

// Progressive scroll reveals: only defer elements genuinely below the initial viewport, pre-trigger early, and never leave anything hidden.
const reveals = [...document.querySelectorAll(".reveal")];
if (reveals.length && !reduced.matches && !isStill()) {
  root.classList.add("has-js");
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) {
      if (en.isIntersecting) {
        en.target.classList.add("is-visible");
        io.unobserve(en.target);
      }
    }
  }, { rootMargin: "140px 0px 140px 0px", threshold: 0.01 });
  reveals.forEach((el) => {
    if (el.getBoundingClientRect().top > innerHeight * 0.92) {
      el.classList.add("will-reveal");
      io.observe(el);
    }
  });
}

// Subtle parallax drift on the essay's classical oil painting.
const parallaxEl = document.querySelector(".essay-plate[data-parallax] .painting-img");
if (parallaxEl && !reduced.matches) {
  let queued = false;
  const move = () => {
    queued = false;
    if (isStill()) { parallaxEl.style.transform = ""; return; }
    const rect = parallaxEl.parentElement.getBoundingClientRect();
    const mid = (rect.top + rect.height / 2 - innerHeight / 2) / innerHeight;
    const shift = Math.max(-14, Math.min(14, mid * 22));
    parallaxEl.style.transform = `scale(1.05) translateY(${shift.toFixed(2)}px)`;
  };
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(move); } }, { passive: true });
  move();
}

// Inline citation preview popovers on essay pages (hover or keyboard focus [1]).
const refLinks = [...document.querySelectorAll(".essay-prose .ref")];
if (refLinks.length) {
  const pop = document.createElement("div");
  pop.className = "cite-popover";
  pop.setAttribute("role", "tooltip");
  document.body.appendChild(pop);
  let active = null;
  const showPop = (a) => {
    const target = document.getElementById(a.hash.slice(1));
    if (!target) return;
    active = a;
    pop.textContent = target.textContent.trim();
    pop.classList.add("is-open");
    const r = a.getBoundingClientRect();
    const pw = pop.offsetWidth, ph = pop.offsetHeight;
    const left = Math.max(12, Math.min(innerWidth - pw - 12, r.left + r.width / 2 - pw / 2));
    const top = r.top - ph - 10 > 12 ? r.top - ph - 10 : r.bottom + 10;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  };
  const hidePop = () => { active = null; pop.classList.remove("is-open"); };
  refLinks.forEach((a) => {
    a.addEventListener("pointerenter", () => showPop(a));
    a.addEventListener("pointerleave", hidePop);
    a.addEventListener("focus", () => showPop(a));
    a.addEventListener("blur", hidePop);
  });
  addEventListener("scroll", () => { if (active) hidePop(); }, { passive: true });
}

// One-click Cinema Modal for watching the companion film right over an essay.
const modal = document.getElementById("cinema-modal");
const cinemaTriggers = [...document.querySelectorAll("[data-cinema-id]")];
if (modal && cinemaTriggers.length) {
  const frameBox = modal.querySelector(".cinema-frame");
  const titleEl = modal.querySelector("#cinema-title");
  let opener = null;
  const close = () => {
    modal.hidden = true;
    frameBox.replaceChildren();
    document.body.style.overflow = "";
    if (opener) { opener.focus(); opener = null; }
  };
  const open = (el) => {
    opener = el;
    titleEl.textContent = el.dataset.cinemaTitle || "Oriel";
    const f = document.createElement("iframe");
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(el.dataset.cinemaId)}?autoplay=1&rel=0`;
    f.title = titleEl.textContent;
    f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    f.allowFullscreen = true;
    frameBox.replaceChildren(f);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    modal.querySelector(".cinema-close").focus();
  };
  cinemaTriggers.forEach((el) => {
    el.addEventListener("click", (ev) => {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
      ev.preventDefault();
      open(el);
    });
  });
  modal.querySelectorAll("[data-cinema-close]").forEach((el) => el.addEventListener("click", close));
  addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !modal.hidden) close(); });
}

// The extra mile (oriel.css). A mounted painting answers the pointer like a canvas under a lamp: the light follows, the
// essay's painting leans towards it, and a click or Enter steps closer. Without a fine pointer the lamp passes once as
// the painting comes into view. All of it is skipped for reduced motion except stepping closer, which is a choice.
{
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const still = reduced.matches;
  const lamp = (el) => {
    el.classList.add("lit");
    let raf = 0, x = 0.5, y = 0.5;
    el.addEventListener("pointermove", (ev) => {
      const b = el.getBoundingClientRect();
      x = (ev.clientX - b.left) / b.width; y = (ev.clientY - b.top) / b.height;
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        el.style.setProperty("--lx", `${(x * 100).toFixed(1)}%`); el.style.setProperty("--ly", `${(y * 100).toFixed(1)}%`);
        el.style.setProperty("--tx", (x - 0.5).toFixed(3)); el.style.setProperty("--ty", (y - 0.5).toFixed(3));
      });
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--tx", "0"); el.style.setProperty("--ty", "0"); });
  };
  const plate = document.querySelector(".plate .mount");
  if (fine && !still) document.querySelectorAll(".plate .mount, .card .frame, .bridge-art .mount").forEach(lamp);
  if (plate) {
    // step closer: the painting at twice the size, moved by the pointer; Escape, a second click or leaving steps back
    const shot = plate.querySelector(".painting");
    const pane = document.createElement("span");
    pane.className = "pane"; shot.replaceWith(pane); pane.append(shot);
    plate.tabIndex = 0; plate.setAttribute("role", "button"); plate.setAttribute("aria-pressed", "false");
    plate.setAttribute("aria-label", "Look closer at the painting");
    plate.classList.add("lit");
    const set = (on) => {
      plate.classList.toggle("closer", on); plate.setAttribute("aria-pressed", String(on));
      if (on) shot.sizes = "200vw";  // the larger file, only when asked for
    };
    plate.addEventListener("click", () => set(!plate.classList.contains("closer")));
    plate.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); set(!plate.classList.contains("closer")); }
      if (ev.key === "Escape") set(false);
    });
    plate.addEventListener("pointerleave", () => set(false));
    if (!fine) plate.addEventListener("pointermove", (ev) => {
      const b = pane.getBoundingClientRect();
      plate.style.setProperty("--lx", `${(((ev.clientX - b.left) / b.width) * 100).toFixed(1)}%`);
      plate.style.setProperty("--ly", `${(((ev.clientY - b.top) / b.height) * 100).toFixed(1)}%`);
    });
  }
  if (!still && "IntersectionObserver" in window) {
    const once = new IntersectionObserver((entries) => {
      for (const en of entries) if (en.isIntersecting) {
        en.target.classList.add(en.target.classList.contains("colophon") ? "is-visible" : "sweep");
        once.unobserve(en.target);
      }
    }, { threshold: 0.6 });
    document.querySelectorAll(".colophon").forEach((el) => once.observe(el));
    if (plate && !fine) once.observe(plate);
  } else document.querySelectorAll(".colophon").forEach((el) => el.classList.add("is-visible"));
}

const photos = [
  "photos/01.jpg",
  "photos/02.jpg",
  "photos/03.jpg",
  "photos/04.jpg",
  "photos/05.jpg",
  "photos/06.png",
  "photos/07.jpg",
  "photos/08.jpg",
  "photos/09.jpg",
  "photos/10.jpg",
  "photos/11.jpg",
  "photos/12.jpg",
  "photos/13.jpg",
  "photos/14.png",
  "photos/15.jpg",
  "photos/16.jpg",
  "photos/17.jpg",
  "photos/18.jpg",
  "photos/19.jpg",
];
const gallery = document.getElementById("gallery");
const get = (id) => document.getElementById(id);
const dialog = document.querySelector("dialog"),
  large = get("large");
let current = 0;
function showPhoto(i) {
  current = (i + photos.length) % photos.length;
  large.src = photos[current];
  large.alt = "Birthday memory " + (current + 1);
  large.classList.toggle("rotate", [4, 11, 12, 14, 17].includes(current));
  get("position").textContent = current + 1 + " / " + photos.length;
  if (!dialog.open) {
    dialog.append(dock);
    dialog.showModal();
  }
}
photos.forEach((src, i) => {
  const card = document.createElement("button");
  card.className = "photo";
  card.innerHTML = `<img src="thumb/${i}.webp" loading="lazy" alt="Memory ${i + 1}"><span>${["a lovely moment", "little happiness", "memory to keep", "a day to remember"][i % 4]}</span>`;
  card.onclick = () => showPhoto(i);
  gallery.append(card);
});
function stride() {
  return gallery.children[1].offsetLeft - gallery.children[0].offsetLeft;
}
function update() {
  const first = Math.round(gallery.scrollLeft / stride());
  get("count").textContent =
    first +
    1 +
    " – " +
    Math.min(19, first + Math.round(gallery.clientWidth / stride())) +
    "  /  19";
  get("prev").disabled = gallery.scrollLeft < 2;
  get("next").disabled =
    gallery.scrollLeft + gallery.clientWidth >= gallery.scrollWidth - 2;
}
gallery.onscroll = update;
window.addEventListener("resize", update);
update();
get("prev").onclick = () => gallery.scrollBy(-stride(), 0);
get("next").onclick = () => gallery.scrollBy(stride(), 0);
get("closeAlbum").onclick = () => dialog.close();
get("back").onclick = () => showPhoto(current - 1);
get("forward").onclick = () => showPhoto(current + 1);
dialog.onkeydown = (e) => {
  if (e.key === "ArrowLeft") showPhoto(current - 1);
  if (e.key === "ArrowRight") showPhoto(current + 1);
};
let start;
dialog.ontouchstart = (e) => (start = e.touches[0].clientX);
dialog.ontouchend = (e) => {
  let dx = start - e.changedTouches[0].clientX;
  if (Math.abs(dx) > 45) showPhoto(current + Math.sign(dx));
};
// Mobile Chrome starts audio only after a direct user tap. No external music file or internet is needed.
let audioCtx = null,
  playing = false,
  timer = null,
  step = 0;
const record = document.getElementById("record"),
  btn = document.getElementById("musicBtn"),
  status = document.getElementById("musicStatus");
const melody = [
  523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392, 440, 523.25,
  587.33, 659.25, 587.33, 523.25, 440, 392,
];
function tone(freq, when, duration, gain, type = "sine") {
  const osc = audioCtx.createOscillator(),
    amp = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  amp.gain.setValueAtTime(0.0001, when);
  amp.gain.exponentialRampToValueAtTime(gain, when + 0.045);
  amp.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  osc.connect(amp);
  amp.connect(audioCtx.destination);
  osc.start(when);
  osc.stop(when + duration + 0.02);
}
function playBeat() {
  if (!playing || !audioCtx || audioCtx.state !== "running") return;
  const t = audioCtx.currentTime;
  const f = melody[step % melody.length];
  tone(f, t, 0.48, 0.045, "sine");
  tone(f / 2, t, 0.55, 0.018, "triangle");
  if (step % 4 === 0) {
    tone(
      [261.63, 196, 220, 174.61][Math.floor(step / 4) % 4],
      t,
      0.85,
      0.012,
      "sine",
    );
  }
  step++;
}
let melodyRequest = 0;
async function startMusic() {
  song.pause();
  const request = ++melodyRequest;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      status.textContent =
        "Audio is unavailable in this browser. Please open this file in Chrome.";
      return;
    }
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state !== "running") await audioCtx.resume();
    if (request !== melodyRequest) return;
    playing = true;
    playBeat();
    timer = setInterval(playBeat, 420);
    record.classList.add("playing");
    btn.textContent = "Ⅱ Pause melody";
    status.textContent = "♪ Playing the original birthday melody";
  } catch (e) {
    playing = false;
    clearInterval(timer);
    status.textContent = "Tap Play melody once more to allow audio in Chrome.";
  }
}
function pauseMelody() {
  melodyRequest++;
  playing = false;
  clearInterval(timer);
  if (audioCtx) audioCtx.suspend().catch(() => {});
  record.classList.remove("playing");
  btn.textContent = "▶ Play melody";
  status.textContent = "Melody paused. Tap play whenever you like.";
}
btn.addEventListener("click", () => (playing ? pauseMelody() : startMusic()));

const song = get("song"),
  dock = get("dock"),
  toggle = get("songToggle"),
  mute = get("muteSong");
dialog.addEventListener("close", () => document.body.append(dock));
let failed = false,
  buffering = false;
function renderPlayer() {
  const active = !song.paused && !song.ended && !failed;
  const action = failed
    ? "Retry"
    : active
      ? "Pause"
      : song.currentTime && !song.ended
        ? "Resume"
        : "Play";
  toggle.setAttribute("aria-label", action + " Verdict");
  get("songState").textContent = failed
    ? "Unavailable · Retry"
    : active && buffering
      ? "Loading…"
      : action + " Verdict";
  dock.classList.toggle("active", active);
  dock.classList.toggle("moving", active && !buffering && !song.muted);
  dock.classList.toggle("muted", song.muted);
  mute.setAttribute(
    "aria-label",
    song.muted ? "Unmute Verdict" : "Mute Verdict",
  );
}
toggle.onclick = async () => {
  if (!song.paused && !failed) {
    song.pause();
    return;
  }
  if (playing || audioCtx) pauseMelody();
  if (failed || song.error) song.load();
  failed = false;
  buffering = true;
  try {
    await song.play();
  } catch (error) {
    if (error.name !== "AbortError") {
      failed = true;
      renderPlayer();
    }
  }
};
mute.onclick = () => {
  song.muted = !song.muted;
  renderPlayer();
};
for (const type of [
  "play",
  "playing",
  "pause",
  "waiting",
  "ended",
  "volumechange",
  "error",
]) {
  song.addEventListener(type, () => {
    if (type === "error") failed = true;
    if (type === "waiting") buffering = true;
    if (type === "playing") {
      failed = false;
      buffering = false;
    }
    renderPlayer();
  });
}
function confetti(count = 90) {
  const symbols = ["✦", "•", "♥"];
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    p.className = "confetti-piece";
    p.textContent = symbols[i % symbols.length];
    p.style.left = Math.random() * 100 + "vw";
    p.style.color = ["#c97991", "#8eafbd", "#e5b96e", "#a6b9a4"][i % 4];
    p.style.setProperty("--dur", 2.2 + Math.random() * 2.4 + "s");
    p.style.setProperty("--drift", Math.random() * 180 - 90 + "px");
    p.style.setProperty("--rot", Math.random() * 180 + "deg");
    p.style.fontSize = 8 + Math.random() * 10 + "px";
    document.body.append(p);
    setTimeout(() => p.remove(), 5000);
  }
}
const cake = document.getElementById("cake"),
  wishBtn = document.getElementById("wishBtn"),
  wishText = document.getElementById("wishText");
let wished = false;
function makeWish() {
  if (wished) return;
  wished = true;
  wishBtn.disabled = true;
  cake.classList.add("blown", "wish-glow");
  wishText.textContent =
    "Your wish is sent to the universe! May this year bring you beautiful surprises. ✨ పుట్టినరోజు శుభాకాంక్షలు!";
  wishBtn.textContent = "Wish made ✨";
  confetti(48);
}
cake.addEventListener("click", makeWish);
cake.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    makeWish();
  }
});
wishBtn.addEventListener("click", makeWish);
const gift = document.getElementById("gift"),
  giftNote = document.getElementById("giftNote");
function openGift() {
  gift.hidden = true;
  gift.nextElementSibling.hidden = true;
  requestAnimationFrame(() => giftNote.scrollIntoView({ block: "start" }));
  gift.classList.add("opened");
  gift.setAttribute("aria-label", "Gift opened");
  giftNote.style.display = "block";
  giftNote.classList.add("reveal");
  confetti(50);
}
gift.addEventListener("click", openGift);
gift.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    openGift();
  }
});
// Gentle entrance for the page and a little celebration on the first view.
window.addEventListener("load", () => {
  document.querySelector(".hero")?.classList.add("reveal");
});

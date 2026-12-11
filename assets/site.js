import {text, clips} from "./content.js?v=2f970a699d09";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const wantsReview = new URLSearchParams(location.search).get("review") === "1" &&
  ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const reviewPath = (file) => new URL("./review/" + encodeURIComponent(file),import.meta.url).href;
const lang = document.documentElement.lang === "en" ? "en" : "zh";
try { localStorage.setItem("mengboo-language",lang); } catch {}

for (const link of $$("a[href]")) {
  if (link.getAttribute("href").startsWith("#")) continue;
  const target = new URL(link.href);
  if (target.origin !== location.origin) continue;
  if (wantsReview) target.searchParams.set("review","1");
  if (link.id === "language" && location.hash === "#demo") target.hash = "#demo";
  link.href = target.href;
}

let studio = null;
let studioPath = (file) => new URL("./studio/" + encodeURIComponent(file),import.meta.url).href;
{
  const sources = wantsReview ? [reviewPath,studioPath] : [studioPath];
  for (const getPath of sources) {
    try {
      const response = await fetch(getPath("catalog.json"), {credentials:"omit"});
      if (!response.ok) continue;
      studio = await response.json();
      studioPath = getPath;
      break;
    } catch {
      // The public project credits remain available if the catalog cannot load.
    }
  }
}
const works = (studio?.works || []).map((item) => ({...item, src:studioPath(item.file)}));
const categories = ["all","keyart","character"];
const nav = $("#navigation");
const navToggle = $(".nav-toggle");
const dialog = $("#media-dialog");
let filter = "all";
let activeWork = null;
let returnFocus;
let shot = 0;
let pane = "script";
let selected = clips.map(() => 0);
let notes = clips.map(() => "");
let timer = null;
let paused = false;
let notice = "";

const translate = (pair) => pair[lang === "zh" ? 0 : 1];
const t = (key) => translate(text[key]);
function make(tag, attributes = {}, label = "") {
  const node = document.createElement(tag);
  for (const [k,v] of Object.entries(attributes)) node.setAttribute(k,v);
  if (label) node.textContent = label;
  return node;
}

if (studio) {
  const hero = $("#hero-art");
  if (hero) {
    hero.closest("figure").hidden = false;
    const mobileSource = hero.querySelector("source");
    if (mobileSource) mobileSource.srcset = studioPath(studio.heroMobile);
    hero.querySelector("img").src = studioPath(studio.hero);
    $("#hero-caption").textContent = translate(studio.works[0].title);
    const selection = $(".home-projects");
    selection.hidden = false;
    for (const work of studio.works) {
      const link = make("a",{class:"project-entry",href:"./work.html" + (wantsReview ? "?review=1" : "") + "#"+encodeURIComponent(work.file)});
      const image = make("img",{src:studioPath(work.file),alt:"",loading:"lazy"});
      const visual = make("div",{class:"work-visual "+(work.visual || "")});
      visual.append(image);
      link.append(visual,make("strong",{},translate(work.title)));
      $(".home-project-grid").append(link);
    }
  }
  if ($(".studio-panorama")) $(".studio-panorama").hidden = false;
  $("#about")?.style.setProperty("--about-image", `url("${studioPath(studio.about)}")`);
  if (studio.logo) {
    const logo = studioPath(studio.logo);
    $("link[rel=icon]").href = logo;
    for (const mark of $$(".brand-mark")) {
      mark.replaceWith(make("img", {class:"brand-image", src:logo, alt:"", width:46,height:46}));
    }
  }
}

function renderGallery() {
  const buttons = categories.map((name) => {
    const button = make("button",{type:"button",class:"filter", "aria-pressed":String(filter === name)},t(name));
    button.onclick = () => {
      filter = name;
      for (const sibling of $("#filters").children) sibling.setAttribute("aria-pressed",String(sibling === button));
      renderWork();
    };
    return button;
  });
  $("#filters").replaceChildren(...buttons);
  renderWork();
}

function renderWork() {
  const grid = $("#work-grid");
  const items = (filter === "all" ? works : works.filter((now) => now.category === filter)).map((item) => {
    const card = make("button",{class:"work-card",type:"button"});
    const image = make("div",{class:"work-visual " + (item.visual || "")});
    image.append(make("img",{src:item.src,alt:"",loading:"lazy",decoding:"async"}));
    const label = make("span",{class:"work-label"});
    const title = make("span");
    title.append(make("small",{},t(item.category)),make("strong",{},translate(item.title)));
    label.append(title,make("span",{class:"work-arrow","aria-hidden":"true"},"↗"));
    card.append(image,label);
    card.onclick = () => {
      activeWork = item;
      returnFocus = card;
      renderDialog();
      dialog.showModal();
      $("#close").focus();
    };
    return card;
  });
  grid.replaceChildren(...items);
  $("#empty").hidden = items.length > 0;
}

function renderDialog() {
  $("#media-title").textContent = translate(activeWork.title);
  $("#dialog-image").className = activeWork.visual || "";
  $("#dialog-image").replaceChildren(make("img",{src:activeWork.src, alt:translate(activeWork.title)}));
  $("#media-copy").textContent = activeWork.description ? translate(activeWork.description) : t(activeWork.category === "concept" ? "conceptCaption" : "reviewCaption");
}
if (dialog) {
  $("#close").onclick = () => dialog.close();
  dialog.addEventListener("close",() => { activeWork = null; returnFocus?.focus(); });
  dialog.addEventListener("click",(event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
  });
  if (works.length) { $("#filters").hidden = false; renderGallery(); }
  const linked = works.findIndex(item => item.file && "#" + encodeURIComponent(item.file) === location.hash);
  if (linked >= 0) $("#work-grid").children[linked].click();
}

function setNav(open) {
  nav.dataset.open = String(open);
  navToggle.setAttribute("aria-expanded",String(open));
}
navToggle.onclick = () => setNav(navToggle.getAttribute("aria-expanded") !== "true");
for (const link of $$("#navigation a")) link.onclick = () => setNav(false);
document.addEventListener("keydown",event => {
  if (event.key === "Escape" && nav.dataset.open === "true") { setNav(false); navToggle.focus(); }
});
function renderShot() {
  const clip = clips[shot];
  const image = $("#shot-image");
  image.src = clip.files[selected[shot]];
  image.alt = translate(clip.title) + " · " + translate(clip.option[selected[shot]]);
  $("#shot-counter").textContent = "0" + (shot + 1) + " / 03";
  $("#timecode").textContent = ["00:00","00:03","00:06"][shot] + " / 00:10";
  $("#current-shot").textContent = translate(clip.title);
  $("#play").textContent = t(timer === null ? "play" : "pause");
  const strip = $("#shot-strip");
  if (!strip.children.length) {
    for (const index of clips.keys()) {
      const button = make("button",{type:"button",class:"shot"});
      button.append(make("img",{alt:"",loading:"lazy"}),make("span"));
      button.onclick = () => { stopPlayback(); shot = index; notice = ""; renderShot(); };
      strip.append(button);
    }
  }
  for (const [index,button] of [...strip.children].entries()) {
    button.setAttribute("aria-pressed",String(index === shot));
    button.firstChild.src = clips[index].files[selected[index]];
    button.lastChild.textContent = "0" + (index + 1) + " · " + translate(clips[index].title);
  }
  renderPanel();
}

function renderPanel() {
  const clip = clips[shot];
  for (const tab of $$(".tab")) tab.setAttribute("aria-pressed",String(tab.dataset.tab === pane));
  const panel = $("#tab-panel");
  panel.replaceChildren(make("h4",{},translate(clip.title)));
  if (pane === "script") {
    panel.append(make("p",{},translate(clip.script)),make("p",{},translate(clip.direction)));
  } else if (pane === "board") {
    const options = make("div",{class:"choices"});
    for (const [index,option] of clip.option.entries()) {
      const button = make("button",{class:"outlined",type:"button","aria-pressed":String(selected[shot] === index)},translate(option));
      button.onclick = () => { stopPlayback(); selected[shot] = index; notice = "selectSaved"; renderShot(); panel.querySelectorAll("button")[index].focus(); };
      options.append(button);
    }
    panel.append(make("p",{},t("candidate")),options);
  } else {
    const label = make("label",{for:"director-note"},t("reviewPrompt"));
    const note = make("textarea",{id:"director-note",rows:"3",maxlength:"300"});
    note.value = notes[shot];
    const save = make("button",{type:"button",class:"outlined"},t("saveNote"));
    save.onclick = () => { notes[shot] = note.value; notice = "noteSaved"; updateNotice(); };
    panel.append(label,note,save);
  }
  updateNotice();
}

function updateNotice() { $("#demo-status").textContent = notice ? t(notice) : ""; }
function stopPlayback() { clearTimeout(timer); timer = null; paused = false; }
function scheduleFrame() {
  timer = setTimeout(() => {
    if (shot === clips.length - 1) { stopPlayback(); renderShot(); return; }
    shot += 1;
    scheduleFrame();
    renderShot();
  },clips[shot].duration * 1000);
}
if ($("#shot-strip")) {
  $("#play").onclick = () => {
    if (timer !== null) {
      stopPlayback();
      paused = true;
    } else {
      if (!paused) shot = 0;
      paused = false;
      pane = "script";
      notice = "";
      scheduleFrame();
    }
    renderShot();
  };
  for (const tab of $$(".tab")) tab.onclick = () => {
    stopPlayback();
    $("#play").textContent = t("play");
    pane = tab.dataset.tab;
    notice = "";
    renderPanel();
  };
  $("#reset").onclick = () => {
    stopPlayback();
    selected = clips.map(() => 0);
    notes = clips.map(() => "");
    shot = 0;
    pane = "script";
    notice = "resetDone";
    renderShot();
  };
  renderShot();
}

const split = $("#split");
if (split) split.addEventListener("input", () => split.parentElement.style.setProperty("--split", split.value + "%"));

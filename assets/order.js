// 1분 책방 의뢰서: 원고를 Supabase 비공개 보관함에 올리고, 의뢰 내용을 book_orders 표에 넣습니다.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const CFG = window.BOOK_CONFIG || {};
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const MAX_FILES = 10;
const MAX_SIZE = 50 * 1024 * 1024;
const OK_EXT = ["pdf", "hwp", "hwpx", "doc", "docx", "zip", "jpg", "jpeg", "png", "webp", "heic", "txt"];

// ---- 연락처 채우기 ----
const telHref = "tel:" + String(CFG.PHONE || "").replace(/[^0-9+]/g, "");
$$(".js-tel").forEach((a) => (a.href = telHref));
$$(".js-sms").forEach((a) => (a.href = "sms:" + String(CFG.PHONE || "").replace(/[^0-9+]/g, "")));
$$(".js-tel-text").forEach((a) => (a.textContent = "💬 " + (CFG.PHONE || "")));
if (CFG.KAKAO) $$(".js-kakao").forEach((a) => { a.href = CFG.KAKAO; a.classList.remove("hidden"); });
if (CFG.EMAIL) $$(".js-email").forEach((a) => { a.href = "mailto:" + CFG.EMAIL; a.classList.remove("hidden"); });
// 실적 칸: config 에 넣은 실제 숫자 (비어 있으면 숨김)
{
  const S = CFG.STATS || {};
  if (S.VIEWS || S.SALES) {
    $("#statViews").textContent = S.VIEWS || "-";
    $("#statSales").textContent = S.SALES || "-";
    $("#statSrc").textContent = S.SOURCE || "";
    $("#stats").classList.remove("hidden");
  }
}
if (CFG.YOUTUBE) $$(".js-yt").forEach((p) => { $("a", p).href = CFG.YOUTUBE; p.classList.remove("hidden"); });

// ---- 목소리 미리 듣기 ----
{
  const audio = new Audio();
  let cur = null;
  const stop = () => { audio.pause(); if (cur) { cur.classList.remove("on"); cur.textContent = "▶"; } cur = null; };
  audio.addEventListener("ended", stop);
  $$(".play").forEach((b) => {
    b.addEventListener("click", () => {
      const r = b.closest(".voice")?.querySelector("input");
      if (r) r.checked = true;
      if (cur === b) return stop();
      stop();
      audio.src = b.dataset.src;
      audio.play().then(() => { cur = b; b.classList.add("on"); b.textContent = "■"; })
        .catch(() => { b.disabled = true; b.title = "미리 듣기 파일을 준비 중입니다"; });
    });
  });
}

let sb = null;
try {
  if (CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY) {
    sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  }
} catch (e) { console.error(e); }

// ---- 파일 고르기 ----
const files = [];
const drop = $("#drop");
const input = $("#fileInput");
const list = $("#fileList");

function fmtSize(n) {
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
function extOf(name) { const m = /\.([a-z0-9]+)$/i.exec(name); return m ? m[1].toLowerCase() : ""; }

function addFiles(fl) {
  for (const f of fl) {
    if (files.length >= MAX_FILES) { show(`파일은 ${MAX_FILES}개까지 올릴 수 있습니다.`, "err"); break; }
    if (!OK_EXT.includes(extOf(f.name))) { show(`"${f.name}"은(는) 올릴 수 없는 형식입니다. PDF, 한글, 워드, 사진 파일을 올려 주세요.`, "err"); continue; }
    if (f.size > MAX_SIZE) { show(`"${f.name}"이(가) 50MB보다 큽니다. 공유 링크 칸에 링크로 적어 주세요.`, "err"); continue; }
    if (files.some((x) => x.name === f.name && x.size === f.size)) continue;
    files.push(f);
  }
  renderFiles();
}
function renderFiles() {
  list.innerHTML = "";
  files.forEach((f, i) => {
    const li = document.createElement("li");
    li.innerHTML = `<span></span><button type="button" aria-label="빼기">빼기</button>`;
    li.firstChild.textContent = `${f.name} (${fmtSize(f.size)})`;
    li.lastChild.onclick = () => { files.splice(i, 1); renderFiles(); };
    list.appendChild(li);
  });
}
drop.addEventListener("click", () => input.click());
drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); input.click(); } });
input.addEventListener("change", () => { addFiles(input.files); input.value = ""; });
["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
drop.addEventListener("drop", (e) => addFiles(e.dataTransfer.files));

// ---- 안내 메시지 ----
const msg = $("#msg");
function show(text, kind = "info") { msg.textContent = text; msg.className = `msg show ${kind}`; }
const bar = $("#progress");
function progress(p) { bar.classList.add("show"); $("i", bar).style.width = `${Math.round(p * 100)}%`; }

// ---- 배경음악 ----
let bgmFile = null;
{
  const box = $("#bgmBox"), inp = $("#bgmInput"), drop = $("#bgmDrop"), list = $("#bgmList");
  const AUDIO = ["mp3", "m4a", "wav", "aac"];
  $$("input[name=bgm_mode]").forEach((r) => r.addEventListener("change", () => box.classList.toggle("hidden", r.value !== "첨부" || !r.checked)));
  const render = () => {
    list.innerHTML = "";
    if (!bgmFile) return;
    const li = document.createElement("li");
    li.innerHTML = `<span></span><button type="button">빼기</button>`;
    li.firstChild.textContent = `🎵 ${bgmFile.name} (${fmtSize(bgmFile.size)})`;
    li.lastChild.onclick = () => { bgmFile = null; render(); };
    list.appendChild(li);
  };
  const pick = (f) => {
    if (!f) return;
    if (!AUDIO.includes(extOf(f.name))) return show("배경음악은 mp3, m4a, wav 파일만 올릴 수 있습니다.", "err");
    if (f.size > MAX_SIZE) return show("음악 파일이 50MB보다 큽니다. 링크로 적어 주세요.", "err");
    bgmFile = f; render();
  };
  drop.addEventListener("click", () => inp.click());
  drop.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); inp.click(); } });
  inp.addEventListener("change", () => { pick(inp.files[0]); inp.value = ""; });
  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => pick(e.dataTransfer.files[0]));
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
}

// ---- 보내기 ----
const form = $("#orderForm");
const btn = $("#submitBtn");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(form);
  const v = (k) => String(fd.get(k) || "").trim();

  // 확인
  const need = [["name", "성함을"], ["phone", "휴대폰 번호를"], ["book_title", "책 제목을"]];
  for (const [k, label] of need) {
    if (!v(k)) { show(`${label} 적어 주세요.`, "err"); form.elements[k].focus(); return; }
  }
  if (v("phone").replace(/[^0-9]/g, "").length < 9) { show("휴대폰 번호를 다시 확인해 주세요.", "err"); form.elements.phone.focus(); return; }
  if (v("bgm_mode") === "첨부" && !bgmFile && !v("bgm_link")) { show("배경음악 파일을 올리시거나 링크를 적어 주세요. (없으면 '알아서 골라 주세요'를 고르세요)", "err"); return; }
  if (!fd.get("agree_privacy") || !fd.get("agree_rights") || !fd.get("agree_refund")) { show("맨 아래 동의 항목 세 개에 모두 체크해 주세요.", "err"); return; }
  if (!sb) { show(`지금은 온라인 접수가 준비 중입니다. ${CFG.PHONE} 으로 문자 주세요.`, "err"); return; }

  btn.disabled = true;
  const id = uuid();
  const uploaded = [];
  try {
    // 1) 원고 올리기
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      show(`원고를 올리는 중입니다… (${i + 1}/${files.length}) ${f.name}`, "info");
      progress(i / (files.length + 1));
      const path = `orders/${id}/${String(i + 1).padStart(2, "0")}.${extOf(f.name) || "bin"}`;
      const { error } = await sb.storage.from(CFG.BUCKET || "manuscripts").upload(path, f, {
        contentType: f.type || "application/octet-stream", upsert: false,
      });
      if (error) throw Object.assign(new Error(error.message), { where: "upload", file: f.name });
      uploaded.push({ path, name: f.name, size: f.size, type: f.type });
    }

    // 1-1) 배경음악 올리기 (원하는 음악이 있어요)
    if (v("bgm_mode") === "첨부" && bgmFile) {
      show(`배경음악을 올리는 중입니다… ${bgmFile.name}`, "info");
      const path = `orders/${id}/bgm.${extOf(bgmFile.name) || "mp3"}`;
      const { error } = await sb.storage.from(CFG.BUCKET || "manuscripts").upload(path, bgmFile, {
        contentType: "application/octet-stream", upsert: false,
      });
      if (error) throw Object.assign(new Error(error.message), { where: "upload", file: bgmFile.name });
      uploaded.push({ path, name: bgmFile.name, size: bgmFile.size, type: bgmFile.type, role: "bgm" });
    }

    // 2) 의뢰 내용 넣기
    show("의뢰서를 보내는 중입니다…", "info");
    progress(files.length / (files.length + 1));
    const row = {
      id,
      client_type: v("client_type"),
      name: v("name"), phone: v("phone"), email: v("email") || null, org: v("org") || null,
      book_title: v("book_title"), author: v("author") || null, publisher: v("publisher") || null,
      pub_date: v("pub_date") || null, buy_link: v("buy_link") || null, genre: v("genre") || null,
      package: v("package"),
      options: [
        `길이: ${v("length") || "1분"}`,
        `스타일: ${v("style") || "알아서"}${form.querySelector("input[name=style]:checked")?.dataset.name && v("style") !== "알아서" ? ` (${form.querySelector("input[name=style]:checked").dataset.name})` : ""}`,
        ...fd.getAll("options").map(String),
        ...(fd.get("voice") ? [`목소리: ${fd.get("voice")} (${form.querySelector("input[name=voice]:checked")?.dataset.name || ""})`] : []),
        ...(v("voice_note") ? [`목소리 요청: ${v("voice_note")}`] : []),
        `배경음악: ${v("bgm_mode") || "알아서"}`,
        ...(v("bgm_mode") === "첨부" && v("bgm_link") ? [`배경음악 링크: ${v("bgm_link")}`] : []),
      ],
      manuscript_link: v("manuscript_link") || null, files: uploaded,
      highlights: v("highlights") || null, avoid: v("avoid") || null,
      deadline: v("deadline") || null, memo: v("memo") || null,
      agree_privacy: true, agree_rights: true,
    };
    const { error } = await sb.from("book_orders").insert(row);
    if (error) throw Object.assign(new Error(error.message), { where: "insert" });

    progress(1);
    form.classList.add("hidden");
    $(".js-done-phone").textContent = v("phone");
    $("#done").classList.remove("hidden");
    $("#done").scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (err) {
    console.error(err);
    const m = String(err.message || "");
    let text = "보내는 중에 문제가 생겼습니다. 잠시 뒤 다시 시도하시거나 문자 주세요.";
    if (err.where === "upload" && /mime|type/i.test(m)) text = `"${err.file}" 파일 형식을 받을 수 없습니다. PDF로 바꿔 올리시거나 링크로 적어 주세요.`;
    else if (err.where === "upload" && /size|large|exceed/i.test(m)) text = `"${err.file}" 파일이 너무 큽니다. 공유 링크로 적어 주세요.`;
    else if (/fetch|network/i.test(m)) text = "인터넷 연결을 확인하신 뒤 다시 보내 주세요.";
    show(`${text} (📞 ${CFG.PHONE})`, "err");
    btn.disabled = false;
    bar.classList.remove("show");
  }
});

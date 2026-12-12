// 1분 책방 의뢰 관리: 관리자(public.is_admin())만 의뢰를 보고 원고를 내려받을 수 있습니다.
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const CFG = window.BOOK_CONFIG || {};
const BUCKET = CFG.BUCKET || "manuscripts";
const sb = createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: "book-orders-admin" },
});
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const STATUSES = ["접수", "상담중", "샘플제작", "제작중", "납품완료", "취소"];
const fmt = (iso) => new Date(iso).toLocaleString("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
function show(el, text, kind = "info") { el.textContent = text; el.className = `msg show ${kind}`; }
function hide(el) { el.className = "msg"; }

let orders = [];
let selected = null;

async function start() {
  const { data } = await sb.auth.getSession();
  if (data.session) enter(); else { $("#loginBox").classList.remove("hidden"); }
}

$("#loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  show($("#loginMsg"), "로그인 중…");
  const { error } = await sb.auth.signInWithPassword({ email: fd.get("email"), password: fd.get("password") });
  if (error) return show($("#loginMsg"), "이메일 또는 비밀번호가 맞지 않습니다.", "err");
  hide($("#loginMsg"));
  enter();
});

$("#logout").addEventListener("click", async (e) => { e.preventDefault(); await sb.auth.signOut(); location.reload(); });
$("#reload").addEventListener("click", load);
$("#filter").addEventListener("change", render);

async function enter() {
  $("#loginBox").classList.add("hidden");
  $("#board").classList.remove("hidden");
  $("#logout").classList.remove("hidden");
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!isAdmin) { show($("#boardMsg"), "이 계정은 관리자가 아닙니다. 쇼츠 도우미에서 관리자로 지정된 계정으로 로그인해 주세요.", "err"); return; }
  load();
}

async function load() {
  show($("#boardMsg"), "불러오는 중…");
  const { data, error } = await sb.from("book_orders").select("*").order("created_at", { ascending: false });
  if (error) return show($("#boardMsg"), `불러오지 못했습니다: ${error.message} (orders.sql 을 실행했는지 확인해 주세요)`, "err");
  hide($("#boardMsg"));
  orders = data || [];
  render();
}

function render() {
  const f = $("#filter").value;
  const rows = orders.filter((o) => !f || o.status === f);
  $("#count").textContent = `${rows.length}건`;
  $("#rows").innerHTML = rows.length ? rows.map((o) => `
    <tr data-id="${o.id}" class="${selected === o.id ? "sel" : ""}">
      <td>${fmt(o.created_at)}</td><td><span class="badge">${esc(o.status)}</span></td>
      <td>${esc(o.book_title)}</td><td>${esc(o.name)}${o.org ? `<br><small>${esc(o.org)}</small>` : ""}</td>
      <td><a href="tel:${esc(o.phone.replace(/[^0-9+]/g, ""))}">${esc(o.phone)}</a></td><td>${esc(o.package)}</td>
    </tr>`).join("") : `<tr><td colspan="6" style="text-align:center;color:var(--sub)">아직 의뢰가 없습니다.</td></tr>`;
  $("#rows").querySelectorAll("tr[data-id]").forEach((tr) => tr.addEventListener("click", () => open(tr.dataset.id)));
}

function open(id) {
  selected = id;
  render();
  const o = orders.find((x) => x.id === id);
  const d = $("#detail");
  const line = (k, v) => (v ? `<dt>${k}</dt><dd>${v}</dd>` : "");
  const link = (u) => (u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u)}</a>` : "");
  d.innerHTML = `
    <h3 style="margin-top:0">${esc(o.book_title)}</h3>
    <dl>
      ${line("접수", new Date(o.created_at).toLocaleString("ko-KR"))}
      ${line("의뢰인", `${esc(o.name)} (${esc(o.client_type)})`)}
      ${line("연락처", `<a href="tel:${esc(o.phone.replace(/[^0-9+]/g, ""))}">${esc(o.phone)}</a>`)}
      ${line("이메일", esc(o.email))}
      ${line("소속", esc(o.org))}
      ${line("저자", esc(o.author))}
      ${line("출판사", esc(o.publisher))}
      ${line("출간일", esc(o.pub_date))}
      ${line("장르", esc(o.genre))}
      ${line("구매 링크", link(o.buy_link))}
      ${line("상품", esc(o.package))}
      ${line("추가 요청", esc((o.options || []).join(", ")))}
      ${line("원고 링크", link(o.manuscript_link))}
      ${line("원고 파일", (o.files || []).map((f, i) => `<a href="#" data-path="${esc(f.path)}" data-name="${esc(f.name)}">⬇ ${esc(f.name)}</a> <small>${size(f.size)}</small>`).join("<br>"))}
      ${line("넣고 싶은 이야기", esc(o.highlights))}
      ${line("피할 내용", esc(o.avoid))}
      ${line("희망 일정", esc(o.deadline))}
      ${line("기타", esc(o.memo))}
    </dl>
    <div class="row" style="margin-top:16px">
      <label class="f">상태<select id="st">${STATUSES.map((s) => `<option ${s === o.status ? "selected" : ""}>${s}</option>`).join("")}</select></label>
      <label class="f">관리 메모<textarea id="note" style="min-height:46px">${esc(o.admin_note)}</textarea></label>
    </div>
    <button class="btn" id="save">저장</button>
    <div class="msg" id="detailMsg"></div>`;
  d.classList.remove("hidden");
  d.querySelectorAll("a[data-path]").forEach((a) => a.addEventListener("click", async (e) => {
    e.preventDefault();
    const { data, error } = await sb.storage.from(BUCKET).createSignedUrl(a.dataset.path, 60, { download: a.dataset.name });
    if (error) return show($("#detailMsg"), `내려받기 실패: ${error.message}`, "err");
    location.href = data.signedUrl;
  }));
  $("#save").addEventListener("click", async () => {
    const patch = { status: $("#st").value, admin_note: $("#note").value || null };
    const { error } = await sb.from("book_orders").update(patch).eq("id", id);
    if (error) return show($("#detailMsg"), `저장 실패: ${error.message}`, "err");
    Object.assign(o, patch);
    render();
    show($("#detailMsg"), "저장했습니다.", "ok");
  });
  d.scrollIntoView({ behavior: "smooth", block: "start" });
}

start();

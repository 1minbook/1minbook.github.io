// 날짜별 가격과 1월 할인 이벤트. 날짜·가격은 이 파일 맨 위만 고치면 됩니다.
// 한국 시간 기준: 이벤트 기간에만 정가에 취소선 + 할인가와 팝업·띠 배너, 그 밖에는 정가.
// (index.html 에도 정가가 적혀 있어 이벤트 밖에서는 이 파일이 아무것도 바꾸지 않습니다)
(function () {
  var START = Date.parse("2027-01-01T00:00:00+09:00");
  var END = Date.parse("2027-02-01T00:00:00+09:00");
  var RATE = 30;
  // [새 정가, 이벤트가] 만원 단위
  var P = {
    one: [2.9, 2.0, 1],
    taste: [6.9, 4.8, 3],
    basic: [19, 13.3, 10],
    pack: [25, 17.5, 15],
    pub: [9.9, 6.9, 5],
    extra: [1.5, 1.0]
  };
  var NAME = { one: "한 편", taste: "맛보기", basic: "기본", pack: "출간 패키지" };

  // 시험용: 주소 끝에 ?promo=before|on|after
  var t = Date.now();
  var q = (location.search.match(/[?&]promo=(\w+)/) || [])[1];
  if (q === "on") t = START + 3 * 86400000;
  if (q === "after") t = END + 1000;
  if (q === "before") t = START - 1000;
  if (t < START || t >= END) return;
  var on = true;

  function won(n) { return (Math.round(n * 10) / 10) + "만원"; }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function apply() {
    $$(".price[data-p]").forEach(function (el) {
      var k = el.getAttribute("data-p"), p = P[k], tail = k === "pub" ? "~" : "";
      el.innerHTML = on
        ? '<s class="was">' + won(p[0]) + tail + "</s> " + won(p[1]) + tail
        : won(p[0]) + tail;
    });
    $$("[data-p-sub=taste]").forEach(function (el) {
      el.textContent = "쇼츠 3편 · 편당 " + won((on ? P.taste[1] : P.taste[0]) / 3);
    });
    $$("span[data-p=extra]").forEach(function (el) {
      el.textContent = "추가 쇼츠 편당 " + won(on ? P.extra[1] : P.extra[0]);
    });
    $$("input[name=package][data-p]").forEach(function (el) {
      var k = el.getAttribute("data-p"), p = P[k];
      el.value = NAME[k] + " (" + p[2] + "편, " + (on ? "1월 이벤트 " + won(p[1]) + " · 정가 " + won(p[0]) : won(p[0])) + ")";
      var lab = el.nextElementSibling;
      if (lab) lab.textContent = NAME[k] + " " + (on ? p[1] : p[0]) + "만";
    });
    if (on) promo();
  }

  function promo() {
    var left = Math.ceil((END - t) / 86400000);
    var bar = document.createElement("div");
    bar.className = "promo-bar";
    bar.innerHTML = '🎉 오픈 기념 <b>1월 한 달 전 상품 ' + RATE + '% 할인</b><span class="promo-until"> · 1월 31일까지</span> <span class="dday">' + (left <= 1 ? "오늘 마감" : "D-" + left) + '</span> <a href="#order">의뢰하기 →</a>';
    document.body.insertBefore(bar, document.body.firstChild);

    var key = "promoHide", today = new Date(t + 9 * 3600000).toISOString().slice(0, 10);
    try { if (localStorage.getItem(key) === today) return; } catch (e) {}
    var m = document.createElement("div");
    m.className = "promo-modal";
    m.innerHTML =
      '<div class="promo-box" role="dialog" aria-modal="true" aria-labelledby="promoT">' +
      '<button class="promo-x" aria-label="닫기">×</button>' +
      '<div class="promo-badge">1월 한 달만</div>' +
      '<h2 id="promoT">1분 책방 오픈 기념<br><em>전 상품 ' + RATE + '% 할인</em></h2>' +
      '<ul>' +
      '<li><span>한 편</span><s>' + won(P.one[0]) + '</s><b>' + won(P.one[1]) + '</b></li>' +
      '<li><span>맛보기 3편</span><s>' + won(P.taste[0]) + '</s><b>' + won(P.taste[1]) + '</b></li>' +
      '<li><span>기본 10편</span><s>' + won(P.basic[0]) + '</s><b>' + won(P.basic[1]) + '</b></li>' +
      '<li><span>출간 패키지 15편</span><s>' + won(P.pack[0]) + '</s><b>' + won(P.pack[1]) + '</b></li>' +
      '</ul>' +
      '<p>1월 31일까지 의뢰서를 보내 주신 분께 적용됩니다.</p>' +
      '<a class="btn block" href="#order">의뢰서 쓰러 가기</a>' +
      '<label class="promo-hide"><input type="checkbox"> 오늘 하루 보지 않기</label>' +
      '</div>';
    document.body.appendChild(m);
    function close() {
      try { if (m.querySelector(".promo-hide input").checked) localStorage.setItem(key, today); } catch (e) {}
      m.remove();
      document.removeEventListener("keydown", esc);
    }
    function esc(e) { if (e.key === "Escape") close(); }
    m.addEventListener("click", function (e) {
      if (e.target === m || e.target.closest(".promo-x") || e.target.closest("a")) close();
    });
    document.addEventListener("keydown", esc);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply);
  else apply();
})();

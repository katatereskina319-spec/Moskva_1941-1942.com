/* =====================================================================
   app.js — логика портала: маршрутизация, интерактив, визуализации.
   ===================================================================== */
(function () {
  "use strict";
  var D = window.DATA;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function refs() { return ""; } // сноски вида [3] убраны по требованию
  var NS = "http://www.w3.org/2000/svg";
  function svgEl(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  var TAGS = { war: "Ход войны", defense: "Оборона", rear: "Тыл и быт", culture: "Культура" };

  /* ===================== МАРШРУТИЗАЦИЯ ===================== */
  var views = $$(".view");
  var counted = false;
  function showView(id) {
    var el = $("#view-" + id); if (!el) { id = "home"; el = $("#view-home"); }
    views.forEach(function (v) { v.hidden = v !== el; });
    $$("[data-route]").forEach(function (a) {
      var on = a.getAttribute("data-route") === id;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.title = (id === "home" ? "" : el.getAttribute("data-title") + " - ") + "Москва 1941-1942: тыл и повседневная жизнь";
    if (id !== "culture" && window.Film) window.Film.pause();
    if (id === "culture") window.Film.init();
    if (id === "home" && !counted) { runCounters(); counted = true; }
    if (id === "industry") animateBars();
    return id;
  }
  function route() {
    var hash = decodeURIComponent(location.hash.replace(/^#/, "")) || "home";
    var anchor = null, id = hash;
    if (/^src-\d+$/.test(hash)) { id = "archive"; anchor = hash; }
    id = showView(id);
    $("#site-nav").classList.remove("open"); $("#nav-toggle").setAttribute("aria-expanded", "false");
    if (anchor) {
      setTimeout(function () { var t = document.getElementById(anchor); if (t) t.scrollIntoView({ block: "center" }); }, 30);
    } else if (id === "culture" && window._gotoFilm) {
      window._gotoFilm = false;
      setTimeout(function () { $("#film").scrollIntoView({ block: "start" }); }, 30);
    } else window.scrollTo(0, 0);
    var h = $("#view-" + id + " h1"); if (h && !anchor) { /* фокус не крадём, чтобы не прыгал экран */ }
  }
  window.addEventListener("hashchange", route);

  /* Меню */
  $("#nav-toggle").addEventListener("click", function () {
    var open = $("#site-nav").classList.toggle("open"); this.setAttribute("aria-expanded", open);
  });
  document.addEventListener("click", function (e) {
    var g = e.target.closest("[data-goto-film]"); if (g) window._gotoFilm = true;
  });

  /* ===================== ПРОГРЕСС И КНОПКА «НАВЕРХ» ===================== */
  window.addEventListener("scroll", function () {
    var h = document.documentElement, p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
    $("#progress-bar").style.width = (p * 100) + "%";
    $("#to-top").classList.toggle("show", h.scrollTop > 600);
  }, { passive: true });
  $("#to-top").addEventListener("click", function () { window.scrollTo({ top: 0, behavior: "smooth" }); });



  /* ===================== ГЛАВНАЯ ===================== */
  var tilesData = [
    ["01", "Хронология", "chronology", "22 события от начала войны до апреля 1942 г."],
    ["02", "Быт москвичей", "life", "Карточки, светомаскировка, радио, зима"],
    ["03", "Тыл и производство", "industry", "Заводы, вооружение, эвакуация, госпитали"],
    ["04", "Метро и ПВО", "shelter", "Метро-убежище, маскировка Кремля"],
    ["05", "Люди", "people", "Командиры, руководители, москвичи"],
    ["06", "Архив", "archive", "Документы, поиск, список источников"],
    ["07", "Викторина", "quiz", "Проверьте, что вы запомнили"]
  ];
  $("#tiles").innerHTML = tilesData.map(function (t) {
    return '<a class="tile" href="#' + t[2] + '"><i>' + t[0] + "</i><h3>" + t[1] + "</h3><p>" + t[3] + "</p></a>";
  }).join("");

  function runCounters() {
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    $$("[data-count]").forEach(function (el) {
      var end = +el.getAttribute("data-count"), pre = el.getAttribute("data-prefix") || "", t0 = null;
      if (reduce) { el.textContent = pre + end; return; }
      function step(ts) {
        if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1500);
        el.textContent = pre + Math.round(end * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* Снегопад в шапке */
  (function snowHero() {
    var c = $("#snow"), x = c.getContext("2d"), flakes = [], w = 0, h = 0;
    function size() { w = c.width = c.offsetWidth; h = c.height = c.offsetHeight; flakes = []; var n = Math.round(w / 8); for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * w, y: Math.random() * h, r: 0.8 + Math.random() * 2.4, v: 0.4 + Math.random() * 1.2, d: Math.random() * 6 }); }
    size(); window.addEventListener("resize", size);
    var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function draw(ts) {
      if (!$("#view-home").hidden) {
        x.clearRect(0, 0, w, h); x.fillStyle = "rgba(255,255,255,.7)";
        flakes.forEach(function (f) {
          f.y += f.v; f.x += Math.sin(ts / 900 + f.d) * 0.5; if (f.y > h) { f.y = -4; f.x = Math.random() * w; }
          x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill();
        });
      }
      if (!reduce) requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  })();

  /* ===================== ХРОНОЛОГИЯ ===================== */
  (function timeline() {
    var cur = "all", list = $("#timeline"), box = $("#timeline-filters");
    var filters = [["all", "Все события"], ["defense", "Оборона"], ["rear", "Тыл и быт"], ["war", "Ход войны"], ["culture", "Культура"]];
    box.innerHTML = filters.map(function (f) { return '<button class="chip" data-f="' + f[0] + '" aria-pressed="' + (f[0] === "all") + '">' + f[1] + "</button>"; }).join("");
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-f]"); if (!b) return; cur = b.getAttribute("data-f");
      $$("[data-f]", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); render();
    });
    function render() {
      var items = D.timeline.filter(function (t) { return cur === "all" || t.tag === cur; });
      list.innerHTML = items.map(function (t) {
        return '<li class="tl-item" data-tag="' + t.tag + '"><button class="tl-btn" aria-expanded="false" aria-controls="' + t.id + '"><span class="tl-date">' + esc(t.date) + '</span><span class="tl-title">' + esc(t.title) + '</span><span class="tl-tag">' + TAGS[t.tag] + '</span></button><div class="tl-body" id="' + t.id + '" role="region"><p>' + esc(t.text) + " " + refs(t.src) + "</p></div></li>";
      }).join("");
    }
    list.addEventListener("click", function (e) {
      var b = e.target.closest(".tl-btn"); if (!b) return;
      var li = b.parentNode, open = li.classList.toggle("open"); b.setAttribute("aria-expanded", open);
    });
    render();
    $$(".tl-item", list).slice(0, 1).forEach(function (li) { li.classList.add("open"); $(".tl-btn", li).setAttribute("aria-expanded", "true"); });
  })();

  /* ===================== БЫТ: ИГРА ===================== */
  (function game() {
    var house = $("#game-house"), timeEl = $("#game-time"), scoreEl = $("#game-score"), totalEl = $("#game-total"), msg = $("#game-msg"), btn = $("#game-start");
    var timer = null, left = 20, score = 0, total = 24, running = false;
    function build(lit) {
      house.innerHTML = ""; total = 0;
      for (var i = 0; i < 24; i++) {
        var b = document.createElement("button"); b.className = "win" + (lit ? " lit" : ""); b.setAttribute("aria-label", "Окно " + (i + 1));
        if (lit) total++;
        b.addEventListener("click", function () {
          if (!running || !this.classList.contains("lit")) return;
          this.classList.remove("lit"); this.classList.remove("alarm"); score++; scoreEl.textContent = score;
          if (score >= total) finish(true);
        });
        house.appendChild(b);
      }
      totalEl.textContent = total;
    }
    function finish(win) {
      running = false; clearInterval(timer);
      $$(".win", house).forEach(function (w) { w.classList.remove("alarm"); });
      var used = 20 - left, text, color;
      if (win) {
        text = "Победа! Вы затемнили все окна (" + total + ") за " + used + " с. ";
        text += used <= 10 ? "Отличная реакция: так работали лучшие дежурные МПВО." : "Дом не выдал себя врагу. Так десятки тысяч москвичей берегли город от бомбардировщиков.";
        color = "#6fd18a";
      } else {
        text = "Время вышло. Затемнено " + score + " из " + total + " окон. Светлые окна выдали бы дом бомбардировщикам, поэтому светомаскировка была делом жизни и смерти. Попробуйте ещё раз!";
        color = "#ff7a6e";
      }
      msg.textContent = text; msg.style.color = color; btn.textContent = "Ещё раз";
    }
    btn.addEventListener("click", function () {
      build(true); $$(".win", house).forEach(function (w) { w.classList.add("alarm"); });
      score = 0; left = 20; scoreEl.textContent = 0; timeEl.textContent = left; msg.textContent = ""; running = true;
      clearInterval(timer);
      timer = setInterval(function () { left--; timeEl.textContent = left; if (left <= 0) finish(false); }, 1000);
    });
    build(true); $$(".win", house).forEach(function (w) { w.classList.remove("lit"); w.classList.add("lit"); });
    house.style.opacity = .95;
  })();

  /* ===================== БЫТ: КАРТОЧКИ ===================== */
  (function rations() {
    var ctl = $(".ration-ctl"), g = $("#ration-g"), fill = $("#loaf-fill"), note = $("#ration-note"), cp = $("#coupons");
    var notes = { worker: "Самая высокая норма - для работающих на производстве.", employee: "Для служащих и работников умственного труда.", dependent: "Для иждивенцев и детей." };
    var cur = D.rations[0];
    ctl.innerHTML = D.rations.map(function (r, i) { return '<button role="radio" aria-checked="' + (i === 0) + '" data-id="' + r.id + '">' + r.label + "</button>"; }).join("");
    function set(r) {
      cur = r; g.textContent = r.grams; fill.style.width = (r.grams / 800 * 100) + "%"; note.textContent = notes[r.id];
      $$("button", ctl).forEach(function (b) { b.setAttribute("aria-checked", b.getAttribute("data-id") === r.id); }); draw();
    }
    ctl.addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return;
      set(D.rations.filter(function (r) { return r.id === b.getAttribute("data-id"); })[0]);
    });
    function draw() {
      var html = ""; for (var i = 1; i <= 30; i++) html += '<button class="coupon" aria-pressed="false" aria-label="Талон ' + i + ' число"><b>' + i + "</b>" + cur.grams + " г</button>";
      cp.innerHTML = html;
    }
    cp.addEventListener("click", function (e) { var c = e.target.closest(".coupon"); if (!c) return; var on = c.classList.toggle("cut"); c.setAttribute("aria-pressed", on); });
    set(cur);
  })();


  /* ===================== ФОТО (локальные файлы + Википедия) ===================== */
  var photoCache = {};
  function wikiLookup(cands, q) {
    var key = (cands || []).join("|") + "#" + (q || "");
    if (photoCache[key]) return photoCache[key];
    photoCache[key] = new Promise(function (resolve) {
      var i = 0; cands = cands || [];
      function mk(src, page, title) { return { src: src.replace(/\/\d+px-/, "/500px-"), fb: src, page: page || "https://ru.wikipedia.org", title: title }; }
      function search() {
        if (!q) return resolve(null);
        fetch("https://ru.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=" + encodeURIComponent(q) + "&gsrlimit=8&prop=pageimages|info&inprop=url&piprop=thumbnail&pithumbsize=500&format=json&origin=*")
          .then(function (r) { return r.json(); })
          .then(function (j) {
            var pages = j.query ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
            pages = pages.filter(function (p) { return p.thumbnail; }).sort(function (a, b) { return a.index - b.index; });
            resolve(pages[0] ? { src: pages[0].thumbnail.source, fb: pages[0].thumbnail.source, page: pages[0].fullurl, title: pages[0].title } : null);
          }).catch(function () { resolve(null); });
      }
      (function next() {
        if (i >= cands.length) return search();
        var c = cands[i++], k = c.indexOf(":"), lang = c.slice(0, k), title = c.slice(k + 1);
        fetch("https://" + lang + ".wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(title))
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) {
            if (j && j.thumbnail && j.thumbnail.source) resolve(mk(j.thumbnail.source, j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page, j.title));
            else next();
          }).catch(function () { next(); });
      })();
    });
    return photoCache[key];
  }

  function fillPhoto(box, item) {
    var alt = item.alt || item.title || item.name || "Фото";
    box.innerHTML = '<div class="photo-ph"><span>★</span><small>Загрузка фото…</small></div>';
    function fail() {
      box.innerHTML = '<div class="photo-ph"><span>★</span><small>Фото не загрузилось. Положите файл <b>' + esc(item.local || "images/…") + '</b> рядом с сайтом - он подставится автоматически.</small></div>';
    }
    function show(src, fb, caption) {
      var img = new Image(); img.alt = alt;
      img.onload = function () {
        box.innerHTML = ""; box.appendChild(img);
        if (caption) { var c = document.createElement("figcaption"); c.innerHTML = caption; box.appendChild(c); }
      };
      img.onerror = function () { if (fb && fb !== src) { img.onerror = fail; img.src = fb; } else fail(); };
      img.src = src;
    }
    function viaWiki() {
      wikiLookup(item.wiki, item.q).then(function (r) {
        if (!r) return fail();
        show(r.src, r.fb, '' + esc(r.title) + '»</a>');
      });
    }
    if (item.local) {
      var t = new Image();
      t.onload = function () { show(item.local, null, ""); };
      t.onerror = viaWiki; t.src = item.local;
    } else viaWiki();
  }

  var modalEl = $("#modal");
  function openModal(html) {
    $("#modal-body").innerHTML = html;
    if (modalEl.showModal) modalEl.showModal(); else modalEl.setAttribute("open", "");
  }

  /* Фото ПВО */
  fillPhoto($("#pvo-photo"), D.pvoPhoto);

  /* ===================== ПРОИЗВОДСТВО ===================== */
  $("#enterprises").innerHTML = D.enterprises.map(function (e) {
    return '<article class="card enterprise"><span class="kind">' + esc(e.kind) + "</span><h3>" + esc(e.title) + "</h3><p>" + esc(e.text) + " " + refs(e.src) + "</p></article>";
  }).join("");

  $("#weapons").innerHTML = D.weapons.map(function (w, i) {
    var stats = Object.keys(w.stats).map(function (k) { return "<dt>" + esc(k) + "</dt><dd>" + esc(w.stats[k]) + "</dd>"; }).join("");
    return '<div class="flip" role="button" tabindex="0" aria-pressed="false" aria-label="' + esc(w.title) + '. Нажмите, чтобы перевернуть"><div class="flip-face flip-front"><figure class="photo-fig photo-weapon" data-w="' + i + '"></figure><div><span class="kind" style="font:700 .74rem var(--f-sans);letter-spacing:.12em;text-transform:uppercase;color:var(--red-2)">' + esc(w.role) + "</span><h3>" + esc(w.title) + '</h3><small class="muted">Нажмите, чтобы узнать подробнее</small></div></div><div class="flip-face flip-back"><p>' + esc(w.text) + "</p><dl>" + stats + "</dl></div></div>";
  }).join("");
  $$("#weapons [data-w]").forEach(function (f) { fillPhoto(f, D.weapons[+f.getAttribute("data-w")]); });
  function flipToggle(f) { var on = f.classList.toggle("on"); f.setAttribute("aria-pressed", on); }
  $("#weapons").addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    var f = e.target.closest(".flip"); if (f) flipToggle(f);
  });
  $("#weapons").addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var f = e.target.closest(".flip"); if (f) { e.preventDefault(); flipToggle(f); }
  });

  function animateBars() { $$(".bar i").forEach(function (b) { setTimeout(function () { b.style.width = b.getAttribute("data-w") + "%"; }, 80); }); }
  (function evac() {
    var box = $("#evac-bars"); var items = [
      ["Куйбышев", "часть правительственных учреждений, дипломатический корпус; труппа Большого театра"],
      ["Тюмень", "тело В. И. Ленина (лето 1941 г.)"],
      ["Алма-Ата", "киностудии, в том числе «Мосфильм»"],
      ["Миасс, Шадринск, Ульяновск", "эвакуированные цехи ЗИС"]
    ];
    box.outerHTML = '<ul class="ticks">' + items.map(function (i) { return "<li><b>" + esc(i[0]) + ":</b> " + esc(i[1]) + "</li>"; }).join("") + "</ul>";
  })();

  /* ===================== КРЕМЛЬ: МАСКИРОВКА ===================== */
  (function camo() {
    var s = $("#camo"), html = '<rect width="800" height="260" fill="#16202a"/><rect y="215" width="800" height="45" fill="#2b2f34"/>';
    var towers = [90, 250, 430, 620, 740];
    html += '<rect class="wall" x="0" y="165" width="800" height="55"/>';
    towers.forEach(function (x, i) {
      var h = 90 + i * 7 % 30;
      html += '<rect class="tower" x="' + (x - 26) + '" y="' + (215 - h) + '" width="52" height="' + h + '"/><polygon class="tower" points="' + (x - 32) + "," + (215 - h) + " " + x + "," + (215 - h - 42) + " " + (x + 32) + "," + (215 - h) + '"/>';
      html += '<polygon class="star" points="' + x + "," + (215 - h - 62) + " " + (x + 4) + "," + (215 - h - 50) + " " + (x + 16) + "," + (215 - h - 50) + " " + (x + 6) + "," + (215 - h - 42) + " " + (x + 10) + "," + (215 - h - 30) + " " + x + "," + (215 - h - 38) + " " + (x - 10) + "," + (215 - h - 30) + " " + (x - 6) + "," + (215 - h - 42) + " " + (x - 16) + "," + (215 - h - 50) + " " + (x - 4) + "," + (215 - h - 50) + '"/>';
      html += '<g class="fake"><rect x="' + (x - 18) + '" y="' + (215 - h + 14) + '" width="12" height="16" fill="#e8dfae"/><rect x="' + (x + 6) + '" y="' + (215 - h + 14) + '" width="12" height="16" fill="#e8dfae"/><rect x="' + (x - 18) + '" y="' + (215 - h + 44) + '" width="12" height="16" fill="#e8dfae"/><rect x="' + (x + 6) + '" y="' + (215 - h + 44) + '" width="12" height="16" fill="#e8dfae"/></g>';
    });
    for (var x = 15; x < 800; x += 55) html += '<g class="fake"><rect x="' + x + '" y="178" width="18" height="22" fill="#e8dfae"/><polygon points="' + (x - 6) + ",170 " + (x + 9) + ",156 " + (x + 24) + ',170" fill="#6e6a58"/></g>';
    html += '<rect class="mausoleum" x="330" y="190" width="140" height="30"/><rect class="mausoleum" x="350" y="170" width="100" height="22"/><rect class="mausoleum" x="370" y="154" width="60" height="18"/>';
    html += '<g class="fake"><polygon points="340,190 400,142 460,190" fill="#6e6a58"/><rect x="360" y="198" width="14" height="14" fill="#e8dfae"/><rect x="393" y="198" width="14" height="14" fill="#e8dfae"/><rect x="426" y="198" width="14" height="14" fill="#e8dfae"/></g>';
    html += '<text x="14" y="30" fill="#d4a843" font-family="Oswald" font-size="20" id="camo-cap">ДО МАСКИРОВКИ</text><text x="14" y="52" fill="#a7a59c" font-family="PT Sans" font-size="13"></text>';
    s.innerHTML = html;
    $("#camo-btn").addEventListener("click", function () {
      var on = s.classList.toggle("on"); this.setAttribute("aria-pressed", on);
      this.textContent = on ? "Снять маскировку" : "Включить маскировку";
      $("#camo-cap").textContent = on ? "ПОСЛЕ МАСКИРОВКИ: «ЖИЛЫЕ ДОМА»" : "ДО МАСКИРОВКИ";
    });
  })();

  

  /* ===================== ЛЮДИ ===================== */
  $("#people-list").innerHTML = D.people.map(function (p, i) {
    return '<button class="person" data-i="' + i + '" aria-haspopup="dialog"><h3>' + esc(p.name) + '</h3><div class="years">' + esc(p.years) + '</div><div class="role">' + esc(p.role) + "</div><p>" + esc(p.text) + '</p><span class="person-hint">Нажмите, чтобы увидеть фото</span></button>';
  }).join("");
  $("#people-list").addEventListener("click", function (e) {
    var b = e.target.closest(".person"); if (!b) return;
    var p = D.people[+b.getAttribute("data-i")];
    openModal('<figure class="photo-fig photo-person" id="person-photo"></figure><h2 id="modal-title">' + esc(p.name) + '</h2><div class="m-years">' + esc(p.years) + '</div><div class="m-role">' + esc(p.role) + "</div><p>" + esc(p.text) + "</p>");
    fillPhoto($("#person-photo"), { local: p.local, wiki: p.wiki, q: p.q, alt: p.name });
  });

  /* ===================== АРХИВ ===================== */
  (function archive() {
    var kinds = { all: "Все", doc: "Постановления", order: "Приказы и правила", press: "Пресса и радио", poster: "Плакаты" };
    var cur = "all", q = "", grid = $("#archive-grid"), box = $("#archive-filters"), modal = $("#modal");
    box.innerHTML = Object.keys(kinds).map(function (k) { return '<button class="chip" data-k="' + k + '" aria-pressed="' + (k === "all") + '">' + kinds[k] + "</button>"; }).join("");
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-k]"); if (!b) return; cur = b.getAttribute("data-k"); $$("[data-k]", box).forEach(function (x) { x.setAttribute("aria-pressed", x === b); }); render(); });
    $("#archive-search").addEventListener("input", function () { q = this.value.trim().toLowerCase(); render(); });
    function archImg(id) { return "images/archive/" + id + ".jpg"; }
    function render() {
      var items = D.archive.filter(function (a) {
        var hay = (a.title + " " + a.text + " " + a.tags.join(" ") + " " + a.date).toLowerCase();
        return (cur === "all" || a.kind === cur) && (!q || hay.indexOf(q) >= 0);
      });
      grid.innerHTML = items.map(function (a) {
        return '<button class="a-card" data-id="' + a.id + '">' +
          '<img class="a-thumb" src="' + archImg(a.id) + '" alt="' + esc(a.title) + '" loading="lazy" onerror="this.remove()">' +
          '<span class="a-kind">' + kinds[a.kind] + '</span><h3>' + esc(a.title) + '</h3><span class="a-date">' + esc(a.date) + "</span><p>" + esc(a.text.slice(0, 95)) + "…</p></button>";
      }).join("");
      $("#archive-empty").hidden = items.length > 0;
    }
    grid.addEventListener("click", function (e) {
      var b = e.target.closest(".a-card"); if (!b) return;
      var a = D.archive.filter(function (x) { return x.id === b.getAttribute("data-id"); })[0];
      $("#modal-body").innerHTML = '<figure class="a-photo"><img src="' + archImg(a.id) + '" alt="' + esc(a.title) + '" onerror="this.parentNode.remove()"></figure><span class="a-kind" style="font:700 .75rem var(--f-sans);letter-spacing:.14em;text-transform:uppercase;color:#b8322a">' + kinds[a.kind] + " · " + esc(a.date) + "</span><h2 id=\"modal-title\">" + esc(a.title) + "</h2><p>" + esc(a.text) + " " + refs(a.src) + '</p><div class="tags">' + a.tags.map(function (t) { return "<span>" + esc(t) + "</span>"; }).join("") + '</div><p class="note">' + esc(a.note) + "</p>";
      if (modal.showModal) modal.showModal(); else modal.setAttribute("open", "");
    });
    $("#modal-close").addEventListener("click", function () { modal.close ? modal.close() : modal.removeAttribute("open"); });
    modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });
    modal.addEventListener("click", function (e) { var a = e.target.closest("a.ref"); if (a) modal.close(); });
    render();
    $("#sources").innerHTML = D.sources.map(function (s) {
      var t = esc(s.text);
      if (s.url) t = t.replace(esc(s.url), '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.url) + "</a>");
      return '<li id="src-' + s.n + '" value="' + s.n + '">' + t + "</li>";
    }).join("");
  })();

  /* ===================== ВИКТОРИНА ===================== */
  (function quiz() {
    var box = $("#quiz-box"), i = 0, score = 0;
    function render() {
      if (i >= D.quiz.length) {
        var msg = score >= 9 ? "Отлично! Вы прекрасно знаете историю тыла Москвы." : score >= 6 ? "Хороший результат. Повторите разделы «Хронология» и «Быт»." : "Стоит перечитать материалы портала и попробовать снова.";
        box.innerHTML = '<div class="q-progress"><i style="width:100%"></i></div><p class="q-score">' + score + " / " + D.quiz.length + "</p><p>" + msg + '</p><button class="btn btn-red" id="q-restart">Пройти ещё раз</button>';
        $("#q-restart").addEventListener("click", function () { i = 0; score = 0; render(); });
        return;
      }
      var q = D.quiz[i];
      box.innerHTML = '<div class="q-progress"><i style="width:' + (i / D.quiz.length * 100) + '%"></i></div><p class="muted"><small>Вопрос ' + (i + 1) + " из " + D.quiz.length + '</small></p><p class="q-text">' + esc(q.q) + '</p><div class="q-opts">' +
        q.a.map(function (o, k) { return '<button class="q-opt" data-k="' + k + '">' + esc(o) + "</button>"; }).join("") + '</div><div id="q-fb"></div>';
      $$(".q-opt", box).forEach(function (b) {
        b.addEventListener("click", function () {
          var k = +b.getAttribute("data-k"); $$(".q-opt", box).forEach(function (x) { x.disabled = true; });
          $$(".q-opt", box)[q.c].classList.add("right"); if (k === q.c) score++; else b.classList.add("wrong");
          $("#q-fb").innerHTML = '<div class="q-expl"><b>' + (k === q.c ? "Верно!" : "Неверно.") + "</b> " + esc(q.e) + '</div><p><button class="btn btn-red btn-sm" id="q-next">' + (i === D.quiz.length - 1 ? "Результат" : "Дальше") + "</button></p>";
          $("#q-next").addEventListener("click", function () { i++; render(); }); $("#q-next").focus();
        });
      });
    }
    render();
  })();

  /* ===================== О ПРОЕКТЕ / ПОДВАЛ ===================== */
  var A = D.author;
  $("#about-list").innerHTML = "<dt>Автор</dt><dd>" + esc(A.name) + "</dd><dt>Группа</dt><dd>" + esc(A.group) + "</dd><dt>Научный руководитель</dt><dd>" + esc(A.supervisor) + "</dd><dt>Учебное заведение</dt><dd>" + esc(A.college) + "</dd><dt>Год</dt><dd>" + A.year + "</dd>";
  $("#foot-author").textContent = "Автор: " + A.name + ", гр. " + A.group + ". Научный руководитель: " + A.supervisor + ". " + A.year + " г.";

  /* ===================== МУЗЫКА ===================== */
  var soundBtn = $("#sound-btn");
  soundBtn.addEventListener("click", function () {
    var on = soundBtn.getAttribute("aria-pressed") !== "true";
    soundBtn.setAttribute("aria-pressed", on);
    $("#sound-label").textContent = on ? "Музыка: вкл" : "Музыка: выкл";
    if (on) window.Music.start(); else window.Music.stop();
  });

  /* Старт */
  route();
})();

"use strict";
const { exams, preferences, goals } = window.YKS;
const $ = id => document.getElementById(id);
const fmt = n => n == null ? "—" : n.toLocaleString("tr-TR", {maximumFractionDigits: 2});
const signed = n => (n > 0 ? "+" : "") + fmt(n);
const dateLabel = value => value.split("-").reverse().join(".");
const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
const avg = values => values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
const data = {
  tyt: exams.filter(e => e.tyt),
  ayt: exams.filter(e => e.ayt),
  combined: exams.filter(e => e.tyt && e.ayt)
};
const labels = {
  tyt: [["Türkçe",40],["Matematik",40],["Sosyal",20],["Fen",20]],
  ayt: [["Matematik",40],["Fizik",14],["Kimya",13],["Biyoloji",13]]
};
const targetSelect = $("target-select");
const defaultTarget = preferences.find(p => p.code === "202110408") ?? preferences[0];
let target = defaultTarget;
const recentAverage = type => avg(data[type].slice(-5).map(e => e[type].net));
const colors = {tyt:"#2859df",ayt:"#087e77",combined:"#8d45c6",average:"#70819a"};
let mode = "tyt";
let chartRows = [];
const net = e => mode === "combined" ? e.tyt.net + e.ayt.net : e[mode].net;
const table = (headers, rows) => '<thead><tr>' + headers.map(h => '<th scope="col">' + h + '</th>').join("") +
  '</tr></thead><tbody>' + (rows.length ? rows.map(row => '<tr>' + row.map(cell => '<td>' + cell + '</td>').join("") + '</tr>').join("") :
  '<tr><td colspan="' + headers.length + '">Kayıt bulunamadı.</td></tr>') + '</tbody>';

function drawChart() {
  const canvas = $("chart");
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  if (!chartRows.length) return;
  const series = mode === "combined"
    ? [["tyt", chartRows.map(e => e.tyt.net)], ["ayt", chartRows.map(e => e.ayt.net)], ["combined", chartRows.map(net)]]
    : [[mode, chartRows.map(net)], ["average", chartRows.map((_, i) => avg(chartRows.slice(Math.max(0, i - 4), i + 1).map(net)))]];
  const vals = series.flatMap(([, values]) => values);
  const step = mode === "combined" ? 25 : 10;
  const low = Math.floor((Math.min(...vals) - 2) / step) * step;
  const high = Math.ceil((Math.max(...vals) + 2) / step) * step;
  const left = 36, right = w - 12, top = 12, bottom = h - 28;
  const x = i => chartRows.length === 1 ? (left + right) / 2 : left + i * (right - left) / (chartRows.length - 1);
  const y = value => bottom - ((value - low) / (high - low)) * (bottom - top);

  ctx.font = "11px Segoe UI, sans-serif";
  ctx.fillStyle = "#51637b";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let n = low; n <= high; n += step) {
    ctx.beginPath();
    ctx.strokeStyle = "#dce4ef";
    ctx.lineWidth = 1;
    ctx.moveTo(left, y(n));
    ctx.lineTo(right, y(n));
    ctx.stroke();
    ctx.fillText(fmt(n), left - 7, y(n));
  }
  ctx.textAlign = "center";
  const ticks = Math.min(w < 420 ? 4 : 7, chartRows.length);
  for (let i = 0; i < ticks; i++) {
    const index = ticks === 1 ? 0 : Math.round(i * (chartRows.length - 1) / (ticks - 1));
    ctx.fillText(dateLabel(chartRows[index].date).slice(0, 5), x(index), h - 9);
  }
  for (const [key, values] of series) {
    ctx.beginPath();
    ctx.strokeStyle = colors[key];
    ctx.lineWidth = key === "average" ? 1.5 : 2.5;
    ctx.setLineDash(key === "average" ? [5, 4] : []);
    values.forEach((v, i) => i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)));
    ctx.stroke();
    ctx.setLineDash([]);
    if (values.length <= 15 && key !== "average") {
      ctx.fillStyle = colors[key];
      values.forEach((v, i) => {
        ctx.beginPath();
        ctx.arc(x(i), y(v), 3, 0, 2 * Math.PI);
        ctx.fill();
      });
    }
  }
}

function renderExams() {
  const rows = data[mode];
  const last = rows.at(-1);
  const values = rows.map(net);
  const recent = avg(values.slice(-5));
  const metrics = [
    ["Son deneme", last && net(last), last ? dateLabel(last.date) : ""],
    ["Genel ortalama", avg(values), rows.length + " deneme"],
    ["En yüksek net", values.length ? Math.max(...values) : null, "Tüm kayıtlar"],
    ["Son 5 ortalaması", recent, "Son " + Math.min(5, rows.length) + " deneme"]
  ];
  $("metrics").innerHTML = metrics.map(([label,value,caption]) =>
    '<div class="card metric"><span class="muted">' + label + '</span><strong>' + fmt(value) +
    (value != null ? ' <small>net</small>' : '') + '</strong><span class="muted">' + caption + '</span></div>').join("");
  $("chart-note").textContent = mode === "combined" ? "Aynı satırda iki oturumu da bulunan denemeler" : "Deneme sırasına göre net ve hareketli ortalama";
  chartRows = $("period").value === "all" ? rows : rows.slice(-15);
  const legend = mode === "combined" ? [["tyt","TYT"],["ayt","AYT"],["combined","Toplam"]] : [[mode,"Net"],["average","5 denemelik hareketli ortalama"]];
  $("legend").innerHTML = legend.map(([key,label]) => '<span style="--swatch:' + colors[key] + '">' + label + '</span>').join("");
  $("subjects-note").textContent = "Son " + Math.min(5, rows.length) + " denemenin ortalaması";
  const types = mode === "combined" ? ["tyt","ayt"] : [mode];
  $("subjects").innerHTML = types.flatMap(type => labels[type].map(([label,max], i) => {
    const value = avg(rows.slice(-5).map(e => e[type].subjects[i]).filter(v => v != null));
    const width = Math.min(100, Math.max(0, 100 * value / max));
    return '<div class="subject"><div><span>' + (mode === "combined" ? type.toUpperCase() + " " : "") +
      label + '</span><strong>' + fmt(value) + ' / ' + max + '</strong></div><div class="track" aria-hidden="true"><i class="' +
      type + '" style="width:' + width + '%"></i></div></div>';
  })).join("");
  $("history-count").textContent = rows.length + " kayıt";
  const headers = mode === "combined" ? ["TYT net","AYT net","Toplam net"] : ["Doğru","Yanlış","Net","Deneme puanı","Deneme geneli"];
  $("exam-table").innerHTML = table(["Tarih","Deneme",...headers], [...rows].reverse().map(e => {
    const s = e[mode];
    const title = [e.name,e.detail].filter(Boolean).map(escape).join(" · ") || escape(e.type);
    const record = mode === "combined" ? [e.tyt.net,e.ayt.net,net(e)].map(fmt)
      : [s.correct,s.wrong,s.net,s.points].map(fmt).concat(escape(s.rank || "—"));
    return [dateLabel(e.date),title + '<small>' + escape(e.center?.replace(/\s+bilimleri?\b/giu, '').trim()) + '</small>', ...record];
  }));
  drawChart();
}

function load(key, fallback = "") {
  try { return localStorage.getItem("yks-" + key) ?? fallback; } catch { return fallback; }
}
function save(input) {
  try { localStorage.setItem("yks-" + input.id, input.value); } catch { /* Storage can be disabled. */ }
}
function renderGoals() {
  $("goal-result").innerHTML = ["tyt","ayt"].map(type => {
    const input = $("goal-" + type);
    const average = recentAverage(type);
    const label = type.toUpperCase();
    if (average == null) return '<div>' + label + ' · Geçerli deneme yok.</div>';
    const start = '<div>' + label + ' · ' + fmt(average) + ' net ortalama';
    if (!input.value) return start + '</div>';
    if (!input.validity.valid) return start + ' · Geçerli bir hedef neti gir.</div>';
    const delta = average - input.valueAsNumber;
    return start + ' · <strong>' + fmt(Math.abs(delta)) + ' net ' + (delta >= 0 ? (delta === 0 ? 'fark, hedefte' : 'hedefin üzerinde') : 'eksik') + '</strong></div>';
  }).join("");
}

function renderTargetRank(rank) {
  if (!target) return;
  const delta = target.rank - rank;
  const status = delta === 0 ? "taban sırayla aynı" :
    fmt(Math.abs(delta)) + " sıra " + (delta > 0 ? "önde" : "geride");
  $("bilkent-rank").textContent = Number.isFinite(rank)
    ? "Girdiğin Y-SAY sırası " + (target.year ? target.year + " tabanına" : "listedeki taban sıraya") + " göre " + status + "."
    : "Sıra farkı için aşağıya Y-SAY sıranı gir. Deneme netleri ulusal başarı sırasına çevrilmez.";
}

function renderTarget() {
  if (!target) return;
  $("bilkent-goal").hidden = false;
  $("target-program").textContent = target.program;
  $("target-university").textContent = target.university + " · " + target.type + " · Kod " + target.code;
  const cutoffSource = $("target-cutoff-source");
  cutoffSource.hidden = !target.source;
  if (target.source) cutoffSource.href = target.source;
  $("bilkent-cutoff").textContent = (target.year ? target.year + " tabanı" : "Listedeki taban değerleri") + " · " + fmt(target.rank) +
    ". sıra · " + target.points.toLocaleString("tr-TR", {minimumFractionDigits: 3, maximumFractionDigits: 5}) + " puan";
  const priorities = [];
  function addPriority(label, average, reference) {
    if (average != null && average < reference) {
      priorities.push({label, gap: reference - average});
    }
  }
  const profile = window.YKSReferences[target.code];
  const references = {tyt: profile.tyt, ayt: profile.ayt};
  const candidateHeader = profile.year + " aday neti";
  $("target-net-source").href = profile.source;
  for (const [type, reference] of Object.entries(references)) {
    const recent = data[type].slice(-5);
    $("bilkent-" + type + "-subjects").innerHTML = table(
      ["Ders", "Son 5 ortalaman", candidateHeader, "Net farkı"],
      labels[type].map(([label], i) => {
        const values = recent.map(e => e[type].subjects[i]);
        const average = values.every(value => value != null) ? avg(values) : null;
        if (type === "ayt" || i < 2) addPriority(type.toUpperCase() + " " + label, average, reference[i]);
        return [label, fmt(average), fmt(reference[i]), average == null ? "—" : signed(average - reference[i])];
      })
    );
  }
  const recentTyt = data.tyt.slice(-5);
  const socialReference = references.tyt[2];
  const socialAverage = avg(recentTyt.map(e => e.tyt.subjects[2]).filter(value => value != null));
  const fullSocial = socialReference === 20;
  $("target-social-note").textContent = fullSocial
    ? "Adayın 20 Sosyal neti dört derste de tam nete karşılık gelir."
    : "Kaynakta Sosyal için toplam net yer alıyor. Fark toplam satırında gösterilir.";
  if (!fullSocial) addPriority("TYT Sosyal (toplam)", socialAverage, socialReference);
  const socialRows = ["Tarih", "Coğrafya", "Felsefe", "Din"].map((label, i) => {
    const values = recentTyt.map(e => e.tyt.social?.[i]);
    const average = values.every(value => value != null) ? avg(values) : null;
    const reference = fullSocial ? 5 : null;
    if (fullSocial) addPriority("TYT " + label, average, reference);
    return [label, fmt(average), fmt(reference), average == null || reference == null ? "—" : signed(average - reference)];
  });
  socialRows.push(["<strong>Toplam</strong>", fmt(socialAverage), fmt(socialReference),
    socialAverage == null ? "—" : signed(socialAverage - socialReference)]);
  $("bilkent-tyt-social").innerHTML = table(["Ders", "Son 5 ortalaman", candidateHeader, "Net farkı"], socialRows);
  const scienceReference = references.tyt[3];
  const fullScience = scienceReference === 20;
  $("target-science-note").textContent = fullScience
    ? "Adayın 20 Fen neti üç branşta da tam nete karşılık gelir."
    : "Kaynakta Fen için toplam net yer alıyor. Fark toplam satırında gösterilir.";
  const scienceAverage = avg(recentTyt.map(e => e.tyt.subjects[3]).filter(value => value != null));
  if (!fullScience) addPriority("TYT Fen (toplam)", scienceAverage, scienceReference);
  const science = [["Fizik", 7], ["Kimya", 7], ["Biyoloji", 6]];
  $("bilkent-tyt-science").innerHTML = table(
    ["Ders", "Son 5 ortalaman", candidateHeader, "Net farkı"],
    science.map(([label, reference], i) => {
      const values = recentTyt.map(e => e.tyt.science?.[i]);
      const average = values.every(value => value != null) ? avg(values) : null;
      if (fullScience) addPriority("TYT " + label, average, reference);
      return [label, fmt(average), fmt(fullScience ? reference : null), average == null || !fullScience ? "—" : signed(average - reference)];
    }).concat([["<strong>Toplam</strong>", fmt(scienceAverage), fmt(scienceReference),
      scienceAverage == null ? "—" : signed(scienceAverage - scienceReference)]])
  );
  priorities.sort((a, b) => b.gap - a.gap);
  $("bilkent-priorities").innerHTML = priorities.map(({label, gap}) =>
    "<li>" + label + " <strong>" + fmt(gap) + " net açık</strong></li>"
  ).join("");
  $("bilkent-priority-empty").hidden = priorities.length > 0;
  $("bilkent-nets").innerHTML = Object.entries(references).map(([type, subjects]) => {
    const reference = subjects.reduce((sum, value) => sum + value, 0);
    const average = recentAverage(type);
    const delta = average == null ? null : average - reference;
    const gap = delta == null ? "Geçerli deneme yok" : delta === 0 ? "Netler eşit" :
      fmt(Math.abs(delta)) + " net " + (delta < 0 ? "geride" : "önde");
    return '<div><strong>' + type.toUpperCase() + ' · ' + fmt(average) + ' net</strong>' +
      '<span>' + candidateHeader + ' ' + fmt(reference) + ' · ' + gap + '</span></div>';
  }).join("");
}

const shortUniversityNames = {
  "ACIBADEM MEHMET ALİ AYDINLAR": "ACIBADEM",
  "İSTANBUL MEDİPOL": "MEDİPOL",
  "İSTANBUL-CERRAHPAŞA": "CERRAHPAŞA",
  "ORTA DOĞU TEKNİK": "ODTÜ",
  "İSTANBUL TEKNİK": "İTÜ",
  "TOBB EKONOMİ VE TEKNOLOJİ": "TOBB ETÜ"
};

function targetLink(p, shortName = false) {
  const university = shortName
    ? p.university.replace(/^İHSAN DOĞRAMACI\s+(?=BİLKENT\b)/, "").replace(/\s+\([^()]+\)$/, "").replace(/(^|[\s-])ÜNİVERSİTESİ(?=$|[\s-])/g, "").trim()
    : p.university;
  return '<a class="target-link" href="#bilkent-goal" data-target="' + escape(p.code) + '">' +
    escape(shortName ? shortUniversityNames[university] ?? university : university) + '</a><small>' + escape(p.program) + ' · ' + escape(p.city) + '</small>';
}

function renderCloseness() {
  const tytAverage = recentAverage("tyt");
  const aytAverage = recentAverage("ayt");
  const ranked = [];
  const unavailable = [];
  for (const p of preferences) {
    const profile = window.YKSReferences[p.code];
    if (!profile || tytAverage == null || aytAverage == null) {
      unavailable.push([p, profile]);
      continue;
    }
    const tytGap = Math.max(0, profile.tyt.reduce((sum, value) => sum + value, 0) - tytAverage);
    const aytGap = Math.max(0, profile.ayt.reduce((sum, value) => sum + value, 0) - aytAverage);
    ranked.push({p, profile, tytGap, aytGap, distance: tytGap + aytGap});
  }
  ranked.sort((a, b) => a.distance - b.distance || a.p.order - b.p.order);
  $("closeness-summary").textContent = ranked.length + " / " + preferences.length +
    " program karşılaştırıldı · Son 5 deneme ortalaman " + fmt(tytAverage) + " TYT ve " + fmt(aytAverage) + " AYT";
  const rows = ranked.map(({p, profile, tytGap, aytGap, distance}, i) =>
    [fmt(i + 1), targetLink(p, true), fmt(profile.year), fmt(tytGap), fmt(aytGap), "<strong>" + fmt(distance) + "</strong>"]
  );
  for (const [p, profile] of unavailable) rows.push(["—", targetLink(p, true), fmt(profile?.year), "—", "—", "—"]);
  $("closeness-table").innerHTML = table(["Sıra", "Üniversite / Program", "Aday yılı", "TYT açığı", "AYT açığı", "Toplam net açığı"], rows);
}

function renderPreferences() {
  const input = $("rank");
  const rank = input.validity.valid ? input.valueAsNumber : NaN;
  renderTargetRank(rank);
  const query = $("search").value.trim().toLocaleLowerCase("tr-TR");
  const rows = preferences.filter(p => [p.university, p.program, p.city, p.code].join(" ").toLocaleLowerCase("tr-TR").includes(query));
  const comparable = preferences.filter(p => p.rank > 0);
  const reached = comparable.filter(p => rank <= p.rank).length;
  $("rank-result").textContent = Number.isFinite(rank) ? comparable.length + " tercihten " + reached + " tanesinin taban sırası aralığındasın." :
    input.value ? "Pozitif bir tam sayı gir." : "Deneme sıraları, kendi katılımcı grubuna aittir.";
  $("pref-count").textContent = rows.length + " / " + preferences.length + " program · Excel’deki taban değerleri";
  $("pref-table").innerHTML = table(["Tercih","Üniversite / Program","Taban sıra","Taban puan","Sıra farkı"], rows.map(p => {
    const delta = Number.isFinite(rank) && p.rank > 0 ? p.rank - rank : null;
    const gap = delta == null ? "—" : delta === 0 ? "Taban sırada" :
      delta > 0 ? '<strong class="good">' + fmt(delta) + ' sıra önde</strong>' : fmt(-delta) + " sıra geride";
    return [fmt(p.order),targetLink(p),fmt(p.rank) + (p.year ? "<small>" + p.year + "</small>" : ""),fmt(p.points),gap];
  }));
}

$("hero-summary").innerHTML = '<small>Son 5 deneme ortalaması</small><strong>' + fmt(recentAverage("tyt")) + ' TYT</strong><strong>' +
  fmt(recentAverage("ayt")) + ' AYT</strong>';
$("goal-name").textContent = goals.name || "Net hedeflerin";
for (const [id, defaultValue, render] of [["goal-tyt","",renderGoals],["goal-ayt",goals.ayt ?? "",renderGoals],["rank","",renderPreferences]]) {
  const input = $(id);
  input.value = load(id, defaultValue);
  input.addEventListener("input", () => {
    if (input.validity.valid) save(input);
    render();
  });
}
$("search").addEventListener("input", renderPreferences);
$("period").addEventListener("change", renderExams);
document.querySelectorAll("[data-mode]").forEach(button => {
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
    renderExams();
  });
});
new ResizeObserver(drawChart).observe($("chart").parentElement);
renderExams();
renderGoals();
renderPreferences();
targetSelect.innerHTML = preferences.map(p => '<option value="' + escape(p.code) + '">' +
  fmt(p.order) + '. ' + escape(p.university) + ' · ' + escape(p.program) + '</option>').join("");
if (defaultTarget) targetSelect.value = defaultTarget.code;
targetSelect.addEventListener("change", () => {
  target = preferences.find(p => p.code === targetSelect.value) ?? defaultTarget;
  renderTarget();
  renderPreferences();
});
function openTarget(event) {
  const link = event.target.closest("[data-target]");
  if (!link) return;
  targetSelect.value = link.dataset.target;
  targetSelect.dispatchEvent(new Event("change"));
}
$("pref-table").addEventListener("click", openTarget);
$("closeness-table").addEventListener("click", openTarget);
renderCloseness();
renderTarget();









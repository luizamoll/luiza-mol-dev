"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const vals = (f) => Object.fromEntries(new FormData(f));
  const I = window.LM_INDICES || {};
  const L = window.LMLote;
  const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Número que sobe até o valor (mostra mudança de estado; desliga com movimento reduzido).
  function countTo(el, to, ms) {
    if (!el) return;
    const from = Number(el.dataset.v || 0);
    el.dataset.v = to;
    if (calm || from === to) { el.textContent = brl(to); return; }
    const t0 = performance.now(), d = ms || 600;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3);
      el.textContent = brl(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // Painel ao vivo do topo: confere as linhas uma a uma, uma vez só.
  (function live() {
    const rows = [...document.querySelectorAll("#liveRows li")];
    const total = $("liveTotal");
    const finish = () => { rows.forEach((r) => r.classList.add("done", r.dataset.s)); countTo(total, Number(total.dataset.to), 900); $("liveState").textContent = "2 problemas achados"; };
    if (calm) { finish(); return; }
    $("liveState").textContent = "conferindo…";
    rows.forEach((r, i) => setTimeout(() => { r.classList.add("done", r.dataset.s); if (i === rows.length - 1) finish(); }, 500 + i * 450));
  })();

  // Entrada suave das seções, uma vez.
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.15 }) : null;
  document.querySelectorAll(".rise").forEach((el) => io ? io.observe(el) : el.classList.add("in"));

  // Abas com indicador que desliza.
  const seg = document.querySelector(".seg"), thumb = seg.querySelector(".thumb");
  const tabs = [...seg.querySelectorAll("[data-tab]")];
  const panels = document.querySelectorAll('[role="tabpanel"]');
  function place(b) { thumb.style.left = b.offsetLeft + "px"; thumb.style.width = b.offsetWidth + "px"; }
  function show(id) {
    panels.forEach((p) => { p.hidden = p.id !== id; });
    tabs.forEach((b) => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", on); if (on) place(b); });
  }
  tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
  window.addEventListener("resize", () => place(tabs.find((b) => b.getAttribute("aria-selected") === "true")));
  // Link direto para uma aba (usado nos anúncios): #reajuste, #distrato, #planilha.
  const HASH = { "#reajuste": "tabU", "#distrato": "tabD", "#planilha": "tabR", "#perda": "tabP" };
  const openHash = () => { const id = HASH[location.hash]; if (id) { show(id); document.getElementById("conferir").scrollIntoView(); } };
  window.addEventListener("hashchange", openHash);
  requestAnimationFrame(() => { place(tabs[0]); openHash(); });

  // Vídeo de demonstração: 4 cenas, com pausa e barra de progresso.
  (function film() {
    const box = $("film"); if (!box) return;
    const scenes = [...box.querySelectorAll(".scene")];
    const dur = scenes.map((s) => Number(s.dataset.t) * 1000), total = dur.reduce((a, b) => a + b, 0);
    let t = 0, last = 0, playing = false, raf = 0;
    const fixRows = [...$("filmFix").children];
    function paint() {
      let acc = 0, idx = 0;
      for (let i = 0; i < dur.length; i++) { if (t < acc + dur[i]) { idx = i; break; } acc += dur[i]; idx = i; }
      scenes.forEach((s, i) => s.classList.toggle("on", i === idx));
      const local = t - acc;
      fixRows.forEach((r, i) => r.classList.toggle("ok", idx === 2 && local > 700 + i * 900));
      $("filmBar").style.width = (t / total * 100) + "%";
    }
    function tick(now) {
      if (!playing) return;
      t += now - last; last = now;
      if (t >= total) { t = total - 1; paint(); setPlaying(false); $("filmPlay").hidden = false; $("filmPlay").querySelector("span").textContent = "↺ Ver de novo"; t = 0; return; }
      paint(); raf = requestAnimationFrame(tick);
    }
    function setPlaying(on) {
      playing = on; $("filmBtn").textContent = on ? "❚❚" : "▶"; $("filmBtn").setAttribute("aria-label", on ? "Pausar" : "Continuar");
      if (on) { $("filmPlay").hidden = true; last = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf);
    }
    $("filmBtn").onclick = () => setPlaying(!playing);
    $("filmPlay").onclick = () => setPlaying(true);
    paint();
    if (!calm && "IntersectionObserver" in window) {
      const o = new IntersectionObserver((es) => { es.forEach((e) => { if (e.isIntersecting && t === 0 && !playing) { setPlaying(true); o.disconnect(); } }); }, { threshold: 0.6 });
      o.observe(box);
    }
  })();

  // Você se reconhece?
  const sc = [...document.querySelectorAll(".scenes button")];
  const SAY = ["Toque nas que já aconteceram.",
    "Só uma? Ótimo sinal. Mas uma já custa caro.",
    "<b>Duas.</b> Isso não é azar, é a planilha pedindo socorro.",
    "<b>Três.</b> Acontece com muita gente: é o que mais escuto de loteadoras.",
    "<b>Quatro.</b> Dá para parar de apagar incêndio. <a class=\"more\" href=\"#conferir\">Veja quanto isso custa →</a>",
    "<b>Cinco.</b> Isso já é rotina, e rotina dá para resolver. <a class=\"more\" href=\"#contato\">Falar com a Luiza →</a>",
    "<b>Seis.</b> Quase todas. Você merece um mês sem susto. <a class=\"more\" href=\"#contato\">Falar com a Luiza →</a>",
    "<b>Todas.</b> Respira. Isso tem solução, e começa com uma conversa. <a class=\"more\" href=\"#contato\">Falar com a Luiza →</a>"];
  sc.forEach((b) => b.addEventListener("click", () => {
    b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true");
    const n = sc.filter((x) => x.getAttribute("aria-pressed") === "true").length;
    $("sceneSay").innerHTML = SAY[n];
  }));

  // Leva o resultado para o contato: a pessoa não precisa repetir nada.
  function carry(out, summary) {
    out.querySelectorAll("a.more").forEach((a) => {
      a.textContent = "Quero o diagnóstico completo, grátis →";
      a.onclick = () => {
        const f = document.querySelector('#form textarea[name="dor"]');
        if (f) f.value = "Fiz a conta no site: " + summary + "\nQuero entender melhor os meus contratos.";
        setTimeout(() => { const n = document.querySelector('#form input[name="nome"]'); if (n) n.focus(); }, 400);
      };
    });
  }

  // 1) Quanto estou deixando na mesa?
  $("fP").addEventListener("input", () => {
    const r = L.forgotten(vals($("fP")), I);
    const out = $("pOut");
    if (!r) { out.innerHTML = '<p class="empty">Preencha ao lado. A resposta aparece na hora.</p>'; return; }
    if (!out.querySelector("#pYear")) {
      out.innerHTML = `<p class="label">Você pode estar deixando de receber, por ano</p>
        <p class="big mono loss" id="pYear">R$ 0,00</p>
        <div class="duo"><div><small>Por mês</small><b class="mono" id="pMonth">R$ 0,00</b></div><div><small>Índice usado</small><b id="pIdx"></b></div></div>
        <p class="say">É dinheiro que o contrato já garante, mas não está entrando. E cobrar atrasado depois é sempre mais difícil.</p>
        <a class="more" href="#contato">Quero conferir os meus contratos →</a>`;
    }
    countTo($("pYear"), r.ano); countTo($("pMonth"), r.mes);
    $("pIdx").textContent = r.label.split(" ")[0] + " " + (r.rate * 100).toFixed(2).replace(".", ",") + "%";
    carry(out, "posso estar deixando de receber " + brl(r.ano) + " por ano com reajustes esquecidos.");
  });

  // 2) Esse reajuste tá certo?
  const fU = $("fU");
  fU.addEventListener("input", () => {
    const v = vals(fU);
    $("taxaField").hidden = v.indice !== "TAXA";
    const r = L.checkOne(v, 1);
    const out = $("uOut");
    if (r.ok === null) { out.innerHTML = '<p class="empty">Preencha ao lado.</p>'; return; }
    if (r.ok) {
      out.innerHTML = `<p class="label">Resultado</p><p class="big gain">Tá certinho.</p>
        <div class="duo"><div><small>Valor certo</small><b class="mono">${brl(r.expected)}</b></div><div><small>Reajustes aplicados</small><b class="mono">${r.n}</b></div></div>
        <p class="say">Essa parcela foi cobrada certa. E as outras centenas?</p><a class="more" href="#contato">Posso conferir todas →</a>`;
    } else {
      const menos = r.diff < 0;
      out.innerHTML = `<p class="label">${menos ? "Cobrado a menos nesta parcela" : "Cobrado a mais nesta parcela"}</p><p class="big mono loss">${brl(Math.abs(r.diff))}</p>
        <div class="duo"><div><small>Valor certo</small><b class="mono">${brl(r.expected)}</b></div><div><small>Reajustes que deviam valer</small><b class="mono">${r.n}</b></div></div>
        <p class="say">${menos ? "Esse dinheiro é seu e não entrou. Se aconteceu nesta, pode estar acontecendo em outras." : "Cobrar a mais pode virar reclamação. Melhor acertar antes que o cliente perceba."}</p>
        <a class="more" href="#contato">Quero ajuda pra conferir tudo →</a>`;
    }
    carry(out, r.ok ? "a parcela que conferi estava certa." : "encontrei uma parcela com diferença de " + brl(Math.abs(r.diff)) + ".");
  });

  // Distrato
  $("fD").addEventListener("input", () => {
    const v = vals($("fD"));
    $("mesesField").hidden = v.usou !== "sim";
    const r = L.distrato(v);
    const out = $("dOut");
    if (!r) { out.innerHTML = '<p class="empty">Preencha ao lado.</p>'; return; }
    out.innerHTML = `<p class="label">Você pode ter que devolver entre</p>
      <p class="big mono">${brl(Math.min(r.devolveA, r.devolveB))}<span style="color:var(--n6);font-weight:400"> e </span>${brl(Math.max(r.devolveA, r.devolveB))}</p>
      <div class="duo"><div><small>Pela lei do distrato</small><b class="mono">${brl(r.devolveA)}</b></div><div><small>Pelo que parte do STJ decidiu</small><b class="mono">${brl(r.devolveB)}</b></div></div>
      <p class="say">${r.gap > 0 ? "São " + brl(r.gap) + " de diferença, e a Justiça ainda não decidiu qual vale. Um contrato bem escrito e as contas em dia fazem toda a diferença." : "Neste caso os dois caminhos dão o mesmo valor."}</p>
      <a class="more" href="#contato">Quero organizar meus contratos →</a>
      <p class="fine2">Estimativa para conversa, não é parecer jurídico. Lei 6.766/79, art. 32-A, e STJ, REsp 2.106.548/SP. Fale com seu advogado.</p>`;
    carry(out, "um cliente quer desistir e a devolução pode ficar entre " + brl(Math.min(r.devolveA, r.devolveB)) + " e " + brl(Math.max(r.devolveA, r.devolveB)) + ".");
  });

  // 3) Tenho planilha
  function render(r) {
    const out = $("out");
    if (!r.total && !r.errors.length) { out.innerHTML = '<p class="empty">Cole ao menos uma linha.</p>'; return; }
    const wrong = r.rows.filter((x) => !x.ok);
    let h = `<p class="label">${r.wrong ? "Parcelas com diferença" : "Parcelas conferidas"}</p><p class="big mono ${r.wrong ? "loss" : "gain"}">${r.wrong ? r.wrong + " de " + r.total : "Tudo certo"}</p>
      <div class="duo"><div><small>Contratos afetados</small><b class="mono">${r.contractsWithError}</b></div><div><small>Diferença somada</small><b class="mono">${brl(r.sumDiff)}</b></div></div>`;
    if (wrong.length) {
      h += '<table><thead><tr><th>Contrato</th><th>Vencimento</th><th>Valor certo</th><th>Diferença</th></tr></thead><tbody>';
      h += wrong.slice(0, 8).map((x) => `<tr><td>${esc(x.contract)}</td><td>${esc(x.due)}</td><td class="mono">${brl(x.expected)}</td><td class="mono ${x.diff < 0 ? "neg" : "pos"}">${brl(x.diff)}</td></tr>`).join("");
      h += "</tbody></table>";
      if (wrong.length > 8) h += `<p class="fine2">E mais ${wrong.length - 8}.</p>`;
      h += '<a class="more" href="#contato">Quero resolver isso →</a>';
    }
    if (r.errors.length) h += `<p class="fine2">${r.errors.length} linha(s) não deram para ler: ${r.errors.slice(0, 5).map((e) => "linha " + e.line).join(", ")}.</p>`;
    out.innerHTML = h;
    carry(out, r.wrong + " de " + r.total + " parcelas da minha planilha deram diferença.");
  }
  const run = (text) => render(window.LMAudit.audit(text, 0.05, { lag: 1 }));
  $("run").onclick = () => run($("csv").value);
  $("demo").onclick = () => { $("csv").value = window.LM_SAMPLE; run(window.LM_SAMPLE); };
  $("file").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    const isExcel = /\.(xlsx|xls|ods)$/i.test(f.name);
    rd.onload = () => {
      let text = rd.result;
      if (isExcel && window.XLSX) {
        const wb = window.XLSX.read(rd.result, { type: "array", cellDates: true });
        text = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: ";", dateNF: "dd/mm/yyyy" });
      }
      $("csv").value = text; run(text);
    };
    isExcel ? rd.readAsArrayBuffer(f) : rd.readAsText(f);
  };
  const last = Object.keys(I.IPCA || {}).sort().pop();
  if (last) $("idxDate").textContent = last.slice(5) + "/" + last.slice(0, 4);

  // Contato
  const cfg = window.LM_CONFIG || {};
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    const text = `Oi, Luiza! Sou ${d.get("nome")}${d.get("empresa") ? " (" + d.get("empresa") + ")" : ""}.\n${d.get("dor")}`;
    try { const q = JSON.parse(localStorage.getItem("lm.pedidos") || "[]"); q.push({ t: new Date().toISOString(), text }); localStorage.setItem("lm.pedidos", JSON.stringify(q)); } catch (_) {}
    const url = cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`
      : `mailto:${cfg.email}?subject=${encodeURIComponent("Contato pelo site - ImobControl")}&body=${encodeURIComponent(text)}`;
    $("formMsg").textContent = "Abrindo sua conversa comigo…";
    window.location.href = url;
  };
})();

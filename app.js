"use strict";
(function () {
  const $ = (id) => document.getElementById(id);
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function render(r) {
    const out = $("out");
    if (!r.total && !r.errors.length) { out.innerHTML = '<p class="muted">Cole ao menos uma linha.</p>'; return; }
    const wrong = r.rows.filter((x) => !x.ok);
    let h = `<div class="res-kpis"><div><small>Parcelas lidas</small><strong>${r.total}</strong></div>
      <div class="${r.wrong ? "bad" : "good"}"><small>Com diferença</small><strong>${r.wrong}</strong></div>
      <div><small>Contratos afetados</small><strong>${r.contractsWithError}</strong></div>
      <div><small>Diferença somada</small><strong>${brl(r.sumDiff)}</strong></div></div>`;
    if (wrong.length) {
      h += '<table><thead><tr><th>Contrato</th><th>Vencimento</th><th>Regra</th><th>Reajustes</th><th>Esperado</th><th>Cobrado</th><th>Diferença</th></tr></thead><tbody>';
      h += wrong.map((x) => `<tr><td>${esc(x.contract)}</td><td>${esc(x.due)}</td><td>${esc(x.rule)}</td><td>${x.n}</td><td>${brl(x.expected)}</td><td>${brl(x.charged)}</td><td class="${x.diff < 0 ? "neg" : "pos"}">${brl(x.diff)}</td></tr>`).join("");
      h += "</tbody></table>";
      h += `<p class="hint">Diferença negativa: cobrou a menos e perdeu dinheiro. Positiva: cobrou a mais e corre risco com o cliente. <a href="#contato">Quer que eu confira a carteira inteira?</a></p>`;
    } else if (r.total) h += '<p class="good-msg">Nenhuma diferença encontrada nessas parcelas. 🎉</p>';
    if (r.errors.length) h += `<p class="hint">${r.errors.length} linha(s) ignorada(s): ${r.errors.slice(0, 5).map((e) => "linha " + e.line + " (" + e.msg + ")").join(", ")}.</p>`;
    out.innerHTML = h;
  }
  const run = (text) => render(window.LMAudit.audit(text, 0.05, { lag: +$("lag").value }));
  $("run").onclick = () => run($("csv").value);
  $("lag").onchange = () => { if ($("csv").value.trim()) run($("csv").value); };
  $("demo").onclick = () => { $("csv").value = window.LM_SAMPLE; run(window.LM_SAMPLE); };
  const I = window.LM_INDICES || {};
  const last = Object.keys(I.IPCA || {}).sort().pop();
  if (last) $("idxDate").textContent = last.slice(5) + "/" + last.slice(0, 4);
  document.querySelectorAll("[data-ref]").forEach((a) => a.addEventListener("click", () => {
    const f = document.querySelector('#form textarea[name="dor"]');
    if (f && !f.value) f.value = "Quero indicar uma loja: ";
  }));
  $("file").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    const isExcel = /\.(xlsx|xls|ods)$/i.test(f.name);
    rd.onload = () => {
      let text = rd.result;
      if (isExcel) {
        if (!window.XLSX) { $("out").innerHTML = '<p class="hint">Leitor de Excel indisponível. Salve como CSV.</p>'; return; }
        const wb = window.XLSX.read(rd.result, { type: "array", cellDates: true });
        text = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: ";", dateNF: "dd/mm/yyyy" });
      }
      $("csv").value = text; run(text);
    };
    isExcel ? rd.readAsArrayBuffer(f) : rd.readAsText(f);
  };
  const cfg = window.LM_CONFIG || {};
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const d = new FormData(e.target);
    const text = `Oi, Luiza! Sou ${d.get("nome")}${d.get("empresa") ? " (" + d.get("empresa") + ")" : ""}.\n${d.get("dor")}`;
    try { const q = JSON.parse(localStorage.getItem("lm.pedidos") || "[]"); q.push({ t: new Date().toISOString(), text }); localStorage.setItem("lm.pedidos", JSON.stringify(q)); } catch (_) {}
    const url = cfg.whatsapp ? `https://wa.me/${cfg.whatsapp}?text=${encodeURIComponent(text)}`
      : `mailto:${cfg.email}?subject=${encodeURIComponent("Contato pelo site")}&body=${encodeURIComponent(text)}`;
    $("formMsg").textContent = "Abrindo sua conversa comigo…";
    window.location.href = url;
  };

  // Auditor de crediário (mesmo visual do Auditor de reajuste).
  function renderC(r) {
    const out = $("outC");
    if (!r.total && !r.errors.length) { out.innerHTML = '<p class="muted">Cole ao menos um carnê.</p>'; return; }
    const bad = r.rows.filter((x) => !x.ok);
    let h = `<div class="res-kpis"><div><small>Carnês lidos</small><strong>${r.total}</strong></div>
      <div class="${r.bad ? "bad" : "good"}"><small>Com problema</small><strong>${r.bad}</strong></div>
      <div><small>Dentro da regra</small><strong>${r.total - r.bad}</strong></div>
      <div><small>Juros acima de 1%</small><strong>${brl(r.excess)}</strong></div></div>`;
    if (bad.length) {
      h += '<table><thead><tr><th>Carnê</th><th>Parcela</th><th>Parcela até 1%</th><th>O que revisar</th></tr></thead><tbody>';
      h += bad.map((x) => `<tr><td>${esc(x.id)}</td><td>${x.n}× ${brl(x.pmt)}</td><td>${brl(x.fair)}</td><td>${x.issues.map(esc).join("<br>")}</td></tr>`).join("");
      h += "</tbody></table>";
      h += `<p class="hint">Juros acima do limite podem ser contestados pelo cliente. <a href="#contato">Quer que eu confira e organize o crediário inteiro?</a></p>`;
    } else if (r.total) h += '<p class="good-msg">Nenhum problema encontrado nesses carnês. 🎉</p>';
    if (r.errors.length) h += `<p class="hint">${r.errors.length} linha(s) ignorada(s): ${r.errors.slice(0, 5).map((e) => "linha " + e.line + " (" + e.msg + ")").join(", ")}.</p>`;
    out.innerHTML = h;
  }
  const runC = (text) => renderC(window.LMCredit.auditCredit(text));
  $("runC").onclick = () => runC($("csvC").value);
  $("demoC").onclick = () => { $("csvC").value = window.LM_SAMPLE_CREDIT; runC(window.LM_SAMPLE_CREDIT); };
  $("fileC").onchange = (e) => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    const isExcel = /\.(xlsx|xls|ods)$/i.test(f.name);
    rd.onload = () => {
      let text = rd.result;
      if (isExcel && window.XLSX) {
        const wb = window.XLSX.read(rd.result, { type: "array" });
        text = window.XLSX.utils.sheet_to_csv(wb.Sheets[wb.SheetNames[0]], { FS: ";" });
      }
      $("csvC").value = text; runC(text);
    };
    isExcel ? rd.readAsArrayBuffer(f) : rd.readAsText(f);
  };

  // Abas: uma ferramenta por vez.
  const tabs = document.querySelectorAll("[data-tab]");
  const panels = document.querySelectorAll('[role="tabpanel"]');
  function show(id) {
    panels.forEach((p) => { p.hidden = p.id !== id; });
    tabs.forEach((b) => { const on = b.dataset.tab === id; b.className = on ? "btn" : "btn ghost"; b.setAttribute("aria-selected", on); });
  }
  tabs.forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
  const byHash = () => { if (location.hash === "#auditor") show("tabR"); };
  window.addEventListener("hashchange", byHash); byHash();

  // Ferramentas rápidas (linguagem simples, resposta na hora).
  const Q = window.LMQuick;
  const vals = (f) => Object.fromEntries(new FormData(f));
  let tom = "carinho";
  function drawMsg() {
    const text = Q.chargeMessage(Object.assign(vals($("fM")), { tom }));
    $("msgOut").value = text;
    $("msgWa").href = "https://wa.me/?text=" + encodeURIComponent(text);
  }
  $("fM").addEventListener("input", drawMsg);
  document.querySelectorAll("[data-tom]").forEach((b) => b.addEventListener("click", () => {
    tom = b.dataset.tom;
    document.querySelectorAll("[data-tom]").forEach((x) => { x.className = x === b ? "btn" : "btn ghost"; });
    drawMsg();
  }));
  $("msgCopy").onclick = () => {
    const done = () => { $("msgNote").textContent = "Copiado! Agora é só colar no WhatsApp. ✅"; };
    if (navigator.clipboard) navigator.clipboard.writeText($("msgOut").value).then(done, () => { $("msgOut").select(); });
    else { $("msgOut").select(); document.execCommand("copy"); done(); }
  };
  drawMsg();

  $("fK").addEventListener("input", () => {
    const r = Q.checkCarne(vals($("fK")));
    const out = $("kOut");
    if (r.ok === null) { out.innerHTML = '<p class="muted">Preencha ao lado. A resposta aparece aqui na hora. 👀</p>'; return; }
    out.innerHTML = r.ok
      ? `<div class="res-kpis"><div class="good"><small>Resultado</small><strong>Tá tranquilo 😌</strong></div><div><small>Total a prazo</small><strong>${brl(r.total)}</strong></div></div><p class="good-msg">Seus juros estão dentro do limite. Pode dormir em paz.</p><p class="hint">Só não esquece: o carnê precisa mostrar o preço à vista e o total a prazo.</p>`
      : `<div class="res-kpis"><div class="bad"><small>Resultado</small><strong>Opa! 😬</strong></div><div><small>Juros por mês</small><strong>${(r.rate * 100).toFixed(1).replace(".", ",")}%</strong></div><div><small>Parcela até 1%</small><strong>${brl(r.fair)}</strong></div><div><small>Cobrado a mais</small><strong>${brl(r.extra)}</strong></div></div><p class="hint">Se um cliente reclamar, a loja pode ter que devolver essa diferença. Calma: dá pra ajustar. <a href="#contato">Quer ajuda pra deixar tudo certinho?</a></p>`;
  });

  $("fS").addEventListener("input", () => {
    const r = Q.onTheStreet(vals($("fS")));
    const out = $("sOut");
    if (!r) { out.innerHTML = '<p class="muted">Preencha ao lado. 💭</p>'; return; }
    out.innerHTML = `<div class="res-kpis"><div><small>Dinheiro na rua</small><strong>${brl(r.naRua)}</strong></div><div class="bad"><small>Atrasado agora</small><strong>${brl(r.atrasado)}</strong></div><div><small>Horas por mês cobrando</small><strong>~${r.horas} h</strong></div></div><p class="hint">É dinheiro seu que tá parado. Com aviso automático no WhatsApp, muita gente paga sem você precisar pedir. <a href="#contato">Quero recuperar isso</a></p><p class="fine">Estimativa simples, com 3 minutos por cobrança e 4 cobranças por cliente no mês.</p>`;
  });
})();

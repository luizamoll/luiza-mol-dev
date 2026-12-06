/* Auditor de crediário: roda só no navegador. Regras de referência:
   - juros remuneratórios até 1% ao mês para loja que não é instituição financeira (STJ, REsp 1.720.656/MG);
   - multa por atraso até 2% (CDC, art. 52, § 1º);
   - carnê deve informar preço à vista, parcelas e total a prazo (CDC, art. 52). */
(function (root) {
  "use strict";
  const A = root.LMAudit || {};
  const money = A.parseMoney || ((s) => Number(String(s).replace(/\./g, "").replace(",", ".")));
  const pct = (s) => { const v = Number(String(s || "").replace("%", "").replace(",", ".").trim()); return Number.isFinite(v) ? v : NaN; };
  // Taxa mensal implícita: valor financiado = parcela × (1 − (1+i)^−n) / i, 1ª parcela em 30 dias.
  function impliedRate(financed, n, pmt) {
    if (!(financed > 0 && n > 0 && pmt > 0)) return NaN;
    if (pmt * n <= financed + 1e-9) return 0;
    let lo = 0, hi = 1;
    const pv = (i) => pmt * (1 - Math.pow(1 + i, -n)) / i;
    for (let k = 0; k < 100; k++) { const mid = (lo + hi) / 2; if (pv(mid) > financed) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }
  // Parcela máxima com 1% ao mês.
  function fairPmt(financed, n) { const i = 0.01; return Math.round(financed * i / (1 - Math.pow(1 + i, -n)) * 100) / 100; }
  function yes(s) { return /^(s|sim|y|yes|1|x)$/i.test(String(s || "").trim()); }
  // CSV: carne;preco_a_vista;entrada;parcelas;valor_parcela;multa_pct;mora_pct_mes;informa_total
  function auditCredit(text) {
    const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim());
    const rows = [], errors = [];
    lines.forEach((line, i) => {
      const c = line.split(line.includes(";") ? ";" : ",").map((x) => x.trim());
      if (i === 0 && /carn|cliente/i.test(c[0])) return;
      if (c.length < 8) { errors.push({ line: i + 1, msg: "faltam colunas" }); return; }
      const price = money(c[1]), down = money(c[2] || "0") || 0, n = parseInt(c[3], 10), pmt = money(c[4]);
      const fine = pct(c[5]), mora = pct(c[6]);
      if (!(price > 0) || !(n > 0) || !(pmt > 0) || isNaN(fine) || isNaN(mora) || down < 0 || down >= price) {
        errors.push({ line: i + 1, msg: "valor inválido" }); return;
      }
      const financed = price - down;
      const rate = impliedRate(financed, n, pmt);
      const total = Math.round((down + pmt * n) * 100) / 100;
      const fair = fairPmt(financed, n);
      // Tolerância de 1 centavo na parcela, por arredondamento.
      const over = pmt > fair + 0.01;
      const excess = over ? Math.round((pmt - fair) * n * 100) / 100 : 0;
      const issues = [];
      if (over) issues.push("juros " + (rate * 100).toFixed(2).replace(".", ",") + "% ao mês (acima de 1%)");
      if (fine > 2) issues.push("multa " + String(fine).replace(".", ",") + "% (acima de 2%)");
      if (mora > 1) issues.push("mora " + String(mora).replace(".", ",") + "% ao mês (acima de 1%)");
      if (!yes(c[7])) issues.push("carnê não mostra o total a prazo");
      rows.push({ line: i + 1, id: c[0], price, total, n, pmt, rate, fair, excess, issues, ok: !issues.length });
    });
    const bad = rows.filter((r) => !r.ok);
    return { rows, errors, total: rows.length, bad: bad.length,
      excess: Math.round(bad.reduce((s, r) => s + r.excess, 0) * 100) / 100 };
  }
  root.LMCredit = { auditCredit, impliedRate, fairPmt };
})(typeof window !== "undefined" ? window : this);

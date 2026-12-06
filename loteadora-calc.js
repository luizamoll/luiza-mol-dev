/* Contas simples da página para loteadoras. Tudo roda no navegador. */
(function (root) {
  "use strict";
  const num = (s) => { const v = Number(String(s || "").replace(/\./g, "").replace(",", ".")); return Number.isFinite(v) ? v : NaN; };
  // Acumulado dos últimos 12 meses disponíveis de um índice (em fração).
  function last12(series) {
    const keys = Object.keys(series || {}).sort().slice(-12);
    if (keys.length < 12) return { rate: NaN };
    let f = 1; keys.forEach((k) => { f *= 1 + series[k] / 100; });
    return { rate: f - 1, from: keys[0], to: keys[11] };
  }
  // Quanto se perde quando 1 reajuste anual é esquecido.
  function forgotten(o, indices) {
    const contratos = num(o.contratos), parcela = num(o.parcela);
    if (!(contratos > 0) || !(parcela > 0)) return null;
    let rate = num(o.taxa) / 100, label = String(o.taxa || "").trim() + "% ao ano";
    const idx = root.LMAudit && root.LMAudit.indexName ? root.LMAudit.indexName(o.indice) : null;
    if (idx && indices && indices[idx]) { const r = last12(indices[idx]); rate = r.rate; label = idx + " dos últimos 12 meses"; }
    if (!(rate > 0)) return null;
    const mes = Math.round(contratos * parcela * rate * 100) / 100;
    return { rate, label, mes, ano: Math.round(mes * 12 * 100) / 100 };
  }
  // Confere 1 parcela usando o Auditor de reajuste.
  function checkOne(o, lag) {
    const line = ["C", o.data, o.venc, o.original, o.cobrado, o.indice === "TAXA" ? o.taxa : o.indice].map((x) => String(x || "").trim()).join(";");
    const r = root.LMAudit.audit(line, 0.05, { lag: lag == null ? 1 : lag });
    if (r.errors.length || !r.rows.length) return { ok: null, msg: r.errors.length ? r.errors[0].msg : "" };
    const row = r.rows[0];
    return { ok: row.ok, expected: row.expected, diff: row.diff, n: row.n };
  }
  // Distrato de lote por desistência do comprador: dois cenários, porque a Justiça está dividida.
  // A) Lei 6.766/79, art. 32-A (Lei 13.786/18): até 10% do valor atualizado do contrato
  //    + fruição de até 0,75% ao mês sobre o valor atualizado, se houve uso do lote.
  // B) STJ, 3ª Turma (REsp 2.106.548/SP): retenção total de no máximo 25% do que foi pago.
  function distrato(o) {
    const contrato = num(o.contrato), pago = num(o.pago), meses = Math.max(0, parseInt(o.meses, 10) || 0);
    if (!(contrato > 0) || !(pago > 0) || pago > contrato * 3) return null;
    const usou = o.usou === "sim";
    const retA = Math.min(pago, contrato * 0.10 + (usou ? contrato * 0.0075 * meses : 0));
    const retB = Math.min(pago * 0.25, retA);
    const r2 = (v) => Math.round(v * 100) / 100;
    return { devolveA: r2(pago - retA), devolveB: r2(pago - retB), retA: r2(retA), retB: r2(retB), gap: r2(retA - retB) };
  }
  root.LMLote = { last12, forgotten, checkOne, distrato };
})(typeof window !== "undefined" ? window : this);

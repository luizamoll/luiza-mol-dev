/* Auditor de reajuste: roda só no navegador. Nenhum dado sai do computador. */
(function (root) {
  "use strict";
  function parseDate(s) {
    s = String(s || "").trim();
    let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return { y: +m[1], m: +m[2], d: +m[3] };
    m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (m) return { y: +m[3], m: +m[2], d: +m[1] };
    return null;
  }
  function parseMoney(s) {
    s = String(s || "").trim().replace(/R\$\s?/i, "");
    if (/^\d{1,3}(\.\d{3})*(,\d+)?$/.test(s) || /^\d+,\d+$/.test(s)) s = s.replace(/\./g, "").replace(",", ".");
    const v = Number(s);
    return Number.isFinite(v) ? v : NaN;
  }
  function parseRate(s) {
    s = String(s || "").trim().replace("%", "").replace(",", ".");
    const v = Number(s);
    return Number.isFinite(v) ? v / 100 : NaN;
  }
  // Aniversários completos entre a data do contrato e o vencimento.
  function anniversaries(start, due) {
    let n = due.y - start.y;
    if (due.m < start.m || (due.m === start.m && due.d < start.d)) n -= 1;
    return Math.max(0, n);
  }
  function expected(original, rate, n) {
    return Math.round(original * Math.pow(1 + rate, n) * 100) / 100;
  }
  // Índice oficial: em cada aniversário, aplica o acumulado de 12 meses
  // que termina "lag" meses antes do mês do aniversário (padrão: 1).
  function indexName(s) {
    const k = String(s || "").toUpperCase().replace(/[^A-Z]/g, "");
    return ({ IPCA: "IPCA", IGPM: "IGPM", INCC: "INCC", INCCDI: "INCC" })[k] || null;
  }
  function acc12(series, y, m, lag) {
    let f = 1;
    for (let i = 0; i < 12; i++) {
      let mm = m - lag - i, yy = y;
      while (mm <= 0) { mm += 12; yy -= 1; }
      const key = yy + "-" + String(mm).padStart(2, "0");
      if (!(key in series)) return { missing: key };
      f *= 1 + series[key] / 100;
    }
    return { f };
  }
  function indexFactor(series, start, n, lag) {
    let f = 1;
    for (let k = 1; k <= n; k++) {
      const r = acc12(series, start.y + k, start.m, lag);
      if (r.missing) return { missing: r.missing };
      f *= r.f;
    }
    return { f };
  }
  function splitLine(line) {
    const sep = line.includes(";") ? ";" : ",";
    return line.split(sep).map((c) => c.trim());
  }
  // CSV: contrato;data_contrato;vencimento;valor_original;valor_cobrado;taxa_anual
  function audit(text, tolerance, opts) {
    tolerance = tolerance == null ? 0.05 : tolerance;
    opts = opts || {};
    const indices = opts.indices || (typeof window !== "undefined" && window.LM_INDICES) || (root.LM_INDICES) || {};
    const lag = opts.lag == null ? 1 : opts.lag;
    const lines = String(text || "").split(/\r?\n/).filter((l) => l.trim());
    const rows = [], errors = [];
    lines.forEach((line, i) => {
      const c = splitLine(line);
      if (i === 0 && /contrato/i.test(c[0])) return;
      if (c.length < 6) { errors.push({ line: i + 1, msg: "faltam colunas" }); return; }
      const start = parseDate(c[1]), due = parseDate(c[2]);
      const original = parseMoney(c[3]), charged = parseMoney(c[4]);
      const idx = indexName(c[5]), rate = idx ? NaN : parseRate(c[5]);
      if (!start || !due || isNaN(original) || isNaN(charged) || (!idx && isNaN(rate))) {
        errors.push({ line: i + 1, msg: "valor ou data inválida" }); return;
      }
      const n = anniversaries(start, due);
      let exp;
      if (idx) {
        if (!indices[idx]) { errors.push({ line: i + 1, msg: "índice " + idx + " não carregado" }); return; }
        const r = indexFactor(indices[idx], start, n, lag);
        if (r.missing) { errors.push({ line: i + 1, msg: idx + " sem dado de " + r.missing }); return; }
        exp = Math.round(original * r.f * 100) / 100;
      } else exp = expected(original, rate, n);
      const diff = Math.round((charged - exp) * 100) / 100;
      rows.push({ line: i + 1, contract: c[0], due: c[2], n, rule: idx || (c[5] + '%'), expected: exp, charged, diff, ok: Math.abs(diff) <= tolerance });
    });
    const wrong = rows.filter((r) => !r.ok);
    return {
      rows, errors, total: rows.length, wrong: wrong.length,
      sumDiff: Math.round(wrong.reduce((s, r) => s + r.diff, 0) * 100) / 100,
      contractsWithError: new Set(wrong.map((r) => r.contract)).size
    };
  }
  const api = { audit, anniversaries, expected, parseDate, parseMoney, parseRate, indexName, acc12 };
  root.PodeAudit = root.LMAudit = api;
})(typeof window !== "undefined" ? window : this);

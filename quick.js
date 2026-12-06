/* Ferramentas rápidas, em linguagem simples. Tudo roda no navegador. */
(function (root) {
  "use strict";
  const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const num = (s) => { const v = Number(String(s || "").replace(/\./g, "").replace(",", ".")); return Number.isFinite(v) ? v : NaN; };

  // 1) Mensagem de cobrança sem climão.
  const TONS = {
    carinho: (n, v, d, l) => `Oi, ${n}! Tudo bem? 😊\nPassando só pra lembrar da parcela de ${v}${d ? " que vence " + d : ""}.\nSe precisar, é só me chamar que a gente acerta do melhor jeito.\nUm abraço, ${l}!`,
    leve: (n, v, d, l) => `Oi, ${n}! Aqui é da ${l} 👋\nSua parcela de ${v}${d ? " venceu " + d : " está em aberto"}.\nConsegue acertar hoje? Pode ser no Pix.\nQualquer coisa, me avisa!`,
    direto: (n, v, d, l) => `Olá, ${n}. Aqui é da ${l}.\nA parcela de ${v}${d ? " com vencimento em " + d : ""} ainda está em aberto.\nPodemos combinar o pagamento até amanhã?\nObrigada!`
  };
  function chargeMessage(o) {
    const v = num(o.valor);
    const f = TONS[o.tom] || TONS.carinho;
    return f((o.nome || "").trim() || "tudo bem", v > 0 ? brl(v) : "combinada", (o.data || "").trim(), (o.loja || "").trim() || "loja");
  }

  // 2) Meu carnê tá certo?
  function checkCarne(o) {
    const price = num(o.preco), n = parseInt(o.parcelas, 10), pmt = num(o.parcela), down = num(o.entrada) || 0;
    if (!(price > 0) || !(n > 0) || !(pmt > 0) || down >= price) return { ok: null };
    const C = root.LMCredit;
    const fair = C.fairPmt(price - down, n);
    const rate = C.impliedRate(price - down, n, pmt);
    const over = pmt > fair + 0.01;
    return { ok: !over, rate, fair, extra: over ? Math.round((pmt - fair) * n * 100) / 100 : 0, total: Math.round((down + pmt * n) * 100) / 100 };
  }

  // 3) Quanto tá na rua? (estimativa simples)
  function onTheStreet(o) {
    const clientes = num(o.clientes), media = num(o.media), atraso = num(o.atraso);
    if (!(clientes > 0) || !(media > 0) || isNaN(atraso)) return null;
    const naRua = clientes * media;
    const atrasado = naRua * Math.min(Math.max(atraso, 0), 100) / 100;
    return { naRua: Math.round(naRua * 100) / 100, atrasado: Math.round(atrasado * 100) / 100, horas: Math.round(clientes * 3 / 60 * 4) };
  }

  root.LMQuick = { chargeMessage, checkCarne, onTheStreet, brl };
})(typeof window !== "undefined" ? window : this);

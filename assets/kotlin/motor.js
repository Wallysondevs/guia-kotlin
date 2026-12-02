/* =====================================================================
   motor.js — o "kotlinc" do editor: junta lexer.js, parser.js,
   verificar.js e gerar*.js. compilar(arquivos) → {js, erros, avisos}.
   Erros e avisos no formato do kotlinc 2.5 (K2).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  K.VERSAO = "2.5.0";

  // arquivos: [{nome, codigo}] (só os .kt)
  K.compilar = function (arquivos) {
    var fontes = {}, arqs = [], diags = [];
    arquivos.forEach(function (a) {
      fontes[a.nome] = a.codigo;
      try {
        var ast = K.analisar(a.codigo, a.nome);
        arqs.push({ nome: a.nome, src: a.codigo, ast: ast });
      } catch (e) {
        if (e instanceof K.ErroK) {
          diags.push({ msg: e.msg, p: e.p, f: e.f, arq: a.nome });
          if (e.extra && e.extra.mais) e.extra.mais.forEach(function (m) { diags.push({ msg: m.msg, p: m.p, f: m.f, arq: a.nome, seq: 1 }); });
        } else throw e;
      }
    });
    var js = null, g = null, avisos = [];
    if (!diags.length) {
      g = new K.Gerador(arqs);
      try { js = g.programa(); }
      catch (e) {
        if (e instanceof K.ErroK) diags.push({ msg: e.msg, p: e.p, f: e.f, arq: (g.arqAtual && g.arqAtual.nome) || arquivos[0].nome });
        else throw e;
      }
      diags = diags.concat(g.erros);
      avisos = g.avisos;
    }
    // ordem do kotlinc: por arquivo (na ordem da linha de comando) e posição
    var ordemArq = arquivos.map(function (a) { return a.nome; });
    function ordenar(l) { return l.slice().sort(function (a, b) { return ordemArq.indexOf(a.arq) - ordemArq.indexOf(b.arq) || a.p - b.p || (a.seq || 0) - (b.seq || 0); }); }
    var txtErros = ordenar(diags).map(function (d) { return K.formatarDiag(d, fontes); }).join("");
    var txtAvisos = ordenar(avisos).map(function (d) { return K.formatarDiag(d, fontes); }).join("");
    return { js: diags.length ? null : js, erros: diags.length ? txtErros : null, avisos: txtAvisos, diags: diags, linhaCol: function (arq, p) { return K.linhaCol(fontes[arq] || "", p); } };
  };

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));

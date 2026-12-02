/* =====================================================================
   lexer.js — o léxico do Kotlin do editor do Guia Kotlin.
   Fonte → tokens {t, v, p, f, nl}: t = "id" | "kw" | "num" | "str" | "char" | "op" | "fim";
   p/f = início/fim (deslocamento no arquivo); nl = havia quebra de linha antes.
   Strings: {t:"str", partes:[texto | {toks, p, f}]} (templates $x e ${…}).
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});

  function ErroK(msg, p, f, extra) { this.msg = msg; this.p = p; this.f = f === undefined ? p + 1 : f; this.extra = extra || null; }
  K.ErroK = ErroK;

  var PALAVRAS = ["as", "break", "class", "continue", "do", "else", "false", "for", "fun", "if", "in", "interface", "is", "null", "object", "package", "return", "super", "this", "throw", "true", "try", "typealias", "typeof", "val", "var", "when", "while"];
  var KW = Object.create(null);
  PALAVRAS.forEach(function (w) { KW[w] = true; });
  K.KW = KW;

  var OPS = ["===", "!==", "..<", "?.", "?:", "!!", "..", "::", "->", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=",
    "+", "-", "*", "/", "%", "=", "<", ">", "!", "(", ")", "[", "]", "{", "}", ",", ".", ":", ";", "?", "@", "&", "|", "#"];

  function ehIdIni(c) { return /[A-Za-z_\u00c0-\uffff]/.test(c); }
  function ehId(c) { return /[A-Za-z0-9_\u00c0-\uffff]/.test(c); }

  // src: texto; ini/fimTxt: faixa a ler (para os ${…} dos templates)
  function lexer(src, ini, fimTxt) {
    var i = ini || 0, n = fimTxt === undefined ? src.length : fimTxt;
    var toks = [], nl = false;
    function tok(t, v, p, extra) {
      var o = { t: t, v: v, p: p, f: i, nl: nl };
      if (extra) for (var k in extra) o[k] = extra[k];
      toks.push(o); nl = false; return o;
    }
    while (i < n) {
      var c = src[i];
      if (c === "\n") { nl = true; i++; continue; }
      if (c === " " || c === "\t" || c === "\r" || c === "\f" || c === "\ufeff") { i++; continue; }
      if (c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i++; continue; }
      if (c === "/" && src[i + 1] === "*") {
        var p0 = i, prof = 0;
        while (i < n) {
          if (src[i] === "/" && src[i + 1] === "*") { prof++; i += 2; continue; }
          if (src[i] === "*" && src[i + 1] === "/") { prof--; i += 2; if (!prof) break; continue; }
          if (src[i] === "\n") nl = true;
          i++;
        }
        if (prof) {
          // kotlinc 2.5: "Unclosed comment." no fim do arquivo e, se havia { aberto, "Expecting '}'" logo depois do último token
          var chaves = 0; for (var z = 0; z < toks.length; z++) { if (toks[z].v === "{" && toks[z].t === "op") chaves++; else if (toks[z].v === "}" && toks[z].t === "op") chaves--; }
          var fimArq = src.length;
          if (chaves > 0 && toks.length) { var ult = toks[toks.length - 1]; throw new ErroK("syntax error: Expecting '}'.", ult.f, ult.f + 1, { mais: [{ msg: "syntax error: Unclosed comment.", p: fimArq, f: fimArq + 1 }] }); }
          throw new ErroK("syntax error: Unclosed comment.", fimArq, fimArq + 1);
        }
        continue;
      }
      var p = i;
      if (c === "`") {
        var f = src.indexOf("`", i + 1);
        if (f < 0 || src.slice(i, f).indexOf("\n") >= 0) throw new ErroK("syntax error: Expecting '`'.", i);
        i = f + 1; tok("id", src.slice(p + 1, f), p, { crase: true }); continue;
      }
      if (ehIdIni(c)) {
        while (i < n && ehId(src[i])) i++;
        var w = src.slice(p, i);
        tok(KW[w] ? "kw" : "id", w, p);
        continue;
      }
      if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] || "") && !(toks.length && toks[toks.length - 1].v === "." ))) { lerNumero(p); continue; }
      if (c === '"') { lerString(p); continue; }
      // $$"…": string com interpolação de vários cifrões (Kotlin 2.2+)
      if (c === "$") { var nd0 = 0; while (src[i + nd0] === "$") nd0++; if (nd0 > 1 && src[i + nd0] === '"') { i += nd0; lerString(p, nd0); continue; } }
      if (c === "'") { lerChar(p); continue; }
      var achou = null;
      for (var k = 0; k < OPS.length; k++) { var o = OPS[k]; if (src.substr(i, o.length) === o) { achou = o; break; } }
      if (!achou) throw new ErroK("syntax error: Unexpected character '" + c + "'.", i);
      // !in / !is
      if (achou === "!" && (src.substr(i, 3) === "!in" || src.substr(i, 3) === "!is") && !ehId(src[i + 3] || "")) {
        i += 3; tok("kw", src.substr(p, 3), p); continue;
      }
      if (achou === "as" ) {}
      i += achou.length;
      tok("op", achou, p);
    }
    i = n;
    tok("fim", "", n);
    // as? (palavra + ?)
    var r = [];
    for (var j = 0; j < toks.length; j++) {
      var t = toks[j];
      if (t.t === "kw" && t.v === "as" && toks[j + 1] && toks[j + 1].v === "?" && toks[j + 1].p === t.f && toks[j + 1].t === "op") {
        r.push({ t: "kw", v: "as?", p: t.p, f: toks[j + 1].f, nl: t.nl }); j++; continue;
      }
      r.push(t);
    }
    return r;

    function lerNumero(p) {
      var s, tipo = "Int", v;
      if (src[i] === "0" && /[xX]/.test(src[i + 1] || "")) {
        i += 2; var a = i; while (i < n && /[0-9a-fA-F_]/.test(src[i])) i++;
        s = src.slice(a, i).replace(/_/g, ""); v = BigInt("0x" + (s || "0"));
      } else if (src[i] === "0" && /[bB]/.test(src[i + 1] || "")) {
        i += 2; var b = i; while (i < n && /[01_]/.test(src[i])) i++;
        s = src.slice(b, i).replace(/_/g, ""); v = BigInt("0b" + (s || "0"));
      } else {
        var a2 = i, real = false;
        while (i < n && /[0-9_]/.test(src[i])) i++;
        if (src[i] === "." && /[0-9]/.test(src[i + 1] || "")) { real = true; i++; while (i < n && /[0-9_]/.test(src[i])) i++; }
        if (/[eE]/.test(src[i] || "") && /[0-9+-]/.test(src[i + 1] || "")) { real = true; i++; if (/[+-]/.test(src[i])) i++; while (i < n && /[0-9_]/.test(src[i])) i++; }
        s = src.slice(a2, i).replace(/_/g, "");
        if (/[fF]/.test(src[i] || "")) { i++; tok("num", parseFloat(s), p, { tipo: "Float" }); return; }
        if (real || (/[dD]/.test(src[i] || "") && false)) { tok("num", parseFloat(s), p, { tipo: "Double" }); return; }
        v = BigInt(s);
      }
      if (/[uU]/.test(src[i] || "")) { i++; tipo = "UInt"; if (/[lL]/.test(src[i] || "")) { i++; tipo = "ULong"; } }
      else if (src[i] === "L") { i++; tipo = "Long"; }
      else if (src[i] === "l") throw new ErroK("use 'L' instead of 'l'.", i);
      if (ehId(src[i] || "")) throw new ErroK("syntax error: Unexpected symbol.", i);
      tok("num", v, p, { tipo: tipo, lit: tipo === "Int" });
    }

    function escape(pos) {
      // src[pos] === "\\"
      var e = src[pos + 1];
      var mapa = { n: "\n", t: "\t", r: "\r", b: "\b", "\\": "\\", "'": "'", '"': '"', $: "$" };
      if (e in mapa) return { s: mapa[e], n: 2 };
      if (e === "u") {
        var h = src.substr(pos + 2, 4);
        if (!/^[0-9a-fA-F]{4}$/.test(h)) throw new ErroK("illegal escape: '\\u" + h.replace(/[^0-9a-fA-F].*$/, "") + "'.", pos, pos + 2);
        return { s: String.fromCharCode(parseInt(h, 16)), n: 6 };
      }
      throw new ErroK("illegal escape: '\\" + (e || "") + "'.", pos, pos + 2);
    }

    function lerChar(p) {
      i++;
      var s;
      if (src[i] === "\\") { var e = escape(i); s = e.s; i += e.n; }
      else if (src[i] === "'" || src[i] === "\n" || i >= n) throw new ErroK(src[i] === "'" ? "empty character literal." : "syntax error: Incorrect character literal.", p, i + 1);
      else { var cp = src.codePointAt(i); s = String.fromCodePoint(cp); i += s.length; }
      if (src[i] !== "'") throw new ErroK("too many characters in a character literal.", p, i + 1);
      i++;
      if (s.length !== 1) throw new ErroK("too many characters in a character literal.", p, i);
      tok("char", s, p);
    }

    function lerString(p, nd) {
      nd = nd || 1;
      var bruta = src.substr(i, 3) === '"""';
      i += bruta ? 3 : 1;
      var partes = [], atual = "";
      while (true) {
        if (i >= n) throw new ErroK("syntax error: Expecting '\"'.", p, p + 1, { naoFechada: true });
        var c = src[i];
        if (bruta) {
          if (src.substr(i, 3) === '"""') {
            // aspas extras no fim ficam no texto: """a"""" = a"
            var k = i + 3; while (src[k] === '"') k++;
            atual += src.slice(i, k - 3); i = k; break;
          }
        } else {
          if (c === '"') { i++; break; }
          if (c === "\n") {
            // como o kotlinc 2.5: o erro aponta o fim da linha; se a linha tem "(" aberto, também falta o ")"
            var iniL = src.lastIndexOf("\n", p - 1) + 1, abre = 0;
            for (var q2 = iniL; q2 < p; q2++) { if (src[q2] === "(") abre++; else if (src[q2] === ")") abre--; }
            var fimL = i > 0 && src[i - 1] === "\r" ? i - 1 : i;
            throw new ErroK("syntax error: Expecting '\"'.", fimL, fimL + 1, { naoFechada: true, mais: abre > 0 ? [{ msg: "syntax error: Expecting ')'.", p: fimL, f: fimL + 1 }] : [] });
          }
          if (c === "\\") { var e = escape(i); atual += e.s; i += e.n; continue; }
        }
        if (c === "$" && nd > 1) {
          // só nd cifrões seguidos de { ou de um nome interpolam; os de antes são texto
          var L = 0; while (src[i + L] === "$") L++;
          var dep = src[i + L];
          if (L >= nd && (dep === "{" || (dep && /[A-Za-z_\u00c0-\uffff`]/.test(dep)))) { atual += src.substr(i, L - nd); i += L - nd + (nd - 1); c = "$"; }
          else { atual += src.substr(i, L); i += L; continue; }
        }
        if (c === "$" && src[i + 1] === "{") {
          if (atual) partes.push(atual); atual = "";
          var a = i + 2, prof = 1, k2 = a;
          // acha o } que fecha (respeitando strings dentro)
          while (k2 < n && prof) {
            var d = src[k2];
            if (d === "{") prof++;
            else if (d === "}") { prof--; if (!prof) break; }
            else if (d === '"') {
              if (src.substr(k2, 3) === '"""') { var z = src.indexOf('"""', k2 + 3); k2 = z < 0 ? n : z + 2; }
              else { k2++; while (k2 < n && src[k2] !== '"' && src[k2] !== "\n") { if (src[k2] === "\\") k2++; k2++; } }
            } else if (d === "'") { k2++; while (k2 < n && src[k2] !== "'" && src[k2] !== "\n") { if (src[k2] === "\\") k2++; k2++; } }
            k2++;
          }
          if (prof) throw new ErroK("syntax error: Expecting '}'.", i, i + 2);
          var sub = lexer(src, a, k2);
          partes.push({ toks: sub, p: i, f: k2 + 1, a: a });
          i = k2 + 1; continue;
        }
        if (c === "$" && src[i + 1] && /[A-Za-z_\u00c0-\uffff`]/.test(src[i + 1])) {
          if (atual) partes.push(atual); atual = "";
          var a3 = i + 1, k3 = a3;
          if (src[a3] === "`") { k3 = src.indexOf("`", a3 + 1) + 1; }
          else { while (k3 < n && ehId(src[k3])) k3++; }
          var nome = src.slice(a3, k3).replace(/`/g, "");
          var tk = { t: KW[nome] && nome !== "this" ? "kw" : "id", v: nome, p: a3, f: k3, nl: false };
          if (nome === "this") tk.t = "kw";
          partes.push({ toks: [tk, { t: "fim", v: "", p: k3, f: k3 }], p: i, f: k3, a: a3, simples: true });
          i = k3; continue;
        }
        atual += c; i++;
      }
      if (atual || !partes.length) partes.push(atual);
      tok("str", null, p, { partes: partes, bruta: bruta });
    }
  }
  K.lexer = lexer;

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));

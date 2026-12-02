/* =====================================================================
   gerar.js — árvore (parser.js) → JavaScript (parte 1: programa,
   classes, funções e comandos). As expressões ficam em gerar-expr.js.
   Valores em tempo de execução (runtime-*.js): Int/Short/Byte = number,
   Long = BigInt, Double = $R.D (caixa), Float = $R.F, Char = $R.C,
   String = string, List = Array, Map/Set = classes do runtime.
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  var T = K.T, ErroK = K.ErroK;

  function q(s) { return JSON.stringify(s); }
  K.q = q;
  function jsId(n) { return String(n).replace(/[^A-Za-z0-9_$\u00c0-\uffff]/g, function (c) { return "_u" + c.charCodeAt(0).toString(16); }); }
  K.jsId = jsId;

  function Escopo(pai, o) {
    this.pai = pai; this.vars = Object.create(null);
    this.rec = null;           // receptor implícito: {js, classe(info)|null, tipo}
    this.fn = pai ? pai.fn : null;
    this.laco = null;          // {id, label, iife}
    if (o) for (var k in o) this[k] = o[k];
  }
  Escopo.prototype.def = function (nome, info) { this.vars[nome] = info; return info; };
  Escopo.prototype.busca = function (nome) {
    for (var e = this; e; e = e.pai) if (nome in e.vars) return e.vars[nome];
    return null;
  };
  K.Escopo = Escopo;

  function Gerador(arquivos) {
    this.arqs = arquivos;            // [{nome, src, ast}]
    this.erros = []; this.avisos = [];
    this.classes = Object.create(null);
    this.funcs = Object.create(null);  // nome → [decl]
    this.exts = Object.create(null);   // nome → [decl] (funções de extensão)
    this.extProps = Object.create(null);
    this.props = Object.create(null);  // propriedades do topo
    this.aliases = Object.create(null);
    this.seq = 0;
    this.saida = [];
    this.arqAtual = null;
    this.membrosPorNome = Object.create(null); // nome de método → [decl] (todas as classes)
  }
  K.Gerador = Gerador;
  var G = Gerador.prototype;

  G.erro = function (msg, p, f, arq) {
    var e = { msg: msg, p: p, f: f === undefined ? p + 1 : f, arq: arq || (this.arqAtual && this.arqAtual.nome) };
    if (!this.erros.some(function (x) { return x.p === e.p && x.msg === e.msg && x.arq === e.arq; })) this.erros.push(e);
  };
  G.aviso = function (msg, p, f) { this.avisos.push({ msg: msg, p: p, f: f, arq: this.arqAtual && this.arqAtual.nome, sev: "warning" }); };
  G.novo = function (pref) { return (pref || "$t") + (++this.seq); };
  G.linha = function (p) { return K.linhaCol(this.arqAtual.src, p).l; };
  G.classeArq = function () {
    var n = this.arqAtual.nome.replace(/^.*\//, "").replace(/\.kt$/, "");
    return n.charAt(0).toUpperCase() + n.slice(1) + "Kt";
  };

  /* ---------- 1ª passada: coletar declarações ---------- */
  G.coletar = function () {
    var self = this;
    this.arqs.forEach(function (a) {
      self.arqAtual = a;
      a.ast.decls.forEach(function (d) { self.coletarDecl(d, a, null); });
    });
  };
  G.coletarDecl = function (d, arq, dono) {
    var self = this;
    d.arq = arq;
    if (d.k === "fun") {
      if (d.recv) { (this.exts[d.nome] = this.exts[d.nome] || []).push(d); d.js = "x_" + jsId(d.nome) + "$" + (++this.seq); }
      else {
        (this.funcs[d.nome] = this.funcs[d.nome] || []).push(d);
        d.js = "f_" + jsId(d.nome) + (this.funcs[d.nome].length > 1 ? "$" + this.funcs[d.nome].length : "");
        // com overloads, "f_nome" é o despachante: o 1º vira f_nome$1
        if (this.funcs[d.nome].length === 2) this.funcs[d.nome][0].js = "f_" + jsId(d.nome) + "$1";
      }
    } else if (d.k === "prop") {
      if (d.recv) { (this.extProps[d.nome] = this.extProps[d.nome] || []).push(d); d.js = "xp_" + jsId(d.nome) + "$" + (++this.seq); }
      else { this.props[d.nome] = d; d.js = "g_" + jsId(d.nome); if (d.deleg) d.delegado = true; }
    } else if (d.k === "classe") {
      this.registrarClasse(d, arq, dono);
    } else if (d.k === "typealias") {
      this.aliases[d.nome] = d.tipo;
    }
  };
  G.registrarClasse = function (d, arq, dono) {
    var self = this;
    var nomeQ = dono ? dono.nome + "." + d.nome : d.nome;
    var info = {
      nome: d.nome, nomeQ: nomeQ, js: "C_" + jsId(nomeQ.replace(/\./g, "$")), decl: d, kind: d.kind, arq: arq, dono: dono,
      props: Object.create(null), metodos: Object.create(null), companion: null, aninhadas: Object.create(null),
      data: !!d.mods.data, enum: d.kind === "enum", sealed: !!d.mods.sealed, abstrata: !!d.mods.abstract || d.kind === "interface" || !!d.mods.sealed,
      aberta: !!d.mods.open || !!d.mods.abstract || !!d.mods.sealed || d.kind === "interface", objeto: d.kind === "object", value: !!d.mods.value, inner: !!d.mods.inner && !!dono,
      supers: [], base: null, ifaces: []
    };
    d.info = info;
    if (this.classes[nomeQ] && !dono) this.erro("redeclaration: class " + d.nome, d.pn, d.fn, arq.nome);
    this.classes[nomeQ] = info;
    if (dono) { dono.aninhadas[d.nome] = info; if (!this.classes[d.nome]) this.classes[d.nome] = info; }
    // parâmetros do construtor primário que são propriedades
    (d.prim || []).forEach(function (p) {
      if (p.prop) info.props[p.nome] = { nome: p.nome, mut: p.prop === "var", tipo: p.tipo, privado: !!p.mods.private, protegido: !!p.mods.protected, decl: p, prim: true, dono: info, override: !!p.mods.override };
    });
    d.corpo.forEach(function (m) {
      m.arq = arq;
      if (m.k === "fun") {
        (info.metodos[m.nome] = info.metodos[m.nome] || []).push(m);
        m.dono = info;
        (self.membrosPorNome[m.nome] = self.membrosPorNome[m.nome] || []).push(m);
      } else if (m.k === "prop") {
        info.props[m.nome] = { nome: m.nome, mut: m.mut, tipo: m.tipo, privado: !!m.mods.private, protegido: !!m.mods.protected, decl: m, dono: info, override: !!m.mods.override };
        m.dono = info;
      } else if (m.k === "classe") {
        var sub = self.registrarClasse(m, arq, info);
        if (m.companion && info.companion) { var kc0 = arq.src.indexOf("companion", m.p); self.erro("only one companion object is allowed per class.", kc0 >= 0 ? kc0 : m.p, (kc0 >= 0 ? kc0 : m.p) + 9, arq.nome); }
        else if (m.companion) info.companion = sub;
      }
    });
    (d.entradas || []).forEach(function (en) { en.dono = info; });
    return info;
  };
  // supertipos (depois de registrar todas as classes)
  G.resolverSupers = function () {
    var self = this;
    Object.keys(this.classes).forEach(function (k) {
      var info = self.classes[k];
      if (info.resolvida) return;
      info.resolvida = true;
      self.arqAtual = info.arq;
      info.decl.supers.forEach(function (s) {
        var n = s.tipo.n;
        var c = self.classes[n] || (info.dono && info.dono.aninhadas[n]);
        if (c) {
          if (c.kind === "interface") {
            info.ifaces.push(c);
            if (s.args) self.erro("this type does not have a constructor.", s.tipo.f, s.f);
          } else if (info.base) {
            self.erro("only one class can appear in a supertype list.", s.tipo.p, s.tipo.f);
          } else {
            info.base = c; info.superArgs = s.args;
            if (!c.aberta && !c.objeto) self.erro("this type is final, so it cannot be extended.", s.tipo.p, s.tipo.f);
            if (s.args === null && info.decl.prim) self.erro("this type has a constructor, so it must be initialized here.", s.tipo.p, s.tipo.f);
          }
          if (s.by) { info.delegacoes = info.delegacoes || []; info.delegacoes.push({ iface: c, e: s.by }); }
        } else {
          info.baseRt = n; info.superArgs = s.args; info.superTipo = s.tipo;
          if (s.by) { info.delegacoes = info.delegacoes || []; info.delegacoes.push({ ifaceRt: n, e: s.by }); }
        }
      });
    });
  };
  K.subtipo = function (info, nome) {
    if (!info) return false;
    if (info.nome === nome || info.nomeQ === nome || nome === "Any") return true;
    if (info.base && K.subtipo(info.base, nome)) return true;
    for (var i = 0; i < info.ifaces.length; i++) if (K.subtipo(info.ifaces[i], nome)) return true;
    return false;
  };
  // membro (propriedade ou método) da classe ou das bases
  G.membro = function (info, nome, visto) {
    visto = visto || [];
    if (!info || visto.indexOf(info) >= 0) return null;
    visto.push(info);
    if (info.props[nome]) return { k: "prop", d: info.props[nome], dono: info };
    if (info.metodos[nome]) return { k: "metodo", d: info.metodos[nome], dono: info };
    var r = info.base ? this.membro(info.base, nome, visto) : null;
    if (r) return r;
    for (var i = 0; i < info.ifaces.length; i++) { r = this.membro(info.ifaces[i], nome, visto); if (r) return r; }
    return null;
  };
  // propriedades conhecidas do runtime nas classes-base de fora (Exception…)
  var MEMBROS_RT = { message: 1, cause: 1, name: 1, ordinal: 1, stackTrace: 1, printStackTrace: 1, toString: 1, hashCode: 1, equals: 1, localizedMessage: 1 };

  /* ---------- tipos de declaração ---------- */
  G.tipoDecl = function (t) {
    if (!t) return null;
    if (!t.fn && t.n && !this.classes[t.n] && !this.aliases[t.n] && this.aliasDe && this.arqAtual) { var al = this.aliasDe(t.n); if (al) t = Object.assign({}, t, { n: al }); }
    if (this.aliases[t.n] && !t.fn) { var a = this.aliases[t.n]; return t.nul ? K.comNul(a) : a; }
    return t;
  };

  /* ---------- programa ---------- */
  G.programa = function () {
    var self = this;
    K.$g = this;
    this.coletar();
    this.resolverSupers();
    this.conferirImports();
    var out = this.saida;
    out.push('"use strict";');
    out.push("var $B = $R.B, $K = $R.K, $D = $R.D, $C = $R.ch, $U = $R.Unit;");
    // classes: bases antes das derivadas
    var feitas = [], ordem = [];
    function visita(info) {
      if (feitas.indexOf(info) >= 0) return;
      feitas.push(info);
      if (info.base) visita(info.base);
      info.ifaces.forEach(visita);
      if (info.dono) visita(info.dono);
      ordem.push(info);
    }
    Object.keys(this.classes).forEach(function (k) { visita(self.classes[k]); });
    ordem.forEach(function (info) { self.arqAtual = info.arq; self.emitirClasse(info, null, out); });
    // funções do topo
    this.arqs.forEach(function (a) {
      self.arqAtual = a;
      a.ast.decls.forEach(function (d) {
        if (d.k === "fun") out.push(self.funcao(d, null, null));
      });
    });
    Object.keys(this.funcs).forEach(function (n) { if (self.funcs[n].length > 1) out.push(self.despachante("f_" + jsId(n), self.funcs[n])); });
    // propriedades do topo: inicializadas em ordem, antes do main
    var ini = [];
    this.arqs.forEach(function (a) {
      self.arqAtual = a;
      a.ast.decls.forEach(function (d) {
        if (d.k === "prop") {
          if (d.recv) { out.push(self.propExtensao(d)); return; }
          out.push("var " + d.js + ";");
          var esc = self.escopoTopo();
          var fctx = self.novoFctx(self.classeArq() + ".<clinit>", false);
          esc.fn = fctx;
          var linhas = [];
          if (d.deleg) {
            var de = self.expr(d.deleg, esc);
            linhas.push(d.js + " = $R.delegado(" + de.j + ", null, " + q(d.nome) + ");");
            d.delegado = true;
          } else if (d.init) {
            var e = self.exprTipada(d.init, esc, self.tipoDecl(d.tipo));
            self.conferirTipo(e.t, self.tipoDecl(d.tipo), d.init, "initializer");
            if (d.mods && d.mods["const"] && !self.ehConstante(d.init)) self.erro("const 'val' initializer must be a constant value.", d.init.p, d.init.f);
            linhas.push(d.js + " = " + e.j + ";");
          }
          if (d.get || d.set) d.acessor = true;
          d.tipoInf = self.tipoDecl(d.tipo) || null;
          ini.push(self.envolverFn(fctx, linhas.join("\n"), []));
          if (d.get) {
            // propriedade do topo com get(): vira função
            out.push("function " + d.js + "$get() {" + self.corpoAcessor(d, d.get, esc) + "}");
          }
        }
      });
    });
    out.push("function $init() {\n" + ini.join("\n") + "\n}");
    // main
    var mains = (this.funcs.main || []).filter(function (d) { return !d.recv; });
    var main = mains[0];
    if (!main) {
      out.push("return { main: null, init: $init };");
    } else {
      var nargs = main.params.length;
      out.push("return { main: " + main.js + ", nargs: " + nargs + ", init: $init, ponte: " + (nargs ? "false" : "true") + ", arqMain: " + q(main.arq.nome) + ", classeMain: " + q(this.nomeClasseArq(main.arq.nome)) + (this.mainDevolveJob(main) ? ", mainInvalido: true" : "") + " };");
    }
    return out.join("\n");
  };
  // fun main() = runBlocking { … launch { } }  →  o main devolve Job (a JVM não aceita)
  G.mainDevolveJob = function (d) {
    if (d.ret || !d.expr) return false;
    function ultimoJob(stmts) {
      var u = stmts && stmts[stmts.length - 1];
      if (!u || u.k !== "expr" || u.e.k !== "chamada") return false;
      var c = u.e.cal, n = c.k === "id" || c.k === "membro" ? c.nome : null;
      if (n === "launch" || n === "async") return true;
      if (/^(coroutineScope|supervisorScope|withContext|withTimeout)$/.test(n || "") && u.e.lambda) return ultimoJob(u.e.lambda.corpo);
      return false;
    }
    var e = d.expr;
    return e.k === "chamada" && e.cal.k === "id" && e.cal.nome === "runBlocking" && !e.targs && !!e.lambda && ultimoJob(e.lambda.corpo);
  };
  G.nomeClasseArq = function (nome) {
    var n = nome.replace(/^.*\//, "").replace(/\.kt$/, "");
    var a = (this.arqs || []).filter(function (x) { return x.nome === nome; })[0];
    var pac = a && a.ast.pacote ? a.ast.pacote + "." : "";
    return pac + n.charAt(0).toUpperCase() + n.slice(1) + "Kt";
  };
  // pacotes do programa: import de um pacote/nome que não existe; o que fica visível entre pacotes
  G.pacotesPrograma = function () { var r = []; this.arqs.forEach(function (a) { if (a.ast.pacote && r.indexOf(a.ast.pacote) < 0) r.push(a.ast.pacote); }); return r; };
  G.conferirImports = function () {
    var self = this, pacs = this.pacotesPrograma();
    if (!pacs.length) return;
    var ehPrefixo = function (x) { return pacs.some(function (p) { return p === x || p.indexOf(x + ".") === 0; }); };
    this.arqs.forEach(function (a) {
      self.arqAtual = a;
      a.ast.imports.forEach(function (im) {
        if (!ehPrefixo(im.partes[0])) return;
        // posições de cada parte no texto
        var src = a.src, pos = [], k = im.p + 6;
        im.partes.forEach(function (pt) { var i = src.indexOf(pt, k); pos.push(i); k = i + pt.length; });
        var nPac = im.tudo ? im.partes.length : im.partes.length - 1;
        for (var i = 1; i <= nPac; i++) {
          if (!ehPrefixo(im.partes.slice(0, i).join("."))) { self.erro("unresolved reference '" + im.partes[i - 1] + "'.", pos[i - 1], pos[i - 1] + im.partes[i - 1].length); return; }
        }
        var pacI = im.partes.slice(0, nPac).join(".");
        if (pacs.indexOf(pacI) < 0) { self.erro("unresolved reference '" + im.partes[nPac - 1] + "'.", pos[nPac - 1], pos[nPac - 1] + im.partes[nPac - 1].length); return; }
        if (im.tudo) return;
        var nome = im.partes[nPac];
        var existe = self.arqs.some(function (b) { return (b.ast.pacote || "") === pacI && b.ast.decls.some(function (d) { return d.nome === nome; }); });
        if (!existe) self.erro("unresolved reference '" + nome + "'.", pos[nPac], pos[nPac] + nome.length);
      });
    });
  };
  G.visivelTopo = function (d) {
    if (!d || !d.arq || !this.arqAtual) return true;
    var pd = d.arq.ast.pacote || "", pa = this.arqAtual.ast.pacote || "";
    if (pd === pa) return true;
    return this.arqAtual.ast.imports.some(function (im) {
      var full = im.partes.join(".");
      if (im.tudo) return full === pd;
      return im.partes.slice(0, -1).join(".") === pd && im.partes[im.partes.length - 1] === d.nome;
    });
  };
  // nome da classe na JVM (com o pacote do arquivo): loja.Produto, loja.Loja$Caixa
  G.nomeJvm = function (info) { var pac = info.arq && info.arq.ast && info.arq.ast.pacote ? info.arq.ast.pacote + "." : ""; return pac + info.nomeQ.replace(/\./g, "$"); };
  G.escopoTopo = function () {
    var e = new Escopo(null);
    return e;
  };
  G.novoFctx = function (nomePilha, susp, o) {
    var f = { id: ++this.seq, nome: nomePilha, susp: !!susp, temps: [], precisaRet: false, iife: 0, lambda: false, arq: this.arqAtual.nome };
    if (o) for (var k in o) f[k] = o[k];
    return f;
  };
  G.temp = function (esc) {
    var f = esc.fn; var n = "$t" + (++this.seq);
    if (f) f.temps.push(n);
    return n;
  };
  // corpo de função: pilha (para o stack trace), temporários, retorno não-local
  G.envolverFn = function (fctx, corpo, params) {
    var s = "";
    if (fctx.temps.length) s += "var " + fctx.temps.join(", ") + ";\n";
    var f = fctx.lambda ? "" : "var $f = $R.ent(" + q(fctx.nome) + ", " + q(fctx.arq) + ");\n";
    var miolo = corpo;
    if (fctx.precisaRet) miolo = "try {\n" + miolo + "\n} catch ($e) { if ($e instanceof $R.Ret && $e.id === " + fctx.id + ") return $e.v; throw $e; }";
    if (fctx.lambda && !fctx.quadro) return s + miolo;
    if (fctx.quadro) f = "var $f = $R.ent(" + q(fctx.quadro) + ", " + q(fctx.arq) + ");\n";
    return s + f + "try {\n" + miolo + "\n} finally { $R.sai($f); }";
  };

  /* ---------- funções ---------- */
  // d: decl fun; info: classe dona (método) ou null; esc: escopo de fora (funções locais)
  G.funcao = function (d, info, escFora, nomeJs) {
    var self = this;
    var susp = !!d.mods.suspend;
    var nomePilha = info ? (K.$g.nomeJvm(info) + "." + d.nome) : (this.nomeClasseArq(this.arqAtual.nome) + "." + d.nome);
    if (escFora && !info) nomePilha = escFora.fn ? escFora.fn.nome.replace(/\$.*$/, "") + "$" + d.nome : nomePilha;
    var fctx = this.novoFctx(nomePilha, susp, { decl: d, ret: this.tipoDecl(d.ret) || (d.expr ? null : T("Unit")), tailrec: !!d.mods.tailrec });
    var esc = new Escopo(escFora || this.escopoTopo());
    esc.fn = fctx; esc.fnAqui = fctx;
    var params = [];
    var pre = [];
    // inline fun <reified T>: o nome do tipo chega num parâmetro escondido ($rt_T), antes de tudo
    var reif = (d.tparams || []).filter(function (tp) { return tp.reified; });
    var salvaReif = this.reif;
    if (reif.length) {
      this.reif = Object.assign({}, salvaReif || {});
      reif.forEach(function (tp) { params.push("$rt_" + jsId(tp.nome)); self.reif[tp.nome] = "$rt_" + jsId(tp.nome); });
    }
    if (d.recv) {
      var rj = "$r" + (++this.seq);
      params.push(rj);
      var ci = this.classes[d.recv.n] || null;
      esc.rec = { js: rj, classe: ci, tipo: d.recv, dinamico: !ci };
      esc.temRec = true;
    }
    d.params.forEach(function (p) {
      var pj = "v_" + jsId(p.nome);
      params.push(pj);
      var tp = self.tipoDecl(p.tipo);
      if (p.vararg) tp = K.tipoVararg(tp);
      esc.def(p.nome, { k: "var", js: pj, t: tp, mut: false, param: true, nomeK: p.nome });
      if (p.def) {
        var de = self.exprTipada(p.def, esc, tp);
        pre.push("if (" + pj + " === undefined) " + pj + " = " + de.j + ";");
      }
    });
    var nVa = d.params.filter(function (p) { return p.vararg; });
    if (nVa.length > 1) nVa.forEach(function (p) { var sp = self.arqAtual.src.lastIndexOf("vararg", p.p + 6); self.erro("multiple vararg parameters are prohibited.", sp >= 0 ? sp : p.p, (sp >= 0 ? sp : p.p) + 6); });
    var corpo = [];
    if (d.expr && d.mods.tailrec) {
      // tailrec com corpo de expressão: o destino acha a chamada de cauda dentro do if/when
      var tt = this.tipoExpr(d.expr, esc, fctx.ret);
      if (!d.ret) { fctx.retInf = tt; d.retInf = tt; }
      this.linhaDe(d.expr, corpo);
      this.destino(d.expr, esc, { k: "return" }, corpo);
    } else if (d.expr) {
      var e = this.exprTipada(d.expr, esc, fctx.ret);
      if (!d.ret) { fctx.retInf = e.t; d.retInf = e.t; }
      else this.conferirTipo(e.t, fctx.ret, d.expr, "return");
      this.linhaDe(d.expr, corpo);
      this.destino(d.expr, esc, { k: "return" }, corpo, e);
    } else if (d.corpo) {
      this.comandos(d.corpo.stmts, esc, corpo, null);
      if (fctx.ret && fctx.ret.n !== "Unit" && fctx.ret.n !== "Nothing" && !this.terminaSempre(d.corpo.stmts)) {
        this.erro("missing return statement.", d.corpo.f - 1, d.corpo.f);
      }
      if (fctx.ret && fctx.ret.n === "Unit" && !this.terminaSempre(d.corpo.stmts)) corpo.push("return $U;");
    } else if (!info || (!d.mods.abstract && info.kind !== "interface")) {
      if (!d.mods.external) this.erro("function '" + d.nome + "' without a body must be abstract.", d.pn, d.fn);
    }
    this.reif = salvaReif;
    var corpoJs = pre.join("\n") + (pre.length ? "\n" : "") + (d.mods.tailrec ? "$cauda: while (true) {\n" + corpo.join("\n") + "\n}" : corpo.join("\n"));
    var nome = nomeJs || d.js;
    var kw = susp ? "function*" : "function";
    var txt = kw + " " + (nome || "") + "(" + params.join(", ") + ") {\n" + (info ? "var " + (this.thisJs || "$this") + " = this;\n" : "") + this.envolverFn(fctx, corpoJs, params) + "\n}";
    if (nome) txt += "\n" + nome + ".$p = " + q(d.params.map(function (p) { return p.nome; })) + ";" + (d.params.some(function (p) { return p.vararg; }) ? nome + ".$va = " + d.params.findIndex(function (p) { return p.vararg; }) + ";" : "") + (susp ? nome + ".$susp = true;" : "");
    return txt;
  };
  // vários overloads com o mesmo nome: escolhe pelo número de argumentos e pelos tipos
  G.despachante = function (nome, decls) {
    var self = this;
    var casos = decls.map(function (d) {
      var obrig = d.params.filter(function (p) { return !p.def && !p.vararg; }).length;
      var max = d.params.some(function (p) { return p.vararg; }) ? 999 : d.params.length;
      var tipos = d.params.map(function (p) { return p.tipo ? K.nomeT(self.tipoDecl(p.tipo)) : "Any?"; });
      return "[" + d.js + ", " + obrig + ", " + max + ", " + q(tipos) + "]";
    });
    return "function " + nome + "() { return $R.despachar([" + casos.join(", ") + "], this, arguments); }\n" + nome + ".$p = null;";
  };
  G.propExtensao = function (d) {
    var esc = new Escopo(this.escopoTopo());
    var fctx = this.novoFctx(this.nomeClasseArq(this.arqAtual.nome) + ".get" + d.nome.charAt(0).toUpperCase() + d.nome.slice(1), false);
    esc.fn = fctx;
    var rj = "$r" + (++this.seq);
    var ci = this.classes[d.recv.n] || null;
    esc.rec = { js: rj, classe: ci, tipo: d.recv, dinamico: !ci };
    var corpo = [];
    if (d.get) {
      if (d.get.expr) this.destino(d.get.expr, esc, { k: "return" }, corpo);
      else if (d.get.corpo) this.comandos(d.get.corpo.stmts, esc, corpo, null);
    }
    var s = "function " + d.js + "(" + rj + ") {\n" + this.envolverFn(fctx, corpo.join("\n"), []) + "\n}";
    if (d.set) {
      var esc2 = new Escopo(this.escopoTopo()); var f2 = this.novoFctx(fctx.nome.replace(".get", ".set"), false); esc2.fn = f2;
      esc2.rec = esc.rec;
      esc2.def(d.set.param, { k: "var", js: "v_" + jsId(d.set.param), t: this.tipoDecl(d.tipo), mut: false });
      var c2 = [];
      if (d.set.expr) c2.push(this.expr(d.set.expr, esc2).j + ";"); else if (d.set.corpo) this.comandos(d.set.corpo.stmts, esc2, c2, null);
      s += "\n" + d.js + ".set = function (" + rj + ", v_" + jsId(d.set.param) + ") {\n" + this.envolverFn(f2, c2.join("\n"), []) + "\n};";
    }
    return s;
  };
  G.corpoAcessor = function (d, ac, escFora) {
    var esc = new Escopo(escFora);
    var fctx = this.novoFctx(this.nomeClasseArq(this.arqAtual.nome) + ".get" + d.nome.charAt(0).toUpperCase() + d.nome.slice(1), false);
    esc.fn = fctx;
    esc.def("field", { k: "var", js: d.js, t: this.tipoDecl(d.tipo), mut: true });
    var corpo = [];
    if (ac.expr) this.destino(ac.expr, esc, { k: "return" }, corpo);
    else if (ac.corpo) this.comandos(ac.corpo.stmts, esc, corpo, null);
    return this.envolverFn(fctx, corpo.join("\n"), []);
  };

  // termina sempre com return/throw? (para "missing return statement")
  G.terminaSempre = function (stmts, saltos) {
    if (!stmts.length) return false;
    var u = stmts[stmts.length - 1];
    var self = this;
    function expr(e) {
      if (!e) return false;
      if (e.k === "return" || e.k === "throw") return true;
      if (saltos && (e.k === "break" || e.k === "continue")) return true;
      if (e.k === "if") return !!e.b && bloco(e.a) && bloco(e.b);
      if (e.k === "when") {
        var temElse = e.ramos.some(function (r) { return r.senao; });
        return (temElse || self.whenExaustivo(e)) && e.ramos.every(function (r) { return bloco(r.corpo); });
      }
      if (e.k === "try") return bloco(e.corpo) && e.catches.every(function (c) { return bloco(c.corpo); }) || (e.fin && bloco(e.fin));
      if (e.k === "chamada" && e.cal.k === "id" && (e.cal.nome === "error" || e.cal.nome === "TODO" || e.cal.nome === "exitProcess")) return true;
      if (e.k === "elvis") return expr(e.b);
      return false;
    }
    function bloco(b) { return b && b.stmts ? self.terminaSempre(b.stmts, saltos) : false; }
    for (var k = 0; k < stmts.length - 1; k++) if (stmts[k].k === "expr" && (stmts[k].e.k === "return" || stmts[k].e.k === "throw")) return true;
    if (u.k === "expr") return expr(u.e);
    if (u.k === "while" && u.cond.k === "bool" && u.cond.v === true) return true;
    if (u.k === "dowhile" && u.cond.k === "bool" && u.cond.v === true) return true;
    return false;
  };

  /* ---------- classes ---------- */
  G.emitirClasse = function (info, escFora, out) {
    var self = this;
    var d = info.decl;
    var C = info.js;
    var baseJs = info.base ? info.base.js : (info.baseRt ? "$R.classeRt(" + q(info.baseRt) + ")" : (info.enum ? "$R.KEnum" : "$R.KObj"));
    if (info.kind === "interface") baseJs = "null";
    var supNomes = [];
    (function junta(i) { if (supNomes.indexOf(i.nome) < 0) supNomes.push(i.nome); if (i.nomeQ !== i.nome && supNomes.indexOf(i.nomeQ) < 0) supNomes.push(i.nomeQ); if (i.base) junta(i.base); i.ifaces.forEach(junta); })(info);
    d.supers.forEach(function (s) { if (!self.classes[s.tipo.n]) supNomes.push(s.tipo.n); });
    out.push("function " + C + "() {}");
    out.push("$R.classe(" + C + ", " + baseJs + ", " + q(info.nomeQ) + ", " + q(supNomes) + ", [" + info.ifaces.map(function (i) { return i.js; }).join(", ") + "], " + q({ kind: info.kind, data: info.data, abstrata: info.abstrata, enum: info.enum, objeto: info.objeto, rt: info.baseRt || null, value: info.value, pac: info.arq && info.arq.ast.pacote || null }) + ");");
    // valor de um campo antes de o construtor chegar nele (como na JVM): null, 0, false
    if (info.kind !== "interface") Object.keys(info.props).forEach(function (n) {
      var pr = info.props[n], dc = pr.decl;
      if (!dc || (dc.k === "prop" && (dc.get || dc.set || dc.deleg || (dc.mods && dc.mods.lateinit)))) return;
      var tp = self.tipoDecl(pr.tipo);
      var dv = !tp ? null : tp.nul ? "null" : /^(Int|Short|Byte)$/.test(tp.n) ? "0" : tp.n === "Boolean" ? "false" : K.PRIMITIVOS[tp.n] && tp.n !== "String" ? null : "null";
      if (dv) out.push(C + ".prototype.p_" + jsId(n) + " = " + dv + ";");
    });
    var thisJs = "$this" + (++this.seq);
    var salvaThis = this.thisJs; this.thisJs = thisJs;
    var escBase = escFora || this.escopoTopo();
    // inner class: os membros da classe de fora ficam acessíveis por this.$fora
    if (d.mods.inner && info.dono) { escBase = new Escopo(escBase); escBase.rec = { js: thisJs + ".$fora", classe: info.dono, tipo: T(info.dono.nome) }; escBase.temRec = true; }
    var escC = new Escopo(escBase);
    escC.rec = { js: thisJs, classe: info, tipo: T(info.nome) };
    escC.temRec = true;
    escC.classe = info;
    // companion: membros acessíveis sem nome dentro da classe
    if (info.companion) { escC.companion = info.companion; }
    if (d.objCtor) this.erro("objects cannot have constructors.", d.objCtor.p, d.objCtor.f);
    d.corpo.forEach(function (m) {
      if (m.k !== "prop") return;
      var srcP = self.arqAtual.src;
      if (m.mut && m.deleg && m.deleg.k === "chamada" && m.deleg.cal.k === "id" && m.deleg.cal.nome === "lazy" && m.tipo) {
        var kb = srcP.lastIndexOf("by", m.deleg.p);
        self.erro("type 'Lazy<" + K.nomeT(self.tipoDecl(m.tipo)) + ">' has no method 'setValue(" + info.nome + ", KMutableProperty1<*, *>, " + K.nomeT(self.tipoDecl(m.tipo)) + ")', so it cannot serve as a delegate for var (read-write property).", kb >= 0 ? kb : m.deleg.p, (kb >= 0 ? kb : m.deleg.p) + 2);
      }
      if (m.mods && m.mods["const"] && !info.objeto) { var kq = srcP.indexOf("const", m.p); if (kq >= 0 && kq < m.pn) self.erro("const 'val' is only allowed on top level, in named objects, in companion objects or companion blocks.", kq, kq + 5); }
      if (info.kind === "interface" && m.init) self.erro("property initializers in interfaces are prohibited.", m.init.p, m.init.f);
      if (m.set && !m.mut) self.erro("a 'val' property cannot have a setter.", m.set.p, m.set.fcab || m.set.p + 3);
      if (m.set && m.set.ptipo && m.tipo && K.nomeT(self.tipoDecl(m.set.ptipo)) !== K.nomeT(self.tipoDecl(m.tipo))) self.erro("setter parameter type must be equal to the type of the property, i.e. '" + K.nomeT(self.tipoDecl(m.tipo)) + "'.", m.set.ptipo.p, m.set.ptipo.f);
      if (m.init && m.get && !m.get.decl && info.kind !== "interface") {
        var usaField = /\bfield\b/.test(srcP.slice(m.get.p, m.get.f || m.f)) || (m.set && !m.set.decl && /\bfield\b/.test(srcP.slice(m.set.p, m.f)));
        if (!usaField && !(m.set && m.set.decl)) self.erro("initializer is prohibited here because this property has no backing field.", m.init.p, m.init.f);
      }
    });
    if (info.data && d.prim) d.prim.forEach(function (p) { if (!p.prop && !p.vararg) self.erro("primary constructor of data class must only have property ('val' / 'var') parameters.", p.pn, p.tipo && p.tipo.f ? p.tipo.f : p.fn); });
    if (info.data) ["open", "abstract", "sealed", "inner"].forEach(function (md) {
      if (!d.mods[md]) return;
      var srcO = self.arqAtual.src, ko = srcO.indexOf(md, d.p), kd = srcO.indexOf("data", d.p);
      if (ko < 0 || kd < 0) return;
      if (ko < kd) { self.erro("modifier '" + md + "' is incompatible with 'data'.", ko, ko + md.length); self.erro("modifier 'data' is incompatible with '" + md + "'.", kd, kd + 4); }
      else { self.erro("modifier 'data' is incompatible with '" + md + "'.", kd, kd + 4); self.erro("modifier '" + md + "' is incompatible with 'data'.", ko, ko + md.length); }
    });
    if (info.data && d.prim && !d.prim.length) {
      var srcD = this.arqAtual.src, pa = srcD.indexOf("(", d.fn), pf = srcD.indexOf(")", pa);
      if (pa >= 0 && pf > pa) this.erro("data class must have at least one primary constructor parameter.", pa, pf + 1);
    }
    d.corpo.forEach(function (m) {
      if (m.k !== "prop" || !m.mods.lateinit) return;
      var srcL = self.arqAtual.src, kl = srcL.indexOf("lateinit", m.p);
      if (kl < 0 || kl > m.pn) return;
      var tl = self.tipoDecl(m.tipo);
      if (m.init) self.erro("'lateinit' modifier is not allowed on properties with initializer.", kl, kl + 8);
      else if (!m.mut) self.erro("'lateinit' modifier is allowed only on mutable properties.", kl, kl + 8);
      else if (tl && K.PRIMITIVOS[tl.n] && tl.n !== "String" && !tl.nul) self.erro("'lateinit' modifier is not allowed on properties of primitive types.", kl, kl + 8);
      else if (tl && tl.nul) self.erro("'lateinit' modifier is not allowed on properties of a type with nullable upper bound.", kl, kl + 8);
    });
    var temPrim = !!d.prim || !d.corpo.some(function (m) { return m.k === "ctor"; });
    var prim = d.prim || [];
    // ----- corpo de inicialização: propriedades e init na ordem -----
    // value class: o init roda em Email.constructor-impl (um quadro só na pilha)
    var fIni = this.novoFctx(K.$g.nomeJvm(info) + (info.value ? ".constructor-impl" : ".<init>"), false);
    var escI = new Escopo(escC); escI.fn = fIni;
    var paramsPrim = prim.map(function (p) { return "v_" + jsId(p.nome); });
    prim.forEach(function (p) {
      var tp = self.tipoDecl(p.tipo);
      if (p.vararg) tp = K.tipoVararg(tp);
      escI.def(p.nome, { k: "var", js: "v_" + jsId(p.nome), t: tp, mut: false, param: true, propVar: p.prop === "var" ? thisJs + ".p_" + jsId(p.nome) : null });
    });
    var linhasIni = [];
    prim.forEach(function (p) {
      if (p.def) { var de = self.exprTipada(p.def, escI, self.tipoDecl(p.tipo)); linhasIni.push("if (v_" + jsId(p.nome) + " === undefined) v_" + jsId(p.nome) + " = " + de.j + ";"); }
    });
    // chamada ao construtor da base
    var superCall = "";
    if (info.base || info.baseRt) {
      var argsS = (info.superArgs || []).map(function (a) { return self.expr(a.e, escI).j; });
      superCall = baseJs + ".prototype.$i.call(" + thisJs + (argsS.length ? ", " + argsS.join(", ") : "") + ");";
    }
    if (temPrim) linhasIni.push(superCall);
    prim.forEach(function (p) {
      if (p.prop) linhasIni.push(thisJs + ".p_" + jsId(p.nome) + " = v_" + jsId(p.nome) + ";");
    });
    // delegação de interface: class X(b: B) : I by b
    (info.delegacoes || []).forEach(function (dl) {
      var de = self.expr(dl.e, escI);
      var nomesI = [];
      (function junta(i) { if (!i) return; Object.keys(i.metodos).forEach(function (n) { nomesI.push("m_" + jsId(n)); }); Object.keys(i.props).forEach(function (n) { nomesI.push("p_" + jsId(n)); }); (i.ifaces || []).forEach(junta); })(dl.iface);
      linhasIni.push("$R.delegarInterface(" + thisJs + ", " + de.j + ", " + (dl.iface ? dl.iface.js : "null") + (dl.iface ? ", " + q(nomesI) : "") + ");");
    });
    var corpoIni = [];
    // propriedades com valor inicial ainda não alcançadas: ler antes dá "variable 'x' must be initialized."
    escI.pendentes = Object.create(null);
    d.corpo.forEach(function (m) { if (m.k === "prop" && m.init && !m.get && !m.deleg) escI.pendentes[m.nome] = m; });
    d.corpo.forEach(function (m) {
      if (m.k === "prop" && escI.pendentes[m.nome] === m) delete escI.pendentes[m.nome];
      if (m.k === "prop") {
        var pj = thisJs + ".p_" + jsId(m.nome);
        if (m.deleg) {
          var de = self.expr(m.deleg, escI);
          corpoIni.push(self.linhaJs(m) + thisJs + ".b_" + jsId(m.nome) + " = $R.delegado(" + de.j + ", " + thisJs + ", " + q(m.nome) + ");");
        } else if (m.init) {
          var tp = self.tipoDecl(m.tipo);
          var e = self.exprTipada(m.init, escI, tp);
          self.conferirTipo(e.t, tp, m.init, "initializer");
          if (!m.tipo) info.props[m.nome].tipoInf = e.t;
          if (m.get || m.set) corpoIni.push(self.linhaJs(m) + thisJs + ".b_" + jsId(m.nome) + " = " + e.j + ";");
          else corpoIni.push(self.linhaJs(m) + pj + " = " + e.j + ";");
        } else if (!m.get && !m.mods.abstract && !m.mods.lateinit && info.kind !== "interface" && !m.mods.override) {
          // propriedade sem valor inicial: o kotlinc exige
          if (!self.atribuidaNoInit(d, m.nome)) self.erro("property must be initialized or be abstract.", m.p, m.tipo && m.tipo.f ? m.tipo.f : m.fn);
        }
      } else if (m.k === "init") {
        var c = [];
        self.comandos(m.corpo.stmts, new Escopo(escI), c, null);
        corpoIni.push(c.join("\n"));
      }
    });
    out.push(C + ".prototype.$corpo = function (" + paramsPrim.join(", ") + ") {\nvar " + thisJs + " = this;\n" + (function () { var fx = self.novoFctx(fIni.nome, false); fx.temps = fIni.temps; fIni.temps = []; return self.envolverFn(fx, corpoIni.join("\n"), []); })() + "\n};");
    if (temPrim) {
      // chamada não virtual: o $corpo da filha não pode tomar o lugar do da mãe
      linhasIni.push(C + ".prototype.$corpo.call(" + [thisJs].concat(paramsPrim).join(", ") + ");");
      if (info.value && !fIni.temps.length) fIni.lambda = true;
      out.push(C + ".prototype.$i = function (" + paramsPrim.join(", ") + ") {\nvar " + thisJs + " = this;\n" + this.envolverFn(fIni, linhasIni.join("\n"), []) + "\n};");
      out.push(C + ".prototype.$i.$p = " + q(prim.map(function (p) { return p.nome; })) + ";" + (prim.some(function (p) { return p.vararg; }) ? C + ".prototype.$i.$va = " + prim.findIndex(function (p) { return p.vararg; }) + ";" : ""));
    }
    // construtores secundários
    var ctors = d.corpo.filter(function (m) { return m.k === "ctor"; });
    var nomesCtor = [];
    if (temPrim) nomesCtor.push({ js: "$i", params: prim });
    ctors.forEach(function (m, k) {
      m.params.forEach(function (p) { if (p.valSec) self.erro("'" + p.valSec.v + "' on secondary constructor parameter is prohibited.", p.valSec.p, p.valSec.f); });
      if (d.prim && !m.deleg && m.pc !== undefined) self.erro("primary constructor call expected.", m.pc, m.fp);
      var nj = "$i" + (k + 1);
      var fc = self.novoFctx(K.$g.nomeJvm(info) + ".<init>", false);
      var ec = new Escopo(escC); ec.fn = fc;
      var ps = m.params.map(function (p) { ec.def(p.nome, { k: "var", js: "v_" + jsId(p.nome), t: self.tipoDecl(p.tipo), mut: false, param: true }); return "v_" + jsId(p.nome); });
      var linhas = [];
      m.params.forEach(function (p) { if (p.def) linhas.push("if (v_" + jsId(p.nome) + " === undefined) v_" + jsId(p.nome) + " = " + self.expr(p.def, ec).j + ";"); });
      if (m.deleg && m.deleg.alvo === "this") {
        var as = self.argsPosicionais(m.deleg.args, ec, temPrim ? prim : null);
        linhas.push(C + ".prototype.$ini.call(" + thisJs + (as ? ", " + as : "") + ");");
      } else {
        if (m.deleg) { var as2 = m.deleg.args.map(function (a) { return self.expr(a.e, ec).j; }); linhas.push(baseJs + ".prototype.$ini.call(" + thisJs + (as2.length ? ", " + as2.join(", ") : "") + ");"); }
        else if (info.base || info.baseRt) linhas.push(superCall);
        linhas.push(C + ".prototype.$corpo.call(" + thisJs + ");");
      }
      if (m.corpo) self.comandos(m.corpo.stmts, ec, linhas, null);
      out.push(C + ".prototype." + nj + " = function (" + ps.join(", ") + ") {\nvar " + thisJs + " = this;\n" + self.envolverFn(fc, linhas.join("\n"), []) + "\n};");
      out.push(C + ".prototype." + nj + ".$p = " + q(m.params.map(function (p) { return p.nome; })) + ";");
      nomesCtor.push({ js: nj, params: m.params });
    });
    // $ini: escolhe o construtor (pelo número de argumentos e pelos tipos)
    if (nomesCtor.length === 1) out.push(C + ".prototype.$ini = " + C + ".prototype." + nomesCtor[0].js + ";");
    else if (nomesCtor.length > 1) {
      out.push(C + ".prototype.$ini = function () { return $R.despacharCtor(this, [" + nomesCtor.map(function (c) {
        var obrig = c.params.filter(function (p) { return !p.def && !p.vararg; }).length;
        return "[" + q(c.js) + ", " + obrig + ", " + (c.params.some(function (p) { return p.vararg; }) ? 999 : c.params.length) + ", " + q(c.params.map(function (p) { return p.tipo ? K.nomeT(self.tipoDecl(p.tipo)) : "Any?"; })) + "]";
      }).join(", ") + "], arguments, " + C + ".prototype); };");
    }
    info.ctors = nomesCtor;
    // propriedades com get/set, lateinit, delegadas
    d.corpo.forEach(function (m) {
      if (m.k !== "prop") return;
      var pn = "p_" + jsId(m.nome), bn = "b_" + jsId(m.nome);
      if (m.get || m.set || m.deleg || m.mods.lateinit) {
        var g, s;
        if (m.deleg) {
          g = "function () { return $R.delegGet(this." + bn + ", this, " + q(m.nome) + ", " + q(K.$g.nomeJvm(info) + ".get" + m.nome.charAt(0).toUpperCase() + m.nome.slice(1)) + ", " + q(info.arq ? info.arq.nome : "main.kt") + ", " + self.linha(m.p) + "); }";
          s = m.mut ? "function (v) { $R.delegSet(this." + bn + ", this, " + q(m.nome) + ", v); }" : null;
        } else if (m.mods.lateinit) {
          g = "function () { if (this." + bn + " === undefined) $R.lateinit(" + q(m.nome) + ", " + q(K.$g.nomeJvm(info) + ".get" + m.nome.charAt(0).toUpperCase() + m.nome.slice(1)) + ", " + q(info.arq ? info.arq.nome : "main.kt") + ", " + self.linha(m.p) + "); return this." + bn + "; }";
          s = "function (v) { this." + bn + " = v; }";
        } else {
          g = m.get && !m.get.decl ? self.acessor(m, m.get, escC, thisJs, info, false) : "function () { return this." + bn + "; }";
          s = m.set && !m.set.decl ? self.acessor(m, m.set, escC, thisJs, info, true) : (m.mut ? "function (v) { this." + bn + " = v; }" : null);
        }
        out.push("Object.defineProperty(" + C + ".prototype, " + q(pn) + ", { get: " + g + (s ? ", set: " + s : ", set: function (v) { this." + bn + " = v; }") + ", configurable: true });");
      }
    });
    // métodos
    Object.keys(info.metodos).forEach(function (n) {
      var ds = info.metodos[n];
      ds.forEach(function (m, k) {
        var srcM = self.arqAtual.src, ka = m.mods.abstract ? srcM.indexOf("abstract", m.p) : -1;
        if (ka > m.pn) ka = -1;
        if (m.mods.abstract && (m.corpo || m.expr) && ka >= 0) self.erro("function '" + n + "' with a body cannot be abstract.", ka, ka + 8);
        else if (m.mods.abstract && !info.abstrata && !info.enum && ka >= 0) self.erro("abstract function '" + n + "' in non-abstract class '" + info.nome + "'.", ka, ka + 8);
        else if (!m.corpo && !m.expr && !m.mods.abstract && info.kind !== "interface" && !m.mods.external) {
          var fimM = m.ret && m.ret.f ? m.ret.f : m.f;
          self.erro("function '" + n + "' without a body must be abstract.", m.p, fimM);
        }
        if (!m.corpo && !m.expr) return;
        var nj = "m_" + jsId(n) + (ds.length > 1 ? "$" + (k + 1) : "");
        m.jsm = nj;
        out.push(C + ".prototype." + nj + " = " + self.funcao(m, info, escC, "") + ";");
        out.push(C + ".prototype." + nj + ".$p = " + q(m.params.map(function (p) { return p.nome; })) + ";" + (m.mods.suspend ? C + ".prototype." + nj + ".$susp = true;" : ""));
      });
      if (ds.length > 1) {
        out.push(C + ".prototype.m_" + jsId(n) + " = function () { return $R.despachar([" + ds.filter(function (m) { return m.corpo || m.expr; }).map(function (m) {
          var obrig = m.params.filter(function (p) { return !p.def && !p.vararg; }).length;
          return "[" + C + ".prototype." + m.jsm + ", " + obrig + ", " + (m.params.some(function (p) { return p.vararg; }) ? 999 : m.params.length) + ", " + q(m.params.map(function (p) { return p.tipo ? K.nomeT(self.tipoDecl(p.tipo)) : "Any?"; })) + "]";
        }).join(", ") + "], this, arguments); };");
      }
    });
    // duas interfaces com corpo para o mesmo método: a classe tem de sobrescrever
    if (info.kind !== "interface" && info.ifaces.length > 1) {
      var donos = Object.create(null);
      info.ifaces.forEach(function (i) {
        (function junta(x, vis) { if (vis.indexOf(x) >= 0) return; vis.push(x); Object.keys(x.metodos).forEach(function (n) { if (x.metodos[n].some(function (m) { return m.corpo || m.expr; })) { donos[n] = donos[n] || []; if (donos[n].indexOf(i) < 0) donos[n].push(i); } }); x.ifaces.forEach(function (y) { junta(y, vis); }); })(i, []);
      });
      Object.keys(donos).forEach(function (n) {
        if (donos[n].length < 2) return;
        var tem = (function t(c) { return !!c && ((c.metodos[n] && c.metodos[n].some(function (m) { return m.corpo || m.expr; })) || t(c.base)); })(info);
        if (!tem) self.erro("class '" + info.nome + "' must override '" + n + "' because it inherits multiple interface methods for it.", d.pk !== undefined ? d.pk : d.p, d.fn);
      });
    }
    // classe concreta precisa implementar os membros abstratos
    if (!info.abstrata && info.kind !== "interface") this.conferirAbstratos(info);
    this.conferirOverrides(info);
    // fábricas
    if (info.objeto) {
      out.push("var O_" + C + " = null; function o_" + C + "() { if (!O_" + C + ") { O_" + C + " = new " + C + "(); O_" + C + ".$ini(); } return O_" + C + "; }");
      out.push(C + ".$obj = o_" + C + ";");
    } else if (info.enum) {
      var entradas = d.entradas || [];
      var linhas = [];
      entradas.forEach(function (en, k) {
        var cls = C;
        if (en.corpo) {
          var sub = { nome: info.nome, nomeQ: info.nomeQ + "$" + en.nome, js: C + "$" + jsId(en.nome), decl: { supers: [], corpo: en.corpo, mods: {}, entradas: [], prim: null, kind: "class" }, kind: "class", arq: info.arq, props: Object.create(null), metodos: Object.create(null), aninhadas: Object.create(null), base: info, ifaces: [], superArgs: [], companion: null, abstrata: false, aberta: false };
          en.corpo.forEach(function (m) { if (m.k === "fun") (sub.metodos[m.nome] = sub.metodos[m.nome] || []).push(m); else if (m.k === "prop") sub.props[m.nome] = { nome: m.nome, mut: m.mut, tipo: m.tipo, decl: m, dono: sub }; });
          sub.decl.prim = null;
          out.push("function " + sub.js + "() {}");
          out.push("$R.classe(" + sub.js + ", " + C + ", " + q(info.nomeQ) + ", " + q(supNomes) + ", [], {kind:\"class\", enum: true});");
          // corpo da entrada: só métodos e propriedades simples
          var thisE = "$this" + (++self.seq);
          var escE = new Escopo(escC); escE.rec = { js: thisE, classe: sub, tipo: T(info.nome) };
          var salva2 = self.thisJs; self.thisJs = thisE;
          Object.keys(sub.metodos).forEach(function (n) { sub.metodos[n].forEach(function (m) { out.push(sub.js + ".prototype.m_" + jsId(n) + " = " + self.funcao(m, sub, escE, "") + ";"); }); });
          self.thisJs = salva2;
          cls = sub.js;
        }
        var args = en.args ? self.argsPosicionais(en.args, escC, prim.length ? prim : null) : "";
        linhas.push("$R.entradaEnum(E_" + C + ", " + cls + ", " + q(en.nome) + ", " + k + ", [" + args + "]);");
      });
      out.push("var E_" + C + " = null; function e_" + C + "() { if (!E_" + C + ") { E_" + C + " = []; " + linhas.join(" ") + " } return E_" + C + "; }");
      out.push(C + ".$entradas = e_" + C + ";");
    } else if (info.kind !== "interface") {
      out.push("function n_" + C + "() { var o = new " + C + "(); o.$ini.apply(o, arguments); return o; }");
      out.push(C + ".$novo = n_" + C + ";");
      if (info.inner) out.push("function nf_" + C + "(fora) { return function () { var o = new " + C + "(); o.$fora = fora; o.$ini.apply(o, arguments); return o; }; }");
    }
    // data class: toString, equals, hashCode, copy, componentN
    if (info.data || info.value) {
      var ps = prim.filter(function (p) { return p.prop; }).map(function (p) { return p.nome; });
      out.push("$R.dataClass(" + C + ", " + q(info.nome) + ", " + q(ps) + ");");
      if (info.objeto && !info.metodos.toString) out.push(C + ".prototype.m_toString = function () { return " + q(info.nome) + "; };");
    }
    this.thisJs = salvaThis;
  };
  G.linhaJs = function (n) { return "$f.l = " + this.linha(n.p) + "; "; };
  G.acessor = function (m, ac, escC, thisJs, info, ehSet) {
    var fc = this.novoFctx(K.$g.nomeJvm(info) + "." + (ehSet ? "set" : "get") + m.nome.charAt(0).toUpperCase() + m.nome.slice(1), false);
    var esc = new Escopo(escC); esc.fn = fc;
    esc.def("field", { k: "var", js: thisJs + ".b_" + jsId(m.nome), t: this.tipoDecl(m.tipo), mut: true, campo: true });
    var corpo = [];
    var param = "";
    if (ehSet) { param = "v_" + jsId(ac.param); esc.def(ac.param, { k: "var", js: param, t: this.tipoDecl(m.tipo), mut: false }); }
    if (ac.expr) { if (ehSet) corpo.push(this.expr(ac.expr, esc).j + ";"); else this.destino(ac.expr, esc, { k: "return" }, corpo); }
    else if (ac.corpo) this.comandos(ac.corpo.stmts, esc, corpo, null);
    return "function (" + param + ") {\nvar " + thisJs + " = this;\n" + this.envolverFn(fc, corpo.join("\n"), []) + "\n}";
  };
  G.atribuidaNoInit = function (d, nome) {
    var achou = false;
    function varre(x) {
      if (!x || achou || typeof x !== "object") return;
      if (Array.isArray(x)) { x.forEach(varre); return; }
      if (x.k === "atrib" && ((x.alvo.k === "id" && x.alvo.nome === nome) || (x.alvo.k === "membro" && x.alvo.e.k === "this" && x.alvo.nome === nome))) { achou = true; return; }
      for (var k in x) if (k !== "dono" && k !== "arq" && k !== "info" && x[k] && typeof x[k] === "object") varre(x[k]);
    }
    d.corpo.forEach(function (m) { if (m.k === "init" || m.k === "ctor") varre(m.corpo); });
    return achou;
  };
  // valor que o kotlinc aceita num const val: literais, operações entre eles e outros const val
  G.ehConstante = function (e) {
    var self = this;
    if (!e) return false;
    if (/^(num|bool|char|null)$/.test(e.k)) return true;
    if (e.k === "str") return !(e.partes || []).some(function (p) { return typeof p !== "string" && !(p && p.k === "str") && !self.ehConstante(p.e || p); });
    if (e.k === "un") return this.ehConstante(e.e);
    if (e.k === "bin") return this.ehConstante(e.a) && this.ehConstante(e.b);
    if (e.k === "id") { var p = this.props[e.nome]; return !!(p && p.mods && p.mods["const"]); }
    if (e.k === "membro") return true; // Classe.CONST, Int.MAX_VALUE…
    return false;
  };
  // override faltando ou em membro final (só métodos; as mensagens do kotlinc 2.5)
  var DE_ANY = { toString: 0, hashCode: 0, equals: 1 };
  G.conferirOverrides = function (info) {
    var self = this;
    // propriedades: val repetido na filha sem override; var da mãe sobrescrito por val
    Object.keys(info.props).forEach(function (n) {
      var pr = info.props[n], dcl = pr.decl;
      if (!dcl || info.enum) return;
      var achouP = null, donoP = null;
      (function busca(i) { if (!i || achouP) return; if (i.props[n]) { achouP = i.props[n]; donoP = i; return; } busca(i.base); (i.ifaces || []).forEach(busca); })(info.base);
      if (!achouP) (info.ifaces || []).forEach(function (i) { if (!achouP && i.props[n]) { achouP = i.props[n]; donoP = i; } });
      if (!achouP || achouP.privado) return;
      var pn = dcl.pn !== undefined ? dcl.pn : dcl.p, fn = dcl.fn !== undefined ? dcl.fn : pn + n.length;
      if (!pr.override && !(dcl.mods && dcl.mods.override)) { if (dcl.k === "prop" || pr.prim) self.erro("'" + n + "' hides member of supertype '" + donoP.nome + "' and needs an 'override' modifier.", pn, fn); return; }
      if (achouP.mut && !pr.mut) {
        var srcV = self.arqAtual.src, pv = srcV.lastIndexOf("val", pn);
        var tpm = self.tipoDecl(achouP.tipo), tpf = self.tipoDecl(pr.tipo) || tpm;
        if (pv >= 0 && pv >= dcl.p) self.erro("'var' property 'var " + n + (tpm ? ": " + K.nomeT(tpm) : "") + "' defined in '" + donoP.nome + "' cannot be overridden by 'val' property 'val " + n + (tpf ? ": " + K.nomeT(tpf) : "") + "'.", pv, pv + 3);
      }
    });
    Object.keys(info.metodos).forEach(function (n) {
      info.metodos[n].forEach(function (m) {
        var achou = null, dono = null;
        (function busca(i) {
          if (!i || achou) return;
          var ms = i.metodos[n];
          var c = ms && ms.filter(function (x) { return x.params.length === m.params.length; })[0];
          if (c) { achou = c; dono = i; return; }
          busca(i.base); (i.ifaces || []).forEach(busca);
        })(info.base);
        if (!achou) (info.ifaces || []).forEach(function (i) { if (!achou) { var ms = i.metodos[n]; var c = ms && ms.filter(function (x) { return x.params.length === m.params.length; })[0]; if (c) { achou = c; dono = i; } } });
        var assinAny = Object.prototype.hasOwnProperty.call(DE_ANY, n) && DE_ANY[n] === m.params.length && (n !== "equals" || (m.params[0].tipo && m.params[0].tipo.n === "Any" && m.params[0].tipo.nul));
        if (!achou && Object.prototype.hasOwnProperty.call(DE_ANY, n) && m.mods.override && !assinAny && !info.baseRt) {
          var srcE = self.arqAtual.src, poE = srcE.indexOf("override", m.p);
          if (poE < 0 || poE > m.pn) poE = m.p;
          self.erro("'" + n + "' overrides nothing. Potential signatures for overriding:\n" + (n === "equals" ? "fun equals(other: Any?): Boolean" : n === "hashCode" ? "fun hashCode(): Int" : "fun toString(): String"), poE, poE + 8);
          return;
        }
        if (!achou && assinAny && m.mods.override && m.ret && !m.mods.$x) {
          var retAny = { equals: "Boolean", hashCode: "Int", toString: "String" }[n];
          var rt0 = self.tipoDecl(m.ret);
          if (rt0 && K.nomeT(rt0) !== retAny) self.erro("return type of '" + self.assinatura(m, null) + "' is not a subtype of the return type of the overridden member 'fun " + n + "(" + (n === "equals" ? "other: Any?" : "") + "): " + retAny + "' defined in 'kotlin.Any'.", m.ret.p, m.ret.f);
        }
        if (!achou && assinAny && !m.mods.override) {
          self.erro("'" + n + "' hides member of supertype 'Any' and needs an 'override' modifier.", m.pn, m.fn); return;
        }
        if (!achou) {
          // override de algo que a mãe não tem (só quando todos os supertipos são do programa)
          var todosDoPrograma = !info.baseRt && info.decl.supers.every(function (s) { return self.classes[s.tipo.n]; }) && !info.decl.anon;
          var temNome = (function tem(i) { if (!i) return false; if (i.metodos[n] || i.props[n]) return true; if (i.baseRt) return true; return tem(i.base) || (i.ifaces || []).some(tem); })(info.base) || (info.ifaces || []).some(function (i) { return i.metodos[n] || i.props[n]; });
          if (m.mods.override && todosDoPrograma && !temNome && !Object.prototype.hasOwnProperty.call(DE_ANY, n) && !info.enum && !(info.decl.mods && info.decl.mods.enum)) {
            var src0 = self.arqAtual.src, po0 = src0.indexOf("override", m.p);
            if (po0 < 0 || po0 > m.pn) po0 = m.p;
            self.erro("'" + n + "' overrides nothing.", po0, po0 + 8);
          }
          return;
        }
        if (achou.mods.private) return;
        if (m.mods.override && m.ret && achou.ret) {
          var rf = self.tipoDecl(m.ret), rm = self.tipoDecl(achou.ret);
          if (rf && rm && !K.atribuivel(rf, rm, self.classes) && rf.n.length > 1 && rm.n.length > 1) self.erro("return type of '" + self.assinatura(m, null) + "' is not a subtype of the return type of the overridden member '" + self.assinatura(achou, null) + "' defined in '" + dono.nome + "'.", m.ret.p, m.ret.f);
        }
        var abrivel = !achou.mods.final && (dono.kind === "interface" || achou.mods.open || achou.mods.abstract || achou.mods.override);
        if (!m.mods.override) self.erro("'" + n + "' hides member of supertype '" + dono.nome + "' and needs an 'override' modifier.", m.pn, m.fn);
        else if (m.mods.override && !abrivel) {
          var src = self.arqAtual.src, po = src.indexOf("override", m.p);
          if (po < 0 || po > m.pn) po = m.p;
          self.erro("'" + n + "' in '" + dono.nome + "' is final and cannot be overridden.", po, po + 8);
        }
      });
    });
  };
  G.conferirAbstratos = function (info) {
    var self = this;
    var abstratos = [];
    function junta(i, visto) {
      if (visto.indexOf(i) >= 0) return; visto.push(i);
      Object.keys(i.metodos).forEach(function (n) { i.metodos[n].forEach(function (m) { if ((m.mods.abstract || (i.kind === "interface" && !m.corpo && !m.expr))) abstratos.push({ nome: n, d: m, dono: i, k: "fun" }); }); });
      Object.keys(i.props).forEach(function (n) { var p = i.props[n]; if (p.decl && p.decl.k === "prop" && (p.decl.mods.abstract || (i.kind === "interface" && !p.decl.get && !p.decl.init))) abstratos.push({ nome: n, d: p.decl, dono: i, k: "prop" }); });
      if (i.base) junta(i.base, visto);
      i.ifaces.forEach(function (x) { junta(x, visto); });
    }
    if (info.base) junta(info.base, []);
    info.ifaces.forEach(function (x) { junta(x, []); });
    if (info.delegacoes) return;
    abstratos.forEach(function (a) {
      // implementado na própria classe ou numa base concreta?
      var impl = (function procura(i) {
        if (!i) return false;
        if (a.k === "fun" && i.metodos[a.nome] && i.metodos[a.nome].some(function (m) { return m.corpo || m.expr; })) return true;
        if (a.k === "prop" && i.props[a.nome] && i.props[a.nome].decl !== a.d && !(i.props[a.nome].decl.mods && i.props[a.nome].decl.mods.abstract)) return true;
        if (i.ifaces.some(function (x) { return x !== a.dono && x.metodos[a.nome] && x.metodos[a.nome].some(function (m) { return m.corpo || m.expr; }); })) return true;
        return procura(i.base);
      })(info);
      if (!impl) {
        var d = info.decl;
        var oque = info.objeto ? "Object '" + info.nome + "'" : "Class '" + info.nome + "'";
        var assin = a.k === "fun" ? "fun " + a.nome + "(" + a.d.params.map(function (p) { return p.nome + ": " + K.nomeT(p.tipo); }).join(", ") + "): " + (a.d.ret ? K.nomeT(a.d.ret) : "Unit")
          : (a.d.mut ? "var " : "val ") + a.nome + ": " + K.nomeT(a.d.tipo);
        if (info.$abstratoFeito) return; info.$abstratoFeito = true;
        var ini = d.p; var srcA = self.arqAtual.src; var kc = srcA.indexOf(info.objeto ? "object" : "class", d.p); if (kc >= 0 && kc < d.pn) ini = kc;
        self.erro(oque.charAt(0).toLowerCase() + oque.slice(1) + " is not abstract and does not implement abstract " + (a.dono && a.dono.kind !== "interface" ? "base class " : "") + "member:\n" + assin, ini, d.fn);
      }
    });
  };

  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));

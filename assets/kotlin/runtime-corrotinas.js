/* =====================================================================
   runtime-corrotinas.js — kotlinx.coroutines do editor.
   Cada corrotina é um gerador do JavaScript (o gerador transforma
   funções suspend e lambdas de corrotina em function*). Um laço de
   eventos de UMA thread, como o do runBlocking (BlockingEventLoop):
   fila FIFO de tarefas prontas + temporizadores em TEMPO VIRTUAL
   (delay não espera de verdade; o relógio pula para o próximo).
   Jobs com a concorrência estruturada do kotlinx: pai espera os filhos,
   filho que falha cancela o pai, cancelamento nos pontos de suspensão,
   coroutineScope/withTimeout/supervisorScope, async/await, Flow frio.
   ===================================================================== */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  K.globais("thread runBlocking launch async delay coroutineScope supervisorScope withContext withTimeout withTimeoutOrNull awaitAll joinAll yield flow flowOf emptyFlow channelFlow Channel CoroutineScope Job SupervisorJob CompletableDeferred CoroutineName CoroutineExceptionHandler MutableStateFlow MutableSharedFlow currentCoroutineContext ensureActive produce Mutex runCatching");
  ["Dispatchers", "GlobalScope", "CoroutineStart", "NonCancellable", "Result"].forEach(function (n) { K.OBJ_GLOBAIS[n] = 1; });
  K.IMPORTS = K.IMPORTS || {};
  [["CoroutineName", "kotlinx.coroutines"], ["currentCoroutineContext", "kotlinx.coroutines"], ["produce", "kotlinx.coroutines.channels"], ["CoroutineStart", "kotlinx.coroutines"], ["NonCancellable", "kotlinx.coroutines"],
   ["emptyFlow", "kotlinx.coroutines.flow"], ["CompletableDeferred", "kotlinx.coroutines"], ["Mutex", "kotlinx.coroutines.sync"], ["channelFlow", "kotlinx.coroutines.flow"], ["MutableSharedFlow", "kotlinx.coroutines.flow"], ["Mutex", "kotlinx.coroutines.sync"], ["withLock", null]].forEach(function (p) { if (!(p[0] in K.IMPORTS)) K.IMPORTS[p[0]] = p[1]; });

  K.instalar(function (R, ctx, X) {
    var B = R.B, KC = R.K, KObj = X.KObj, novaExc = X.novaExc, str = X.str, Unit = R.Unit;

    function ehGerador(x) { return !!x && typeof x === "object" && typeof x.next === "function" && typeof x.throw === "function" && typeof x[Symbol.iterator] === "function"; }
    // o resultado de uma chamada dentro de corrotina: gerador = função suspend (espera); senão o valor
    R.esperarSusp = function* (x) { if (ehGerador(x)) return yield* x; return x; };
    var aw = R.esperarSusp;
    function ms(v) { if (typeof v === "bigint") return Number(v); if (v && v.$duracaoMs !== undefined) return v.$duracaoMs; if (v && typeof v === "object" && "v" in v) return v.v; return Number(v); }

    /* ---------- o laço de eventos ---------- */
    var fila = [], cab = 0;           // tarefas prontas: {fio, v, e, canc}
    var timers = [], seqT = 0;        // ordenados por (t, s)
    var atual = null;                 // fio (corrotina) em execução
    var LIMITE_VIRTUAL = 10000;       // o limite do editor (10 s): passou disso, o programa "travou"
    function agendar(fio, v, e, canc, s) { fila.push({ fio: fio, v: v, e: e, canc: canc, s: s || null }); }
    function agora() { return R.relogioVirtual; }
    function timer(t, fn) {
      var o = { t: agora() + Math.max(0, t), s: ++seqT, fn: fn, morto: false };
      var i = timers.length;
      while (i > 0 && (timers[i - 1].t > o.t || (timers[i - 1].t === o.t && timers[i - 1].s > o.s))) i--;
      timers.splice(i, 0, o);
      return o;
    }
    function proxTimer() { while (timers.length && timers[0].morto) timers.shift(); return timers.length ? timers.shift() : null; }
    function travou() {
      // nada para rodar e o runBlocking não acabou (ou o tempo virtual passou do limite): no Kotlin real
      // o programa ficaria parado até o limite de tempo do editor
      if (ctx.limite) ctx.limite();
      R.parar();
      throw new X.Sinal("parado");
    }
    function laco(pronto) {
      while (!pronto()) {
        R.passo();
        if (cab < fila.length) {
          var it = fila[cab++];
          if (cab > 512 && cab * 2 > fila.length) { fila = fila.slice(cab); cab = 0; }
          passo(it.fio, it.v, it.e, it.canc, it.s);
          continue;
        }
        var t = proxTimer();
        if (!t) travou();
        if (t.t > R.relogioVirtual) R.relogioVirtual = t.t;
        if (R.relogioVirtual > LIMITE_VIRTUAL + 50) travou();
        t.fn();
      }
    }
    R.coLaco = laco;

    /* ---------- fio = uma pilha de execução (launch/async/runBlocking) ---------- */
    function Fio(job, bloco, rec) {
      this.job = job; this.jobs = [job]; this.bloco = bloco; this.rec = rec; this.gen = null;
      this.quadros = []; this.susp = null; this.fim = false; this.iniciado = false; this.thread = "main";
    }
    Fio.prototype.jobAtual = function () { return this.jobs[this.jobs.length - 1]; };
    function passo(fio, v, e, canc, s) {
      if (fio.fim) return;
      var job = fio.jobAtual();
      if (!fio.iniciado) {
        fio.iniciado = true;
        if (job.cancelando) { fio.fim = true; job.corpoAcabou(undefined, job.excCancel); return; }
        var bloco = fio.bloco, rec = fio.rec;
        fio.gen = (function* () { return yield* aw(bloco(rec)); })();
        fio.$r0 = -1;
      } else {
        if (!e && canc && job.cancelando) e = s && s.trocarExc ? s.trocarExc(job.excCancel) : job.excCancel;
        fio.$r0 = fio.quadros.length - 1;
      }
      fio.$porTimer = !!(s && s.timer);
      var anterior = atual; atual = fio;
      var pilha = R.pilha, base = pilha.length;
      fio.$base = base;
      for (var i = 0; i < fio.quadros.length; i++) pilha.push(fio.quadros[i]);
      fio.quadros = [];
      var r, exc = null, erro = false;
      try { r = e ? fio.gen.throw(e) : fio.gen.next(v); }
      catch (ex) { erro = true; exc = ex; }
      fio.quadros = pilha.length > base ? pilha.splice(base) : [];
      atual = anterior;
      if (erro) {
        if (!(exc instanceof R.Throwable)) exc = R.exc(exc); // Sinal (exit, parado) e erros internos passam direto
        fio.fim = true; fio.quadros = [];
        fio.job.corpoAcabou(undefined, exc);
        return;
      }
      if (r.done) { fio.fim = true; fio.quadros = []; fio.job.corpoAcabou(r.value, null); return; }
      var s = r.value;
      if (!s || !s.$susp) throw new Error("corrotina: suspensão desconhecida");
      suspender(fio, s);
    }
    function suspender(fio, s) {
      var feito = false;
      fio.susp = s;
      s.retomar = function (v, e) { if (feito) return; feito = true; if (fio.susp === s) fio.susp = null; agendar(fio, v, e, s.canc, s); };
      s.desfazer = s.reg(s.retomar) || null;
    }
    // ponto de suspensão: reg(retomar) registra quem acorda; devolve como desfazer
    function susp(reg, naoCanc) { return { $susp: true, reg: reg, canc: !naoCanc }; }
    function acordarCancelado(fio, exc) {
      var s = fio.susp;
      if (!s || !s.canc) return;
      if (s.desfazer) s.desfazer();
      s.retomar(undefined, s.trocarExc ? s.trocarExc(exc) : exc);
    }
    // a pilha (stack trace) de uma exceção criada dentro de corrotina, como a da JVM: só os quadros
    // desde a última retomada (os de baixo estão suspensos), a continuação, o laço do kotlinx e o main
    var NAT_INICIO = ["kotlin.coroutines.jvm.internal.BaseContinuationImpl.resumeWith|ContinuationImpl.kt|34", "kotlinx.coroutines.DispatchedTask.run|DispatchedTask.kt|100"];
    var NAT_TIMER = ["kotlin.coroutines.jvm.internal.BaseContinuationImpl.resumeWith|ContinuationImpl.kt|34", "kotlinx.coroutines.DispatchedTaskKt.resume|DispatchedTask.kt|233", "kotlinx.coroutines.DispatchedTaskKt.dispatch|DispatchedTask.kt|152",
      "kotlinx.coroutines.CancellableContinuationImpl.dispatchResume|CancellableContinuationImpl.kt|470", "kotlinx.coroutines.CancellableContinuationImpl.resumeImpl$kotlinx_coroutines_core|CancellableContinuationImpl.kt|504",
      "kotlinx.coroutines.CancellableContinuationImpl.resumeImpl$kotlinx_coroutines_core$default|CancellableContinuationImpl.kt|493", "kotlinx.coroutines.CancellableContinuationImpl.resumeUndispatched|CancellableContinuationImpl.kt|596",
      "kotlinx.coroutines.EventLoopImplBase$DelayedResumeTask.run|EventLoop.common.kt|490"];
    var NAT_LACO = ["kotlinx.coroutines.EventLoopImplBase.processNextEvent|EventLoop.common.kt|256", "kotlinx.coroutines.BlockingCoroutine.joinBlocking|Builders.kt|54", "kotlinx.coroutines.BuildersKt__BuildersKt.runBlockingImpl|Builders.kt|30",
      "kotlinx.coroutines.BuildersKt.runBlockingImpl|Unknown Source|0", "kotlinx.coroutines.BuildersKt__Builders_concurrentKt.runBlockingK|Builders.concurrent.kt|172", "kotlinx.coroutines.BuildersKt.runBlockingK|Unknown Source|0",
      "kotlinx.coroutines.BuildersKt__Builders_concurrentKt.runBlockingK$default|Builders.concurrent.kt|157", "kotlinx.coroutines.BuildersKt.runBlockingK$default|Unknown Source|0"];
    var NAT_TIMEOUT = ["kotlinx.coroutines.TimeoutKt.TimeoutCancellationException|Timeout.kt|281", "kotlinx.coroutines.TimeoutCoroutine.run|Timeout.kt|243", "kotlinx.coroutines.EventLoopImplBase$DelayedRunnableTask.run|EventLoop.common.kt|498",
      "kotlinx.coroutines.EventLoopImplBase.processNextEvent|EventLoop.common.kt|256", "kotlinx.coroutines.DefaultExecutor.run|DefaultExecutor.kt|105", "java.base/java.lang.Thread.run|Thread.java|1474"];
    function nat(l) { var p = l.split("|"); return { n: p[0], a: p[1], l: +p[2] }; }
    var fotoTimeout = false;
    R.coFoto = function () {
      if (fotoTimeout) return NAT_TIMEOUT.map(nat);
      if (!atual || atual.$base === undefined) return null;
      var fio = atual, pilha = R.pilha, base = fio.$base, topo = pilha.length - 1;
      if (topo < base) return null;
      var r0 = fio.$r0, rc = r0 < 0 ? 0 : Math.min(r0, topo - base);
      var out = [], i;
      for (i = topo; i >= base + rc; i--) out.push({ n: pilha[i].n, a: pilha[i].a, l: pilha[i].l });
      if (r0 >= 0) { var fr = pilha[base + rc]; if (!/\.invokeSuspend$/.test(fr.n)) out.push({ n: fr.n.replace(/\.([^.]*)$/, function (m, x) { return "$" + x + "$1"; }) + ".invokeSuspend", a: fr.a, l: 0 }); }
      (fio.$porTimer ? NAT_TIMER : NAT_INICIO).concat(NAT_LACO).forEach(function (l) { out.push(nat(l)); });
      for (i = base - 1; i >= 0; i--) out.push({ n: pilha[i].n, a: pilha[i].a, l: pilha[i].l });
      return out;
    };
    function verificarCancel() {
      if (!atual) return;
      var j = atual.jobAtual();
      if (j.cancelando) throw j.excCancel;
    }
    R.coVerificar = verificarCancel;

    /* ---------- exceções do kotlinx ---------- */
    function excCancel(msg, causa) {
      var e = novaExc("JobCancellationException", msg, causa === undefined ? null : causa);
      return e;
    }
    function ehCancel(e) { return e instanceof R.Throwable && R.is(e, "CancellationException"); }

    /* ---------- Job ---------- */
    var NOMES_JOB = { BlockingCoroutine: 1, StandaloneCoroutine: 1, DeferredCoroutine: 1, ScopeCoroutine: 1, TimeoutCoroutine: 1, SupervisorCoroutine: 1, DispatchedCoroutine: 1, JobImpl: 1, LazyStandaloneCoroutine: 1, LazyDeferredCoroutine: 1, SupervisorJobImpl: 1, ProducerCoroutine: 1 };
    function Job() {}
    R.classe(Job, null, "Job", ["Job", "CoroutineScope", "Deferred", "CoroutineContext", "CompletableJob", "CompletableDeferred"], [], {});
    Job.prototype.$nomeJava = "kotlinx.coroutines.Job";
    function novoJob(tipo, pai, op) {
      var j = new Job();
      j.tipo = tipo; j.pai = pai || null; j.filhos = []; j.estado = "ativo"; j.cancelando = false; j.excCancel = null; j.causaFalha = null;
      j.corpoFeito = false; j.resultado = undefined; j.excFinal = null; j.ouvintes = []; j.supervisor = false; j.escopo = false; j.fio = null; j.contexto = {};
      if (op) for (var k in op) j[k] = op[k];
      if (pai) {
        j.contexto = Object.assign({}, pai.contexto, j.contexto);
        if (pai.estado === "concluido" || pai.cancelando) { j.filhos = []; pai.filhos.push(j); if (pai.cancelando) j.cancelar(excCancel("Parent job is Cancelling", pai.causaFalha)); }
        else pai.filhos.push(j);
      }
      return j;
    }
    Job.prototype.estadoTxt = function () { return this.estado === "concluido" ? (this.cancelando ? "Cancelled" : "Completed") : this.cancelando ? "Cancelling" : this.estado === "completando" ? "Completing" : this.preguicoso && !this.fio.iniciado && !this.comecou ? "New" : "Active"; };
    Job.prototype.m_toString = function () {
      var nome = this.contexto.nome ? "\"" + this.contexto.nome + "\":" : "";
      return nome + this.tipo + "{" + this.estadoTxt() + "}@" + (R.hashIdent(this) >>> 0).toString(16);
    };
    Job.prototype.corpoAcabou = function (v, exc) {
      if (this.corpoFeito) return;
      this.corpoFeito = true; this.resultado = v;
      if (exc) {
        if (ehCancel(exc)) { if (!this.cancelando) this.cancelar(exc); }
        else this.falhar(exc);
      } else if (this.completar) { this.completar(); }
      this.tentarConcluir();
    };
    Job.prototype.falhar = function (exc) {
      if (!this.causaFalha) this.causaFalha = exc;
      this.cancelar(exc);
    };
    // cancela o job e os filhos; acorda o corpo suspenso (se estiver num ponto cancelável)
    Job.prototype.cancelar = function (exc) {
      if (this.estado === "concluido") return false;
      if (!this.cancelando) {
        this.cancelando = true;
        this.excCancel = ehCancel(exc) ? exc : excCancel(this.tipo + " is cancelling", exc || null);
        var pai = this;
        this.filhos.slice().forEach(function (f) { if (f.estado !== "concluido") f.cancelar(excCancel("Parent job is Cancelling", pai.causaFalha || pai.excCancel)); });
        if (this.fio && this.fio.iniciado && !this.fio.fim && this.fio.jobAtual() === this) acordarCancelado(this.fio, this.excCancel);
        if (this.aoCancelar) this.aoCancelar();
      }
      this.tentarConcluir();
      return true;
    };
    Job.prototype.filhoAcabou = function (f) {
      var e = f.excFinal;
      if (e && !ehCancel(e) && !f.escopo) {
        if (!this.supervisor) this.falhar(e);
        else if (f.tipo !== "DeferredCoroutine") naoTratada(f, e);
      }
      this.tentarConcluir();
    };
    Job.prototype.tentarConcluir = function () {
      if (!this.corpoFeito || this.estado === "concluido") return;
      for (var i = 0; i < this.filhos.length; i++) {
        var f = this.filhos[i];
        if (f.estado !== "concluido") {
          this.estado = "completando";
          if (!f.$paiEspera) { var self = this; f.$paiEspera = true; f.ouvintes.push(function () { self.tentarConcluir(); }); }
          return;
        }
      }
      this.estado = "concluido";
      this.excFinal = this.causaFalha || (this.cancelando ? this.excCancel : null);
      if (this.pai) this.pai.filhoAcabou(this);
      else if (this.causaFalha && !this.escopo && this.tipo !== "DeferredCoroutine" && this.tipo !== "BlockingCoroutine" && !this.semPai) naoTratada(this, this.causaFalha);
      var ouv = this.ouvintes; this.ouvintes = [];
      for (var k = 0; k < ouv.length; k++) ouv[k](this);
    };
    function naoTratada(job, e) {
      // o CoroutineExceptionHandler do contexto, ou o padrão (imprime como uma exceção da thread)
      for (var j = job; j; j = j.pai) if (j.contexto && j.contexto.handler) { var h = j.contexto.handler; R.call(h, j.contexto, e); return; }
      ctx.escrever("err", "Exception in thread \"" + (job.fio && job.fio.thread || "main") + "\" " + R.textoPilha(e) + "\tSuppressed: kotlinx.coroutines.internal.DiagnosticCoroutineContextException: [" + job.tipo + "{Cancelling}@" + (R.hashIdent(job) >>> 0).toString(16) + ", BlockingEventLoop@" + (R.hashIdent(raizLaco) >>> 0).toString(16) + "]\n");
    }
    var raizLaco = new KObj();
    function esperarJob(job) {
      return susp(function (ret) {
        var f = function () { ret(Unit); };
        job.ouvintes.push(f);
        return function () { var i = job.ouvintes.indexOf(f); if (i >= 0) job.ouvintes.splice(i, 1); };
      });
    }
    Object.defineProperty(Job.prototype, "p_isActive", { get: function () { return this.estado !== "concluido" && !this.cancelando && !(this.preguicoso && !this.comecou); } });
    Object.defineProperty(Job.prototype, "p_isCompleted", { get: function () { return this.estado === "concluido"; } });
    Object.defineProperty(Job.prototype, "p_isCancelled", { get: function () { return this.cancelando; } });
    Object.defineProperty(Job.prototype, "p_coroutineContext", { get: function () { return this; } });
    Object.defineProperty(Job.prototype, "p_job", { get: function () { return this; } });
    Object.defineProperty(Job.prototype, "p_children", { get: function () { return R.seqDe(this.filhos.filter(function (f) { return f.estado !== "concluido"; })); } });
    Job.prototype.m_get = function (chave) { if (chave && chave.$chave === "Job") return this; if (chave && chave.$chave === "CoroutineName") return this.contexto.nome ? nomeCo(this.contexto.nome) : null; return null; };
    Job.prototype.m_plus = function (o) { return contexto(this, o); };
    Job.prototype.m_join = function* () {
      if (this.preguicoso && !this.comecou) this.m_start();
      if (this.estado === "concluido") { verificarCancel(); return Unit; }
      yield esperarJob(this);
      return Unit;
    };
    Job.prototype.m_await = function* () {
      if (this.preguicoso && !this.comecou) this.m_start();
      var self = this;
      // como o AwaitContinuation do kotlinx: cancelado porque este filho falhou, recebe a exceção do filho
      if (this.estado !== "concluido") { var sp = esperarJob(this); sp.trocarExc = function (e) { return self.causaFalha || self.excFinal || e; }; yield sp; }
      else verificarCancel();
      if (this.excFinal) throw this.excFinal;
      return this.resultado;
    };
    Job.prototype.m_getCompleted = function () { if (this.estado !== "concluido") throw novaExc("IllegalStateException", "This job has not completed yet"); if (this.excFinal) throw this.excFinal; return this.resultado; };
    Job.prototype.m_getCompletionExceptionOrNull = function () { return this.excFinal; };
    Job.prototype.m_cancel = function (causa) {
      var e = causa instanceof R.Throwable ? causa : excCancel(typeof causa === "string" ? causa : this.tipo + " was cancelled", null);
      if (this.preguicoso && !this.comecou) { this.comecou = true; }
      this.cancelar(e);
      if (this.preguicoso && this.fio && !this.fio.iniciado) { this.fio.iniciado = true; this.fio.fim = true; this.corpoAcabou(undefined, this.excCancel); }
      return Unit;
    };
    Job.prototype.m_cancelAndJoin = function* () { this.m_cancel(); yield* this.m_join(); return Unit; };
    Job.prototype.m_start = function () {
      if (!this.preguicoso || this.comecou) return false;
      this.comecou = true; agendar(this.fio, undefined, null, true); return true;
    };
    Job.prototype.m_complete = function (v) { if (this.corpoFeito) return false; this.corpoAcabou(v === undefined ? Unit : v, null); return true; };
    Job.prototype.m_completeExceptionally = function (e) { if (this.corpoFeito) return false; this.corpoAcabou(undefined, e); return true; };
    Job.prototype.m_invokeOnCompletion = function (h) { var self = this; var f = function () { R.call(h, self.excFinal); }; if (this.estado === "concluido") f(); else this.ouvintes.push(f); var o = new KObj(); o.$nome = "DisposableHandle"; o.m_dispose = function () { return Unit; }; return o; };
    Job.prototype.m_cancelChildren = function () { this.filhos.forEach(function (f) { f.m_cancel(); }); return Unit; };
    Job.prototype.m_ensureActive = function () { if (this.cancelando) throw this.excCancel; return Unit; };
    // CoroutineScope: launch/async neste escopo
    Job.prototype.m_launch = function (c, start, bloco) { return lancar(this, "StandaloneCoroutine", c, start, bloco); };
    Job.prototype.m_launch.$p = ["context", "start", "block"];
    Job.prototype.m_async = function (c, start, bloco) { return lancar(this, "DeferredCoroutine", c, start, bloco); };
    Job.prototype.m_async.$p = ["context", "start", "block"];
    Job.prototype.m_produce = function (c, cap, bloco) { return produzir(this, c, cap, bloco); };
    Job.prototype.m_produce.$p = ["context", "capacity", "block"];

    /* ---------- contexto (Dispatchers, CoroutineName, handler, Job) ---------- */
    function Ctx() {}
    R.classe(Ctx, null, "CoroutineContext", ["CoroutineContext"], [], {});
    function contexto(a, b) {
      var c = new Ctx(); c.el = {};
      [a, b].forEach(function (x) {
        if (!x) return;
        if (x instanceof Ctx) Object.assign(c.el, x.el);
        else if (x instanceof Job) c.el.job = x;
        else if (x.$disp) c.el.disp = x;
        else if (x.$nomeCo !== undefined) c.el.nome = x.$nomeCo;
        else if (x.$handler) c.el.handler = x.$handler;
      });
      return c;
    }
    Ctx.prototype.m_plus = function (o) { return contexto(this, o); };
    Ctx.prototype.m_get = function (k) { if (k && k.$chave === "Job") return this.el.job || null; if (k && k.$chave === "CoroutineName") return this.el.nome !== undefined ? nomeCo(this.el.nome) : null; return null; };
    Ctx.prototype.m_toString = function () { var p = []; if (this.el.nome !== undefined) p.push("CoroutineName(" + this.el.nome + ")"); if (this.el.job) p.push(str(this.el.job)); if (this.el.disp) p.push(this.el.disp.$disp); return "[" + p.join(", ") + "]"; };
    function lerCtx(c) {
      var r = {};
      if (!c) return r;
      var cc = c instanceof Ctx ? c : contexto(c, null);
      if (cc.el.disp) r.disp = cc.el.disp.$disp;
      if (cc.el.nome !== undefined) r.nome = cc.el.nome;
      if (cc.el.handler) r.handler = cc.el.handler;
      if (cc.el.job) r.job = cc.el.job;
      return r;
    }
    function disp(nome, thread) { var o = new KObj(); o.$nome = "CoroutineDispatcher"; o.$tipos = Object.assign(Object.create(KObj.prototype.$tipos), { CoroutineDispatcher: true, CoroutineContext: true }); o.$disp = nome; o.$thread = thread; o.m_toString = function () { return nome; }; o.m_plus = function (x) { return contexto(o, x); }; return o; }
    var DISP = { p_Default: disp("Dispatchers.Default", "DefaultDispatcher-worker-1"), p_IO: disp("Dispatchers.IO", "DefaultDispatcher-worker-1"), p_Unconfined: disp("Dispatchers.Unconfined", null) };
    var objD = new KObj(); objD.$nome = "Dispatchers"; Object.assign(objD, DISP);
    Object.defineProperty(objD, "p_Main", { get: function () { throw novaExc("IllegalStateException", "Module with the Main dispatcher is missing. Add dependency providing the Main dispatcher, e.g. 'kotlinx-coroutines-android' and ensure it has the same version as 'kotlinx-coroutines-core'"); } });
    KC.Dispatchers = objD;
    function nomeCo(n) { var o = new KObj(); o.$nome = "CoroutineName"; o.$nomeCo = n; o.p_name = n; o.m_toString = function () { return "CoroutineName(" + n + ")"; }; o.m_plus = function (x) { return contexto(o, x); }; o.m_equals = function (x) { return x && x.$nomeCo === n; }; return o; }
    B.CoroutineName = function (n) { return nomeCo(n); };
    B.CoroutineName.$chave = "CoroutineName";
    B.CoroutineExceptionHandler = function (f) { var o = new KObj(); o.$nome = "CoroutineExceptionHandler"; o.$handler = f; o.m_plus = function (x) { return contexto(o, x); }; return o; };
    B.Job = function (pai) { var j = novoJob("JobImpl", pai instanceof Job ? pai : null); j.corpoFeito = false; j.completar = null; j.semPai = !pai; return j; };
    B.Job.$chave = "Job";
    B.SupervisorJob = function (pai) { var j = novoJob("SupervisorJobImpl", pai instanceof Job ? pai : null); j.supervisor = true; j.semPai = !pai; return j; };
    B.CompletableDeferred = function (v) { var j = novoJob("CompletableDeferredImpl", null); j.semPai = true; if (v !== undefined) j.m_complete(v); return j; };
    B.CoroutineScope = function (c) {
      var cc = lerCtx(c);
      var j = cc.job || novoJob("JobImpl", null, { semPai: true });
      var esc = new KObj(); esc.$nome = "CoroutineScope"; esc.$tipos = Object.assign(Object.create(KObj.prototype.$tipos), { CoroutineScope: true });
      esc.$job = j; j.contexto = Object.assign({}, j.contexto, cc); delete j.contexto.job;
      esc.m_launch = function (c2, start, bloco) { return lancar(j, "StandaloneCoroutine", c2, start, bloco); };
      esc.m_launch.$p = ["context", "start", "block"];
      esc.m_async = function (c2, start, bloco) { return lancar(j, "DeferredCoroutine", c2, start, bloco); };
      esc.m_async.$p = ["context", "start", "block"];
      esc.m_cancel = function () { j.m_cancel(); return Unit; };
      Object.defineProperty(esc, "p_isActive", { get: function () { return j.p_isActive; } });
      Object.defineProperty(esc, "p_coroutineContext", { get: function () { return j; } });
      esc.m_toString = function () { return "CoroutineScope(coroutineContext=" + str(j) + ")"; };
      return esc;
    };
    var global = novoJob("JobImpl", null, { semPai: true, global: true });
    var objG = new KObj(); objG.$nome = "GlobalScope"; objG.$nomeJava = "kotlinx.coroutines.GlobalScope";
    objG.m_launch = function (c, start, bloco) { var j = lancar(null, "StandaloneCoroutine", c, start, bloco); return j; };
    objG.m_launch.$p = ["context", "start", "block"];
    objG.m_async = function (c, start, bloco) { return lancar(null, "DeferredCoroutine", c, start, bloco); };
    objG.m_async.$p = ["context", "start", "block"];
    KC.GlobalScope = objG;
    var objS = new KObj(); objS.$nome = "CoroutineStart"; ["DEFAULT", "LAZY", "ATOMIC", "UNDISPATCHED"].forEach(function (n) { objS["p_" + n] = { $start: n, $kind: "Obj", $tipos: { Any: true }, m_toString: function () { return n; } }; });
    KC.CoroutineStart = objS;
    var nc = novoJob("NonCancellable", null, { semPai: true }); nc.m_toString = function () { return "NonCancellable"; }; nc.$naoCanc = true;
    KC.NonCancellable = nc;

    /* ---------- launch / async ---------- */
    function lancar(pai, tipo, c, start, bloco) {
      if (typeof c === "function") { bloco = c; c = null; start = null; }
      else if (typeof start === "function") { bloco = start; start = null; }
      if (c && c.$start) { start = c; c = null; }
      var cc = lerCtx(c);
      if (cc.job) pai = cc.job;
      var lazy = start && start.$start === "LAZY";
      var j = novoJob(lazy ? "Lazy" + tipo : tipo, pai, { preguicoso: lazy, comecou: !lazy });
      if (lazy) j.tipo = tipo === "StandaloneCoroutine" ? "LazyStandaloneCoroutine" : "LazyDeferredCoroutine";
      if (pai === null) j.semPai = false;
      Object.assign(j.contexto, cc); delete j.contexto.job;
      var fio = new Fio(j, bloco, j);
      j.fio = fio;
      var th = cc.disp ? (DISP["p_" + cc.disp.replace("Dispatchers.", "")] || {}).$thread : (pai && pai.fio ? pai.fio.thread : (atual ? atual.thread : "main"));
      if (pai === null && !cc.disp) th = "DefaultDispatcher-worker-1";
      fio.thread = th || "main";
      if (tipo === "DeferredCoroutine") j.$tipos = Job.prototype.$tipos;
      if (!lazy) {
        if (start && start.$start === "UNDISPATCHED") passo(fio, undefined, null, false);
        else agendar(fio, undefined, null, true);
      }
      return j;
    }
    function jobDaqui() { return atual ? atual.jobAtual() : global; }
    B.launch = function (c, start, bloco) { return lancar(jobDaqui(), "StandaloneCoroutine", c, start, bloco); };
    B.launch.$p = ["context", "start", "block"];
    B.async = function (c, start, bloco) { return lancar(jobDaqui(), "DeferredCoroutine", c, start, bloco); };
    B.async.$p = ["context", "start", "block"];

    /* ---------- runBlocking ---------- */
    B.runBlocking = function (c, bloco) {
      if (typeof c === "function") { bloco = c; c = null; }
      var cc = lerCtx(c);
      var j = novoJob("BlockingCoroutine", atual ? null : null, {});
      Object.assign(j.contexto, cc); delete j.contexto.job;
      var fio = new Fio(j, bloco, j);
      j.fio = fio;
      agendar(fio, undefined, null, true);
      var antes = atual; atual = null;
      try { laco(function () { return j.estado === "concluido"; }); }
      finally { atual = antes; }
      if (j.excFinal) throw j.excFinal;
      return j.resultado;
    };
    R.coRodarMain = function (fmain, args) { return B.runBlocking(function () { return fmain.apply(null, args || []); }); };

    /* ---------- funções suspend ---------- */
    B.delay = function* (t) {
      verificarCancel();
      var n = ms(t);
      if (!(n > 0)) return Unit;
      var sp = susp(function (ret) { var tm = timer(n, function () { ret(Unit); }); return function () { tm.morto = true; }; });
      sp.timer = true;
      yield sp;
      return Unit;
    };
    B["yield"] = B.yield_ = function* () {
      verificarCancel();
      yield susp(function (ret) { ret(Unit); });
      return Unit;
    };
    B.ensureActive = function () { verificarCancel(); return Unit; };
    B.currentCoroutineContext = function* () { return jobDaqui(); };
    // coroutineScope, supervisorScope, withContext, withTimeout: um job filho que roda no mesmo fio
    function* escopo(tipo, bloco, op) {
      var fio = atual;
      if (!fio) throw new Error("corrotina: escopo fora de corrotina");
      var pai = op && op.naoCanc ? null : fio.jobAtual();
      var j = novoJob(tipo, pai, { escopo: true, supervisor: !!(op && op.supervisor) });
      if (op && op.naoCanc) j.semPai = true;
      j.fio = fio;
      if (op && op.ctx) { Object.assign(j.contexto, op.ctx); delete j.contexto.job; }
      var thAntes = fio.thread;
      if (op && op.thread) fio.thread = op.thread;
      if (op && op.aoCriar) op.aoCriar(j);
      fio.jobs.push(j);
      var res, exc = null, ok = false;
      try { if (j.cancelando) throw j.excCancel; res = yield* aw(bloco(j)); ok = true; }
      catch (ex) { if (!(ex instanceof R.Throwable)) { var conv = R.exc(ex); exc = conv; } else exc = ex; }
      finally { var i = fio.jobs.lastIndexOf(j); if (i >= 0) fio.jobs.splice(i, 1); fio.thread = thAntes; }
      j.corpoAcabou(ok ? res : undefined, ok ? null : exc);
      if (j.estado !== "concluido") yield esperarJobNaoCanc(j);
      if (op && op.aoFim) op.aoFim(j);
      if (j.excFinal) throw j.excFinal;
      return j.resultado;
    }
    function esperarJobNaoCanc(job) { return susp(function (ret) { job.ouvintes.push(function () { ret(Unit); }); }, true); }
    B.coroutineScope = function (bloco) { return escopo("ScopeCoroutine", bloco); };
    B.supervisorScope = function (bloco) { return escopo("SupervisorCoroutine", bloco, { supervisor: true }); };
    B.withContext = function (c, bloco) {
      var cc = lerCtx(c);
      var naoCanc = c === nc || (c instanceof Ctx && c.el.job === nc);
      var th = cc.disp ? (DISP["p_" + cc.disp.replace("Dispatchers.", "")] || {}).$thread : null;
      return escopo("DispatchedCoroutine", bloco, { ctx: cc, thread: th, naoCanc: naoCanc });
    };
    function* comTempo(t, bloco, ouNull) {
      var n = ms(t), tm = null, meu = null;
      try {
        return yield* escopo("TimeoutCoroutine", bloco, {
          aoCriar: function (j) {
            meu = j;
            if (n <= 0) { j.cancelar(novaExc("TimeoutCancellationException", "Timed out immediately")); return; }
            tm = timer(n, function () { if (j.estado !== "concluido") { fotoTimeout = true; var ex; try { ex = novaExc("TimeoutCancellationException", "Timed out waiting for " + n + " ms"); } finally { fotoTimeout = false; } j.cancelar(ex); } });
          },
          aoFim: function () { if (tm) tm.morto = true; }
        });
      } catch (e) {
        if (tm) tm.morto = true;
        if (ouNull && e instanceof R.Throwable && R.is(e, "TimeoutCancellationException") && meu && meu.excCancel === e) return null;
        throw e;
      }
    }
    B.withTimeout = function (t, bloco) { return comTempo(t, bloco, false); };
    B.withTimeoutOrNull = function (t, bloco) { return comTempo(t, bloco, true); };
    function* todos(ds, valores) {
      var l = R.els(ds.length === 1 && !(ds[0] instanceof Job) ? ds[0] : ds);
      var r = [];
      for (var i = 0; i < l.length; i++) {
        if (valores) r.push(yield* l[i].m_await()); else yield* l[i].m_join();
      }
      return valores ? r : Unit;
    }
    B.awaitAll = function () { return todos(Array.prototype.slice.call(arguments), true); };
    B.joinAll = function () { return todos(Array.prototype.slice.call(arguments), false); };
    var TQ = X.tab("List"), TC = X.tab("Set");
    TQ.awaitAll = function (l) { return todos([l], true); };
    TQ.joinAll = function (l) { return todos([l], false); };
    // propriedades de extensão dentro de corrotina: isActive, coroutineContext
    Object.defineProperty(R, "coIsActive", { get: function () { return atual ? !atual.jobAtual().cancelando : true; } });

    /* ---------- Thread.sleep e nome da thread ---------- */
    // espera de verdade (o leitor vê a pausa: uma linha por segundo…); o limite de 10 s do editor vale
    function esperaReal(n) {
      if (R.$emThread || !(n > 0)) return;
      if (ctx.despejar) ctx.despejar();
      var fim = Date.now() + Math.min(n, 11000);
      while (Date.now() < fim) R.passo();
      R.relogioDormido += n;
    }
    R.coDormir = function (t) {
      var n = ms(t);
      if (atual || R.$emThread) { R.relogioVirtual += n; esperaReal(n); return; }   // bloqueia a thread (as outras corrotinas desta thread não rodam)
      var alvo = R.relogioVirtual + n;
      // fora de corrotina (main): corrotinas de outras threads (GlobalScope) rodam enquanto main dorme
      while (true) {
        R.passo();
        if (cab < fila.length) { var it = fila[cab++]; passo(it.fio, it.v, it.e, it.canc, it.s); continue; }
        while (timers.length && timers[0].morto) timers.shift();
        if (!timers.length || timers[0].t > alvo) break;
        var tm = timers.shift();
        if (tm.t > R.relogioVirtual) R.relogioVirtual = tm.t;
        tm.fn();
      }
      if (alvo > R.relogioVirtual) R.relogioVirtual = alvo;
      esperaReal(n);
    };
    /* ---------- thread { } (kotlin.concurrent): roda o bloco no join ou quando o main acaba ---------- */
    var threads = [], nThread = 0;
    function Fio2() {}
    R.classe(Fio2, null, "Thread", ["Thread", "Runnable"], [], {});
    Fio2.prototype.$nomeJava = "java.lang.Thread";
    Fio2.prototype.rodar = function () {
      if (this.feito || !this.bloco) return; this.feito = true;
      var antes = R.$emThread; R.$emThread = this;
      try { this.bloco(); } finally { R.$emThread = antes; }
    };
    Fio2.prototype.m_start = function () { if (this.comecou) return Unit; this.comecou = true; threads.push(this); return Unit; };
    Fio2.prototype.m_join = function () { this.rodar(); return Unit; };
    Fio2.prototype.m_run = function () { this.rodar(); return Unit; };
    Object.defineProperty(Fio2.prototype, "p_name", { get: function () { return this.nome; } });
    Object.defineProperty(Fio2.prototype, "p_isAlive", { get: function () { return this.comecou && !this.feito; } });
    Fio2.prototype.m_toString = function () { return "Thread[#" + this.id + "," + this.nome + ",5,main]"; };
    B.thread = function (start, isDaemon, contextClassLoader, name, priority, block) {
      var f = arguments[arguments.length - 1];
      var t = new Fio2(); t.bloco = f; t.id = 30 + nThread; t.nome = (typeof name === "string" ? name : "Thread-" + nThread++); t.daemon = isDaemon === true;
      if (start !== false) t.m_start();
      return t;
    };
    B.thread.$p = ["start", "isDaemon", "contextClassLoader", "name", "priority", "block"];
    R.esperarCorrotinas = function () { for (var i = 0; i < threads.length; i++) if (!threads[i].daemon) threads[i].rodar(); };
    R.coThread = function () { return R.$emThread ? R.$emThread.nome : atual ? atual.thread : "main"; };

    /* ---------- funções inline com lambda que suspende ---------- */
    // o gerador troca  repeat(3) { delay(10) }  por  yield* $R.coInl("repeat", null, [3, function*…])
    var INL = {
      repeat: function* (o, a) { var n = a[0], f = a[1]; for (var i = 0; i < n; i++) { R.passo(); yield* aw(f(i)); } return Unit; },
      forEach: function* (o, a) {
        var f = a[0];
        if (o && o.$kind === "Map") { var es = o.entradas(); for (var k = 0; k < es.length; k++) { var en = es[k]; if (f.length === 2) yield* aw(f(en.k, en.v)); else yield* aw(f(R.entrada ? R.entrada(en, o) : en)); } return Unit; }
        var l = R.els(o); for (var i = 0; i < l.length; i++) { R.passo(); yield* aw(f(l[i])); } return Unit;
      },
      forEachIndexed: function* (o, a) { var l = R.els(o); for (var i = 0; i < l.length; i++) yield* aw(a[0](i, l[i])); return Unit; },
      onEach: function* (o, a) { if (o instanceof Flow) return o.m_onEach(a[0]); yield* INL.forEach(o, a); return o; },
      map: function* (o, a) { if (o instanceof Flow) return o.m_map(a[0]); var l = R.els(o), r = []; for (var i = 0; i < l.length; i++) r.push(yield* aw(a[0](l[i]))); return r; },
      mapIndexed: function* (o, a) { var l = R.els(o), r = []; for (var i = 0; i < l.length; i++) r.push(yield* aw(a[0](i, l[i]))); return r; },
      mapNotNull: function* (o, a) { if (o instanceof Flow) return o.m_mapNotNull(a[0]); var l = R.els(o), r = []; for (var i = 0; i < l.length; i++) { var v = yield* aw(a[0](l[i])); if (v !== null && v !== undefined) r.push(v); } return r; },
      filter: function* (o, a) { if (o instanceof Flow) return o.m_filter(a[0]); var l = R.els(o), r = []; for (var i = 0; i < l.length; i++) if (yield* aw(a[0](l[i]))) r.push(l[i]); return r; },
      sumOf: function* (o, a) { var l = R.els(o), s = null; for (var i = 0; i < l.length; i++) { var v = yield* aw(a[0](l[i])); s = s === null ? v : R.plus(s, v); } return s === null ? 0 : s; },
      let: function* (o, a) { return yield* aw(a[0](o)); },
      also: function* (o, a) { yield* aw(a[0](o)); return o; },
      apply: function* (o, a) { yield* aw(a[0](o)); return o; },
      run: function* (o, a) { if (a.length === 1 && o === null && arguments.length && this && this.semRec) return yield* aw(a[0]()); return yield* aw(o === null ? a[0]() : a[0](o)); },
      with: function* (o, a) { return yield* aw(a[1](a[0])); },
      takeIf: function* (o, a) { return (yield* aw(a[0](o))) ? o : null; },
      takeUnless: function* (o, a) { return (yield* aw(a[0](o))) ? null : o; },
      use: function* (o, a) { try { return yield* aw(a[0](o)); } finally { if (o && typeof o.m_close === "function") o.m_close(); } },
      runCatching: function* (o, a) {
        try { var v = o === null ? yield* aw(a[0]()) : yield* aw(a[0](o)); return B.Result.success(v); }
        catch (e) { var ex = e instanceof R.Throwable ? e : R.exc(e); return B.Result.failure(ex); }
      },
      measureTimeMillis: function* (o, a) { var t0 = R.agoraMs(); yield* aw(a[0]()); return BigInt(Math.round(R.agoraMs() - t0)); },
      withLock: function* (o, a) { yield* o.m_lock(); try { return yield* aw(a[a.length - 1]()); } finally { o.m_unlock(); } },
    };
    INL.forEach.$p = ["action"];
    R.coInl = function* (nome, o, a) {
      var f = INL[nome];
      if (f) {
        if (nome === "run" && o === null) return yield* aw(a[0]());
        return yield* f(o, a);
      }
      // outras funções: roda com a lambda "bloqueando" (o delay só adianta o relógio)
      var b = a.map(function (x) { return typeof x === "function" ? function () { return bloquear(x.apply(this, arguments)); } : x; });
      return o === null ? B[nome].apply(null, b) : R.inv(o, nome, b);
    };
    R.coInlDin = function* (recs, nome, a, fora) {
      if (!Array.isArray(recs) || recs.$kind) recs = [recs];
      for (var i = recs.length - 1; i >= 0; i--) { var o = recs[i]; if (o !== null && o !== undefined && (typeof o["m_" + nome] === "function" || (R.achar && R.achar(R.tipoV(o), nome)))) return yield* R.coInl(nome, o, a); }
      return yield* R.coInl(nome, null, a);
    };
    function bloquear(g) {
      if (!ehGerador(g)) return g;
      var r = g.next();
      while (!r.done) {
        var s = r.value, pronto = false, val, exc = null;
        s.reg(function (v, e) { pronto = true; val = v; exc = e; });
        if (!pronto) {
          // espera: roda o resto do laço até alguém acordar
          laco(function () { return pronto; });
        }
        r = exc ? g.throw(exc) : g.next(val);
      }
      return r.value;
    }

    /* ---------- Result / runCatching ---------- */
    function Res() {}
    R.classe(Res, null, "Result", ["Result"], [], {});
    Res.prototype.$nomeJava = "kotlin.Result";
    function res(ok, v) { var r = new Res(); r.ok = ok; r.v = v; return r; }
    Res.prototype.m_toString = function () { return this.ok ? "Success(" + str(this.v) + ")" : "Failure(" + str(this.v) + ")"; };
    Res.prototype.m_equals = function (o) { return o instanceof Res && o.ok === this.ok && X.eq(o.v, this.v); };
    Res.prototype.m_hashCode = function () { return X.hash(this.v); };
    Object.defineProperty(Res.prototype, "p_isSuccess", { get: function () { return this.ok; } });
    Object.defineProperty(Res.prototype, "p_isFailure", { get: function () { return !this.ok; } });
    Res.prototype.m_getOrNull = function () { return this.ok ? this.v : null; };
    Res.prototype.m_exceptionOrNull = function () { return this.ok ? null : this.v; };
    Res.prototype.m_getOrThrow = function () { if (!this.ok) throw this.v; return this.v; };
    Res.prototype.m_getOrDefault = function (d) { return this.ok ? this.v : d; };
    Res.prototype.m_getOrElse = function (f) { return this.ok ? this.v : f(this.v); };
    Res.prototype.m_onSuccess = function (f) { if (this.ok) f(this.v); return this; };
    Res.prototype.m_onFailure = function (f) { if (!this.ok) f(this.v); return this; };
    Res.prototype.m_map = function (f) { return this.ok ? res(true, f(this.v)) : this; };
    Res.prototype.m_mapCatching = function (f) { if (!this.ok) return this; try { return res(true, f(this.v)); } catch (e) { return res(false, e instanceof R.Throwable ? e : R.exc(e)); } };
    Res.prototype.m_recover = function (f) { return this.ok ? this : res(true, f(this.v)); };
    Res.prototype.m_recoverCatching = function (f) { if (this.ok) return this; try { return res(true, f(this.v)); } catch (e) { return res(false, e instanceof R.Throwable ? e : R.exc(e)); } };
    Res.prototype.m_fold = function (fs, ff) { return this.ok ? fs(this.v) : ff(this.v); };
    Res.prototype.m_fold.$p = ["onSuccess", "onFailure"];
    var objR = new KObj(); objR.$nome = "Result";
    objR.m_success = function (v) { return res(true, v); };
    objR.m_failure = function (e) { return res(false, e); };
    B.Result = { success: objR.m_success, failure: objR.m_failure };
    KC.Result = objR;
    B.runCatching = function (a, b) {
      var f = typeof a === "function" && b === undefined ? a : b, o = b === undefined ? undefined : a;
      try { return res(true, o === undefined ? f() : f(o)); }
      catch (e) { var ex = e instanceof R.Throwable ? e : R.exc(e); return res(false, ex); }
    };
    X.tab("Any").runCatching = function (o, f) { return B.runCatching(o, f); };

    /* ---------- Flow (frio) ---------- */
    function Flow(coletar, nome) { this.$coletar = coletar; if (nome) this.$nomeJava = nome; }
    R.classe(Flow, null, "Flow", ["Flow"], [], {});
    Flow.prototype.$nomeJava = "kotlinx.coroutines.flow.SafeFlow";
    R.Flow = Flow;
    function Coletor(emitir) { this.$emitir = emitir; }
    R.classe(Coletor, null, "FlowCollector", ["FlowCollector"], [], {});
    Coletor.prototype.m_emit = function* (v) { verificarCancel(); yield* aw(this.$emitir(v)); return Unit; };
    Coletor.prototype.m_emitAll = function* (f) { var self = this; if (f instanceof Flow) yield* f.$coletar(function (v) { return self.$emitir(v); }); else { var l = R.els(f); for (var i = 0; i < l.length; i++) yield* aw(this.$emitir(l[i])); } return Unit; };
    function Aborto(dono) { this.dono = dono; }
    B.flow = function (bloco) { return new Flow(function* (emitir) { yield* aw(bloco(new Coletor(emitir))); }); };
    B.channelFlow = function (bloco) {
      return new Flow(function* (emitir) {
        var ch = canal(Infinity);
        var prod = new Coletor(null);
        prod.m_send = function* (v) { yield* ch.m_send(v); return Unit; };
        prod.m_emit = prod.m_send;
        yield* escopo("ScopeCoroutine", function (j) {
          prod.m_launch = function (c, s, b) { return j.m_launch(c, s, b); };
          prod.m_launch.$p = ["context", "start", "block"];
          var p = lancar(j, "ProducerCoroutine", null, null, function* () { try { yield* aw(bloco(prod)); } finally { ch.m_close(); } });
          return (function* () { while (true) { var r = yield* ch.receber(); if (r.fim) break; yield* aw(emitir(r.v)); } })();
        });
      });
    };
    function deLista(l) { return new Flow(function* (emitir) { for (var i = 0; i < l.length; i++) yield* aw(emitir(l[i])); }); }
    B.flowOf = function () { return deLista(Array.prototype.slice.call(arguments)); };
    B.emptyFlow = function () { return deLista([]); };
    ["List", "Set", "Range", "Array", "Seq"].forEach(function (t) { X.tab(t).asFlow = function (c) { return new Flow(function* (emitir) { var l = R.els(c); for (var i = 0; i < l.length; i++) yield* aw(emitir(l[i])); }); }; });
    function op(f) { return f; }
    Flow.prototype.m_collect = function* (f) { verificarCancel(); yield* this.$coletar(function (v) { return f ? f(v) : Unit; }); return Unit; };
    Flow.prototype.m_collectLatest = Flow.prototype.m_collect;
    Flow.prototype.m_collectIndexed = function* (f) { var i = 0; yield* this.$coletar(function (v) { return f(i++, v); }); return Unit; };
    Flow.prototype.m_map = function (f) { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { yield* aw(emitir(yield* aw(f(v)))); }); }); };
    Flow.prototype.m_mapNotNull = function (f) { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { var r = yield* aw(f(v)); if (r !== null && r !== undefined) yield* aw(emitir(r)); }); }); };
    Flow.prototype.m_filter = function (f) { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { if (yield* aw(f(v))) yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_filterNot = function (f) { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { if (!(yield* aw(f(v)))) yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_filterNotNull = function () { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { if (v !== null && v !== undefined) yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_onEach = function (f) { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { yield* aw(f(v)); yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_transform = function (f) { var src = this; return new Flow(function* (emitir) { var c = new Coletor(emitir); yield* src.$coletar(function* (v) { yield* aw(f(c, v)); }); }); };
    Flow.prototype.m_withIndex = function () { var src = this; return new Flow(function* (emitir) { var i = 0; yield* src.$coletar(function* (v) { yield* aw(emitir(R.indexado ? R.indexado(i++, v) : B.Pair(i++, v))); }); }); };
    Flow.prototype.m_take = function (n) {
      var src = this;
      if (n <= 0) throw novaExc("IllegalArgumentException", "Requested element count " + n + " should be positive");
      return new Flow(function* (emitir) {
        var i = 0, marca = new Aborto(this);
        try { yield* src.$coletar(function* (v) { i++; yield* aw(emitir(v)); if (i >= n) throw marca; }); }
        catch (e) { if (e !== marca) throw e; }
      });
    };
    Flow.prototype.m_takeWhile = function (f) {
      var src = this;
      return new Flow(function* (emitir) {
        var marca = new Aborto(this);
        try { yield* src.$coletar(function* (v) { if (!(yield* aw(f(v)))) throw marca; yield* aw(emitir(v)); }); }
        catch (e) { if (e !== marca) throw e; }
      });
    };
    Flow.prototype.m_drop = function (n) { var src = this; return new Flow(function* (emitir) { var i = 0; yield* src.$coletar(function* (v) { if (i++ >= n) yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_dropWhile = function (f) { var src = this; return new Flow(function* (emitir) { var soltou = false; yield* src.$coletar(function* (v) { if (!soltou && (yield* aw(f(v)))) return; soltou = true; yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_distinctUntilChanged = function () { var src = this; return new Flow(function* (emitir) { var tem = false, ult; yield* src.$coletar(function* (v) { if (tem && X.eq(ult, v)) return; tem = true; ult = v; yield* aw(emitir(v)); }); }); };
    Flow.prototype.m_onStart = function (f) { var src = this; return new Flow(function* (emitir) { yield* aw(f(new Coletor(emitir))); yield* src.$coletar(emitir); }); };
    Flow.prototype.m_onCompletion = function (f) {
      var src = this;
      return new Flow(function* (emitir) {
        var c = new Coletor(emitir);
        try { yield* src.$coletar(emitir); }
        catch (e) { if (e instanceof Aborto) { yield* aw(f(c, null)); throw e; } yield* aw(f(c, e instanceof R.Throwable ? e : null)); throw e; }
        yield* aw(f(c, null));
      });
    };
    Flow.prototype.m_catch = function (f) {
      var src = this;
      return new Flow(function* (emitir) {
        try { yield* src.$coletar(emitir); }
        catch (e) { if (!(e instanceof R.Throwable) || ehCancel(e)) throw e; yield* aw(f(new Coletor(emitir), e)); }
      });
    };
    Flow.prototype.m_retry = function (n, pred) {
      var src = this; if (typeof n === "function") { pred = n; n = Infinity; }
      n = n === undefined ? Infinity : Number(n);
      return new Flow(function* (emitir) {
        for (var t = 0; ; t++) {
          try { yield* src.$coletar(emitir); return; }
          catch (e) { if (!(e instanceof R.Throwable) || ehCancel(e) || t >= n || (pred && !(yield* aw(pred(e))))) throw e; }
        }
      });
    };
    ["flowOn", "buffer", "conflate"].forEach(function (k) { Flow.prototype["m_" + k] = function () { return this; }; });
    Flow.prototype.m_debounce = function () { return this; };
    Flow.prototype.m_zip = function (outro, f) {
      var a = this;
      return new Flow(function* (emitir) {
        var va = yield* a.m_toList(), vb = yield* outro.m_toList();
        for (var i = 0; i < Math.min(va.length, vb.length); i++) yield* aw(emitir(yield* aw(f(va[i], vb[i]))));
      });
    };
    Flow.prototype.m_flatMapConcat = function (f) { var src = this; return new Flow(function* (emitir) { yield* src.$coletar(function* (v) { var fl = yield* aw(f(v)); yield* fl.$coletar(emitir); }); }); };
    Flow.prototype.m_flatMapMerge = Flow.prototype.m_flatMapConcat;
    Flow.prototype.m_toList = function* () { var r = []; yield* this.$coletar(function (v) { r.push(v); }); return r; };
    Flow.prototype.m_toSet = function* () { var l = yield* this.m_toList(); return B.setOf ? B.setOf.apply(null, l) : l; };
    Flow.prototype.m_count = function* (f) { var n = 0; yield* this.$coletar(function* (v) { if (!f || (yield* aw(f(v)))) n++; }); return n; };
    Flow.prototype.m_first = function* (f) {
      var marca = new Aborto(this), achou = false, val;
      try { yield* this.$coletar(function* (v) { if (!f || (yield* aw(f(v)))) { achou = true; val = v; throw marca; } }); }
      catch (e) { if (e !== marca) throw e; }
      if (!achou) throw novaExc("NoSuchElementException", f ? "Expected at least one element matching the predicate " + str(f) : "Expected at least one element");
      return val;
    };
    Flow.prototype.m_firstOrNull = function* (f) { try { return yield* this.m_first(f); } catch (e) { if (e instanceof R.Throwable && R.is(e, "NoSuchElementException")) return null; throw e; } };
    Flow.prototype.m_last = function* () { var l = yield* this.m_toList(); if (!l.length) throw novaExc("NoSuchElementException", "Expected at least one element"); return l[l.length - 1]; };
    Flow.prototype.m_single = function* () { var l = yield* this.m_toList(); if (l.length !== 1) throw novaExc(l.length ? "IllegalArgumentException" : "NoSuchElementException", l.length ? "Flow has more than one element" : "Flow is empty"); return l[0]; };
    Flow.prototype.m_reduce = function* (f) { var tem = false, acc; yield* this.$coletar(function* (v) { if (!tem) { tem = true; acc = v; } else acc = yield* aw(f(acc, v)); }); if (!tem) throw novaExc("NoSuchElementException", "Empty flow can't be reduced"); return acc; };
    Flow.prototype.m_fold = function* (ini, f) { var acc = ini; yield* this.$coletar(function* (v) { acc = yield* aw(f(acc, v)); }); return acc; };
    Flow.prototype.m_launchIn = function (esc) { var src = this; return R.inv(esc, "launch", [function* () { yield* src.m_collect(null); }]); };
    Flow.prototype.m_toString = function () { return this.$nomeJava + "@" + (R.hashIdent(this) >>> 0).toString(16); };

    /* ---------- StateFlow / SharedFlow (básico) ---------- */
    function Estado(v) { this.v = v; this.inscritos = []; }
    R.classe(Estado, Flow, "MutableStateFlow", ["MutableStateFlow", "StateFlow", "Flow", "SharedFlow", "MutableSharedFlow"], [], {});
    Estado.prototype.$nomeJava = "kotlinx.coroutines.flow.StateFlowImpl";
    Object.defineProperty(Estado.prototype, "p_value", { get: function () { return this.v; }, set: function (nv) { if (this.estado && X.eq(this.v, nv)) return; this.v = nv; this.avisar(); } });
    Estado.prototype.avisar = function () { var l = this.inscritos.slice(); for (var i = 0; i < l.length; i++) l[i](); };
    Estado.prototype.m_emit = function* (v) { this.p_value = v; return Unit; };
    Estado.prototype.m_tryEmit = function (v) { this.p_value = v; return true; };
    Estado.prototype.m_update = function (f) { this.p_value = f(this.v); return Unit; };
    Estado.prototype.m_asStateFlow = function () { return this; };
    Estado.prototype.m_asSharedFlow = function () { return this; };
    Estado.prototype.$coletar = function* (emitir) {
      var self = this, visto = {}, ultimo = visto;
      while (true) {
        if (!this.estado || ultimo === visto || !X.eq(ultimo, this.v)) { ultimo = this.v; yield* aw(emitir(this.v)); if (!this.estado) { } }
        if (ultimo === self.v && this.estado) {
          yield susp(function (ret) { var f = function () { ret(Unit); }; self.inscritos.push(f); return function () { var i = self.inscritos.indexOf(f); if (i >= 0) self.inscritos.splice(i, 1); }; });
          var k = self.inscritos.length; // inscrição de uso único
        }
        if (!this.estado) break;
      }
    };
    B.MutableStateFlow = function (v) { var e = new Estado(v); e.estado = true; e.inscritos = []; var orig = e.avisar; e.avisar = function () { var l = this.inscritos; this.inscritos = []; for (var i = 0; i < l.length; i++) l[i](); }; return e; };
    B.MutableSharedFlow = function () {
      var e = new Estado(undefined); e.estado = false; e.$nomeJava = "kotlinx.coroutines.flow.SharedFlowImpl"; e.ouvintes = [];
      e.m_emit = function* (v) { var l = e.ouvintes.slice(); for (var i = 0; i < l.length; i++) yield* aw(l[i](v)); return Unit; };
      e.m_tryEmit = function (v) { var l = e.ouvintes.slice(); for (var i = 0; i < l.length; i++) bloquear(l[i](v)); return true; };
      e.$coletar = function* (emitir) { var fila2 = [], acordar = null; var f = function (v) { fila2.push(v); if (acordar) { var a = acordar; acordar = null; a(Unit); } }; e.ouvintes.push(f); try { while (true) { while (fila2.length) yield* aw(emitir(fila2.shift())); yield susp(function (ret) { acordar = ret; return function () { acordar = null; }; }); } } finally { var i = e.ouvintes.indexOf(f); if (i >= 0) e.ouvintes.splice(i, 1); } };
      return e;
    };

    /* ---------- Channel (básico) ---------- */
    function Canal(cap) { this.cap = cap; this.buf = []; this.envs = []; this.recs = []; this.fechado = false; }
    R.classe(Canal, null, "Channel", ["Channel", "SendChannel", "ReceiveChannel"], [], {});
    Canal.prototype.$nomeJava = "kotlinx.coroutines.channels.BufferedChannel";
    function canal(cap) { return new Canal(cap); }
    R.Canal = Canal;
    B.Channel = function (cap) { var n = cap === undefined ? 0 : Number(cap); if (n === 2147483647 || n === -1) n = Infinity; if (n === -2) n = 64; if (n === -3) n = 1; return canal(n); };
    var objCh = { p_UNLIMITED: 2147483647, p_RENDEZVOUS: 0, p_CONFLATED: -1, p_BUFFERED: -2 };
    B.Channel.p_UNLIMITED = 2147483647;
    Canal.prototype.m_send = function* (v) {
      verificarCancel();
      if (this.fechado) throw novaExc("ClosedSendChannelException", "Channel was closed");
      if (this.recs.length) { var r = this.recs.shift(); r({ v: v }); return Unit; }
      if (this.buf.length < this.cap) { this.buf.push(v); return Unit; }
      var self = this;
      yield susp(function (ret) { var e = { v: v, ret: ret }; self.envs.push(e); return function () { var i = self.envs.indexOf(e); if (i >= 0) self.envs.splice(i, 1); }; });
      return Unit;
    };
    Canal.prototype.m_trySend = function (v) { if (this.fechado) return false; if (this.recs.length) { this.recs.shift()({ v: v }); return true; } if (this.buf.length < this.cap) { this.buf.push(v); return true; } return false; };
    Canal.prototype.receber = function* () {
      verificarCancel();
      if (this.buf.length) { var v = this.buf.shift(); if (this.envs.length) { var e = this.envs.shift(); this.buf.push(e.v); e.ret(Unit); } return { v: v }; }
      if (this.envs.length) { var e2 = this.envs.shift(); e2.ret(Unit); return { v: e2.v }; }
      if (this.fechado) return { fim: true };
      var self = this, caixa = {};
      yield susp(function (ret) { var f = function (r) { caixa.r = r; ret(Unit); }; self.recs.push(f); return function () { var i = self.recs.indexOf(f); if (i >= 0) self.recs.splice(i, 1); }; });
      return caixa.r;
    };
    Canal.prototype.m_receive = function* () { var r = yield* this.receber(); if (r.fim) throw novaExc("ClosedReceiveChannelException", "Channel was closed"); return r.v; };
    Canal.prototype.m_receiveCatching = function* () { var r = yield* this.receber(); return r.fim ? null : r.v; };
    Canal.prototype.m_close = function () { if (this.fechado) return false; this.fechado = true; var rs = this.recs; this.recs = []; rs.forEach(function (f) { f({ fim: true }); }); return true; };
    Canal.prototype.m_cancel = function () { this.buf = []; return this.m_close(); };
    Object.defineProperty(Canal.prototype, "p_isClosedForSend", { get: function () { return this.fechado; } });
    Object.defineProperty(Canal.prototype, "p_isClosedForReceive", { get: function () { return this.fechado && !this.buf.length && !this.envs.length; } });
    Object.defineProperty(Canal.prototype, "p_isEmpty", { get: function () { return !this.buf.length && !this.envs.length; } });
    Canal.prototype.m_consumeEach = function* (f) { while (true) { var r = yield* this.receber(); if (r.fim) break; yield* aw(f(r.v)); } return Unit; };
    Canal.prototype.m_toList = function* () { var l = []; while (true) { var r = yield* this.receber(); if (r.fim) break; l.push(r.v); } return l; };
    Canal.prototype.m_consumeAsFlow = Canal.prototype.m_receiveAsFlow = function () { var self = this; return new Flow(function* (emitir) { while (true) { var r = yield* self.receber(); if (r.fim) break; yield* aw(emitir(r.v)); } }); };
    // for (x in canal) dentro de corrotina: o gerador usa $R.coIter
    R.coIter = function* (c) {
      if (!(c instanceof Canal)) return R.iter(c);
      // recebe tudo até fechar, um por vez (o for chama de novo a cada volta)
      return { canal: c };
    };
    R.coProx = function* (it) { var r = yield* it.canal.receber(); return r; };
    function produzir(pai, c, cap, bloco) {
      if (typeof c === "function") { bloco = c; c = null; cap = 0; }
      else if (typeof cap === "function") { bloco = cap; cap = 0; }
      var ch = canal(cap === undefined || cap === null ? 0 : Number(cap) === 2147483647 ? Infinity : Number(cap));
      var esc = new KObj(); esc.$nome = "ProducerScope";
      esc.m_send = function* (v) { yield* ch.m_send(v); return Unit; };
      esc.p_channel = ch;
      lancar(pai, "ProducerCoroutine", c, null, function* (j) {
        esc.m_launch = function (a, b, d) { return j.m_launch(a, b, d); };
        Object.defineProperty(esc, "p_isActive", { get: function () { return j.p_isActive; }, configurable: true });
        try { yield* aw(bloco(esc)); } finally { ch.m_close(); }
      });
      return ch;
    }
    B.produce = function (c, cap, bloco) { return produzir(jobDaqui(), c, cap, bloco); };

    /* ---------- Mutex ---------- */
    B.Mutex = function () {
      var m = new KObj(); m.$nome = "Mutex"; m.$nomeJava = "kotlinx.coroutines.sync.MutexImpl"; m.preso = false; m.espera = [];
      m.m_lock = function* () { if (!m.preso) { m.preso = true; return Unit; } yield susp(function (ret) { m.espera.push(ret); }); return Unit; };
      m.m_unlock = function () { if (m.espera.length) { m.espera.shift()(Unit); } else m.preso = false; return Unit; };
      m.m_tryLock = function () { if (m.preso) return false; m.preso = true; return true; };
      Object.defineProperty(m, "p_isLocked", { get: function () { return m.preso; } });
      m.m_withLock = function* (dono, f) { if (typeof dono === "function") f = dono; yield* m.m_lock(); try { return yield* aw(f()); } finally { m.m_unlock(); } };
      return m;
    };
  });
  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));

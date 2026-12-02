/* runtime-corrotinas.js — kotlinx.coroutines do editor (em construção). */
(function (raiz) {
  "use strict";
  var K = raiz.KotlinGuia || (raiz.KotlinGuia = {});
  K.instalar(function (R) {
    R.esperarSusp = function* (x) { if (x && typeof x.next === "function" && typeof x[Symbol.iterator] === "function") return yield* x; return x; };
  });
  if (typeof module === "object" && module.exports) module.exports = K;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this));

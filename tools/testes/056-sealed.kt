sealed interface Resultado
data class Sucesso(val valor: Int) : Resultado
data class Erro(val msg: String) : Resultado
data object Carregando : Resultado

fun mostrar(r: Resultado) = when (r) {
    is Sucesso -> "ok: ${r.valor}"
    is Erro -> "erro: ${r.msg}"
    Carregando -> "carregando..."
}

sealed class Forma {
    class Circulo(val r: Double) : Forma()
    class Quadrado(val l: Double) : Forma()
}

fun main() {
    println(mostrar(Sucesso(42)))
    println(mostrar(Erro("falhou")))
    println(mostrar(Carregando))
    println(Carregando)
    println(Sucesso(1))
    val f: Forma = Forma.Circulo(1.0)
    println(when (f) { is Forma.Circulo -> "círculo"; is Forma.Quadrado -> "quadrado" })
}

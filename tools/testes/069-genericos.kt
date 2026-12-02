class Caixa<T>(val conteudo: T) {
    fun abrir(): T = conteudo
    override fun toString() = "Caixa($conteudo)"
}

fun <T> primeiroOuNulo(lista: List<T>): T? = if (lista.isEmpty()) null else lista[0]

fun <T : Comparable<T>> maior(a: T, b: T): T = if (a > b) a else b

inline fun <reified T> filtrarTipo(lista: List<Any>): List<T> = lista.filterIsInstance<T>()

fun main() {
    val c = Caixa(42)
    println(c.abrir() + 1)
    println(Caixa("texto"))
    println(primeiroOuNulo(listOf("a", "b")))
    println(primeiroOuNulo(emptyList<Int>()))
    println(maior(3, 7))
    println(maior("ana", "bia"))
    println(filtrarTipo<String>(listOf(1, "a", 2.0, "b")))
    val pares: List<Pair<String, Int>> = listOf("x" to 1)
    println(pares)
}

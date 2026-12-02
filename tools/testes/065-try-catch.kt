fun main() {
    try {
        val n = "abc".toInt()
        println(n)
    } catch (e: NumberFormatException) {
        println("Erro: ${e.message}")
    } finally {
        println("sempre roda")
    }
    val valor = try { "12".toInt() } catch (e: Exception) { -1 }
    println(valor)
    val ruim = try { "x".toInt() } catch (e: Exception) { -1 }
    println(ruim)
    try {
        listOf(1)[3]
    } catch (e: IndexOutOfBoundsException) {
        println(e.message)
        println(e::class.simpleName)
    }
    try {
        throw IllegalStateException("estado ruim")
    } catch (e: Exception) {
        println(e)
    }
    try {
        val a = 10 / 0
    } catch (e: ArithmeticException) {
        println(e)
    }
}

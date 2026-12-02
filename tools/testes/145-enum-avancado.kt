enum class Operacao(val simbolo: String) {
    SOMA("+") { override fun aplicar(a: Int, b: Int) = a + b },
    MULT("*") { override fun aplicar(a: Int, b: Int) = a * b };

    abstract fun aplicar(a: Int, b: Int): Int
}

enum class Tamanho { P, M, G }

fun main() {
    for (op in Operacao.entries) println("3 ${op.simbolo} 4 = ${op.aplicar(3, 4)}")
    println(Tamanho.entries.map { it.ordinal })
    println(Tamanho.valueOf("M").compareTo(Tamanho.G))
    println(Tamanho.entries.joinToString("/"))
    println(Tamanho.G.name.lowercase())
    println(Tamanho.entries.firstOrNull { it.name == "X" })
}

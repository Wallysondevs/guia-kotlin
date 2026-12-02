fun repetir(n: Int, acao: (Int) -> Unit) {
    for (i in 1..n) acao(i)
}

fun criarMultiplicador(k: Int): (Int) -> Int = { it * k }

inline fun medir(nome: String, bloco: () -> Int): Int {
    val r = bloco()
    println("$nome deu $r")
    return r
}

fun achar(lista: List<Int>): Int {
    lista.forEach { if (it > 2) return it }
    return -1
}

fun main() {
    repetir(3) { print("$it ") }
    println()
    val triplo = criarMultiplicador(3)
    println(triplo(5))
    medir("soma") { 2 + 3 }
    println(achar(listOf(1, 2, 3, 4)))
    val ops: Map<String, (Int, Int) -> Int> = mapOf("+" to { a, b -> a + b }, "-" to Int::minus)
    println(ops["+"]!!(2, 3))
    println(ops["-"]?.invoke(9, 4))
    val f: ((Int) -> Int)? = null
    println(f?.invoke(1))
    println(listOf(1, 2, 3).map(Int::toString))
}

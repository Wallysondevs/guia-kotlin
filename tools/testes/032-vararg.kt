fun soma(vararg numeros: Int): Int {
    var total = 0
    for (n in numeros) total += n
    return total
}

fun juntar(separador: String, vararg partes: String) = partes.joinToString(separador)

fun main() {
    println(soma())
    println(soma(1, 2, 3))
    val arr = intArrayOf(10, 20, 30)
    println(soma(*arr))
    println(soma(1, *arr, 2))
    println(juntar("-", "a", "b", "c"))
    val lista = arrayOf("x", "y")
    println(juntar(", ", *lista))
}

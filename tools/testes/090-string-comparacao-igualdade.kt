class Caixa(val v: Int)

fun main() {
    val a = "Kotlin"
    val b = "Kot" + "lin".lowercase()
    println(a == b)
    println(a.equals(b))
    println(Caixa(1) == Caixa(1))
    val c = Caixa(2)
    println(c == c)
    println(1 == 1)
    println(listOf(1, 2) == listOf(1, 2))
    println(arrayOf(1) == arrayOf(1))
    println(mapOf(1 to 2) == mapOf(1 to 2))
    val x: Int? = 128
    val y: Int? = 128
    println(x == y)
    println(1.0 == 1.0)
    println(0.1 + 0.2 == 0.3)
}

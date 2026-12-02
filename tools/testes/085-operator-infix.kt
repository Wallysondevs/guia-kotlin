data class Ponto(val x: Int, val y: Int) {
    operator fun plus(o: Ponto) = Ponto(x + o.x, y + o.y)
    operator fun times(k: Int) = Ponto(x * k, y * k)
    operator fun unaryMinus() = Ponto(-x, -y)
}

infix fun Int.vezes(texto: String) = texto.repeat(this)

class Matriz(val dados: List<List<Int>>) {
    operator fun get(i: Int, j: Int) = dados[i][j]
}

fun main() {
    val a = Ponto(1, 2)
    val b = Ponto(3, 4)
    println(a + b)
    println(a * 3)
    println(-a)
    println(3 vezes "ab")
    val m = Matriz(listOf(listOf(1, 2), listOf(3, 4)))
    println(m[1, 0])
    var p = Ponto(0, 0)
    p += Ponto(1, 1)
    println(p)
    println(a == Ponto(1, 2))
}

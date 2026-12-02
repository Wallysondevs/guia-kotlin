fun main() {
    val zeros = IntArray(5)
    println(zeros.contentToString())
    val notas = arrayOf(7.5, 8.0, 6.0)
    println(notas.size)
    println(notas.sum())
    println(notas.average())
    println(Array(4) { it * it }.toList())
    val v = intArrayOf(5, 2, 9, 1)
    v.sort()
    println(v.contentToString())
    println(v.indices)
    println(v.last())
    v[0] = 100
    println(v.joinToString())
    val matriz = Array(2) { IntArray(3) { it } }
    println(matriz.map { it.contentToString() })
    println(arrayOf("a", "b") contentEquals arrayOf("a", "b"))
}

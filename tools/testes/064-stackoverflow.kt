fun infinita(n: Int): Int = infinita(n + 1) + 1

fun main() {
    println(infinita(0))
}

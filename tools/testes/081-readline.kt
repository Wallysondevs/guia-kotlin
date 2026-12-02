fun main() {
    val a = readLine()
    val b = readLine()
    val c = readLine()
    println("[$a] [$b] [$c]")
    val numeros = "3 4 5"
    println(numeros.split(" ").map { it.toInt() }.sum())
}

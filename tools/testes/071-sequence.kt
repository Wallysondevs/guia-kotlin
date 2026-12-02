fun main() {
    val r = sequenceOf(1, 2, 3, 4)
        .map { println("map $it"); it * 2 }
        .filter { println("filter $it"); it > 4 }
        .first()
    println(r)
    println(generateSequence(1) { it * 2 }.take(8).toList())
    val fib = sequence {
        var a = 0
        var b = 1
        while (true) {
            yield(a)
            val t = a + b
            a = b
            b = t
        }
    }
    println(fib.take(10).toList())
    println((1..1_000_000).asSequence().filter { it % 7 == 0 }.map { it * it }.take(3).toList())
    val lista = listOf(1, 2, 3)
    lista.map { println("lista map $it"); it }.filter { println("lista filter $it"); true }
}

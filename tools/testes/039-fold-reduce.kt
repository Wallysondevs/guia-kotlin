fun main() {
    val n = listOf(1, 2, 3, 4)
    println(n.fold(0) { acc, x -> acc + x })
    println(n.fold("") { acc, x -> acc + x })
    println(n.reduce { acc, x -> acc * x })
    println(n.runningFold(0) { acc, x -> acc + x })
    println(n.scan(1) { acc, x -> acc * x })
    println(n.runningReduce { a, b -> a + b })
    println(n.joinToString(separator = " + ", postfix = " = ${n.sum()}"))
    println(n.joinToString(limit = 2))
    println(n.foldRight("") { x, acc -> acc + x })
    println(listOf("a", "b").reduceIndexed { i, acc, s -> "$acc$i$s" })
}

fun teste(): Int {
    try {
        println("try")
        return 1
    } finally {
        println("finally")
    }
}

fun main() {
    println(teste())
    try {
        try {
            throw IllegalArgumentException("interno")
        } finally {
            println("finally interno")
        }
    } catch (e: IllegalArgumentException) {
        println("pegou: ${e.message}")
    }
    val r = try { 10 / 2 } finally { println("sempre") }
    println(r)
    try {
        error("x")
    } catch (e: IllegalStateException) {
        println(e.message)
    } catch (e: Exception) {
        println("geral")
    }
}

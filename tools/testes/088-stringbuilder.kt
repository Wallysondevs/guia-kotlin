fun main() {
    val sb = StringBuilder()
    sb.append("Olá")
    sb.append(", ").append("Ana")
    sb.appendLine("!")
    sb.append(42)
    println(sb)
    println(sb.length)
    val s = buildString {
        for (i in 1..3) append(i).append(' ')
        append("fim")
    }
    println(s)
    println(StringBuilder("abc").reverse())
    println(sb.insert(0, ">> ").toString().lines())
}

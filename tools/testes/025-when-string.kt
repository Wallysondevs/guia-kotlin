fun main() {
    val cmd = "sair"
    when (cmd) {
        "abrir" -> println("abrindo")
        "sair", "fechar" -> println("tchau")
        else -> println("comando desconhecido")
    }
    val c = 'x'
    val tipo = when (c) {
        in 'a'..'z' -> "minúscula"
        in 'A'..'Z' -> "maiúscula"
        else -> "outro"
    }
    println(tipo)
    val r = when (val n = 15) {
        in 0..9 -> "um dígito: $n"
        else -> "mais dígitos: $n"
    }
    println(r)
}

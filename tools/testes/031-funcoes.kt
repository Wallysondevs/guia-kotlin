fun saudacao(nome: String, saudacao: String = "Olá"): String {
    return "$saudacao, $nome!"
}

fun quadrado(x: Int) = x * x

fun mostrar(texto: String) {
    println(">> $texto")
}

fun main() {
    println(saudacao("Ana"))
    println(saudacao("Bia", "Bom dia"))
    println(saudacao(saudacao = "Oi", nome = "Caio"))
    println(quadrado(9))
    mostrar("teste")
    val r = mostrar("de novo")
    println(r)
    println(mostrar("x") == Unit)
}

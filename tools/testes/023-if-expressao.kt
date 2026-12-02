fun main() {
    val a = 7
    val b = 3
    val maior = if (a > b) a else b
    println(maior)
    val nota = 6.5
    val situacao = if (nota >= 7) {
        "aprovado"
    } else if (nota >= 5) {
        "recuperação"
    } else {
        "reprovado"
    }
    println(situacao)
    if (a % 2 == 0) println("par") else println("ímpar")
    val x = if (b > 10) "grande" else if (b > 2) "médio" else "pequeno"
    println(x)
}

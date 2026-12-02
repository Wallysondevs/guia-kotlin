fun main() {
    println("7".padStart(3, '0'))
    println("Ana".padEnd(6, '.') + "|")
    println("abc".padStart(2))
    println("[" + "x".padStart(4) + "]")
    println("-".repeat(10))
    println("ab".repeat(3))
    val itens = listOf("Pão" to 2.5, "Leite" to 4.75)
    for ((nome, preco) in itens) {
        println(nome.padEnd(8) + "%6.2f".format(preco))
    }
}

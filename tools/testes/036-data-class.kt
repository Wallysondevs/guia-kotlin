data class Pessoa(val nome: String, val idade: Int)

fun main() {
    val ana = Pessoa("Ana", 30)
    println(ana)
    val ana2 = Pessoa("Ana", 30)
    println(ana == ana2)
    println(ana === ana2)
    val velha = ana.copy(idade = 31)
    println(velha)
    val (nome, idade) = ana
    println("$nome tem $idade")
    println(ana.component1())
    println(ana.hashCode() == ana2.hashCode())
    val pessoas = listOf(Pessoa("Bia", 25), ana, Pessoa("Caio", 40))
    println(pessoas.sortedBy { it.idade })
    println(pessoas.maxBy { it.idade }.nome)
}

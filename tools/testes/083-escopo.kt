data class Pessoa(var nome: String = "", var idade: Int = 0)

fun main() {
    val p = Pessoa().apply {
        nome = "Ana"
        idade = 30
    }
    println(p)
    val tam = p.nome.let { it.length * 2 }
    println(tam)
    val r = with(p) { "$nome tem $idade" }
    println(r)
    val s = p.run { idade + 1 }
    println(s)
    val lista = mutableListOf(1).also { println("criada: $it") }
    lista.add(2)
    println(lista)
    val n: String? = null
    println(n?.let { "tem: $it" } ?: "nulo")
    println(run { 1 + 2 })
    println(p.takeIf { it.idade > 18 }?.nome)
    println(p.takeUnless { it.idade > 18 })
}

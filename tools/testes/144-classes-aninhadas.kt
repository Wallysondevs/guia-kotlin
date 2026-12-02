class Loja(val nome: String) {
    class Endereco(val rua: String)
    inner class Caixa(val numero: Int) {
        fun descricao() = "caixa $numero da $nome"
    }
}

class Pessoa(val nome: String) {
    override fun equals(other: Any?) = other is Pessoa && other.nome == nome
    override fun hashCode() = nome.hashCode()
    override fun toString() = "Pessoa:$nome"
}

fun main() {
    val l = Loja("Padaria")
    println(Loja.Endereco("Rua A").rua)
    println(l.Caixa(2).descricao())
    println(Pessoa("Ana") == Pessoa("Ana"))
    println(setOf(Pessoa("Ana"), Pessoa("Ana")).size)
    println(Pessoa("Bia"))
    println("Ana".hashCode())
}

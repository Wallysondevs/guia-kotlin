class Retangulo(val largura: Int, val altura: Int) {
    val area: Int
        get() = largura * altura
    var nome: String = ""
        set(valor) {
            field = valor.trim().uppercase()
        }
}

class Pessoa(nome: String) {
    val nome = nome
    var idade = 0
        set(v) {
            if (v >= 0) field = v
        }
}

fun main() {
    val r = Retangulo(3, 4)
    println(r.area)
    r.nome = "  quadro  "
    println("[${r.nome}]")
    val p = Pessoa("Ana")
    p.idade = 30
    p.idade = -5
    println("${p.nome} ${p.idade}")
}

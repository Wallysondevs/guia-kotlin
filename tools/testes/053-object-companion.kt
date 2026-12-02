object Contador {
    var total = 0
    fun incrementar() = ++total
}

class Usuario private constructor(val nome: String) {
    companion object {
        const val MAXIMO = 3
        var criados = 0
        fun criar(nome: String): Usuario {
            criados++
            return Usuario(nome)
        }
    }
}

fun main() {
    Contador.incrementar()
    Contador.incrementar()
    println(Contador.total)
    val u = Usuario.criar("Ana")
    Usuario.criar("Bia")
    println("${u.nome} ${Usuario.criados} ${Usuario.MAXIMO}")
    val ponto = object {
        val x = 1
        val y = 2
    }
    println(ponto.x + ponto.y)
    println(Contador)
}

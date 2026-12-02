class Tela {
    lateinit var titulo: String
    fun mostrar() = println(titulo)
}

fun main() {
    val t = Tela()
    t.mostrar()
}

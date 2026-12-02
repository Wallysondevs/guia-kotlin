interface Animal {
    val nome: String
    fun som(): String
}

class Gato : Animal {
    override fun som() = "miau"
}

fun main() {
    println(Gato().som())
}

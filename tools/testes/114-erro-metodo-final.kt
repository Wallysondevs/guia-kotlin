open class Animal {
    fun som() = "..."
}

class Gato : Animal() {
    override fun som() = "miau"
}

fun main() {
    println(Gato().som())
}

open class Animal(val nome: String) {
    open fun som() = "..."
    fun apresentar() = println("$nome faz ${som()}")
}

class Cachorro(nome: String) : Animal(nome) {
    override fun som() = "au au"
}

class Gato(nome: String) : Animal(nome) {
    override fun som() = "miau, " + super.som()
}

abstract class Forma {
    abstract fun area(): Double
    override fun toString() = "${this::class.simpleName} com área ${area()}"
}

class Quadrado(val lado: Double) : Forma() {
    override fun area() = lado * lado
}

fun main() {
    val bichos: List<Animal> = listOf(Cachorro("Rex"), Gato("Mimi"), Animal("Genérico"))
    for (b in bichos) b.apresentar()
    println(Quadrado(3.0))
    println(bichos[0] is Animal)
    println(bichos[1] is Cachorro)
}

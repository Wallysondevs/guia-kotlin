interface Nadador {
    fun nadar() = println("nadando")
}

interface Voador {
    val altitude: Int
    fun voar()
}

class Pato : Nadador, Voador {
    override val altitude = 100
    override fun voar() = println("voando a $altitude m")
}

interface A { fun oi() = "A" }
interface B { fun oi() = "B" }
class C : A, B { override fun oi() = super<A>.oi() + super<B>.oi() }

fun interface Conversor { fun converter(x: Int): String }

fun main() {
    val p = Pato()
    p.nadar()
    p.voar()
    println(C().oi())
    val c = Conversor { "valor $it" }
    println(c.converter(7))
}

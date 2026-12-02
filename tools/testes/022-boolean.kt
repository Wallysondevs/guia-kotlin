fun main() {
    val chovendo = true
    val frio = false
    println(chovendo && frio)
    println(chovendo || frio)
    println(!chovendo)
    println(chovendo xor frio)
    println(3 > 2 && 2 > 1)
    println(5 == 5)
    println(5 != 5)
    println("a" == "a")
    val idade = 17
    val podeVotar = idade >= 16
    println("Pode votar? $podeVotar")
    println(true.toString().uppercase())
    println("true".toBoolean())
    println("sim".toBoolean())
}

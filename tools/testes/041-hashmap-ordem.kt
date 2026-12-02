fun main() {
    val frutas = listOf("banana", "abacaxi", "uva", "maçã", "pera", "laranja", "kiwi")
    val h = HashMap<String, Int>()
    val l = mutableMapOf<String, Int>()
    for (f in frutas) { h[f] = f.length; l[f] = f.length }
    println(h)
    println(l)
    println(hashMapOf(30 to "a", 2 to "b", 17 to "c", 100 to "d"))
    println(hashSetOf("z", "a", "m", "b"))
    println(hashSetOf(50, 3, 20, 1))
    println(setOf("z", "a", "m"))
    println(h.keys.first())
}

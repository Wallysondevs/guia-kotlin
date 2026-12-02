fun aplicar(x: Int, f: (Int) -> Int): Int = f(x)

fun dobrar(x: Int) = x * 2

fun main() {
    val dobro = { x: Int -> x * 2 }
    println(dobro(4))
    val soma: (Int, Int) -> Int = { a, b -> a + b }
    println(soma(2, 3))
    println(aplicar(5) { it + 1 })
    println(aplicar(5, ::dobrar))
    val nums = listOf(1, 2, 3, 4)
    println(nums.map { it * it })
    println(nums.filter { it % 2 == 0 })
    val saudar: () -> Unit = { println("oi!") }
    saudar()
    var contador = 0
    val inc = { contador++ }
    inc(); inc()
    println(contador)
    val f = String::length
    println(f("Kotlin"))
}

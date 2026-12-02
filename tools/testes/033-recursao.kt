fun fatorial(n: Int): Long = if (n <= 1) 1 else n * fatorial(n - 1)

tailrec fun somaAte(n: Int, acc: Long = 0): Long = if (n == 0) acc else somaAte(n - 1, acc + n)

fun fib(n: Int): Int = if (n < 2) n else fib(n - 1) + fib(n - 2)

fun main() {
    println(fatorial(5))
    println(fatorial(20))
    println(fatorial(25))
    println(somaAte(100000))
    println((0..10).map { fib(it) })
    fun dobro(x: Int) = x * 2
    println(dobro(21))
}

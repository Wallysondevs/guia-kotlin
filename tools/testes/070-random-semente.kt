import kotlin.random.Random

fun main() {
    val r = Random(42)
    println(r.nextInt(100))
    println(r.nextInt(100))
    println(r.nextInt(100))
    println(r.nextInt(1, 7))
    println(r.nextInt())
    println(r.nextBoolean())
    val r2 = Random(42)
    println(List(5) { r2.nextInt(10) })
    println(listOf(1, 2, 3, 4, 5).shuffled(Random(7)))
    println(Random(1).nextDouble())
    println(Random(2024).nextLong())
    println((1..6).random(Random(3)))
    println(listOf("a", "b", "c").random(Random(5)))
}

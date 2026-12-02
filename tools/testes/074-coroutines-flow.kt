import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun numeros(): Flow<Int> = flow {
    for (i in 1..3) {
        delay(10)
        emit(i)
    }
}

fun main() = runBlocking {
    numeros().collect { println("recebi $it") }
    numeros().map { it * 10 }.filter { it > 10 }.collect { println(it) }
    println(flowOf("a", "b").toList())
    println((1..5).asFlow().take(2).toList())
    val r = withTimeoutOrNull(50) { delay(100); "pronto" }
    println(r)
}

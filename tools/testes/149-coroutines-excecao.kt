import kotlinx.coroutines.*

fun main() = runBlocking {
    val r = runCatching {
        coroutineScope {
            launch { delay(10); throw IllegalStateException("falhou no filho") }
            launch { delay(100); println("não chega") }
        }
    }
    println(r.exceptionOrNull()?.message)
    val h = async { delay(5); 21 * 2 }
    println(h.await())
    try {
        withTimeout(30) { delay(100) }
    } catch (e: TimeoutCancellationException) {
        println("timeout: ${e.message}")
    }
}

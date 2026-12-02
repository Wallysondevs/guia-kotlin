import kotlinx.coroutines.*

fun main() = runBlocking {
    withTimeout(100) {
        delay(500)
        println("não chega aqui")
    }
}

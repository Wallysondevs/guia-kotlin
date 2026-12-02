import kotlinx.coroutines.*

fun main() = runBlocking {
    launch {
        delay(200)
        println("mundo!")
    }
    launch {
        delay(100)
        println("segundo")
    }
    println("Olá,")
}

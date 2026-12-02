import kotlinx.coroutines.*

suspend fun buscarPreco(item: String): Double {
    delay(100)
    return item.length * 1.5
}

fun main() = runBlocking {
    val a = async { buscarPreco("pão") }
    val b = async { buscarPreco("leite") }
    println("total: ${a.await() + b.await()}")
    val job = launch {
        repeat(5) { i ->
            println("trabalhando $i")
            delay(50)
        }
    }
    delay(120)
    job.cancel()
    job.join()
    println("cancelado")
    coroutineScope {
        launch { println("filho") }
    }
    println("fim")
}

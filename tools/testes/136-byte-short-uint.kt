fun main() {
    val b: Byte = 127
    println((b + 1).toByte())
    println(Byte.MIN_VALUE)
    val s: Short = 32767
    println((s + 1).toShort())
    val u: UInt = 4_000_000_000u
    println(u)
    println(UInt.MAX_VALUE)
    println(0u - 1u)
    println(255.toUByte())
    println(300.toUByte())
    println(Int.MAX_VALUE.toUInt() + 1u)
    println((-1L).toULong())
}

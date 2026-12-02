fun main() {
    println("%,d".format(1234567))
    println("%,.2f".format(1234567.891))
    println("%d%%".format(50))
    println("%x".format(255))
    println("%X".format(255))
    println("%o".format(8))
    println("%05d".format(42))
    println("%+d".format(42))
    println("%,d".format(-9876543210L))
    println("R$ %,.2f".format(1500.5))
    println("%10.2f|".format(-3.5))
    println("%-6d|".format(7))
}

package ch.duartesantos.opengym.wear

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class CircuitBuzzTest {
    private val cues = listOf(CircuitCue(10_000.0, "work"), CircuitCue(30_000.0, "rest"), CircuitCue(40_000.0, "work"), CircuitCue(60_000.0, "end"))
    private val W = CircuitBuzz.Haptic.WORK
    private val R = CircuitBuzz.Haptic.REST
    private val E = CircuitBuzz.Haptic.END

    @Test fun workRestAndTheEndEachBuzz() {
        assertEquals(listOf(10_000L to W, 30_000L to R, 40_000L to W, 60_000L to E), CircuitBuzz.plan(cues, 0, 0))
    }

    @Test fun pastCuesAndUnknownPhasesAreDropped() {
        assertEquals(listOf(W, E), CircuitBuzz.plan(cues + CircuitCue(70_000.0, "nap"), 0, 35_000).map { it.second })
    }

    @Test fun theClockOffsetMovesEveryCue() {
        assertEquals(12_000L, CircuitBuzz.plan(cues, 2_000, 0).first().first)
    }

    @Test fun theCountedRestsOwnEndIsNotBuzzedTwice() {
        assertEquals(listOf(R, W, E), CircuitBuzz.plan(cues, 0, 0, restEnd = 10_400).map { it.second })
    }

    @Test fun olderPhonesSendNoCircuit() {
        val base = """{"v":1,"unit":"kg","active":{"id":"w","name":"n","unit":"kg","cur":0,"restSec":0,"entries":[]""" 
        assertNull(Snapshot.parse("$base}}")!!.active!!.circuit)
        assertEquals(listOf(CircuitCue(5.0, "rest")), Snapshot.parse("""$base,"circuit":[{"at":5,"phase":"rest"}]}}""")!!.active!!.circuit)
        assertEquals(emptyList<Pair<Long, CircuitBuzz.Haptic>>(), CircuitBuzz.plan(null, 0, 0))
    }
}

import XCTest
@testable import WatchCore

final class CircuitBuzzTests: XCTestCase {
    let cues = [CircuitCue(at: 10_000, phase: "work"), CircuitCue(at: 30_000, phase: "rest"),
                CircuitCue(at: 40_000, phase: "work"), CircuitCue(at: 60_000, phase: "end")]

    func testWorkStartsRestStopsEndSucceeds() {
        let p = CircuitBuzz.plan(cues, off: 0, now: 0)
        XCTAssertEqual(p.map(\.haptic), [.start, .stop, .start, .success])
        XCTAssertEqual(p.map(\.delay), [10, 30, 40, 60])
    }

    func testPastCuesAndUnknownPhasesAreDropped() {
        let p = CircuitBuzz.plan(cues + [CircuitCue(at: 70_000, phase: "nap")], off: 0, now: 35_000)
        XCTAssertEqual(p.map(\.haptic), [.start, .success])
    }

    func testTheWatchClockOffsetMovesEveryCue() {
        XCTAssertEqual(CircuitBuzz.plan(cues, off: 2_000, now: 0).first?.delay, 12)
    }

    func testTheCountedRestsOwnEndIsNotBuzzedTwice() {
        let p = CircuitBuzz.plan(cues, off: 0, now: 0, restEnd: 10_400)
        XCTAssertEqual(p.map(\.haptic), [.stop, .start, .success])
    }

    func testOlderPhonesSendNoCircuit() throws {
        let json = #"{"id":"w","name":"n","unit":"kg","cur":0,"restSec":0,"entries":[]}"#
        let a = try JSONDecoder().decode(ActiveWorkout.self, from: Data(json.utf8))
        XCTAssertNil(a.circuit)
        let b = try JSONDecoder().decode(ActiveWorkout.self, from: Data(#"{"id":"w","name":"n","unit":"kg","cur":0,"restSec":0,"entries":[],"circuit":[{"at":5,"phase":"rest"}]}"#.utf8))
        XCTAssertEqual(b.circuit, [CircuitCue(at: 5, phase: "rest")])
    }
}

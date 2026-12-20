// A circuit's buzzes on the wrist: the phone books when each coming step starts (a work, a rest,
// the end; watch-sync circuitCues), and the watch plays each on its own clock, so they land with
// the phone locked in a pocket. The idea is Buzzy's: start on work, stop on rest.
import Foundation

struct CircuitCue: Codable, Equatable {
    /// When the step starts, ms on the phone's clock.
    var at: Double
    /// "work", "rest" or "end".
    var phase: String
}

enum CircuitBuzz {
    enum Haptic: Equatable { case start, stop, success }

    static func haptic(_ phase: String) -> Haptic? {
        switch phase {
        case "work": return .start
        case "rest": return .stop
        case "end": return .success
        default: return nil
        }
    }

    /// The buzzes still to come: seconds from now, and which. `off` is how far this watch's clock is
    /// ahead of the phone's (ms); `now` is this watch's clock (ms). A cue at the end of the rest the
    /// watch already counts down (`restEnd`, watch clock) is left out: that rest's own end buzzes.
    static func plan(_ cues: [CircuitCue], off: Double, now: Double, restEnd: Double? = nil) -> [(delay: Double, haptic: Haptic)] {
        cues.compactMap { c in
            let at = c.at + off
            guard at > now, let h = haptic(c.phase) else { return nil }
            if let r = restEnd, abs(at - r) < 1500 { return nil }
            return ((at - now) / 1000, h)
        }
    }
}

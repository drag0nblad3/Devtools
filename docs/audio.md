# Procedural sound effects

    node bin/audio.mjs examples/audio.json godot-lab/audio

Generate original deterministic mono PCM16 WAV files. Each effect mixes up to 16 seeded layers: sine, triangle, square, saw or noise, independent start/duration, exponential frequency sweep, attack/decay/sustain/release and optional one-pole filters. Non-sine periodic waves use a capped harmonic series below Nyquist. Short safety fades prevent hard start/end clicks. The master reduces gain only if a peak limit is exceeded and records peak/RMS/duration/byte count. This is not a perceptual loudness normalizer, music composer, seamless ambient loop generator or spatial audio engine.

Examples: UI tap, confirmation, cancellation, impact, sweep, sparkle, machine startup and wind gust. All generated from original recipes; no sampled third-party audio. Default sample rate 24 kHz, configurable 8–48 kHz. Audition and adjust layers for the intended game mix. Godot validation checks the imported mono AudioStreamWAV duration; audio output hardware is not needed.

# Seamless procedural ambience

    node bin/ambient.mjs examples/ambient.json godot-lab/ambient

Three original periodic audio textures (wind, water, machinery) use wrapped smooth noise lattices and integer-cycle oscillator harmonics. WAV samples cover [0,T) without duplicating the endpoint. Each file has a manifest with duration, exact sample-loop boundaries, peak, RMS, seam step and continuous endpoint error. Output is mono PCM16, 8–48 kHz. DC is removed and peak gain only reduced. The periodic function is continuous with wrapped interpolation; sampled seams should be comparable to ordinary adjacent samples. This is mathematical seam validation, not perceptual audio quality or strictly band-limited noise synthesis.

ambient_stream.gd duplicates a generated PCM16 AudioStreamWAV and sets forward looping at sample boundaries without mutating the original resource. Import without resampling/compression or update the loop indices to match imported sample data. The headless fixture verifies the loop resource; no speaker/audio quality test is performed. Use game-specific volume, fades, buses and spatial placement. Not a music composition system.

Godot 4.5 defaults to QOA compression for imported WAVs. Set Compress > Mode to PCM (0), disable trimming/resampling, and reimport for the adapter. The fixture explicitly reads the source WAV with AudioStreamWAV.load_from_file and compress/mode=0; exported games should use PCM-imported resources rather than assume source WAV files are packaged.

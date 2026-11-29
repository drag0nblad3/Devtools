extends RefCounted
## Make an independent loop-enabled PCM WAV resource.
## Only generated mono PCM16 files are supported by this adapter.
static func build(source: AudioStreamWAV, begin: int, end: int) -> AudioStreamWAV:
	if source == null or source.stereo or source.format != AudioStreamWAV.FORMAT_16_BITS or begin < 0 or end <= begin or end > int(source.data.size() / 2.0):
		return null
	var stream := source.duplicate() as AudioStreamWAV
	stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
	stream.loop_begin = begin
	stream.loop_end = end
	return stream

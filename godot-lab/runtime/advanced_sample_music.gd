extends RefCounted
## One sample clock and one generator queue. No two-player drift.
## Commands apply to samples not yet enqueued; already buffered audio is immutable.
var _bank: Dictionary = {}
var _rate: int = 0
var _current: String = ""
var _pending: Dictionary = {}
var _cursor: int = 0
var _clipped: int = 0
var _peak: float = 1.0

func configure(cues: Dictionary, initial: String, rate: int, peak: float = 1.0) -> bool:
	if not _bank.is_empty() or cues.is_empty() or cues.size()>32 or not cues.has(initial) or rate<8000 or rate>48000 or not is_finite(peak) or peak<=0.0 or peak>1.0:
		return false
	var total: int = 0
	for id: Variant in cues:
		var pcm: Variant = cues[id]
		if not id is String or String(id).is_empty() or not pcm is PackedFloat32Array or pcm.is_empty() or pcm.size()>rate*120:
			return false
		total += pcm.size()
		if total>rate*240:
			return false
		for v: float in pcm:
			if not is_finite(v) or absf(v)>1.0:
				return false
	_bank = cues.duplicate(true)
	_rate = rate
	_current = initial
	_peak = peak
	return true

func schedule(cue: String, frame: int, fade_frames: int) -> String:
	if not _bank.has(cue) or frame<0 or frame>9007199254740991 or fade_frames<0 or fade_frames>_rate*60 or frame>9007199254740991-fade_frames:
		return "invalid"
	if frame<_cursor:
		return "late"
	if not _pending.is_empty():
		return "busy"
	if cue==_current:
		return "unchanged"
	_pending = {"cue":cue,"frame":frame,"fade":fade_frames}
	return "scheduled"

func _sample(id: String, frame: int) -> float:
	var pcm: PackedFloat32Array = _bank[id]
	return pcm[frame%pcm.size()]

func render(count: int) -> PackedVector2Array:
	var output := PackedVector2Array()
	if _bank.is_empty() or count<0 or count>8192 or _cursor>9007199254740991-count:
		return output
	output.resize(count)
	for i: int in range(count):
		if not _pending.is_empty() and _cursor>=int(_pending["frame"])+int(_pending["fade"]):
			_current = _pending["cue"]
			_pending.clear()
		var v: float = _sample(_current,_cursor)
		if not _pending.is_empty() and _cursor>=int(_pending["frame"]):
			var p: float = float(_cursor-int(_pending["frame"]))/float(_pending["fade"])
			v = v*cos(p*PI*0.5)+_sample(_pending["cue"],_cursor)*sin(p*PI*0.5)
		if absf(v)>_peak:
			_clipped += 1
			v = clampf(v,-_peak,_peak)
		output[i] = Vector2(v,v)
		_cursor += 1
	return output

func pump(playback: AudioStreamGeneratorPlayback, max_frames: int = 1024) -> Dictionary:
	if not is_instance_valid(playback) or max_frames<1 or max_frames>8192 or _bank.is_empty():
		return {"status":"invalid"}
	var count: int = mini(playback.get_frames_available(),max_frames)
	if count<=0:
		return {"status":"full","cursor":_cursor}
	var old_cursor: int = _cursor
	var old_current: String = _current
	var old_pending: Dictionary = _pending.duplicate()
	var old_clipped: int = _clipped
	var pcm := render(count)
	if pcm.size()!=count or not playback.push_buffer(pcm):
		_cursor = old_cursor
		_current = old_current
		_pending = old_pending
		_clipped = old_clipped
		return {"status":"queue_rejected","cursor":_cursor}
	return {"status":"complete","frames":count,"cursor":_cursor,"skips":playback.get_skips()}

func view() -> Dictionary:
	return {"cursor":_cursor,"current":_current,"pending":_pending.duplicate(),"clipped":_clipped,"sample_rate":_rate}

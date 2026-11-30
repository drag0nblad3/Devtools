extends RefCounted
## Component migration/validation; no live-world mutation or object decoding.
var _game: String = ""
var _schemas: Dictionary = {}

static func _id(value: Variant) -> bool:
	if not value is String or value.is_empty() or value.length() > 160:
		return false
	for i: int in range(value.length()):
		var c: int = value.unicode_at(i)
		var alpha: bool = (c >= 65 and c <= 90) or (c >= 97 and c <= 122) or (c >= 48 and c <= 57)
		if not alpha and (i == 0 or c not in [45,46,95]):
			return false
	return true

# Variant payloads may contain packed arrays and mathematical types, but no
# objects, callables, signals or cyclic container structures. Bound traversal.
static func _safe(value: Variant, depth: int, count: Array[int]) -> bool:
	count[0] += 1
	if depth > 64 or count[0] > 2000000:
		return false
	match typeof(value):
		TYPE_OBJECT, TYPE_CALLABLE, TYPE_SIGNAL, TYPE_RID:
			return false
		TYPE_ARRAY:
			for v: Variant in value:
				if not _safe(v,depth+1,count):
					return false
		TYPE_DICTIONARY:
			for key: Variant in value:
				if not _safe(key,depth+1,count) or not _safe(value[key],depth+1,count):
					return false
		TYPE_FLOAT:
			return is_finite(value)
	return true

static func _hash(bytes: PackedByteArray) -> PackedByteArray:
	var context := HashingContext.new()
	if context.start(HashingContext.HASH_SHA256) != OK:
		return PackedByteArray()
	if context.update(bytes) != OK:
		return PackedByteArray()
	return context.finish()

func configure(game: String, definitions: Array[Dictionary]) -> bool:
	if not _id(game) or definitions.is_empty() or definitions.size() > 1024:
		return false
	var next: Dictionary = {}
	for d: Dictionary in definitions:
		var id: Variant = d.get("id")
		var version: Variant = d.get("version")
		var validate: Variant = d.get("validate")
		var required: Variant = d.get("required",true)
		var migrations: Variant = d.get("migrations",{})
		if not _id(id) or next.has(id) or not version is int or version < 1 or not validate is Callable or not validate.is_valid() or not required is bool or not migrations is Dictionary:
			return false
		for v: Variant in migrations:
			if not v is int or v < 1 or v >= version or not migrations[v] is Callable or not migrations[v].is_valid():
				return false
		next[id] = {"version":version,"validate":validate,"required":required,"migrations":migrations.duplicate()}
	_game = game
	_schemas = next
	return true

func _valid(state: Variant, schema: Dictionary) -> bool:
	if not _safe(state,0,[0]):
		return false
	var result: Variant = schema["validate"].call(bytes_to_var(var_to_bytes(state)))
	return result is bool and result

func capture(components: Dictionary, sequence: int) -> Dictionary:
	if _game.is_empty() or sequence < 0 or components.size() > 1024:
		return {}
	for id: Variant in components:
		if not _schemas.has(id) or not _valid(components[id],_schemas[id]):
			return {}
	var records: Array[Dictionary] = []
	var ids: Array = _schemas.keys()
	ids.sort()
	for id: String in ids:
		if not components.has(id):
			if _schemas[id]["required"]:
				return {}
			continue
		records.append({"id":id,"version":_schemas[id]["version"],"state":components[id]})
	var bytes: PackedByteArray = var_to_bytes({"game":_game,"sequence":sequence,"components":records})
	if bytes.size() > 67108864:
		return {}
	return {"format":1,"body":bytes,"sha256":_hash(bytes)}

func prepare(packet: Dictionary) -> Dictionary:
	if _game.is_empty() or packet.get("format") != 1 or not packet.get("body") is PackedByteArray or not packet.get("sha256") is PackedByteArray:
		return {}
	var bytes: PackedByteArray = packet["body"]
	if bytes.is_empty() or bytes.size() > 67108864 or packet["sha256"].size() != 32 or _hash(bytes) != packet["sha256"]:
		return {}
	# bytes_to_var disallows object decoding. The file adapter expects trusted
	# local files; this checksum is not authentication.
	var body: Variant = bytes_to_var(bytes)
	if not body is Dictionary or body.get("game") != _game or not body.get("sequence") is int or body["sequence"] < 0 or not body.get("components") is Array or body["components"].size() > 1024:
		return {}
	var components: Dictionary = {}
	var migrated: Array[Dictionary] = []
	for c: Variant in body["components"]:
		if not c is Dictionary or not _schemas.has(c.get("id")) or components.has(c["id"]) or not c.get("version") is int or c["version"] < 1 or not c.has("state"):
			return {}
		var id: String = c["id"]
		var schema: Dictionary = _schemas[id]
		var v: int = c["version"]
		if v > schema["version"]:
			return {}
		var state: Variant = c["state"]
		if not _safe(state,0,[0]):
			return {}
		while v < schema["version"]:
			if not schema["migrations"].has(v):
				return {}
			state = schema["migrations"][v].call(bytes_to_var(var_to_bytes(state)))
			if not _safe(state,0,[0]):
				return {}
			v += 1
		if not _valid(state,schema):
			return {}
		if v != c["version"]:
			migrated.append({"id":id,"from":c["version"],"to":v})
		components[id] = state
	var normalized: Dictionary = capture(components,body["sequence"])
	if normalized.is_empty():
		return {}
	return {"sequence":body["sequence"],"components":components,"migrated":migrated,"packet":normalized}

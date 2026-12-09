class_name ChapterFlow
extends RefCounted

## Chapter 1 flow controller: the single table of which scene may follow
## which, so the seven beats can never be skipped out of order.
## Sequence: bedroom -> kitchen -> street -> clock -> street (return)
##          -> kitchen (return) -> bedroom (book).

const SCENES := {
	"bedroom": "res://scenes/chapter1/bedroom.tscn",
	"kitchen": "res://scenes/chapter1/kitchen.tscn",
	"street": "res://scenes/chapter1/street.tscn",
	"clock": "res://scenes/chapter1/clock_scene.tscn",
}

const ALLOWED := {
	"bedroom": ["kitchen"],
	"kitchen": ["street", "bedroom"],
	"street": ["clock", "kitchen"],
	"clock": ["street"],
}

## Test hook: when true, go_to() records the request instead of changing
## scene, so the headless self-play test can verify the flow.
static var test_mode := false
static var last_requested := ""


static func is_allowed(from_id: String, to_id: String) -> bool:
	return ALLOWED.has(from_id) and to_id in ALLOWED[from_id]


static func go_to(tree: SceneTree, from_id: String, to_id: String) -> bool:
	if not is_allowed(from_id, to_id):
		push_warning("ChapterFlow: blocked out-of-order transition %s -> %s" % [from_id, to_id])
		return false
	GameState.current_scene_id = to_id
	GameState.autosave()
	if test_mode:
		last_requested = to_id
		return true
	tree.change_scene_to_file(SCENES[to_id])
	return true

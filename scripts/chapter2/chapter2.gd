class_name Chapter2Flow
extends RefCounted

## Chapter 2 flow controller: the single table of which scene may follow
## which, so the beats can never be skipped out of order.
## Sequence: hole -> creation -> bookfall.
## The bookfall scene is the end of the built content. The expanded
## field-battle opening (wake in a field, defeat two enemies, rescue the
## girl) needs the combat foundation from a later build step and is NOT
## part of this flow.

const SCENES := {
	"hole": "res://scenes/chapter2/hole.tscn",
	"creation": "res://scenes/chapter2/creation.tscn",
	"bookfall": "res://scenes/chapter2/bookfall.tscn",
}

const ALLOWED := {
	"hole": ["creation"],
	"creation": ["bookfall"],
	"bookfall": [],
}

## Test hook: when true, go_to() records the request instead of changing
## scene, so the headless self-play test can verify the flow.
static var test_mode := false
static var last_requested := ""


static func is_allowed(from_id: String, to_id: String) -> bool:
	return ALLOWED.has(from_id) and to_id in ALLOWED[from_id]


static func go_to(tree: SceneTree, from_id: String, to_id: String) -> bool:
	if not is_allowed(from_id, to_id):
		push_warning("Chapter2Flow: blocked out-of-order transition %s -> %s" % [from_id, to_id])
		return false
	GameState.current_scene_id = to_id
	GameState.autosave()
	if test_mode:
		last_requested = to_id
		return true
	tree.change_scene_to_file(SCENES[to_id])
	return true


## Chapter boundary: called when the player dismisses the Chapter 1 end
## screen (the book has been opened). Starts Chapter 2 in the hole.
static func begin(tree: SceneTree) -> void:
	GameState.current_scene_id = "hole"
	GameState.autosave()
	if test_mode:
		last_requested = "hole"
		return
	tree.change_scene_to_file(SCENES["hole"])

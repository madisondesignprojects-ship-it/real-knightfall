extends Node2D

## Main — entry point. Loads the Chapter 1 flow.
## The title labels in main.tscn are the pre-game title card; they are
## removed once Chapter 1 boots so they never overlay gameplay.

const CHAPTER1_ENTRY := "res://scenes/chapter1/bedroom.tscn"


func _ready() -> void:
	ChapterScene.ensure_input()
	for child_name in ["Background", "Title", "Subtitle"]:
		var n := get_node_or_null(child_name)
		if n != null:
			n.queue_free()
	var scene: PackedScene = load(CHAPTER1_ENTRY)
	if scene == null:
		push_error("Main: could not load Chapter 1 entry scene: %s" % CHAPTER1_ENTRY)
		return
	var instance: Node = scene.instantiate()
	add_child(instance)

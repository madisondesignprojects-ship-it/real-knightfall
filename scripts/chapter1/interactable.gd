class_name Interactable
extends Area2D

## One shared interactable: a proximity zone around an object. The scene
## (ChapterScene) shows the prompt for the nearest one in range and the
## player walks to / triggers it. No per-object copy-pasted logic.

var prompt_text := ""
var on_interact: Callable
var enabled := true
var player_near := false
var radius := 90.0


func _ready() -> void:
	add_to_group("interactables")
	input_pickable = false
	var shape := CollisionShape2D.new()
	var circle := CircleShape2D.new()
	circle.radius = radius
	shape.shape = circle
	add_child(shape)
	body_entered.connect(_on_body_entered)
	body_exited.connect(_on_body_exited)


func trigger() -> void:
	if not enabled:
		return
	if on_interact.is_valid():
		on_interact.call()


func _on_body_entered(body: Node2D) -> void:
	if body.is_in_group("player"):
		player_near = true


func _on_body_exited(body: Node2D) -> void:
	if body.is_in_group("player"):
		player_near = false

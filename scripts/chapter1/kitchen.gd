class_name KitchenScene
extends ChapterScene

## Kitchen — Beat 2 (Mom tells him to get ready for school), Beat 3
## (breakfast gate: the exit does not progress until breakfast is eaten),
## and Beat 6 (return home: Mom asks how school was).

var _plate_sprite: Sprite2D
var _plate_interactable: Interactable
var _exit_interactable: Interactable


func _ready() -> void:
	super._ready()
	scene_id = "kitchen"
	# Room is 800 tall (was 900) so the bottom-wall door is visible from
	# the spawn instead of sitting off-screen at the bottom edge.
	room_bounds = Rect2(0, 0, 1400, 800)

	build_floor(room_bounds.size, "res://assets/sprites/tile_wood_floor.png")
	build_room_walls(room_bounds, 1230.0)

	# Fridge, stove and sink along the walls.
	add_prop("res://assets/sprites/fridge.png", Vector2(120, 200), Rect2(72, 120, 96, 160))
	add_prop("res://assets/sprites/stove.png", Vector2(1150, 150), Rect2(1102, 90, 96, 120))
	add_prop("res://assets/sprites/sink.png", Vector2(950, 150), Rect2(902, 105, 96, 90))
	add_prop("res://assets/sprites/window.png", Vector2(420, 120))
	# Kitchen table, centre of the room.
	add_prop("res://assets/sprites/kitchen_table.png", Vector2(700, 480), Rect2(604, 424, 192, 112))
	# Breakfast plate on the table.
	_plate_sprite = add_prop("res://assets/sprites/breakfast_plate.png", Vector2(700, 452))
	_plate_sprite.z_index = 6
	# Mom standing by the stove.
	add_prop("res://assets/sprites/mom_down.png", Vector2(1020, 300), Rect2(990, 288, 60, 50))
	# Exit door, bottom wall.
	add_prop("res://assets/sprites/door.png", Vector2(1230, 720))

	add_interactable(Vector2(1020, 360), "Talk to Mom", on_mom_interact, 100.0)
	_plate_interactable = add_interactable(Vector2(700, 580), "Eat breakfast", on_plate_interact, 100.0)
	_exit_interactable = add_interactable(Vector2(1230, 740), "Leave the house", on_exit_interact, 90.0)
	_refresh_exit_prompt()

	spawn_player(Vector2(700, 160))

	if GameState.school_done and not GameState.home_again:
		# Beat 6: just home from school. Mom asks how school was.
		set_objective("Talk to Mom.")
		_auto_mom_dialogue()
	elif GameState.ate_breakfast:
		set_objective("Head out to the bus stop.")
	elif GameState.talked_to_mom:
		set_objective("Eat breakfast.")
	else:
		set_objective("Talk to Mom.")

	if GameState.ate_breakfast:
		_plate_sprite.visible = false
		_plate_interactable.enabled = false


func _refresh_exit_prompt() -> void:
	# After school the same door leads back up to the bedroom, not out of
	# the house — the prompt must say where it actually goes.
	if _exit_interactable == null:
		return
	_exit_interactable.prompt_text = "Go upstairs" if GameState.school_done else "Leave the house"


func on_mom_interact() -> void:
	if GameState.school_done:
		if GameState.home_again:
			thought("Mom is busy with dinner.")
		else:
			_auto_mom_dialogue()
		return
	if not GameState.talked_to_mom:
		start_dialogue([
			["Mom", "Morning, sleepyhead. Get ready for school — breakfast is on the table."],
			["You", "Okay, Mom."],
		], _on_mom_morning_done)
	else:
		start_dialogue([["Mom", "Eat your breakfast before it gets cold. The bus won't wait."]])


func on_plate_interact() -> void:
	if GameState.ate_breakfast:
		thought("Your plate is empty. Breakfast was good.")
		return
	start_dialogue([
		["", "You eat breakfast. Toast, egg, and bacon — just how you like it."],
	], _on_breakfast_done)


func on_exit_interact() -> void:
	if GameState.school_done:
		# Beat 6 done: head back up to the bedroom.
		go_to("bedroom")
		return
	if not GameState.ate_breakfast:
		thought("You should eat breakfast first.")
		return
	go_to("street")


func _on_mom_morning_done() -> void:
	GameState.talked_to_mom = true
	GameState.autosave()
	set_objective("Eat breakfast.")


func _on_breakfast_done() -> void:
	GameState.ate_breakfast = true
	GameState.autosave()
	_plate_sprite.visible = false
	_plate_interactable.enabled = false
	set_objective("Head out to the bus stop.")


func _auto_mom_dialogue() -> void:
	await get_tree().create_timer(0.8).timeout
	if not is_inside_tree() or dialogue_active:
		return
	start_dialogue([
		["Mom", "You're home! How was school today?"],
		["You", "Fine. Same as always."],
		["Mom", "Good. Go on up and relax — dinner will be ready in a bit."],
	], _on_mom_return_done)


func _on_mom_return_done() -> void:
	GameState.home_again = true
	GameState.autosave()
	set_objective("Go up to your room.")
	_refresh_exit_prompt()

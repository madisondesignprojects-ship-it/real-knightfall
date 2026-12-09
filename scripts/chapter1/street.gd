class_name StreetScene
extends ChapterScene

## Street — Beat 4 (walk to the bus stop, wait briefly in real time, the
## bus drives in, stops, and picks him up) and Beat 6 (the bus drops him
## at the same stop and he walks home).

var _bus: Sprite2D
var _bus_interactable: Interactable
var _bus_state := "hidden" # hidden | waiting | arriving | stopped | leaving | gone
var _wait_time := 0.0
var _returning := false


func _ready() -> void:
	super._ready()
	scene_id = "street"
	room_bounds = Rect2(0, 0, 2600, 720)
	_returning = GameState.school_done

	# Grass, sidewalk band, road band.
	build_floor(room_bounds.size, "res://assets/sprites/tile_grass.png")
	build_tile_rect(Rect2(0, 380, 2600, 120), "res://assets/sprites/tile_sidewalk.png")
	build_tile_rect(Rect2(0, 500, 2600, 220), "res://assets/sprites/tile_road.png")
	# Room bounds for the street: soft walls at the ends and the top edge.
	add_obstacle(Rect2(-40, 0, 40, 720))
	add_obstacle(Rect2(2600, 0, 40, 720))
	add_obstacle(Rect2(0, -40, 2600, 40))

	# House, left end of the street.
	add_prop("res://assets/sprites/house_exterior.png", Vector2(320, 200), Rect2(150, 80, 360, 260), 1.5)
	# Trees along the street.
	add_prop("res://assets/sprites/tree.png", Vector2(900, 150), Rect2(880, 240, 50, 40))
	add_prop("res://assets/sprites/tree.png", Vector2(1500, 120), Rect2(1480, 210, 50, 40))
	add_prop("res://assets/sprites/tree.png", Vector2(1950, 180), Rect2(1930, 270, 50, 40))
	# Bus stop sign at the far end.
	add_prop("res://assets/sprites/bus_stop_sign.png", Vector2(2400, 400))

	# The bus starts off-screen to the right, hidden.
	_bus = Sprite2D.new()
	_bus.texture = load("res://assets/sprites/bus.png")
	_bus.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_bus.position = Vector2(2750, 570)
	_bus.z_index = 6
	_bus.visible = false
	add_child(_bus)
	_bus_interactable = add_interactable(Vector2(2280, 570), "Get on the bus", on_bus_interact, 130.0)
	_bus_interactable.enabled = false

	add_interactable(Vector2(2400, 440), "Wait for the bus", on_bus_stop_interact, 100.0)
	add_interactable(Vector2(320, 420), "Go inside", on_house_door_interact, 110.0)

	if _returning:
		# Beat 6: the bus drops him at the same stop, then drives off.
		_bus.visible = true
		_bus.position = Vector2(2280, 570)
		_bus_state = "leaving"
		spawn_player(Vector2(2320, 430))
		set_objective("Walk home.")
	else:
		spawn_player(Vector2(520, 430))
		set_objective("Walk to the bus stop.")


func _process(delta: float) -> void:
	super._process(delta)
	match _bus_state:
		"waiting":
			_wait_time -= delta
			if _wait_time > 0.0:
				set_status("Waiting for the bus... %d" % int(ceil(_wait_time)))
			else:
				_bus_state = "arriving"
				_bus.visible = true
				_bus.position = Vector2(2750, 570)
				set_status("The bus is coming...")
		"arriving":
			_bus.position.x -= 500.0 * delta
			if _bus.position.x <= 2280.0:
				_bus.position.x = 2280.0
				_bus_state = "stopped"
				set_status("")
				_busy = false
				if player != null:
					player.frozen = false
				_bus_interactable.enabled = true
				set_objective("Get on the bus.")
		"leaving":
			_bus.position.x += 450.0 * delta
			if _bus.position.x > 2950.0:
				_bus.visible = false
				_bus_state = "gone"


func on_bus_stop_interact() -> void:
	if _returning:
		thought("The bus is gone.")
		return
	if _bus_state != "hidden":
		return
	# Beat 4: wait briefly, in real time.
	GameState.at_bus_stop = true
	GameState.autosave()
	_bus_state = "waiting"
	_wait_time = 3.0
	_busy = true
	if player != null:
		player.frozen = true
	set_status("Waiting for the bus... 3")


func on_bus_interact() -> void:
	if _bus_state != "stopped":
		return
	# Board after the line is read.
	start_dialogue([["", "The bus pulls up. You climb aboard."]], _on_boarded)


func _on_boarded() -> void:
	go_to("clock")


func on_house_door_interact() -> void:
	if not _returning:
		thought("Home. The bus stop is at the end of the street.")
		return
	go_to("kitchen")

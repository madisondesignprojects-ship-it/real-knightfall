class_name ChapterScene
extends Node2D

## Base class for the playable Chapter 1 scenes (bedroom / kitchen / street).
## Builds the shared pieces: tiled floors, wall + furniture collision,
## player spawn, the prompt, the dialogue box, the objective line, the
## status line, and fade in/out scene transitions.
## Collision approach: StaticBody2D rectangle obstacles (walls + furniture)
## against the player's CharacterBody2D move_and_slide().

const PlayerScript := preload("res://scripts/chapter1/player.gd")
const TILE_SIZE := 64.0

var scene_id := ""
var room_bounds := Rect2(0, 0, 1400, 900)
var player: Player = null
var dialogue_active := false

var _busy := false
var _nearest: Interactable = null
var _dialogue_lines: Array = []
var _dialogue_index := 0
var _dialogue_done: Callable

var _ui_layer: CanvasLayer
var _objective_label: Label
var _prompt_panel: PanelContainer
var _prompt_label: Label
var _status_label: Label
var _dialogue_panel: PanelContainer
var _dialogue_name: Label
var _dialogue_text: Label
var _fade_rect: ColorRect


static func ensure_input() -> void:
	# "interact" (E) plus WASD on the built-in ui_* move actions, so both
	# WASD and arrow keys work without touching project.godot.
	_ensure_key("interact", KEY_E)
	_add_key("ui_left", KEY_A)
	_add_key("ui_right", KEY_D)
	_add_key("ui_up", KEY_W)
	_add_key("ui_down", KEY_S)


static func _ensure_key(action: String, key: Key) -> void:
	if not InputMap.has_action(action):
		InputMap.add_action(action)
	_add_key(action, key)


static func _add_key(action: String, key: Key) -> void:
	if not InputMap.has_action(action):
		return
	for ev in InputMap.action_get_events(action):
		if ev is InputEventKey and (ev as InputEventKey).physical_keycode == key:
			return
	var k := InputEventKey.new()
	k.physical_keycode = key
	InputMap.action_add_event(action, k)


func _ready() -> void:
	ensure_input()
	_build_ui()
	_fade_rect.modulate.a = 1.0
	var tw := create_tween()
	tw.tween_property(_fade_rect, "modulate:a", 0.0, 0.4)


func _process(_delta: float) -> void:
	_update_prompt()


func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("interact"):
		if dialogue_active:
			advance_dialogue()
			get_viewport().set_input_as_handled()
		elif _nearest != null and _nearest.enabled:
			_nearest.trigger()
			get_viewport().set_input_as_handled()
	elif event.is_action_pressed("ui_accept"):
		if dialogue_active:
			advance_dialogue()
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed and dialogue_active:
			advance_dialogue()
			get_viewport().set_input_as_handled()


# ---------------------------------------------------------------- build

func build_floor(size: Vector2, tile_path: String) -> void:
	build_tile_rect(Rect2(Vector2.ZERO, size), tile_path)


func build_tile_rect(rect: Rect2, tile_path: String) -> void:
	var tex: Texture2D = load(tile_path)
	var holder := Node2D.new()
	add_child(holder)
	var cols := int(ceil(rect.size.x / TILE_SIZE))
	var rows := int(ceil(rect.size.y / TILE_SIZE))
	for x in cols:
		for y in rows:
			var s := Sprite2D.new()
			s.texture = tex
			s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
			s.position = rect.position + Vector2(x * TILE_SIZE + TILE_SIZE / 2.0, y * TILE_SIZE + TILE_SIZE / 2.0)
			holder.add_child(s)


func build_room_walls(bounds: Rect2, door_gap_x: float = -1.0) -> void:
	# Top wall band (visual) + solid perimeter. The bottom wall leaves a
	# gap at door_gap_x (width 80) where the exit door sits.
	build_tile_rect(Rect2(bounds.position.x, bounds.position.y, bounds.size.x, TILE_SIZE), "res://assets/sprites/tile_wall.png")
	add_obstacle(Rect2(bounds.position.x, bounds.position.y, bounds.size.x, 40))
	add_obstacle(Rect2(bounds.position.x, bounds.position.y, 40, bounds.size.y))
	add_obstacle(Rect2(bounds.end.x - 40, bounds.position.y, 40, bounds.size.y))
	if door_gap_x < 0.0:
		add_obstacle(Rect2(bounds.position.x, bounds.end.y - 40, bounds.size.x, 40))
	else:
		add_obstacle(Rect2(bounds.position.x, bounds.end.y - 40, door_gap_x - 40 - bounds.position.x, 40))
		add_obstacle(Rect2(door_gap_x + 40, bounds.end.y - 40, bounds.end.x - (door_gap_x + 40), 40))


func add_obstacle(rect: Rect2) -> StaticBody2D:
	var body := StaticBody2D.new()
	var shape := CollisionShape2D.new()
	var rs := RectangleShape2D.new()
	rs.size = rect.size
	shape.shape = rs
	shape.position = rect.get_center()
	body.add_child(shape)
	add_child(body)
	return body


func add_prop(tex_path: String, pos: Vector2, obstacle: Rect2 = Rect2(), p_scale: float = 1.0) -> Sprite2D:
	var s := Sprite2D.new()
	s.texture = load(tex_path)
	s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	s.position = pos
	s.scale = Vector2.ONE * p_scale
	s.z_index = 5
	add_child(s)
	if obstacle.size != Vector2.ZERO:
		add_obstacle(obstacle)
	return s


func spawn_player(pos: Vector2) -> void:
	player = PlayerScript.new()
	player.position = pos
	add_child(player)
	player.set_camera_limits(room_bounds)


func add_interactable(pos: Vector2, prompt: String, callback: Callable, radius: float = 90.0) -> Interactable:
	var it := Interactable.new()
	it.position = pos
	it.prompt_text = prompt
	it.on_interact = callback
	it.radius = radius
	add_child(it)
	return it


# ---------------------------------------------------------------- UI

func set_objective(text: String) -> void:
	_objective_label.text = text


func set_status(text: String) -> void:
	_status_label.text = text
	_status_label.visible = text != ""


func start_dialogue(lines: Array, on_done: Callable = Callable()) -> void:
	_dialogue_lines = lines
	_dialogue_index = 0
	_dialogue_done = on_done
	dialogue_active = true
	if player != null:
		player.frozen = true
	_dialogue_panel.visible = true
	_prompt_panel.visible = false
	_show_dialogue_line()


func thought(text: String) -> void:
	start_dialogue([["", text]])


func advance_dialogue() -> void:
	if not dialogue_active:
		return
	_dialogue_index += 1
	_show_dialogue_line()


func go_to(to_id: String) -> void:
	if _busy:
		return
	_busy = true
	if player != null:
		player.frozen = true
	var tw := create_tween()
	tw.tween_property(_fade_rect, "modulate:a", 1.0, 0.35)
	await tw.finished
	if not ChapterFlow.go_to(get_tree(), scene_id, to_id):
		_busy = false
		if player != null:
			player.frozen = false
		var tw2 := create_tween()
		tw2.tween_property(_fade_rect, "modulate:a", 0.0, 0.3)


func _show_dialogue_line() -> void:
	if _dialogue_index >= _dialogue_lines.size():
		_end_dialogue()
		return
	var line: Array = _dialogue_lines[_dialogue_index]
	_dialogue_name.text = String(line[0])
	_dialogue_name.visible = String(line[0]) != ""
	_dialogue_text.text = String(line[1])


func _end_dialogue() -> void:
	dialogue_active = false
	_dialogue_panel.visible = false
	if player != null and not _busy:
		player.frozen = false
	var cb := _dialogue_done
	_dialogue_done = Callable()
	if cb.is_valid():
		cb.call()


func _update_prompt() -> void:
	_nearest = null
	if player != null and not dialogue_active and not _busy:
		var best_d := INF
		for n in get_tree().get_nodes_in_group("interactables"):
			if not is_instance_valid(n):
				continue
			var it := n as Interactable
			if it == null or not it.enabled or not it.player_near:
				continue
			var d := player.global_position.distance_to(it.global_position)
			if d < best_d:
				best_d = d
				_nearest = it
	if _nearest != null:
		_prompt_label.text = "E — " + _nearest.prompt_text
		_prompt_panel.visible = true
	else:
		_prompt_panel.visible = false


func _dark_box(bg: Color) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = Color(0.85, 0.7, 0.4, 1)
	sb.set_border_width_all(2)
	sb.set_corner_radius_all(6)
	sb.content_margin_left = 16
	sb.content_margin_right = 16
	sb.content_margin_top = 10
	sb.content_margin_bottom = 10
	return sb


func _build_ui() -> void:
	_ui_layer = CanvasLayer.new()
	_ui_layer.layer = 10
	add_child(_ui_layer)

	# Objective line, top centre.
	var obj_panel := PanelContainer.new()
	obj_panel.anchor_left = 0.5
	obj_panel.anchor_right = 0.5
	obj_panel.offset_left = -300
	obj_panel.offset_right = 300
	obj_panel.offset_top = 12
	obj_panel.offset_bottom = 52
	obj_panel.add_theme_stylebox_override("panel", _dark_box(Color(0.07, 0.06, 0.09, 0.85)))
	_ui_layer.add_child(obj_panel)
	_objective_label = Label.new()
	_objective_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_objective_label.add_theme_font_size_override("font_size", 22)
	_objective_label.add_theme_color_override("font_color", Color(0.93, 0.87, 0.7))
	obj_panel.add_child(_objective_label)

	# Interaction prompt, bottom centre above the dialogue box.
	_prompt_panel = PanelContainer.new()
	_prompt_panel.anchor_left = 0.5
	_prompt_panel.anchor_right = 0.5
	_prompt_panel.anchor_top = 1.0
	_prompt_panel.anchor_bottom = 1.0
	_prompt_panel.offset_left = -180
	_prompt_panel.offset_right = 180
	_prompt_panel.offset_top = -216
	_prompt_panel.offset_bottom = -176
	_prompt_panel.add_theme_stylebox_override("panel", _dark_box(Color(0.07, 0.06, 0.09, 0.9)))
	_prompt_panel.visible = false
	_ui_layer.add_child(_prompt_panel)
	_prompt_label = Label.new()
	_prompt_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_prompt_label.add_theme_font_size_override("font_size", 22)
	_prompt_label.add_theme_color_override("font_color", Color(1.0, 0.95, 0.8))
	_prompt_panel.add_child(_prompt_label)

	# Status line (waiting / eating), centre screen.
	_status_label = Label.new()
	_status_label.anchor_left = 0.5
	_status_label.anchor_top = 0.5
	_status_label.anchor_right = 0.5
	_status_label.anchor_bottom = 0.5
	_status_label.offset_left = -320
	_status_label.offset_right = 320
	_status_label.offset_top = -120
	_status_label.offset_bottom = -70
	_status_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_status_label.add_theme_font_size_override("font_size", 30)
	_status_label.add_theme_color_override("font_color", Color(0.95, 0.9, 0.75))
	_status_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
	_status_label.add_theme_constant_override("shadow_offset_x", 2)
	_status_label.add_theme_constant_override("shadow_offset_y", 2)
	_status_label.visible = false
	_ui_layer.add_child(_status_label)

	# Dialogue box, bottom of screen.
	_dialogue_panel = PanelContainer.new()
	_dialogue_panel.anchor_left = 0.0
	_dialogue_panel.anchor_right = 1.0
	_dialogue_panel.anchor_top = 1.0
	_dialogue_panel.anchor_bottom = 1.0
	_dialogue_panel.offset_left = 190
	_dialogue_panel.offset_right = -190
	_dialogue_panel.offset_top = -168
	_dialogue_panel.offset_bottom = -20
	_dialogue_panel.add_theme_stylebox_override("panel", _dark_box(Color(0.08, 0.07, 0.1, 0.94)))
	_dialogue_panel.visible = false
	_ui_layer.add_child(_dialogue_panel)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 4)
	_dialogue_panel.add_child(vbox)
	_dialogue_name = Label.new()
	_dialogue_name.add_theme_font_size_override("font_size", 22)
	_dialogue_name.add_theme_color_override("font_color", Color(0.95, 0.8, 0.45))
	vbox.add_child(_dialogue_name)
	_dialogue_text = Label.new()
	_dialogue_text.add_theme_font_size_override("font_size", 26)
	_dialogue_text.add_theme_color_override("font_color", Color(0.96, 0.94, 0.88))
	_dialogue_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	vbox.add_child(_dialogue_text)
	var hint := Label.new()
	hint.text = "E / click to continue"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	hint.add_theme_font_size_override("font_size", 16)
	hint.add_theme_color_override("font_color", Color(0.7, 0.65, 0.55))
	vbox.add_child(hint)

	# Fade rect (own layer, above everything).
	var fade_layer := CanvasLayer.new()
	fade_layer.layer = 20
	add_child(fade_layer)
	_fade_rect = ColorRect.new()
	_fade_rect.color = Color(0, 0, 0, 1)
	_fade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fade_layer.add_child(_fade_rect)

class_name HoleScene
extends ChapterScene

## Chapter 2, beats 1–2: wake in a dark hole in the ground under a small
## shaft of light; the character gets up (there is nowhere to go yet);
## then the full-screen prompt "How will they write your story?" holds
## as the title moment before character creation.
## The character in the hole is the Chapter 1 boy (the reader) — the
## customized character only appears after the book falls.

var lying_down := true

var _prompt_overlay: CanvasLayer
var _story_prompt_label: Label
var _prompt_visible := false
var _prompt_hold_done := false
var _get_up_interactable: Interactable


func _ready() -> void:
	super._ready()
	scene_id = "hole"
	room_bounds = Rect2(190, 60, 900, 600)

	# Near-black backdrop behind everything (screen space, not world).
	var bg_layer := CanvasLayer.new()
	bg_layer.layer = -1
	add_child(bg_layer)
	var bg := ColorRect.new()
	bg.color = Color(0.01, 0.01, 0.015, 1)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg_layer.add_child(bg)

	# The hole floor: dark dirt.
	build_tile_rect(room_bounds, "res://assets/sprites/tile_dirt_dark.png")

	# Shaft of light from above: a wide soft cone + a brighter core.
	_add_shaft(
		PackedVector2Array([Vector2(600, 0), Vector2(680, 0), Vector2(780, 660), Vector2(500, 660)]),
		Color(1.0, 0.95, 0.72, 0.10)
	)
	_add_shaft(
		PackedVector2Array([Vector2(622, 0), Vector2(658, 0), Vector2(710, 660), Vector2(570, 660)]),
		Color(1.0, 0.95, 0.72, 0.14)
	)
	# Pool of light on the dirt where the character lies.
	_add_disc(Vector2(640, 420), 150, 42, Color(1.0, 0.95, 0.72, 0.10))

	# The boy lies in the light, on his side.
	spawn_player(Vector2(640, 400))
	player.frozen = true
	player.rotation = PI / 2.0
	set_objective("Wake up.")

	_get_up_interactable = add_interactable(Vector2(640, 400), "Get up", on_get_up_interact, 110.0)

	_build_prompt_overlay()


func _unhandled_input(event: InputEvent) -> void:
	if _prompt_visible:
		var skip := false
		if event.is_action_pressed("interact") or event.is_action_pressed("ui_accept"):
			skip = true
		elif event is InputEventMouseButton:
			var mb := event as InputEventMouseButton
			if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
				skip = true
		if skip:
			_prompt_hold_done = true
			get_viewport().set_input_as_handled()
		return
	super._unhandled_input(event)


func on_get_up_interact() -> void:
	if not lying_down:
		return
	lying_down = false
	# Used up: disable it so the "E — Get up" prompt cannot linger under
	# the full-screen story prompt that follows.
	if _get_up_interactable != null:
		_get_up_interactable.enabled = false
	GameState.woke_in_hole = true
	GameState.autosave()
	set_objective("Look up at the light.")
	# Rise: rotate upright and stand.
	var tw := create_tween()
	tw.tween_property(player, "rotation", 0.0, 0.8).set_trans(Tween.TRANS_SINE)
	await tw.finished
	player.frozen = false
	start_dialogue([["", "Cold dirt. A shaft of light, high above. No way out — not yet."]], _on_woke_dialogue_done)


func _on_woke_dialogue_done() -> void:
	_show_prompt()


func _show_prompt() -> void:
	GameState.prompt_shown = true
	GameState.autosave()
	_prompt_visible = true
	_prompt_hold_done = false
	_prompt_overlay.visible = true
	_story_prompt_label.modulate.a = 0.0
	var tw := create_tween()
	tw.tween_property(_story_prompt_label, "modulate:a", 1.0, 0.8)
	# Hold on the line as the title moment, then continue (or sooner on input).
	var waited := 0.0
	while waited < 3.0 and not _prompt_hold_done:
		await get_tree().create_timer(0.1).timeout
		waited += 0.1
	_prompt_overlay.visible = false
	_prompt_visible = false
	go_to("creation")


func go_to(to_id: String) -> void:
	if _busy:
		return
	_busy = true
	if player != null:
		player.frozen = true
	var tw := create_tween()
	tw.tween_property(_fade_rect, "modulate:a", 1.0, 0.35)
	await tw.finished
	if not Chapter2Flow.go_to(get_tree(), scene_id, to_id):
		_busy = false
		if player != null:
			player.frozen = false
		var tw2 := create_tween()
		tw2.tween_property(_fade_rect, "modulate:a", 0.0, 0.3)


func _add_shaft(points: PackedVector2Array, color: Color) -> void:
	var poly := Polygon2D.new()
	poly.polygon = points
	poly.color = color
	add_child(poly)


func _add_disc(center: Vector2, rx: float, ry: float, color: Color) -> void:
	var pts := PackedVector2Array()
	for i in 24:
		var a := TAU * float(i) / 24.0
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	var poly := Polygon2D.new()
	poly.polygon = pts
	poly.color = color
	add_child(poly)


func _build_prompt_overlay() -> void:
	_prompt_overlay = CanvasLayer.new()
	_prompt_overlay.layer = 15
	_prompt_overlay.visible = false
	add_child(_prompt_overlay)
	var dim := ColorRect.new()
	dim.color = Color(0.0, 0.0, 0.0, 0.82)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	_prompt_overlay.add_child(dim)
	_story_prompt_label = Label.new()
	_story_prompt_label.text = "How will they write your story?"
	_story_prompt_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_story_prompt_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_story_prompt_label.anchor_left = 0.0
	_story_prompt_label.anchor_right = 1.0
	_story_prompt_label.anchor_top = 0.5
	_story_prompt_label.anchor_bottom = 0.5
	_story_prompt_label.offset_top = -60
	_story_prompt_label.offset_bottom = 20
	_story_prompt_label.add_theme_font_size_override("font_size", 56)
	_story_prompt_label.add_theme_color_override("font_color", Color(0.95, 0.88, 0.68))
	_story_prompt_label.add_theme_color_override("font_shadow_color", Color(0, 0, 0, 0.9))
	_story_prompt_label.add_theme_constant_override("shadow_offset_x", 3)
	_story_prompt_label.add_theme_constant_override("shadow_offset_y", 3)
	_prompt_overlay.add_child(_story_prompt_label)
	var hint := Label.new()
	hint.text = "E / click to continue"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.anchor_left = 0.0
	hint.anchor_right = 1.0
	hint.anchor_top = 0.5
	hint.anchor_bottom = 0.5
	hint.offset_top = 60
	hint.offset_bottom = 90
	hint.add_theme_font_size_override("font_size", 20)
	hint.add_theme_color_override("font_color", Color(0.7, 0.65, 0.55))
	_prompt_overlay.add_child(hint)

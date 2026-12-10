class_name BedroomScene
extends ChapterScene

## Bedroom — Beat 1 (wake up, alarm ringing, leave the room) and Beat 7
## (return home, open the book Knightfall on the bookshelf).

var alarm_ringing := true

var _alarm_sprite: Sprite2D
var _alarm_label: Label
var _book_overlay: CanvasLayer
var _book_big: Sprite2D
var _page_rect: ColorRect
var _end_labels: VBoxContainer
var _end_screen_shown := false
var _time := 0.0
var _alarm_base_pos := Vector2.ZERO


func _ready() -> void:
	super._ready()
	scene_id = "bedroom"
	# Room is 800 tall (was 900) so the bottom-wall door sits inside the
	# 720-tall camera view from the spawn points instead of a sliver (or
	# nothing) at the screen edge.
	room_bounds = Rect2(0, 0, 1400, 800)

	build_floor(room_bounds.size, "res://assets/sprites/tile_wood_floor.png")
	build_room_walls(room_bounds, 1230.0)
	# Carpet in the middle of the room.
	build_tile_rect(Rect2(480, 380, 448, 320), "res://assets/sprites/tile_carpet.png")

	# Bed, left side.
	add_prop("res://assets/sprites/bed.png", Vector2(200, 180), Rect2(104, 140, 192, 90))
	# Alarm clock on the bedside, next to the bed.
	_alarm_sprite = add_prop("res://assets/sprites/alarm_clock.png", Vector2(345, 165))
	_alarm_base_pos = _alarm_sprite.position
	_alarm_label = Label.new()
	_alarm_label.text = "BEEP BEEP!"
	# Below the clock, not above it: the objective banner covers the top
	# of the screen and hid this label when it sat at y=100.
	_alarm_label.position = Vector2(300, 210)
	_alarm_label.add_theme_font_size_override("font_size", 22)
	_alarm_label.add_theme_color_override("font_color", Color(1.0, 0.85, 0.4))
	add_child(_alarm_label)
	# Window with morning light.
	add_prop("res://assets/sprites/window.png", Vector2(700, 120))
	# Bookshelf with the Knightfall book, right wall.
	add_prop("res://assets/sprites/bookshelf.png", Vector2(1250, 180), Rect2(1186, 110, 128, 150))
	# Door, bottom wall.
	add_prop("res://assets/sprites/door.png", Vector2(1230, 720))

	add_interactable(Vector2(345, 200), "Stop the alarm", on_alarm_interact, 100.0)
	add_interactable(Vector2(1250, 300), "Open the book", on_bookshelf_interact, 100.0)
	add_interactable(Vector2(1230, 740), "Leave the room", on_door_interact, 90.0)

	var returning := GameState.home_again and GameState.school_done
	if returning:
		alarm_ringing = false
		_alarm_label.visible = false
		spawn_player(Vector2(1230, 700))
		if GameState.book_opened:
			set_objective("Chapter 1 — Complete")
		else:
			set_objective("Open the book on the shelf.")
	else:
		spawn_player(Vector2(350, 450))
		set_objective("Leave the room.")

	_build_book_overlay()


func _process(delta: float) -> void:
	super._process(delta)
	_time += delta
	if alarm_ringing and is_instance_valid(_alarm_sprite):
		_alarm_sprite.rotation = sin(_time * 25.0) * 0.12
		_alarm_sprite.position = _alarm_base_pos + Vector2(sin(_time * 30.0) * 2.0, 0)
		_alarm_label.position = Vector2(300, 210 + sin(_time * 6.0) * 4.0)


func _unhandled_input(event: InputEvent) -> void:
	if _end_screen_shown:
		var dismiss := false
		if event.is_action_pressed("interact") or event.is_action_pressed("ui_accept"):
			dismiss = true
		elif event is InputEventMouseButton:
			var mb := event as InputEventMouseButton
			if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
				dismiss = true
		if dismiss:
			_end_screen_shown = false
			_book_overlay.visible = false
			_busy = false
			if player != null:
				player.frozen = false
			set_objective("Chapter 1 — Complete")
			get_viewport().set_input_as_handled()
			# The book has been opened: dismissing its end screen is the
			# chapter boundary — Chapter 2 begins in the dark hole.
			Chapter2Flow.begin(get_tree())
			return
	super._unhandled_input(event)


func on_alarm_interact() -> void:
	if not alarm_ringing:
		thought("The alarm is quiet now.")
		return
	alarm_ringing = false
	_alarm_sprite.rotation = 0.0
	_alarm_sprite.position = _alarm_base_pos
	_alarm_label.visible = false
	thought("BEEP BEEP! ... You turn the alarm off.")


func on_door_interact() -> void:
	if not GameState.woke_up:
		GameState.woke_up = true
		GameState.autosave()
	go_to("kitchen")


func on_bookshelf_interact() -> void:
	if GameState.book_opened:
		thought("The book is open. Chapter 1 is complete.")
		return
	if GameState.home_again and GameState.school_done:
		_play_book_opening()
	else:
		thought("Your books. The blue one — Knightfall — can wait until later.")


func _build_book_overlay() -> void:
	_book_overlay = CanvasLayer.new()
	_book_overlay.layer = 15
	_book_overlay.visible = false
	add_child(_book_overlay)
	var dim := ColorRect.new()
	dim.color = Color(0.03, 0.02, 0.05, 0.92)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	_book_overlay.add_child(dim)
	_book_big = Sprite2D.new()
	_book_big.texture = load("res://assets/sprites/book_knightfall.png")
	_book_big.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_book_big.position = Vector2(640, 300)
	_book_big.scale = Vector2.ONE * 2.0
	_book_overlay.add_child(_book_big)
	# A pale page that flips over the book, hinged at the book's spine.
	_page_rect = ColorRect.new()
	_page_rect.color = Color(0.94, 0.9, 0.78, 1)
	_page_rect.position = Vector2(640, 220)
	_page_rect.size = Vector2(96, 160)
	_page_rect.pivot_offset = Vector2(0, 80)
	_book_overlay.add_child(_page_rect)
	_end_labels = VBoxContainer.new()
	_end_labels.anchor_left = 0.5
	_end_labels.anchor_right = 0.5
	_end_labels.anchor_top = 1.0
	_end_labels.anchor_bottom = 1.0
	_end_labels.offset_left = -400
	_end_labels.offset_right = 400
	_end_labels.offset_top = -240
	_end_labels.offset_bottom = -40
	_end_labels.add_theme_constant_override("separation", 10)
	_end_labels.visible = false
	_book_overlay.add_child(_end_labels)
	var title := Label.new()
	title.text = "Chapter 1 — Complete"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 48)
	title.add_theme_color_override("font_color", Color(0.95, 0.85, 0.55))
	_end_labels.add_child(title)
	var sub := Label.new()
	sub.text = "End of Chapter 1"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_font_size_override("font_size", 28)
	sub.add_theme_color_override("font_color", Color(0.93, 0.88, 0.75))
	_end_labels.add_child(sub)
	var cont := Label.new()
	cont.text = "To be continued..."
	cont.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	cont.add_theme_font_size_override("font_size", 24)
	cont.add_theme_color_override("font_color", Color(0.75, 0.7, 0.6))
	_end_labels.add_child(cont)


func _play_book_opening() -> void:
	_busy = true
	if player != null:
		player.frozen = true
	_book_overlay.visible = true
	_end_labels.visible = false
	_page_rect.scale.x = 1.0
	_book_big.rotation = 0.0
	_book_big.scale = Vector2.ONE * 2.0
	var tw := create_tween()
	tw.tween_property(_book_big, "scale", Vector2.ONE * 3.0, 0.8).set_trans(Tween.TRANS_SINE)
	tw.tween_property(_book_big, "rotation", 0.06, 0.4)
	tw.tween_property(_book_big, "rotation", -0.06, 0.4)
	tw.tween_property(_book_big, "rotation", 0.0, 0.3)
	await tw.finished
	# The pages flip by themselves.
	for i in 4:
		var flip := create_tween()
		flip.tween_property(_page_rect, "scale:x", 0.05, 0.45).set_trans(Tween.TRANS_SINE)
		await flip.finished
		_page_rect.scale.x = 1.0
		await get_tree().create_timer(0.15).timeout
	_page_rect.visible = false
	_end_labels.visible = true
	GameState.book_opened = true
	GameState.autosave()
	_end_screen_shown = true

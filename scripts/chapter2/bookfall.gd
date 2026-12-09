class_name BookfallScene
extends ChapterScene

## Chapter 2, beat 4: the falling-book mini-movie.
## A bookshelf appears in the dark. A book knocks itself to the ground
## and opens. The newly customized character emerges from it.
## Done when the created character appears from the book — that is the
## Chapter 2 definition of done. The expanded field-battle opening that
## follows in the design doc needs the combat foundation (Step 5) and is
## NOT built here; the scene ends on the Chapter 2 end card.

var _shelf: Sprite2D
var _book: Sprite2D
var _hero: HeroSprite
var _glow: Polygon2D
var _end_overlay: CanvasLayer
var _end_labels: VBoxContainer
var _end_screen_shown := false
var _sequence_done := false


func _ready() -> void:
	super._ready()
	scene_id = "bookfall"

	# Dark void, like the hole.
	var bg_layer := CanvasLayer.new()
	bg_layer.layer = -1
	add_child(bg_layer)
	var bg := ColorRect.new()
	bg.color = Color(0.01, 0.01, 0.015, 1)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	bg_layer.add_child(bg)

	# A patch of dirt floor for the book to land on.
	build_tile_rect(Rect2(340, 520, 600, 140), "res://assets/sprites/tile_dirt_dark.png")

	# Bookshelf, faded in by the sequence.
	_shelf = add_prop("res://assets/sprites/bookshelf.png", Vector2(640, 380), Rect2(), 2.0)
	_shelf.modulate.a = 0.0
	# The Knightfall book, small, on the shelf.
	_book = add_prop("res://assets/sprites/book_knightfall.png", Vector2(640, 330), Rect2(), 0.8)
	_book.modulate.a = 0.0
	# Warm glow that wakes as the book opens.
	_glow = _add_disc(Vector2(640, 560), 170, 46, Color(1.0, 0.85, 0.45, 0.0))

	# The created character, hidden until the emergence.
	_hero = HeroSprite.new()
	_hero.position = Vector2(640, 480)
	_hero.scale = Vector2(0.1, 0.1)
	_hero.modulate.a = 0.0
	_hero.visible = false
	add_child(_hero)

	_build_end_overlay()
	set_objective("Watch the book.")
	_play_sequence()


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
			_end_overlay.visible = false
			set_objective("Chapter 2 — Complete")
			get_viewport().set_input_as_handled()
		return
	super._unhandled_input(event)


func _play_sequence() -> void:
	await get_tree().create_timer(0.8).timeout
	# 1. The bookshelf appears.
	var tw := create_tween()
	tw.tween_property(_shelf, "modulate:a", 1.0, 0.8)
	tw.parallel().tween_property(_book, "modulate:a", 1.0, 0.8)
	await tw.finished
	await get_tree().create_timer(0.6).timeout
	# 2. The book knocks itself off the shelf.
	var shake := create_tween()
	shake.tween_property(_book, "rotation", 0.08, 0.12)
	shake.tween_property(_book, "rotation", -0.08, 0.12)
	shake.tween_property(_book, "rotation", 0.08, 0.12)
	shake.tween_property(_book, "rotation", 0.0, 0.12)
	await shake.finished
	var fall := create_tween()
	fall.tween_property(_book, "position", Vector2(640, 560), 0.7).set_trans(Tween.TRANS_QUAD).set_ease(Tween.EASE_IN)
	fall.parallel().tween_property(_book, "rotation", 0.5, 0.7)
	await fall.finished
	GameState.book_fell = true
	GameState.autosave()
	await get_tree().create_timer(0.4).timeout
	# 3. The book opens: it grows, and its pages flip by themselves.
	var open_tw := create_tween()
	open_tw.tween_property(_book, "scale", Vector2(2.0, 2.0), 0.6).set_trans(Tween.TRANS_SINE)
	open_tw.parallel().tween_property(_book, "rotation", 0.0, 0.6)
	open_tw.parallel().tween_property(_glow, "color:a", 0.28, 0.6)
	await open_tw.finished
	for i in 2:
		var flip := create_tween()
		flip.tween_property(_book, "scale:x", 0.1, 0.35).set_trans(Tween.TRANS_SINE)
		await flip.finished
		_book.scale.x = 2.0
		await get_tree().create_timer(0.15).timeout
	# 4. The newly customized character emerges from the book.
	_hero.visible = true
	_hero.set_pose("down", 0)
	var emerge := create_tween()
	emerge.tween_property(_hero, "scale", Vector2(3.0, 3.0), 1.4).set_trans(Tween.TRANS_SINE)
	emerge.parallel().tween_property(_hero, "modulate:a", 1.0, 1.4)
	emerge.parallel().tween_property(_hero, "position:y", 420.0, 1.4).set_trans(Tween.TRANS_SINE)
	await emerge.finished
	GameState.character_emerged = true
	GameState.chapter2_complete = true
	GameState.autosave()
	_sequence_done = true
	# 5. Chapter 2 end card.
	_end_overlay.visible = true
	_end_labels.visible = true
	_end_screen_shown = true


func _add_disc(center: Vector2, rx: float, ry: float, color: Color) -> Polygon2D:
	var pts := PackedVector2Array()
	for i in 24:
		var a := TAU * float(i) / 24.0
		pts.append(center + Vector2(cos(a) * rx, sin(a) * ry))
	var poly := Polygon2D.new()
	poly.polygon = pts
	poly.color = color
	add_child(poly)
	return poly


func _build_end_overlay() -> void:
	_end_overlay = CanvasLayer.new()
	_end_overlay.layer = 15
	_end_overlay.visible = false
	add_child(_end_overlay)
	var dim := ColorRect.new()
	dim.color = Color(0.03, 0.02, 0.05, 0.92)
	dim.set_anchors_preset(Control.PRESET_FULL_RECT)
	_end_overlay.add_child(dim)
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
	_end_overlay.add_child(_end_labels)
	var title := Label.new()
	title.text = "Chapter 2 — Complete"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 48)
	title.add_theme_color_override("font_color", Color(0.95, 0.85, 0.55))
	_end_labels.add_child(title)
	var sub := Label.new()
	sub.text = "How will they write your story?"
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

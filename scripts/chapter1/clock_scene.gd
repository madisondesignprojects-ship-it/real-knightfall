class_name ClockScene
extends Node2D

## Clock scene — Beat 5, ANIMATION (not playable): the clock rapidly ticks
## from 8:05 a.m. to 3:05 p.m. over ~7 seconds, then continues to the
## street drop-off. No school gameplay.
## Layout note: the title/time labels live in a CanvasLayer and span the
## full viewport width. Labels parented directly to this Node2D resolved
## their 0.5 anchors against a zero-width base and rendered shifted half a
## screen to the left (title showed "...OL DAY", time "... AM").

const DURATION := 7.0
const START_MINUTES := 485.0 # 8:05 a.m.
const END_MINUTES := 905.0 # 3:05 p.m.
const FACE_Y := 330.0
const FACE_RADIUS := 168.0 # clock_face.png is 128px, drawn at 3x scale

var _elapsed := 0.0
var _done := false
var _face: Sprite2D
var _hands: ClockHands
var _time_label: Label
var _fade_rect: ColorRect


## Pure layout for a given viewport size, so tests can prove the title,
## time, and face fit at 1280x720, 1180x700, and 1180x820 without a window.
static func layout_for(viewport_size: Vector2) -> Dictionary:
	var w := viewport_size.x
	var h := viewport_size.y
	var face_center := Vector2(w * 0.5, FACE_Y)
	return {
		"title_rect": Rect2(0, 36, w, 60),
		"time_rect": Rect2(0, 560, w, 70),
		"face_center": face_center,
		"face_rect": Rect2(face_center - Vector2(FACE_RADIUS, FACE_RADIUS),
			Vector2(FACE_RADIUS * 2, FACE_RADIUS * 2)),
		"viewport": Rect2(Vector2.ZERO, viewport_size),
	}


func _ready() -> void:
	ChapterScene.ensure_input()
	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.05, 0.08, 1)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	_face = Sprite2D.new()
	_face.texture = load("res://assets/sprites/clock_face.png")
	_face.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_face.scale = Vector2.ONE * 3.0
	add_child(_face)

	_hands = ClockHands.new()
	add_child(_hands)
	_center_face()
	_hands.minutes = START_MINUTES

	# Full-width labels in a CanvasLayer: centred text can never be cut
	# off at a side, whatever the viewport size is.
	var ui_layer := CanvasLayer.new()
	ui_layer.layer = 10
	add_child(ui_layer)
	var title := Label.new()
	title.text = "SCHOOL DAY"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.anchor_left = 0.0
	title.anchor_right = 1.0
	title.offset_top = 36
	title.offset_bottom = 96
	title.add_theme_font_size_override("font_size", 44)
	title.add_theme_color_override("font_color", Color(0.93, 0.87, 0.68))
	ui_layer.add_child(title)

	_time_label = Label.new()
	_time_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_time_label.anchor_left = 0.0
	_time_label.anchor_right = 1.0
	_time_label.offset_top = 560
	_time_label.offset_bottom = 630
	_time_label.add_theme_font_size_override("font_size", 52)
	_time_label.add_theme_color_override("font_color", Color(0.96, 0.93, 0.85))
	ui_layer.add_child(_time_label)
	_time_label.text = format_time(START_MINUTES)

	var fade_layer := CanvasLayer.new()
	fade_layer.layer = 20
	add_child(fade_layer)
	_fade_rect = ColorRect.new()
	_fade_rect.color = Color(0, 0, 0, 1)
	_fade_rect.set_anchors_preset(Control.PRESET_FULL_RECT)
	_fade_rect.mouse_filter = Control.MOUSE_FILTER_IGNORE
	fade_layer.add_child(_fade_rect)
	_fade_rect.modulate.a = 1.0
	var tw := create_tween()
	tw.tween_property(_fade_rect, "modulate:a", 0.0, 0.4)


func _center_face() -> void:
	var cx := get_viewport_rect().size.x * 0.5
	_face.position = Vector2(cx, FACE_Y)
	_hands.position = Vector2(cx, FACE_Y)


func _process(delta: float) -> void:
	_center_face()
	if _done:
		return
	_elapsed += delta
	var t := clampf(_elapsed / DURATION, 0.0, 1.0)
	var minutes := lerpf(START_MINUTES, END_MINUTES, t)
	_hands.minutes = minutes
	_hands.queue_redraw()
	_time_label.text = format_time(minutes)
	if t >= 1.0:
		_done = true
		GameState.school_done = true
		GameState.autosave()
		ChapterFlow.go_to(get_tree(), "clock", "street")


static func format_time(minutes: float) -> String:
	var total := int(minutes)
	var h24 := total / 60
	var m := total % 60
	var h12 := h24 % 12
	if h12 == 0:
		h12 = 12
	var ampm := "AM" if h24 < 12 else "PM"
	return "%d:%02d %s" % [h12, m, ampm]

class_name Player
extends CharacterBody2D

## Player — top-down 2D walk.
## MOVEMENT PICK (coordinator decision; the design doc lists exact movement
## implementation as TBD): top-down 2D walk, WASD/arrow keys + click/tap-to-
## move, camera follows the player. Speed ~140 px/s.

const SPEED := 140.0
const ARRIVE_DIST := 6.0
const CLICK_INTERACT_DIST := 110.0

var frozen := false
var facing := "down"

var _has_target := false
var _move_target := Vector2.ZERO
var _auto_interact: Interactable = null
var _stuck_time := 0.0
var _anim_time := 0.0
var _sprite: Sprite2D
var _camera: Camera2D
var _frames: Dictionary = {}
var _idle_texture: Texture2D


func _ready() -> void:
	add_to_group("player")
	_frames = {
		"down": [_tex("boy_down_0"), _tex("boy_down_1"), _tex("boy_down_2")],
		"up": [_tex("boy_up_0"), _tex("boy_up_1"), _tex("boy_up_2")],
		"side": [_tex("boy_side_0"), _tex("boy_side_1"), _tex("boy_side_2")],
	}
	_idle_texture = load("res://assets/sprites/boy_idle_down.png")
	_sprite = Sprite2D.new()
	_sprite.texture = _idle_texture
	_sprite.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	add_child(_sprite)
	var col := CollisionShape2D.new()
	var rect := RectangleShape2D.new()
	rect.size = Vector2(30, 24)
	col.shape = rect
	col.position = Vector2(0, 30)
	add_child(col)
	_camera = Camera2D.new()
	_camera.position_smoothing_enabled = true
	_camera.position_smoothing_speed = 8.0
	# No make_current() call: the first enabled Camera2D in the tree
	# becomes current automatically; calling it here errors in _ready.
	add_child(_camera)
	z_index = 10


func _tex(base_name: String) -> Texture2D:
	return load("res://assets/sprites/%s.png" % base_name)


func set_camera_limits(bounds: Rect2) -> void:
	_camera.limit_left = int(bounds.position.x)
	_camera.limit_top = int(bounds.position.y)
	_camera.limit_right = int(bounds.end.x)
	_camera.limit_bottom = int(bounds.end.y)


func walk_to(pos: Vector2, interactable: Interactable) -> void:
	if frozen:
		return
	_has_target = true
	_move_target = pos
	_auto_interact = interactable
	_stuck_time = 0.0


func _physics_process(delta: float) -> void:
	var dir := Vector2.ZERO
	if not frozen:
		dir = Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
		if dir.length() > 0.1:
			# Keyboard input cancels click-to-move.
			_has_target = false
			_auto_interact = null
		elif _has_target:
			var to: Vector2 = _move_target - global_position
			if to.length() <= ARRIVE_DIST:
				_has_target = false
				_arrive()
			else:
				dir = to.normalized()
	velocity = dir * SPEED if dir.length() > 0.1 else Vector2.ZERO
	move_and_slide()
	# If we keep pushing but barely move (wedged on furniture), give up
	# the click target instead of grinding against the obstacle forever.
	if _has_target and dir.length() > 0.1 and get_real_velocity().length() < 5.0:
		_stuck_time += delta
		if _stuck_time > 0.7:
			_has_target = false
			_auto_interact = null
	else:
		_stuck_time = 0.0
	_update_animation(velocity, delta)


func _arrive() -> void:
	if _auto_interact != null:
		var it := _auto_interact
		_auto_interact = null
		if is_instance_valid(it):
			it.trigger()


func _unhandled_input(event: InputEvent) -> void:
	if frozen:
		return
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
			var clicked := get_global_mouse_position()
			# Clicking near an interactable walks to it and uses it on arrival;
			# clicking it while already close uses it right away.
			var best: Interactable = null
			var best_d := CLICK_INTERACT_DIST
			for n in get_tree().get_nodes_in_group("interactables"):
				var it := n as Interactable
				if it == null or not is_instance_valid(it) or not it.enabled:
					continue
				var d := clicked.distance_to(it.global_position)
				if d < best_d:
					best_d = d
					best = it
			if best != null:
				if best.player_near:
					best.trigger()
				else:
					walk_to(best.global_position, best)
			else:
				walk_to(clicked, null)


func _update_animation(vel: Vector2, delta: float) -> void:
	if vel.length() > 1.0:
		if absf(vel.x) > absf(vel.y):
			facing = "side"
			_sprite.flip_h = vel.x < 0
		elif vel.y > 0.0:
			facing = "down"
			_sprite.flip_h = false
		else:
			facing = "up"
			_sprite.flip_h = false
		_anim_time += delta
		var frames: Array = _frames[facing]
		_sprite.texture = frames[int(_anim_time / 0.14) % 3]
	else:
		_anim_time = 0.0
		if facing == "down":
			_sprite.texture = _idle_texture
		else:
			_sprite.texture = (_frames[facing] as Array)[0]

class_name HeroSprite
extends Node2D

## The created character: base body + hair + eye overlays, composed at
## runtime from GameState so the creation preview, the book emergence, and
## later chapters all show the same character.
## Hair/eye overlays are drawn white in draw_assets.py and tinted here with
## modulate, so any chosen colour works without baked variants. The base
## frames carry no hair and no eyes — those always come from the overlays.

var facing := "down"
var frame := 0
var flip := false

var _base: Sprite2D
var _hair: Sprite2D
var _eyes: Sprite2D


func _ready() -> void:
	_base = Sprite2D.new()
	_hair = Sprite2D.new()
	_eyes = Sprite2D.new()
	for s in [_base, _hair, _eyes]:
		s.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		add_child(s)
	_hair.z_index = 1
	_eyes.z_index = 2
	apply_appearance()


func apply_appearance() -> void:
	set_pose(facing, frame)


func set_pose(p_facing: String, p_frame: int) -> void:
	facing = p_facing
	frame = p_frame
	var sex := GameState.char_sex
	_base.texture = load("res://assets/sprites/hero_%s_%s_%d.png" % [sex, facing, frame])
	var style: String = CharacterData.HAIRSTYLES[GameState.char_hairstyle].to_lower()
	_hair.texture = load("res://assets/sprites/hair_%s_%s.png" % [style, facing])
	_hair.modulate = GameState.char_hair_color
	if facing == "up":
		_eyes.visible = false
	else:
		_eyes.visible = true
		var shape: String = CharacterData.EYE_SHAPES[GameState.char_eye_shape].to_lower()
		_eyes.texture = load("res://assets/sprites/eyes_%s_%s.png" % [shape, facing])
		_eyes.modulate = GameState.char_eye_color
	_apply_flip()


func set_flip(p_flip: bool) -> void:
	flip = p_flip
	_apply_flip()


func _apply_flip() -> void:
	for s in [_base, _hair, _eyes]:
		if s != null:
			s.flip_h = flip

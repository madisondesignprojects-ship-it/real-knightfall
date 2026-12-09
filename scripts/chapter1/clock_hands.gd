class_name ClockHands
extends Node2D

## Clock hands drawn in code over clock_face.png (the sprite has no hands).
## `minutes` is minutes since midnight; 485 = 8:05 a.m.

var minutes := 485.0


func _draw() -> void:
	var h24 := int(minutes) / 60
	var m := int(minutes) % 60
	var min_angle := (m / 60.0) * TAU - PI / 2.0
	var hour_angle := (((h24 % 12) + m / 60.0) / 12.0) * TAU - PI / 2.0
	var ink := Color(0.15, 0.12, 0.1)
	draw_line(Vector2.ZERO, Vector2(cos(hour_angle), sin(hour_angle)) * 105.0, ink, 8.0)
	draw_line(Vector2.ZERO, Vector2(cos(min_angle), sin(min_angle)) * 155.0, ink, 5.0)
	draw_circle(Vector2.ZERO, 7.0, ink)

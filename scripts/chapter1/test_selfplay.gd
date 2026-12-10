extends Node

## Headless self-play test for Chapter 1.
## Run: godot --headless --path . res://scenes/chapter1/test_selfplay.tscn
## (run as a scene so the GameState autoload is registered).
## Drives the GameState flags through all 7 beats by calling the real scene
## code (interactions, dialogue, timers, clock) and prints PASS/FAIL per
## beat. ChapterFlow.test_mode records transitions instead of changing scene.

var failures := 0


func _ready() -> void:
	_run_tests()


func check(cond: bool, label: String) -> void:
	if cond:
		print("PASS: ", label)
	else:
		failures += 1
		print("FAIL: ", label)


func wait_seconds(seconds: float) -> void:
	var end := Time.get_ticks_msec() + int(seconds * 1000.0)
	while Time.get_ticks_msec() < end:
		await get_tree().process_frame


func wait_physics(n: int) -> void:
	for i in n:
		await get_tree().physics_frame


func finish_dialogue(scene: Node) -> void:
	var guard := 0
	while scene.dialogue_active and guard < 20:
		scene.advance_dialogue()
		guard += 1
		await get_tree().process_frame


func load_scene(path: String) -> Node:
	var packed: PackedScene = load(path)
	var inst: Node = packed.instantiate()
	get_tree().root.add_child(inst)
	await get_tree().process_frame
	await wait_physics(5)
	return inst


func free_scene(inst: Node) -> void:
	inst.queue_free()
	await get_tree().process_frame
	await get_tree().process_frame


func camera_view(spawn: Vector2, bounds: Rect2, viewport_size: Vector2) -> Rect2:
	# What a 2D camera with limits=bounds shows when the player stands at
	# spawn (camera centred on the player, clamped to the room).
	var half := viewport_size * 0.5
	var cx := clampf(spawn.x, bounds.position.x + half.x, bounds.end.x - half.x)
	var cy := clampf(spawn.y, bounds.position.y + half.y, bounds.end.y - half.y)
	return Rect2(Vector2(cx, cy) - half, viewport_size)


func rect_inside(inner: Rect2, outer: Rect2) -> bool:
	var inter := inner.intersection(outer)
	return inter.size.x == inner.size.x and inter.size.y == inner.size.y


func visible_fraction(rect: Rect2, view: Rect2) -> float:
	var inter := rect.intersection(view)
	if inter.size.x <= 0.0 or inter.size.y <= 0.0:
		return 0.0
	return (inter.size.x * inter.size.y) / (rect.size.x * rect.size.y)


func find_door(scene: Node) -> Sprite2D:
	for ch in scene.get_children():
		if ch is Sprite2D and "door.png" in (ch as Sprite2D).texture.resource_path:
			return ch
	return null


func door_rect(door: Sprite2D) -> Rect2:
	var size: Vector2 = (door.texture as Texture2D).get_size() * door.scale
	return Rect2(door.global_position - size * 0.5, size)


func find_interactable_at(pos: Vector2) -> Interactable:
	for n in get_tree().get_nodes_in_group("interactables"):
		var it := n as Interactable
		if it != null and it.global_position == pos:
			return it
	return null


func is_gold(c: Color) -> bool:
	return c.r > 0.85 and c.g > 0.6 and c.b < 0.4


func _run_tests() -> void:
	await get_tree().process_frame
	GameState.reset_chapter1()
	ChapterFlow.test_mode = true
	ChapterFlow.last_requested = ""
	print("--- Knightfall Chapter 1 self-play ---")

	# --- Beat 1: bedroom, alarm, leave -------------------------------
	var bedroom := (await load_scene("res://scenes/chapter1/bedroom.tscn")) as BedroomScene
	check(bedroom.player != null, "beat 1: player spawns in bedroom")
	check(bedroom.alarm_ringing, "beat 1: alarm is ringing")
	# Fix 4: the bottom-wall door is visible from the spawn, not a sliver.
	var door := find_door(bedroom)
	check(door != null, "fix 4: bedroom door prop exists")
	var bed_view := camera_view(Vector2(350, 450), bedroom.room_bounds, Vector2(1280, 720))
	check(visible_fraction(door_rect(door), bed_view) > 0.95,
		"fix 4: bedroom door fully visible from spawn (fraction=%s)" % str(visible_fraction(door_rect(door), bed_view)))
	# Fix 2: the alarm label sits below the clock, clear of the objective banner.
	var banner_rect := (bedroom._objective_label.get_parent() as PanelContainer).get_global_rect()
	var alarm_screen := bedroom._alarm_label.position - bed_view.position
	var alarm_rect := Rect2(alarm_screen, bedroom._alarm_label.get_global_rect().size)
	check(not alarm_rect.intersects(banner_rect),
		"fix 2: BEEP BEEP label clear of the objective banner (label=%s banner=%s)" % [str(alarm_rect), str(banner_rect)])
	# Prompt appears when the player is near the alarm.
	bedroom.player.global_position = Vector2(345, 260)
	await wait_physics(10)
	check(bedroom._nearest != null and bedroom._nearest.prompt_text == "Stop the alarm",
		"beat 1: prompt shows near alarm (got %s)" % str(bedroom._nearest.prompt_text if bedroom._nearest != null else "none"))
	# Collision: walk into the bed from the right; the player must not pass through it.
	bedroom.player.global_position = Vector2(330, 185)
	bedroom.player.walk_to(Vector2(150, 185), null)
	await wait_physics(90)
	var bed_blocked := bedroom.player.global_position.x > 300.0
	check(bed_blocked, "beat 1: bed collision blocks movement (x=%s)" % str(bedroom.player.global_position.x))
	bedroom.player.global_position = Vector2(350, 450)
	# Stop the alarm, then leave through the door.
	bedroom.on_alarm_interact()
	await finish_dialogue(bedroom)
	check(not bedroom.alarm_ringing, "beat 1: alarm stops after interact")
	bedroom.on_door_interact()
	await wait_seconds(1.0)
	check(GameState.woke_up, "beat 1: leaving sets woke_up")
	check(ChapterFlow.last_requested == "kitchen", "beat 1: door requests kitchen (got %s)" % ChapterFlow.last_requested)
	check(not ChapterFlow.is_allowed("bedroom", "street"), "flow: bedroom -> street is blocked out of order")
	await free_scene(bedroom)

	# --- Beats 2 + 3: kitchen, Mom, breakfast gate -------------------
	var kitchen := (await load_scene("res://scenes/chapter1/kitchen.tscn")) as KitchenScene
	check(kitchen.player != null, "beat 2: player spawns in kitchen")
	# Fix 4: the exit door is visible from the kitchen spawn.
	var kdoor := find_door(kitchen)
	check(kdoor != null, "fix 4: kitchen door prop exists")
	var kit_view := camera_view(Vector2(700, 160), kitchen.room_bounds, Vector2(1280, 720))
	check(visible_fraction(door_rect(kdoor), kit_view) >= 0.45,
		"fix 4: kitchen door visible from spawn (fraction=%s)" % str(visible_fraction(door_rect(kdoor), kit_view)))
	# Fix 8: the exit label says where the door goes in the morning.
	var exit_it := find_interactable_at(Vector2(1230, 740))
	check(exit_it != null and exit_it.prompt_text == "Leave the house",
		"fix 8: morning exit prompt is 'Leave the house' (got %s)" % str(exit_it.prompt_text if exit_it != null else "none"))
	# Exit is gated before breakfast.
	ChapterFlow.last_requested = ""
	kitchen.on_exit_interact()
	await finish_dialogue(kitchen)
	check(ChapterFlow.last_requested == "", "beat 3: exit blocked before breakfast")
	# Talk to Mom.
	kitchen.on_mom_interact()
	check(kitchen.dialogue_active, "beat 2: Mom dialogue opens")
	await finish_dialogue(kitchen)
	check(GameState.talked_to_mom, "beat 2: talking to Mom sets talked_to_mom")
	# Eat breakfast.
	kitchen.on_plate_interact()
	await finish_dialogue(kitchen)
	check(GameState.ate_breakfast, "beat 3: eating sets ate_breakfast")
	# Exit now works.
	kitchen.on_exit_interact()
	await wait_seconds(1.0)
	check(ChapterFlow.last_requested == "street", "beat 3: exit requests street after breakfast (got %s)" % ChapterFlow.last_requested)
	await free_scene(kitchen)

	# --- Beat 4: street, bus stop, wait, bus -------------------------
	var street := (await load_scene("res://scenes/chapter1/street.tscn")) as StreetScene
	check(street.player != null, "beat 4: player spawns on street")
	check(street._bus_state == "hidden", "beat 4: bus not there yet")
	# Fix 7: the sign offers the wait before the bus arrives.
	street.player.global_position = Vector2(2400, 500)
	await wait_physics(10)
	check(street._nearest != null and street._nearest.prompt_text == "Wait for the bus",
		"fix 7: sign prompt shows before the bus (got %s)" % str(street._nearest.prompt_text if street._nearest != null else "none"))
	street.on_bus_stop_interact()
	check(GameState.at_bus_stop, "beat 4: reaching the stop sets at_bus_stop")
	await wait_seconds(4.0)
	check(street._bus_state == "arriving" or street._bus_state == "stopped",
		"beat 4: bus arrives after the wait (state=%s)" % street._bus_state)
	await wait_seconds(2.5)
	check(street._bus_state == "stopped", "beat 4: bus stops at the stop")
	# Fix 7: the sign is done once the bus is there; boarding is offered at the door.
	check(not street._sign_interactable.enabled, "fix 7: sign disabled after the bus arrives")
	street.player.global_position = Vector2(2420, 460)
	await wait_physics(10)
	check(street._nearest != null and street._nearest.prompt_text == "Get on the bus",
		"fix 7: boarding prompt shows at the bus door (got %s)" % str(street._nearest.prompt_text if street._nearest != null else "none"))
	# Fix 7: the bus is solid — walking down into it stops at the body.
	street.player.global_position = Vector2(2300, 430)
	street.player.walk_to(Vector2(2300, 650), null)
	await wait_physics(90)
	check(street.player.global_position.y < 490.0 and street.player.global_position.y > 440.0,
		"fix 7: bus body blocks walking through it (y=%s)" % str(street.player.global_position.y))
	street.on_bus_interact()
	await finish_dialogue(street)
	await wait_seconds(1.0)
	check(ChapterFlow.last_requested == "clock", "beat 4: boarding requests clock scene (got %s)" % ChapterFlow.last_requested)
	await free_scene(street)

	# --- Beat 5: clock 8:05 a.m. -> 3:05 p.m. ------------------------
	var clock_scene := (await load_scene("res://scenes/chapter1/clock_scene.tscn")) as ClockScene
	# Fix 1: title, time, and face fit inside every supported viewport.
	for vp in [Vector2(1280, 720), Vector2(1280, 759), Vector2(1280, 889), Vector2(1382, 720)]:
		var lay := ClockScene.layout_for(vp)
		var vpr: Rect2 = lay["viewport"]
		check(rect_inside(lay["title_rect"], vpr), "fix 1: title fits at %s" % str(vp))
		check(rect_inside(lay["time_rect"], vpr), "fix 1: time fits at %s" % str(vp))
		check(rect_inside(lay["face_rect"], vpr), "fix 1: clock face fits at %s" % str(vp))
		check((lay["face_center"] as Vector2).x == vp.x * 0.5, "fix 1: face centred at %s" % str(vp))
	# Fix 1 (art): the "12" sits up near the rim and the 12 o'clock tick is gone.
	var clock_img := (load("res://assets/sprites/clock_face.png") as Texture2D).get_image()
	var black12 := 0
	for y in range(20, 40):
		for x in range(52, 80):
			if clock_img.get_pixel(x, y).r < 0.3:
				black12 += 1
	check(black12 > 100, "fix 1: '12' numeral drawn near the rim (black px=%d)" % black12)
	check(clock_img.get_pixel(65, 24).r > 0.8, "fix 1: no tick where the '12' sits")
	check(clock_scene._hands.minutes >= 485.0 and clock_scene._hands.minutes < 495.0,
		"beat 5: clock starts at 8:05 AM and ticks forward (minutes=%s)" % str(clock_scene._hands.minutes))
	var waited := 0.0
	while ChapterFlow.last_requested != "street" and waited < 12.0:
		await wait_seconds(0.5)
		waited += 0.5
	check(clock_scene._time_label.text == "3:05 PM", "beat 5: clock ends at 3:05 PM (got %s)" % clock_scene._time_label.text)
	check(GameState.school_done, "beat 5: clock sets school_done")
	check(ChapterFlow.last_requested == "street", "beat 5: clock continues to street drop-off")
	await free_scene(clock_scene)

	# --- Beat 6, part 1: street return, walk home --------------------
	ChapterFlow.last_requested = ""
	var street2 := (await load_scene("res://scenes/chapter1/street.tscn")) as StreetScene
	check(street2._returning, "beat 6: street is in return mode")
	await wait_seconds(4.0)
	check(street2._bus_state == "gone", "beat 6: bus drives off after drop-off (state=%s)" % street2._bus_state)
	street2.on_house_door_interact()
	await wait_seconds(1.0)
	check(ChapterFlow.last_requested == "kitchen", "beat 6: house door requests kitchen (got %s)" % ChapterFlow.last_requested)
	await free_scene(street2)

	# --- Beat 6, part 2: kitchen return, Mom asks how school was -----
	ChapterFlow.last_requested = ""
	var kitchen2 := (await load_scene("res://scenes/chapter1/kitchen.tscn")) as KitchenScene
	await wait_seconds(1.5)
	check(kitchen2.dialogue_active, "beat 6: Mom asks how school was on arrival")
	await finish_dialogue(kitchen2)
	check(GameState.home_again, "beat 6: Mom's talk sets home_again")
	# Fix 8: after school the same door goes upstairs, and says so.
	var exit2 := find_interactable_at(Vector2(1230, 740))
	check(exit2 != null and exit2.prompt_text == "Go upstairs",
		"fix 8: return exit prompt is 'Go upstairs' (got %s)" % str(exit2.prompt_text if exit2 != null else "none"))
	kitchen2.on_exit_interact()
	await wait_seconds(1.0)
	check(ChapterFlow.last_requested == "bedroom", "beat 6: exit requests bedroom (got %s)" % ChapterFlow.last_requested)
	await free_scene(kitchen2)

	# --- Beat 7: bedroom, open the book ------------------------------
	ChapterFlow.last_requested = ""
	var bedroom2 := (await load_scene("res://scenes/chapter1/bedroom.tscn")) as BedroomScene
	check(not bedroom2.alarm_ringing, "beat 7: no alarm on return")
	# Fix 3: the K in KNIGHTFALL is clear of the gold border on the cover.
	var book_img := (load("res://assets/sprites/book_knightfall.png") as Texture2D).get_image()
	check(not is_gold(book_img.get_pixel(14, 88)), "fix 3: gap between border and K")
	check(is_gold(book_img.get_pixel(16, 88)), "fix 3: K starts clear of the border")
	bedroom2.on_bookshelf_interact()
	await wait_seconds(7.0)
	check(GameState.book_opened, "beat 7: book opening sets book_opened")
	check(bedroom2._end_labels.visible, "beat 7: end screen shows")
	check(GameState.is_chapter1_complete(), "beat 7: chapter 1 complete")
	await free_scene(bedroom2)

	print("--- self-play done: %d failure(s) ---" % failures)
	get_tree().quit(1 if failures > 0 else 0)

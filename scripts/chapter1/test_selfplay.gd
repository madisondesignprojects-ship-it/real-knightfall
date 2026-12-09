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
	street.on_bus_stop_interact()
	check(GameState.at_bus_stop, "beat 4: reaching the stop sets at_bus_stop")
	await wait_seconds(4.0)
	check(street._bus_state == "arriving" or street._bus_state == "stopped",
		"beat 4: bus arrives after the wait (state=%s)" % street._bus_state)
	await wait_seconds(2.5)
	check(street._bus_state == "stopped", "beat 4: bus stops at the stop")
	street.on_bus_interact()
	await finish_dialogue(street)
	await wait_seconds(1.0)
	check(ChapterFlow.last_requested == "clock", "beat 4: boarding requests clock scene (got %s)" % ChapterFlow.last_requested)
	await free_scene(street)

	# --- Beat 5: clock 8:05 a.m. -> 3:05 p.m. ------------------------
	var clock_scene := (await load_scene("res://scenes/chapter1/clock_scene.tscn")) as ClockScene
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
	kitchen2.on_exit_interact()
	await wait_seconds(1.0)
	check(ChapterFlow.last_requested == "bedroom", "beat 6: exit requests bedroom (got %s)" % ChapterFlow.last_requested)
	await free_scene(kitchen2)

	# --- Beat 7: bedroom, open the book ------------------------------
	ChapterFlow.last_requested = ""
	var bedroom2 := (await load_scene("res://scenes/chapter1/bedroom.tscn")) as BedroomScene
	check(not bedroom2.alarm_ringing, "beat 7: no alarm on return")
	bedroom2.on_bookshelf_interact()
	await wait_seconds(7.0)
	check(GameState.book_opened, "beat 7: book opening sets book_opened")
	check(bedroom2._end_labels.visible, "beat 7: end screen shows")
	check(GameState.is_chapter1_complete(), "beat 7: chapter 1 complete")
	await free_scene(bedroom2)

	print("--- self-play done: %d failure(s) ---" % failures)
	get_tree().quit(1 if failures > 0 else 0)

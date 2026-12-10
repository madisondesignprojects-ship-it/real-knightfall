extends Node

## Headless self-play test for Chapter 2.
## Run: godot --headless --path . res://scenes/chapter2/test_selfplay2.tscn
## (run as a scene so the GameState autoload is registered).
## Drives the GameState flags through all Chapter 2 beats by calling the
## real scene code (interactions, dialogue, prompt, creation options, book
## mini-movie) and prints PASS/FAIL per beat. Chapter2Flow.test_mode
## records transitions instead of changing scene.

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
	GameState.reset_chapter2()
	# Simulate arriving from Chapter 1: home from school, book not yet opened.
	GameState.book_opened = false
	GameState.home_again = true
	GameState.school_done = true
	Chapter2Flow.test_mode = true
	Chapter2Flow.last_requested = ""
	print("--- Knightfall Chapter 2 self-play ---")

	# --- Bridge: Chapter 1 end screen dismiss -> hole ----------------
	var bedroom := (await load_scene("res://scenes/chapter1/bedroom.tscn")) as BedroomScene
	check(not bedroom.alarm_ringing, "bridge: no alarm on return to bedroom")
	bedroom.on_bookshelf_interact()
	await wait_seconds(7.0)
	check(GameState.book_opened, "bridge: book opening sets book_opened")
	check(bedroom._end_labels.visible, "bridge: chapter 1 end screen shows")
	Chapter2Flow.last_requested = ""
	var dismiss_ev := InputEventAction.new()
	dismiss_ev.action = "interact"
	dismiss_ev.pressed = true
	bedroom._unhandled_input(dismiss_ev)
	await wait_seconds(0.5)
	check(Chapter2Flow.last_requested == "hole", "bridge: dismissing end screen starts chapter 2 hole (got %s)" % Chapter2Flow.last_requested)
	await free_scene(bedroom)

	# --- Beat 1: hole, wake up ---------------------------------------
	var hole := (await load_scene("res://scenes/chapter2/hole.tscn")) as HoleScene
	check(hole.player != null, "beat 1: player spawns in the hole")
	check(hole.lying_down, "beat 1: character starts lying down")
	check(absf(hole.player.rotation - PI / 2.0) < 0.01, "beat 1: character lies on their side (rotation=%s)" % str(hole.player.rotation))
	await wait_physics(10)
	check(hole._nearest != null and hole._nearest.prompt_text == "Get up",
		"beat 1: prompt shows near the character (got %s)" % str(hole._nearest.prompt_text if hole._nearest != null else "none"))
	hole.on_get_up_interact()
	await wait_seconds(1.2)
	check(GameState.woke_in_hole, "beat 1: getting up sets woke_in_hole")
	check(not hole.lying_down, "beat 1: character is up after getting up")
	check(absf(hole.player.rotation) < 0.01, "beat 1: character stands upright (rotation=%s)" % str(hole.player.rotation))
	check(hole.dialogue_active, "beat 1: waking thought dialogue opens")
	await finish_dialogue(hole)
	# --- Beat 2: the prompt ------------------------------------------
	var guard := 0
	while not hole._prompt_visible and guard < 50:
		await wait_seconds(0.1)
		guard += 1
	check(hole._prompt_visible, "beat 2: full-screen prompt appears")
	check(hole._story_prompt_label.text == "How will they write your story?",
		"beat 2: prompt reads exactly right (got %s)" % hole._story_prompt_label.text)
	check(GameState.prompt_shown, "beat 2: prompt sets prompt_shown")
	# Fix 9: the used-up "Get up" prompt must not linger under the story prompt.
	await wait_physics(5)
	check(not hole._prompt_panel.visible, "fix 9: no 'Get up' prompt under the story prompt")
	hole._prompt_hold_done = true
	await wait_seconds(1.0)
	check(Chapter2Flow.last_requested == "creation", "beat 2: prompt continues to creation (got %s)" % Chapter2Flow.last_requested)
	check(not Chapter2Flow.is_allowed("hole", "bookfall"), "flow: hole -> bookfall is blocked out of order")
	await free_scene(hole)

	# --- Beat 3: creation, every option ------------------------------
	var creation := (await load_scene("res://scenes/chapter2/creation.tscn")) as CreationScene
	check(creation._hero != null, "beat 3: preview hero exists")
	# Fix 6 (art): eyes sit on the inner columns of the face and the
	# fringe leaves the forehead open above them.
	var eyes_wide_img := (load("res://assets/sprites/eyes_wide_down.png") as Texture2D).get_image()
	var wide_min_x := 64
	var wide_max_x := -1
	for y in range(96):
		for x in range(64):
			if eyes_wide_img.get_pixel(x, y).a > 0.0:
				wide_min_x = mini(wide_min_x, x)
				wide_max_x = maxi(wide_max_x, x)
	check(wide_min_x >= 28 and wide_max_x <= 35,
		"fix 6: wide eyes on the inner face columns (x %d..%d)" % [wide_min_x, wide_max_x])
	var eyes_round_img := (load("res://assets/sprites/eyes_round_down.png") as Texture2D).get_image()
	var round_min_x := 64
	var round_max_x := -1
	for y in range(96):
		for x in range(64):
			if eyes_round_img.get_pixel(x, y).a > 0.0:
				round_min_x = mini(round_min_x, x)
				round_max_x = maxi(round_max_x, x)
	check(round_min_x >= 28 and round_max_x <= 35,
		"fix 6: round eyes on the inner face columns (x %d..%d)" % [round_min_x, round_max_x])
	var hair_img := (load("res://assets/sprites/hair_long_down.png") as Texture2D).get_image()
	check(hair_img.get_pixel(30, 18).a > 0.0, "fix 6: fringe drawn above the eyes")
	check(hair_img.get_pixel(26, 18).a > 0.0, "fix 6: side fringe still drawn")
	check(GameState.char_sex == "boy", "beat 3: default body is boy")
	check(GameState.char_house == "", "beat 3: no house chosen yet")
	check(GameState.char_name == "", "beat 3: no name yet")
	check(creation._begin_button.disabled, "beat 3: Begin disabled before house + name")
	# Body: girl.
	creation._select_sex("girl")
	check(GameState.char_sex == "girl", "beat 3: body switches to girl")
	check("hero_girl_down_0" in creation._hero._base.texture.resource_path,
		"beat 3: preview shows the girl base (got %s)" % creation._hero._base.texture.resource_path)
	# Hairstyles: all 4.
	for i in CharacterData.HAIRSTYLES.size():
		creation._select_hairstyle(i)
		var style: String = CharacterData.HAIRSTYLES[i].to_lower()
		check(GameState.char_hairstyle == i, "beat 3: hairstyle %s selected" % style)
		check(("hair_%s_down" % style) in creation._hero._hair.texture.resource_path,
			"beat 3: preview hair is %s (got %s)" % [style, creation._hero._hair.texture.resource_path])
	# Hair colours: all 6.
	for i in CharacterData.HAIR_COLORS.size():
		creation._select_hair_color(i)
		var want: Color = CharacterData.HAIR_COLORS[i]["color"]
		check(GameState.char_hair_color == want, "beat 3: hair colour %s selected" % String(CharacterData.HAIR_COLORS[i]["name"]))
		check(creation._hero._hair.modulate == want, "beat 3: preview hair tinted %s" % String(CharacterData.HAIR_COLORS[i]["name"]))
	# Eye shapes: all 3.
	for i in CharacterData.EYE_SHAPES.size():
		creation._select_eye_shape(i)
		var shape: String = CharacterData.EYE_SHAPES[i].to_lower()
		check(GameState.char_eye_shape == i, "beat 3: eye shape %s selected" % shape)
		check(("eyes_%s_down" % shape) in creation._hero._eyes.texture.resource_path,
			"beat 3: preview eyes are %s (got %s)" % [shape, creation._hero._eyes.texture.resource_path])
	# Eye colours: all 6.
	for i in CharacterData.EYE_COLORS.size():
		creation._select_eye_color(i)
		var want: Color = CharacterData.EYE_COLORS[i]["color"]
		check(GameState.char_eye_color == want, "beat 3: eye colour %s selected" % String(CharacterData.EYE_COLORS[i]["name"]))
		check(creation._hero._eyes.modulate == want, "beat 3: preview eyes tinted %s" % String(CharacterData.EYE_COLORS[i]["name"]))
	# Houses: all 6, with banner art loading.
	for key in CharacterData.HOUSE_ORDER:
		creation._select_house(key)
		var house: Dictionary = CharacterData.HOUSES[key]
		check(GameState.char_house == key, "beat 3: house %s selected" % key)
		check(creation._house_name_label.text == String(house["name"]),
			"beat 3: house label shows %s" % String(house["name"]))
		check(String(house["motto"]) in creation._house_motto_label.text,
			"beat 3: motto shows for %s" % key)
		check(creation._preview_house_label.text == "of " + String(house["name"]),
			"beat 3: preview house line shows %s" % String(house["name"]))
	# Name: numbers are stripped, Begin stays disabled; a real name enables it.
	creation._on_name_changed("123")
	check(GameState.char_name == "", "beat 3: numbers stripped from name")
	check(creation._begin_button.disabled, "beat 3: Begin still disabled with no name")
	creation._on_name_changed("Aldric")
	check(GameState.char_name == "Aldric", "beat 3: name set to Aldric")
	check(creation._preview_name_label.text == "Aldric", "beat 3: preview shows the name")
	check(not creation._begin_button.disabled, "beat 3: Begin enabled with house + name")
	# Confirm -> bookfall.
	Chapter2Flow.last_requested = ""
	creation._on_begin_pressed()
	await wait_seconds(1.0)
	check(GameState.creation_done, "beat 3: confirming sets creation_done")
	check(GameState.char_name == "Aldric", "beat 3: saved name is Aldric")
	check(Chapter2Flow.last_requested == "bookfall", "beat 3: Begin requests bookfall (got %s)" % Chapter2Flow.last_requested)
	check(not Chapter2Flow.is_allowed("creation", "hole"), "flow: creation -> hole is blocked")
	await free_scene(creation)

	# --- Beat 3 again: boy pass, different house and name ------------
	GameState.reset_chapter2()
	var creation2 := (await load_scene("res://scenes/chapter2/creation.tscn")) as CreationScene
	creation2._select_sex("boy")
	creation2._select_hairstyle(3)
	creation2._select_hair_color(5)
	creation2._select_eye_shape(2)
	creation2._select_eye_color(1)
	creation2._select_house("ember")
	creation2._on_name_changed("Mara")
	check(not creation2._begin_button.disabled, "beat 3b: Begin enabled on second pass")
	Chapter2Flow.last_requested = ""
	creation2._on_begin_pressed()
	await wait_seconds(1.0)
	check(GameState.char_sex == "boy" and GameState.char_house == "ember" and GameState.char_name == "Mara",
		"beat 3b: second pass saves boy / ember / Mara")
	check(Chapter2Flow.last_requested == "bookfall", "beat 3b: second pass requests bookfall")
	await free_scene(creation2)

	# --- Beat 4: book falls, character emerges -----------------------
	var bookfall := (await load_scene("res://scenes/chapter2/bookfall.tscn")) as BookfallScene
	var waited := 0.0
	while not GameState.character_emerged and waited < 15.0:
		await wait_seconds(0.5)
		waited += 0.5
	check(GameState.book_fell, "beat 4: book fell to the ground")
	check(GameState.character_emerged, "beat 4: character emerged from the book")
	check(GameState.chapter2_complete, "beat 4: chapter 2 complete flag set")
	check(bookfall._hero.visible, "beat 4: emerged hero is visible")
	check(bookfall._hero.scale.x > 2.5, "beat 4: hero rose to full size (scale=%s)" % str(bookfall._hero.scale.x))
	check("hero_boy_down_0" in bookfall._hero._base.texture.resource_path,
		"beat 4: emerged hero is the created boy (got %s)" % bookfall._hero._base.texture.resource_path)
	check("hair_bun_down" in bookfall._hero._hair.texture.resource_path,
		"beat 4: emerged hero has the chosen bun hairstyle")
	# Fix 5: the scene HOLDS on the emerged hero before the end card.
	check(bookfall._holding, "fix 5: emergence holds on the hero")
	check(not bookfall._end_labels.visible, "fix 5: end card waits during the hold")
	check(bookfall._hero.visible and bookfall._hero.scale.x > 2.5,
		"fix 5: hero visible at full size during the hold")
	check(bookfall._hold_layer.visible, "fix 5: hold name line shows")
	check("Mara" in bookfall._hold_name_label.text and "Ember" in bookfall._hold_name_label.text,
		"fix 5: hold names the created hero (got %s)" % bookfall._hold_name_label.text)
	# Dismiss the hold early; then the end card appears.
	bookfall._hold_done = true
	var hold_guard := 0
	while not bookfall._end_labels.visible and hold_guard < 30:
		await wait_seconds(0.1)
		hold_guard += 1
	check(bookfall._end_labels.visible, "beat 4: chapter 2 end card shows")
	check(GameState.is_chapter2_complete(), "beat 4: chapter 2 complete")
	await free_scene(bookfall)

	print("--- self-play done: %d failure(s) ---" % failures)
	get_tree().quit(1 if failures > 0 else 0)

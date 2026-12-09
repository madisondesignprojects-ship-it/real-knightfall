extends Node

## GameState — global autoload holding Chapter 1 progress and save state.
## Autosave is LOCKED for the full game; for Build Order Step 1 (Chapter 1)
## a simple save to user:// is enough. Do not overbuild this.

# Chapter 1 progress flags (alarm -> kitchen/mom -> breakfast gate ->
# bus stop -> school day clock -> home -> open the book).
var woke_up: bool = false
var talked_to_mom: bool = false
var ate_breakfast: bool = false
var at_bus_stop: bool = false
var school_done: bool = false
var home_again: bool = false
var book_opened: bool = false

# Chapter 2 — the created character (who the reader becomes inside the
# book). Defaults are the creation screen's starting picks; house and name
# stay empty until the player chooses them.
var char_sex: String = "boy"
var char_hairstyle: int = 0
var char_hair_color: Color = Color(0.42, 0.26, 0.14)
var char_eye_shape: int = 0
var char_eye_color: Color = Color(0.25, 0.18, 0.12)
var char_house: String = ""
var char_name: String = ""

# Chapter 2 progress flags (hole -> prompt -> creation -> book falls ->
# character emerges).
var woke_in_hole: bool = false
var prompt_shown: bool = false
var creation_done: bool = false
var book_fell: bool = false
var character_emerged: bool = false
var chapter2_complete: bool = false

# Current scene id, e.g. "bedroom", "kitchen", "bus_stop".
var current_scene_id: String = "bedroom"

const SAVE_PATH := "user://knightfall_save.cfg"


func is_chapter1_complete() -> bool:
	return book_opened


func is_chapter2_complete() -> bool:
	return chapter2_complete


func reset_chapter2() -> void:
	char_sex = "boy"
	char_hairstyle = 0
	char_hair_color = Color(0.42, 0.26, 0.14)
	char_eye_shape = 0
	char_eye_color = Color(0.25, 0.18, 0.12)
	char_house = ""
	char_name = ""
	woke_in_hole = false
	prompt_shown = false
	creation_done = false
	book_fell = false
	character_emerged = false
	chapter2_complete = false


func reset_chapter1() -> void:
	woke_up = false
	talked_to_mom = false
	ate_breakfast = false
	at_bus_stop = false
	school_done = false
	home_again = false
	book_opened = false
	current_scene_id = "bedroom"


func autosave() -> void:
	var cfg := ConfigFile.new()
	cfg.set_value("chapter1", "woke_up", woke_up)
	cfg.set_value("chapter1", "talked_to_mom", talked_to_mom)
	cfg.set_value("chapter1", "ate_breakfast", ate_breakfast)
	cfg.set_value("chapter1", "at_bus_stop", at_bus_stop)
	cfg.set_value("chapter1", "school_done", school_done)
	cfg.set_value("chapter1", "home_again", home_again)
	cfg.set_value("chapter1", "book_opened", book_opened)
	cfg.set_value("chapter2", "char_sex", char_sex)
	cfg.set_value("chapter2", "char_hairstyle", char_hairstyle)
	cfg.set_value("chapter2", "char_hair_color", char_hair_color)
	cfg.set_value("chapter2", "char_eye_shape", char_eye_shape)
	cfg.set_value("chapter2", "char_eye_color", char_eye_color)
	cfg.set_value("chapter2", "char_house", char_house)
	cfg.set_value("chapter2", "char_name", char_name)
	cfg.set_value("chapter2", "woke_in_hole", woke_in_hole)
	cfg.set_value("chapter2", "prompt_shown", prompt_shown)
	cfg.set_value("chapter2", "creation_done", creation_done)
	cfg.set_value("chapter2", "book_fell", book_fell)
	cfg.set_value("chapter2", "character_emerged", character_emerged)
	cfg.set_value("chapter2", "chapter2_complete", chapter2_complete)
	cfg.set_value("meta", "current_scene_id", current_scene_id)
	var err := cfg.save(SAVE_PATH)
	if err != OK:
		push_warning("GameState autosave failed: %s" % err)


func load_save() -> bool:
	var cfg := ConfigFile.new()
	var err := cfg.load(SAVE_PATH)
	if err != OK:
		return false
	woke_up = bool(cfg.get_value("chapter1", "woke_up", false))
	talked_to_mom = bool(cfg.get_value("chapter1", "talked_to_mom", false))
	ate_breakfast = bool(cfg.get_value("chapter1", "ate_breakfast", false))
	at_bus_stop = bool(cfg.get_value("chapter1", "at_bus_stop", false))
	school_done = bool(cfg.get_value("chapter1", "school_done", false))
	home_again = bool(cfg.get_value("chapter1", "home_again", false))
	book_opened = bool(cfg.get_value("chapter1", "book_opened", false))
	char_sex = String(cfg.get_value("chapter2", "char_sex", "boy"))
	char_hairstyle = int(cfg.get_value("chapter2", "char_hairstyle", 0))
	char_hair_color = cfg.get_value("chapter2", "char_hair_color", Color(0.42, 0.26, 0.14)) as Color
	char_eye_shape = int(cfg.get_value("chapter2", "char_eye_shape", 0))
	char_eye_color = cfg.get_value("chapter2", "char_eye_color", Color(0.25, 0.18, 0.12)) as Color
	char_house = String(cfg.get_value("chapter2", "char_house", ""))
	char_name = String(cfg.get_value("chapter2", "char_name", ""))
	woke_in_hole = bool(cfg.get_value("chapter2", "woke_in_hole", false))
	prompt_shown = bool(cfg.get_value("chapter2", "prompt_shown", false))
	creation_done = bool(cfg.get_value("chapter2", "creation_done", false))
	book_fell = bool(cfg.get_value("chapter2", "book_fell", false))
	character_emerged = bool(cfg.get_value("chapter2", "character_emerged", false))
	chapter2_complete = bool(cfg.get_value("chapter2", "chapter2_complete", false))
	current_scene_id = String(cfg.get_value("meta", "current_scene_id", "bedroom"))
	return true

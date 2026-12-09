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

# Current scene id, e.g. "bedroom", "kitchen", "bus_stop".
var current_scene_id: String = "bedroom"

const SAVE_PATH := "user://knightfall_save.cfg"


func is_chapter1_complete() -> bool:
	return book_opened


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
	current_scene_id = String(cfg.get_value("meta", "current_scene_id", "bedroom"))
	return true

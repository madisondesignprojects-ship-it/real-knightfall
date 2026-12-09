class_name CreationScene
extends ChapterScene

## Chapter 2, beat 3: character creation.
## The player chooses body (boy or girl), hairstyle and hair colour, eyes
## and eye colour, one of the six houses (saved banner art — never redrawn),
## then a name. A live preview shows the created character; the Begin
## button stays disabled until a house and a name are chosen.
## The preview is a HeroSprite (base + tinted hair/eye overlays) so the
## character shown here is exactly the character that later emerges from
## the book.

var _hero: HeroSprite
var _preview_panel: PanelContainer
var _preview_name_label: Label
var _preview_house_label: Label
var _house_name_label: Label
var _house_motto_label: Label
var _name_edit: LineEdit
var _begin_button: Button
var _hint_label: Label

var _body_buttons: Array = []
var _hair_buttons: Array = []
var _hair_color_buttons: Array = []
var _eye_buttons: Array = []
var _eye_color_buttons: Array = []
var _house_panels: Dictionary = {}


func _ready() -> void:
	super._ready()
	scene_id = "creation"
	set_objective("Write your story.")

	_build_preview_panel()
	_build_options_column()
	_build_house_column()

	_hero = HeroSprite.new()
	_hero.scale = Vector2(4, 4)
	_ui_layer.add_child(_hero)

	_after_change()


func _process(_delta: float) -> void:
	super._process(_delta)
	# Keep the preview hero centred in the preview panel.
	if is_instance_valid(_hero) and is_instance_valid(_preview_panel):
		var r := _preview_panel.get_global_rect()
		_hero.position = Vector2(r.get_center().x, r.position.y + 210)


func go_to(to_id: String) -> void:
	if _busy:
		return
	_busy = true
	var tw := create_tween()
	tw.tween_property(_fade_rect, "modulate:a", 1.0, 0.35)
	await tw.finished
	if not Chapter2Flow.go_to(get_tree(), scene_id, to_id):
		_busy = false
		var tw2 := create_tween()
		tw2.tween_property(_fade_rect, "modulate:a", 0.0, 0.3)


# ------------------------------------------------------------------ build

func _group_label(text: String) -> Label:
	var l := Label.new()
	l.text = text
	l.add_theme_font_size_override("font_size", 20)
	l.add_theme_color_override("font_color", Color(0.95, 0.8, 0.45))
	return l


func _btn_box(bg: Color, border: Color, border_width: int = 2) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = bg
	sb.border_color = border
	sb.set_border_width_all(border_width)
	sb.set_corner_radius_all(6)
	sb.content_margin_left = 10
	sb.content_margin_right = 10
	sb.content_margin_top = 6
	sb.content_margin_bottom = 6
	return sb


func _option_button(text: String) -> Button:
	var b := Button.new()
	b.text = text
	b.custom_minimum_size = Vector2(0, 44)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size", 20)
	b.add_theme_color_override("font_color", Color(0.95, 0.92, 0.85))
	b.add_theme_color_override("font_hover_color", Color(1.0, 0.97, 0.88))
	b.add_theme_stylebox_override("normal", _btn_box(Color(0.12, 0.11, 0.15, 0.95), Color(0.5, 0.42, 0.28, 1)))
	b.add_theme_stylebox_override("hover", _btn_box(Color(0.18, 0.16, 0.22, 0.95), Color(0.7, 0.58, 0.35, 1)))
	b.add_theme_stylebox_override("pressed", _btn_box(Color(0.2, 0.18, 0.24, 0.95), Color(0.85, 0.7, 0.4, 1)))
	b.add_theme_stylebox_override("disabled", _btn_box(Color(0.08, 0.08, 0.1, 0.9), Color(0.3, 0.28, 0.25, 1)))
	b.add_theme_stylebox_override("focus", _btn_box(Color(0, 0, 0, 0), Color(0.85, 0.7, 0.4, 1)))
	return b


func _swatch_button(color_name: String, color: Color) -> Button:
	var b := Button.new()
	b.text = color_name
	b.custom_minimum_size = Vector2(0, 40)
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size", 16)
	# Light swatch -> dark text, dark swatch -> light text.
	var lum := 0.299 * color.r + 0.587 * color.g + 0.114 * color.b
	var font_col := Color(0.12, 0.1, 0.08) if lum > 0.55 else Color(0.96, 0.94, 0.88)
	b.add_theme_color_override("font_color", font_col)
	b.add_theme_color_override("font_hover_color", font_col)
	b.add_theme_stylebox_override("normal", _btn_box(color, Color(0.5, 0.42, 0.28, 1)))
	b.add_theme_stylebox_override("hover", _btn_box(color.lightened(0.15), Color(0.7, 0.58, 0.35, 1)))
	b.add_theme_stylebox_override("pressed", _btn_box(color.darkened(0.15), Color(0.85, 0.7, 0.4, 1)))
	b.add_theme_stylebox_override("disabled", _btn_box(Color(0.08, 0.08, 0.1, 0.9), Color(0.3, 0.28, 0.25, 1)))
	b.add_theme_stylebox_override("focus", _btn_box(Color(0, 0, 0, 0), Color(0.85, 0.7, 0.4, 1)))
	return b


func _build_preview_panel() -> void:
	_preview_panel = PanelContainer.new()
	_preview_panel.anchor_left = 0.0
	_preview_panel.anchor_right = 0.0
	_preview_panel.anchor_top = 0.0
	_preview_panel.anchor_bottom = 1.0
	_preview_panel.offset_left = 40
	_preview_panel.offset_right = 440
	_preview_panel.offset_top = 90
	_preview_panel.offset_bottom = -30
	_preview_panel.add_theme_stylebox_override("panel", _dark_box(Color(0.07, 0.06, 0.09, 0.9)))
	_ui_layer.add_child(_preview_panel)
	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 6)
	_preview_panel.add_child(vbox)
	# Spacer the hero stands in (the hero itself is positioned in _process).
	var spacer := Control.new()
	spacer.custom_minimum_size = Vector2(0, 400)
	spacer.mouse_filter = Control.MOUSE_FILTER_IGNORE
	vbox.add_child(spacer)
	_preview_name_label = Label.new()
	_preview_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_preview_name_label.add_theme_font_size_override("font_size", 30)
	_preview_name_label.add_theme_color_override("font_color", Color(0.95, 0.88, 0.68))
	vbox.add_child(_preview_name_label)
	_preview_house_label = Label.new()
	_preview_house_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_preview_house_label.add_theme_font_size_override("font_size", 20)
	_preview_house_label.add_theme_color_override("font_color", Color(0.85, 0.7, 0.4))
	vbox.add_child(_preview_house_label)


func _build_options_column() -> void:
	var vbox := VBoxContainer.new()
	vbox.anchor_left = 0.0
	vbox.anchor_right = 0.0
	vbox.anchor_top = 0.0
	vbox.anchor_bottom = 1.0
	vbox.offset_left = 470
	vbox.offset_right = 830
	vbox.offset_top = 90
	vbox.offset_bottom = -30
	vbox.add_theme_constant_override("separation", 8)
	_ui_layer.add_child(vbox)

	vbox.add_child(_group_label("Body"))
	var body_row := HBoxContainer.new()
	body_row.add_theme_constant_override("separation", 8)
	vbox.add_child(body_row)
	for sex in ["boy", "girl"]:
		var b := _option_button(sex.capitalize())
		b.pressed.connect(_select_sex.bind(sex))
		body_row.add_child(b)
		_body_buttons.append(b)

	vbox.add_child(_group_label("Hairstyle"))
	var hair_row := HBoxContainer.new()
	hair_row.add_theme_constant_override("separation", 8)
	vbox.add_child(hair_row)
	for i in CharacterData.HAIRSTYLES.size():
		var b := _option_button(CharacterData.HAIRSTYLES[i])
		b.pressed.connect(_select_hairstyle.bind(i))
		hair_row.add_child(b)
		_hair_buttons.append(b)

	vbox.add_child(_group_label("Hair colour"))
	var hair_grid := GridContainer.new()
	hair_grid.columns = 3
	hair_grid.add_theme_constant_override("h_separation", 8)
	hair_grid.add_theme_constant_override("v_separation", 8)
	vbox.add_child(hair_grid)
	for i in CharacterData.HAIR_COLORS.size():
		var c: Dictionary = CharacterData.HAIR_COLORS[i]
		var b := _swatch_button(String(c["name"]), c["color"])
		b.pressed.connect(_select_hair_color.bind(i))
		hair_grid.add_child(b)
		_hair_color_buttons.append(b)

	vbox.add_child(_group_label("Eyes"))
	var eye_row := HBoxContainer.new()
	eye_row.add_theme_constant_override("separation", 8)
	vbox.add_child(eye_row)
	for i in CharacterData.EYE_SHAPES.size():
		var b := _option_button(CharacterData.EYE_SHAPES[i])
		b.pressed.connect(_select_eye_shape.bind(i))
		eye_row.add_child(b)
		_eye_buttons.append(b)

	vbox.add_child(_group_label("Eye colour"))
	var eye_grid := GridContainer.new()
	eye_grid.columns = 3
	eye_grid.add_theme_constant_override("h_separation", 8)
	eye_grid.add_theme_constant_override("v_separation", 8)
	vbox.add_child(eye_grid)
	for i in CharacterData.EYE_COLORS.size():
		var c: Dictionary = CharacterData.EYE_COLORS[i]
		var b := _swatch_button(String(c["name"]), c["color"])
		b.pressed.connect(_select_eye_color.bind(i))
		eye_grid.add_child(b)
		_eye_color_buttons.append(b)


func _build_house_column() -> void:
	var vbox := VBoxContainer.new()
	vbox.anchor_left = 0.0
	vbox.anchor_right = 0.0
	vbox.anchor_top = 0.0
	vbox.anchor_bottom = 1.0
	vbox.offset_left = 860
	vbox.offset_right = 1240
	vbox.offset_top = 90
	vbox.offset_bottom = -30
	vbox.add_theme_constant_override("separation", 8)
	_ui_layer.add_child(vbox)

	vbox.add_child(_group_label("House — choose your sigil"))
	var grid := GridContainer.new()
	grid.columns = 3
	grid.add_theme_constant_override("h_separation", 8)
	grid.add_theme_constant_override("v_separation", 8)
	vbox.add_child(grid)
	for key in CharacterData.HOUSE_ORDER:
		var house: Dictionary = CharacterData.HOUSES[key]
		var panel := PanelContainer.new()
		panel.custom_minimum_size = Vector2(118, 158)
		panel.add_theme_stylebox_override("panel", _thumb_box(false))
		grid.add_child(panel)
		var tex := TextureRect.new()
		tex.texture = load(String(house["banner"]))
		tex.texture_filter = CanvasItem.TEXTURE_FILTER_LINEAR
		tex.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
		tex.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tex.mouse_filter = Control.MOUSE_FILTER_STOP
		tex.gui_input.connect(_on_house_thumb_input.bind(key))
		panel.add_child(tex)
		_house_panels[key] = panel

	_house_name_label = Label.new()
	_house_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_house_name_label.add_theme_font_size_override("font_size", 24)
	_house_name_label.add_theme_color_override("font_color", Color(0.95, 0.85, 0.55))
	vbox.add_child(_house_name_label)
	_house_motto_label = Label.new()
	_house_motto_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_house_motto_label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_house_motto_label.add_theme_font_size_override("font_size", 18)
	_house_motto_label.add_theme_color_override("font_color", Color(0.85, 0.8, 0.68))
	vbox.add_child(_house_motto_label)

	vbox.add_child(_group_label("Name"))
	_name_edit = LineEdit.new()
	_name_edit.placeholder_text = "Your name"
	_name_edit.max_length = 12
	_name_edit.custom_minimum_size = Vector2(0, 44)
	_name_edit.add_theme_font_size_override("font_size", 22)
	_name_edit.add_theme_color_override("font_color", Color(0.96, 0.94, 0.88))
	_name_edit.add_theme_stylebox_override("normal", _dark_box(Color(0.1, 0.09, 0.13, 0.95)))
	_name_edit.add_theme_stylebox_override("focus", _btn_box(Color(0.1, 0.09, 0.13, 0.95), Color(0.85, 0.7, 0.4, 1), 3))
	_name_edit.text_changed.connect(_on_name_changed)
	vbox.add_child(_name_edit)

	_hint_label = Label.new()
	_hint_label.text = "Choose a house and a name to begin."
	_hint_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_hint_label.add_theme_font_size_override("font_size", 16)
	_hint_label.add_theme_color_override("font_color", Color(0.7, 0.65, 0.55))
	vbox.add_child(_hint_label)

	_begin_button = _option_button("Write my story")
	_begin_button.custom_minimum_size = Vector2(0, 60)
	_begin_button.add_theme_font_size_override("font_size", 26)
	_begin_button.disabled = true
	_begin_button.pressed.connect(_on_begin_pressed)
	vbox.add_child(_begin_button)


func _thumb_box(selected: bool) -> StyleBoxFlat:
	var sb := StyleBoxFlat.new()
	sb.bg_color = Color(0.09, 0.08, 0.11, 0.95) if not selected else Color(0.25, 0.2, 0.1, 0.95)
	sb.border_color = Color(0.85, 0.7, 0.4, 1) if selected else Color(0.4, 0.36, 0.3, 1)
	sb.set_border_width_all(3 if selected else 2)
	sb.set_corner_radius_all(6)
	sb.content_margin_left = 4
	sb.content_margin_right = 4
	sb.content_margin_top = 4
	sb.content_margin_bottom = 4
	return sb


# ------------------------------------------------------------------ state

func _select_sex(sex: String) -> void:
	GameState.char_sex = sex
	_after_change()


func _select_hairstyle(i: int) -> void:
	GameState.char_hairstyle = i
	_after_change()


func _select_hair_color(i: int) -> void:
	GameState.char_hair_color = CharacterData.HAIR_COLORS[i]["color"]
	_after_change()


func _select_eye_shape(i: int) -> void:
	GameState.char_eye_shape = i
	_after_change()


func _select_eye_color(i: int) -> void:
	GameState.char_eye_color = CharacterData.EYE_COLORS[i]["color"]
	_after_change()


func _select_house(key: String) -> void:
	GameState.char_house = key
	_after_change()


func _on_house_thumb_input(event: InputEvent, key: String) -> void:
	if event is InputEventMouseButton:
		var mb := event as InputEventMouseButton
		if mb.button_index == MOUSE_BUTTON_LEFT and mb.pressed:
			_select_house(key)


func _on_name_changed(new_text: String) -> void:
	var clean := ""
	for ch in new_text:
		if (ch >= "A" and ch <= "Z") or (ch >= "a" and ch <= "z") or ch == " " or ch == "'" or ch == "-":
			clean += ch
	if clean != new_text:
		_name_edit.text = clean
		_name_edit.caret_column = clean.length()
	GameState.char_name = clean
	_after_change()


func _on_begin_pressed() -> void:
	GameState.char_name = GameState.char_name.strip_edges()
	GameState.creation_done = true
	GameState.autosave()
	go_to("bookfall")


func _after_change() -> void:
	if is_instance_valid(_hero):
		_hero.apply_appearance()
	_refresh_styles()
	_refresh_labels()
	_validate()
	GameState.autosave()


func _refresh_styles() -> void:
	_mark_group(_body_buttons, 0 if GameState.char_sex == "boy" else 1)
	_mark_group(_hair_buttons, GameState.char_hairstyle)
	_mark_group(_hair_color_buttons, _index_of_color(CharacterData.HAIR_COLORS, GameState.char_hair_color), CharacterData.HAIR_COLORS)
	_mark_group(_eye_buttons, GameState.char_eye_shape)
	_mark_group(_eye_color_buttons, _index_of_color(CharacterData.EYE_COLORS, GameState.char_eye_color), CharacterData.EYE_COLORS)
	for key in _house_panels.keys():
		(_house_panels[key] as PanelContainer).add_theme_stylebox_override("panel", _thumb_box(key == GameState.char_house))


func _mark_group(buttons: Array, selected_index: int, colors: Array = []) -> void:
	for i in buttons.size():
		var b := buttons[i] as Button
		if b == null:
			continue
		if colors.is_empty():
			if i == selected_index:
				b.add_theme_stylebox_override("normal", _btn_box(Color(0.22, 0.18, 0.1, 0.95), Color(0.85, 0.7, 0.4, 1), 3))
			else:
				b.add_theme_stylebox_override("normal", _btn_box(Color(0.12, 0.11, 0.15, 0.95), Color(0.5, 0.42, 0.28, 1)))
		else:
			# Swatch buttons keep their colour; selection is the gold border.
			var c: Color = (colors[i] as Dictionary)["color"]
			if i == selected_index:
				b.add_theme_stylebox_override("normal", _btn_box(c, Color(0.85, 0.7, 0.4, 1), 3))
			else:
				b.add_theme_stylebox_override("normal", _btn_box(c, Color(0.5, 0.42, 0.28, 1), 2))


func _index_of_color(colors: Array, target: Color) -> int:
	for i in colors.size():
		if (colors[i] as Dictionary)["color"] == target:
			return i
	return -1


func _refresh_labels() -> void:
	var shown_name := GameState.char_name.strip_edges()
	_preview_name_label.text = shown_name if shown_name != "" else "Unnamed"
	if GameState.char_house != "" and CharacterData.HOUSES.has(GameState.char_house):
		var house: Dictionary = CharacterData.HOUSES[GameState.char_house]
		_preview_house_label.text = "of " + String(house["name"])
		_house_name_label.text = String(house["name"])
		_house_motto_label.text = "“" + String(house["motto"]) + "”"
	else:
		_preview_house_label.text = "No house chosen"
		_house_name_label.text = "Choose your house"
		_house_motto_label.text = ""
	if is_instance_valid(_name_edit) and _name_edit.text != GameState.char_name:
		_name_edit.text = GameState.char_name


func _validate() -> void:
	var ok := GameState.char_house != "" and GameState.char_name.strip_edges().length() >= 1
	_begin_button.disabled = not ok
	_hint_label.visible = not ok

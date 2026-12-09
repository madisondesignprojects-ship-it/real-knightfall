class_name CharacterData
extends RefCounted

## Shared character-creation data: option lists and the six houses.
## IMPLEMENTATION PICKS (the design doc only requires hairstyle + hair
## colour, eyes + eye colour, one of six houses, then a name — it does not
## fix how many choices each has): 4 hairstyles, 6 hair colours, 3 eye
## shapes, 6 eye colours. House names, mottos, and banner art are LOCKED
## by the design doc / saved banner posters; do not change them.

const HAIRSTYLES := ["Short", "Long", "Ponytail", "Bun"]

const HAIR_COLORS := [
	{"name": "Black", "color": Color(0.12, 0.10, 0.09)},
	{"name": "Brown", "color": Color(0.42, 0.26, 0.14)},
	{"name": "Auburn", "color": Color(0.55, 0.25, 0.12)},
	{"name": "Blond", "color": Color(0.85, 0.70, 0.38)},
	{"name": "Red", "color": Color(0.72, 0.28, 0.14)},
	{"name": "Silver", "color": Color(0.78, 0.78, 0.80)},
]

const EYE_SHAPES := ["Round", "Wide", "Narrow"]

const EYE_COLORS := [
	{"name": "Brown", "color": Color(0.25, 0.18, 0.12)},
	{"name": "Blue", "color": Color(0.25, 0.45, 0.65)},
	{"name": "Green", "color": Color(0.30, 0.50, 0.30)},
	{"name": "Grey", "color": Color(0.55, 0.58, 0.60)},
	{"name": "Hazel", "color": Color(0.45, 0.38, 0.20)},
	{"name": "Amber", "color": Color(0.75, 0.55, 0.20)},
]

const HOUSES := {
	"baylor": {
		"name": "House Baylor",
		"motto": "Bravery makes a Baylor.",
		"banner": "res://assets/banners/baylor.webp",
		"accent": Color(0.72, 0.16, 0.18),
	},
	"sisaliss": {
		"name": "House Sisaliss",
		"motto": "Stay in the grass.",
		"banner": "res://assets/banners/sisaliss.webp",
		"accent": Color(0.10, 0.35, 0.16),
	},
	"walton": {
		"name": "House Walton",
		"motto": "Prosperity comes with a price.",
		"banner": "res://assets/banners/walton.webp",
		"accent": Color(0.78, 0.60, 0.18),
	},
	"ember": {
		"name": "House Ember",
		"motto": "For an ember burns brightest in the dark.",
		"banner": "res://assets/banners/ember.webp",
		"accent": Color(0.90, 0.42, 0.10),
	},
	"mithius": {
		"name": "House Mithius",
		"motto": "The darkness takes, the darkness gives.",
		"banner": "res://assets/banners/mithius.webp",
		"accent": Color(0.45, 0.30, 0.60),
	},
	"chosen": {
		"name": "House of the Chosen",
		"motto": "Blessed be the light.",
		"banner": "res://assets/banners/chosen.webp",
		"accent": Color(0.20, 0.35, 0.75),
	},
}

const HOUSE_ORDER := ["baylor", "sisaliss", "walton", "ember", "mithius", "chosen"]

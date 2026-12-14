import re
from typing import Optional, Tuple, List, Dict, Any

FOOD_DB: Dict[str, Dict[str, Any]] = {
    # ── Eggs & Dairy ────────────────────────────────────────────────────────
    'whole egg': {'calories': 155, 'protein': 13.0, 'carbs': 1.1, 'fat': 11.0, 'unit_g': 52},
    'egg': {'calories': 155, 'protein': 13.0, 'carbs': 1.1, 'fat': 11.0, 'unit_g': 52},
    'egg white': {'calories': 52, 'protein': 11.0, 'carbs': 0.7, 'fat': 0.2, 'unit_g': 35},
    'boiled egg': {'calories': 155, 'protein': 13.0, 'carbs': 1.1, 'fat': 11.0, 'unit_g': 52},
    'omelette': {'calories': 154, 'protein': 11.0, 'carbs': 1.0, 'fat': 12.0, 'unit_g': 60},
    'scrambled egg': {'calories': 149, 'protein': 10.0, 'carbs': 1.5, 'fat': 11.0, 'unit_g': 60},
    'milk': {'calories': 61, 'protein': 3.2, 'carbs': 4.8, 'fat': 3.3},
    'full cream milk': {'calories': 61, 'protein': 3.2, 'carbs': 4.8, 'fat': 3.3},
    'skim milk': {'calories': 35, 'protein': 3.6, 'carbs': 5.1, 'fat': 0.1},
    'toned milk': {'calories': 58, 'protein': 3.1, 'carbs': 4.7, 'fat': 3.1},
    'curd': {'calories': 60, 'protein': 3.5, 'carbs': 4.7, 'fat': 3.3, 'unit_g': 150},
    'dahi': {'calories': 60, 'protein': 3.5, 'carbs': 4.7, 'fat': 3.3, 'unit_g': 150},
    'yogurt': {'calories': 59, 'protein': 3.5, 'carbs': 5.0, 'fat': 3.3, 'unit_g': 150},
    'greek yogurt': {'calories': 97, 'protein': 9.0, 'carbs': 3.6, 'fat': 5.0, 'unit_g': 150},
    'paneer': {'calories': 265, 'protein': 18.3, 'carbs': 3.4, 'fat': 20.8},
    'low fat paneer': {'calories': 180, 'protein': 25.0, 'carbs': 3.0, 'fat': 7.0},
    'cottage cheese': {'calories': 98, 'protein': 11.1, 'carbs': 3.4, 'fat': 4.3},
    'whey protein': {'calories': 390, 'protein': 80.0, 'carbs': 8.0, 'fat': 4.0, 'unit_g': 30},
    'casein': {'calories': 360, 'protein': 75.0, 'carbs': 8.0, 'fat': 3.0, 'unit_g': 30},
    'butter': {'calories': 717, 'protein': 0.9, 'carbs': 0.1, 'fat': 81.1},
    'ghee': {'calories': 900, 'protein': 0.0, 'carbs': 0.0, 'fat': 99.9},
    'cheese': {'calories': 350, 'protein': 22.0, 'carbs': 2.0, 'fat': 28.0, 'unit_g': 25},
    'buttermilk': {'calories': 40, 'protein': 3.0, 'carbs': 4.8, 'fat': 1.0, 'unit_g': 250},
    'lassi': {'calories': 150, 'protein': 4.0, 'carbs': 22.0, 'fat': 5.0, 'unit_g': 250},

    # ── Poultry, Meat & Fish ────────────────────────────────────────────────
    'chicken breast': {'calories': 165, 'protein': 31.0, 'carbs': 0.0, 'fat': 3.6},
    'chicken': {'calories': 165, 'protein': 31.0, 'carbs': 0.0, 'fat': 3.6},
    'grilled chicken': {'calories': 165, 'protein': 31.0, 'carbs': 0.0, 'fat': 3.6},
    'boiled chicken': {'calories': 165, 'protein': 31.0, 'carbs': 0.0, 'fat': 3.6},
    'chicken thigh': {'calories': 209, 'protein': 26.0, 'carbs': 0.0, 'fat': 10.9},
    'chicken curry': {'calories': 155, 'protein': 14.0, 'carbs': 4.5, 'fat': 8.5, 'unit_g': 200},
    'tuna': {'calories': 132, 'protein': 28.0, 'carbs': 0.0, 'fat': 1.0},
    'salmon': {'calories': 208, 'protein': 20.0, 'carbs': 0.0, 'fat': 13.0},
    'fish': {'calories': 136, 'protein': 22.0, 'carbs': 0.0, 'fat': 5.0},
    'mutton': {'calories': 250, 'protein': 25.0, 'carbs': 0.0, 'fat': 17.0},
    'beef': {'calories': 250, 'protein': 26.0, 'carbs': 0.0, 'fat': 17.0},
    'pork': {'calories': 242, 'protein': 27.0, 'carbs': 0.0, 'fat': 14.0},
    'turkey': {'calories': 189, 'protein': 29.0, 'carbs': 0.0, 'fat': 7.4},

    # ── Grains, Indian Breads & Staples ─────────────────────────────────────
    'roti': {'calories': 297, 'protein': 9.0, 'carbs': 53.4, 'fat': 6.4, 'unit_g': 40},
    'chapati': {'calories': 297, 'protein': 9.0, 'carbs': 53.4, 'fat': 6.4, 'unit_g': 40},
    'paratha': {'calories': 320, 'protein': 6.0, 'carbs': 45.0, 'fat': 13.0, 'unit_g': 65},
    'aloo paratha': {'calories': 280, 'protein': 5.0, 'carbs': 42.0, 'fat': 10.0, 'unit_g': 80},
    'paneer paratha': {'calories': 310, 'protein': 11.0, 'carbs': 35.0, 'fat': 14.0, 'unit_g': 85},
    'naan': {'calories': 310, 'protein': 8.0, 'carbs': 52.0, 'fat': 8.0, 'unit_g': 80},
    'cooked rice': {'calories': 130, 'protein': 2.7, 'carbs': 28.2, 'fat': 0.3, 'unit_g': 150},
    'rice': {'calories': 130, 'protein': 2.7, 'carbs': 28.2, 'fat': 0.3, 'unit_g': 150},
    'white rice': {'calories': 130, 'protein': 2.7, 'carbs': 28.2, 'fat': 0.3, 'unit_g': 150},
    'brown rice': {'calories': 123, 'protein': 2.7, 'carbs': 25.6, 'fat': 0.9, 'unit_g': 150},
    'biryani': {'calories': 180, 'protein': 9.0, 'carbs': 22.0, 'fat': 6.0, 'unit_g': 250},
    'chicken biryani': {'calories': 185, 'protein': 11.0, 'carbs': 21.0, 'fat': 6.5, 'unit_g': 250},
    'veg biryani': {'calories': 150, 'protein': 3.5, 'carbs': 25.0, 'fat': 4.0, 'unit_g': 250},
    'pulao': {'calories': 150, 'protein': 3.5, 'carbs': 25.0, 'fat': 4.0, 'unit_g': 250},
    'khichdi': {'calories': 125, 'protein': 4.5, 'carbs': 22.0, 'fat': 2.5, 'unit_g': 200},
    'poha': {'calories': 180, 'protein': 3.0, 'carbs': 33.0, 'fat': 4.5, 'unit_g': 150},
    'upma': {'calories': 160, 'protein': 3.5, 'carbs': 25.0, 'fat': 5.0, 'unit_g': 150},
    'idli': {'calories': 140, 'protein': 4.0, 'carbs': 28.0, 'fat': 0.5, 'unit_g': 45},
    'dosa': {'calories': 168, 'protein': 4.0, 'carbs': 29.0, 'fat': 4.0, 'unit_g': 80},
    'masala dosa': {'calories': 200, 'protein': 4.0, 'carbs': 30.0, 'fat': 7.0, 'unit_g': 150},
    'oats': {'calories': 389, 'protein': 16.9, 'carbs': 66.3, 'fat': 6.9, 'unit_g': 40},
    'oatmeal': {'calories': 68, 'protein': 2.4, 'carbs': 12.0, 'fat': 1.4, 'unit_g': 200},
    'bread': {'calories': 265, 'protein': 9.0, 'carbs': 49.0, 'fat': 3.2, 'unit_g': 30},
    'white bread': {'calories': 265, 'protein': 9.0, 'carbs': 49.0, 'fat': 3.2, 'unit_g': 30},
    'brown bread': {'calories': 247, 'protein': 13.0, 'carbs': 41.0, 'fat': 4.2, 'unit_g': 30},
    'whole wheat bread': {'calories': 247, 'protein': 13.0, 'carbs': 41.0, 'fat': 4.2, 'unit_g': 30},
    'pasta': {'calories': 131, 'protein': 5.0, 'carbs': 25.0, 'fat': 1.1, 'unit_g': 150},
    'sweet potato': {'calories': 86, 'protein': 1.6, 'carbs': 20.1, 'fat': 0.1, 'unit_g': 130},
    'potato': {'calories': 77, 'protein': 2.0, 'carbs': 17.0, 'fat': 0.1, 'unit_g': 150},
    'quinoa': {'calories': 120, 'protein': 4.4, 'carbs': 21.3, 'fat': 1.9, 'unit_g': 150},
    'corn': {'calories': 86, 'protein': 3.2, 'carbs': 19.1, 'fat': 1.2, 'unit_g': 100},

    # ── Legumes, Dals & Vegetarian Proteins ─────────────────────────────────
    'dal': {'calories': 115, 'protein': 7.0, 'carbs': 18.0, 'fat': 2.0, 'unit_g': 200},
    'lentils': {'calories': 115, 'protein': 7.0, 'carbs': 18.0, 'fat': 2.0, 'unit_g': 200},
    'dal makhani': {'calories': 165, 'protein': 5.0, 'carbs': 17.0, 'fat': 9.0, 'unit_g': 200},
    'moong dal': {'calories': 116, 'protein': 8.0, 'carbs': 19.0, 'fat': 0.8, 'unit_g': 200},
    'chana': {'calories': 164, 'protein': 8.9, 'carbs': 27.4, 'fat': 2.6, 'unit_g': 200},
    'chickpeas': {'calories': 164, 'protein': 8.9, 'carbs': 27.4, 'fat': 2.6, 'unit_g': 200},
    'rajma': {'calories': 127, 'protein': 8.7, 'carbs': 22.8, 'fat': 0.5, 'unit_g': 200},
    'kidney beans': {'calories': 127, 'protein': 8.7, 'carbs': 22.8, 'fat': 0.5, 'unit_g': 200},
    'sambar': {'calories': 75, 'protein': 3.0, 'carbs': 11.0, 'fat': 2.0, 'unit_g': 200},
    'soya chunks': {'calories': 345, 'protein': 52.4, 'carbs': 33.2, 'fat': 0.5, 'unit_g': 35},
    'tofu': {'calories': 76, 'protein': 8.0, 'carbs': 1.9, 'fat': 4.8, 'unit_g': 100},

    # ── Nuts & Fats ─────────────────────────────────────────────────────────
    'almonds': {'calories': 579, 'protein': 21.2, 'carbs': 21.7, 'fat': 49.9, 'unit_g': 1.2},
    'peanut butter': {'calories': 588, 'protein': 25.1, 'carbs': 20.1, 'fat': 49.9, 'unit_g': 16},
    'peanuts': {'calories': 567, 'protein': 25.8, 'carbs': 16.1, 'fat': 49.2, 'unit_g': 25},
    'walnuts': {'calories': 654, 'protein': 15.2, 'carbs': 13.7, 'fat': 65.2, 'unit_g': 3.0},
    'cashews': {'calories': 553, 'protein': 18.2, 'carbs': 30.2, 'fat': 43.8, 'unit_g': 1.5},
    'chia seeds': {'calories': 486, 'protein': 16.5, 'carbs': 42.1, 'fat': 30.7, 'unit_g': 10},
    'flax seeds': {'calories': 534, 'protein': 18.3, 'carbs': 28.9, 'fat': 42.2, 'unit_g': 10},
    'olive oil': {'calories': 884, 'protein': 0.0, 'carbs': 0.0, 'fat': 100.0, 'unit_g': 14},
    'coconut oil': {'calories': 862, 'protein': 0.0, 'carbs': 0.0, 'fat': 100.0, 'unit_g': 14},

    # ── Fruits & Vegetables ─────────────────────────────────────────────────
    'banana': {'calories': 89, 'protein': 1.1, 'carbs': 22.8, 'fat': 0.3, 'unit_g': 110},
    'apple': {'calories': 52, 'protein': 0.3, 'carbs': 14.0, 'fat': 0.2, 'unit_g': 150},
    'orange': {'calories': 47, 'protein': 0.9, 'carbs': 11.8, 'fat': 0.1, 'unit_g': 130},
    'mango': {'calories': 60, 'protein': 0.8, 'carbs': 14.9, 'fat': 0.4, 'unit_g': 200},
    'papaya': {'calories': 43, 'protein': 0.5, 'carbs': 11.0, 'fat': 0.1, 'unit_g': 150},
    'grapes': {'calories': 69, 'protein': 0.7, 'carbs': 18.0, 'fat': 0.2, 'unit_g': 100},
    'watermelon': {'calories': 30, 'protein': 0.6, 'carbs': 7.6, 'fat': 0.2, 'unit_g': 200},
    'salad': {'calories': 25, 'protein': 1.2, 'carbs': 4.5, 'fat': 0.2, 'unit_g': 150},
    'sabzi': {'calories': 75, 'protein': 2.5, 'carbs': 8.5, 'fat': 3.5, 'unit_g': 150},
    'spinach': {'calories': 23, 'protein': 2.9, 'carbs': 3.6, 'fat': 0.4, 'unit_g': 100},
    'broccoli': {'calories': 34, 'protein': 2.8, 'carbs': 7.0, 'fat': 0.4, 'unit_g': 100},
    'carrot': {'calories': 41, 'protein': 0.9, 'carbs': 9.6, 'fat': 0.2, 'unit_g': 80},
    'cucumber': {'calories': 15, 'protein': 0.7, 'carbs': 3.6, 'fat': 0.1, 'unit_g': 100},
    'tomato': {'calories': 18, 'protein': 0.9, 'carbs': 3.9, 'fat': 0.2, 'unit_g': 100},
    'onion': {'calories': 40, 'protein': 1.1, 'carbs': 9.3, 'fat': 0.1, 'unit_g': 80},

    # ── Beverages & Supplements ─────────────────────────────────────────────
    'protein shake': {'calories': 160, 'protein': 26.0, 'carbs': 8.0, 'fat': 2.5, 'unit_g': 300},
    'protein bar': {'calories': 220, 'protein': 20.0, 'carbs': 22.0, 'fat': 7.0, 'unit_g': 60},
    'black coffee': {'calories': 2, 'protein': 0.3, 'carbs': 0.0, 'fat': 0.0, 'unit_g': 200},
    'coffee with milk': {'calories': 35, 'protein': 2.0, 'carbs': 3.5, 'fat': 1.5, 'unit_g': 200},
    'tea': {'calories': 55, 'protein': 1.8, 'carbs': 7.5, 'fat': 2.0, 'unit_g': 150},
    'green tea': {'calories': 1, 'protein': 0.0, 'carbs': 0.2, 'fat': 0.0, 'unit_g': 200},
}

FOOD_ALIASES: Dict[str, str] = {
    'eggs': 'whole egg', 'egg': 'whole egg', 'whole eggs': 'whole egg',
    'boiled egg': 'whole egg', 'boiled eggs': 'whole egg', 'hard boiled egg': 'whole egg',
    'scrambled egg': 'whole egg', 'scrambled eggs': 'whole egg', 'egg bhurji': 'whole egg',
    'egg white': 'egg white', 'egg whites': 'egg white', 'boiled egg white': 'egg white', 'boiled egg whites': 'egg white',
    'chicken': 'chicken breast', 'chicken breasts': 'chicken breast', 'grilled chicken': 'chicken breast',
    'boiled chicken': 'chicken breast', 'tandoori chicken': 'chicken breast', 'roast chicken': 'chicken breast',
    'whey': 'whey protein', 'whey isolate': 'whey protein', 'protein powder': 'whey protein',
    'roti': 'roti', 'rotis': 'roti', 'chapati': 'roti', 'chapatis': 'roti', 'phulka': 'roti', 'phulkas': 'roti', 'chapatti': 'roti',
    'paratha': 'paratha', 'parathas': 'paratha', 'parantha': 'paratha',
    'curd': 'curd', 'dahi': 'curd', 'yogurt': 'curd', 'yoghurt': 'curd', 'plain curd': 'curd',
    'dal': 'dal', 'dhal': 'dal', 'daal': 'dal', 'yellow dal': 'dal', 'dal tadka': 'dal', 'tadka dal': 'dal',
    'makhani dal': 'dal makhani', 'moong': 'moong dal',
    'rajma': 'rajma', 'rajmah': 'rajma', 'kidney beans': 'rajma',
    'chana': 'chana', 'chole': 'chana', 'chickpeas': 'chana', 'safed chana': 'chana', 'kala chana': 'chana',
    'soya': 'soya chunks', 'soya chunk': 'soya chunks', 'soy chunks': 'soya chunks', 'soya baddi': 'soya chunks',
    'pb': 'peanut butter',
    'rice': 'cooked rice', 'white rice': 'cooked rice', 'steamed rice': 'cooked rice', 'chawal': 'cooked rice',
    'oats': 'oats', 'oatmeal': 'oats', 'rolled oats': 'oats', 'quick oats': 'oats',
    'almond': 'almonds', 'almonds': 'almonds', 'badam': 'almonds',
    'cashew': 'cashews', 'cashews': 'cashews', 'kaju': 'cashews',
    'walnut': 'walnuts', 'walnuts': 'walnuts', 'akhrot': 'walnuts',
    'peanut': 'peanuts', 'peanuts': 'peanuts', 'moongfali': 'peanuts',
    'banana': 'banana', 'bananas': 'banana',
    'apple': 'apple', 'apples': 'apple',
    'orange': 'orange', 'oranges': 'orange',
    'chai': 'tea', 'milk tea': 'tea', 'masala chai': 'tea',
    'coffee': 'black coffee',
    'chaas': 'buttermilk', 'chhas': 'buttermilk', 'mattha': 'buttermilk',
    'green salad': 'salad', 'salad': 'salad',
    'paneer': 'paneer', 'paneer bhurji': 'paneer', 'raw paneer': 'paneer',
    'mixed veg': 'sabzi', 'mix veg': 'sabzi', 'sabji': 'sabzi', 'vegetable curry': 'sabzi',
}

UNIT_ALIASES: Dict[str, Optional[float]] = {
    'g': 1.0, 'gram': 1.0, 'grams': 1.0, 'gm': 1.0, 'gms': 1.0,
    'kg': 1000.0, 'kgs': 1000.0, 'kilogram': 1000.0, 'kilograms': 1000.0,
    'ml': 1.0, 'mls': 1.0, 'milliliter': 1.0, 'milliliters': 1.0, 'millilitre': 1.0, 'millilitres': 1.0,
    'l': 1000.0, 'liter': 1000.0, 'liters': 1000.0, 'litre': 1000.0, 'litres': 1000.0,
    'cup': 200.0, 'cups': 200.0, 'katori': 150.0, 'katoris': 150.0, 'bowl': 200.0, 'bowls': 200.0,
    'glass': 250.0, 'glasses': 250.0,
    'scoop': 30.0, 'scoops': 30.0,
    'tbsp': 15.0, 'tablespoon': 15.0, 'tablespoons': 15.0,
    'tsp': 5.0, 'teaspoon': 5.0, 'teaspoons': 5.0,
    'plate': 250.0, 'plates': 250.0,
    'piece': None, 'pieces': None, 'pc': None, 'pcs': None,
    'slice': None, 'slices': None,
    'serving': 150.0, 'servings': 150.0, 'portion': 150.0, 'portions': 150.0,
}

CATEGORY_ESTIMATES = [
    (['soup', 'shorba', 'broth', 'rasam'], {'calories': 45, 'protein': 2.5, 'carbs': 6.0, 'fat': 1.2, 'unit_g': 200.0}),
    (['salad', 'sprouts'], {'calories': 35, 'protein': 2.0, 'carbs': 5.5, 'fat': 0.5, 'unit_g': 150.0}),
    (['curry', 'sabzi', 'sabji', 'gravy', 'korma', 'masala', 'bhaji', 'stew'], {'calories': 130, 'protein': 4.5, 'carbs': 10.0, 'fat': 8.0, 'unit_g': 200.0}),
    (['biryani', 'pulao', 'fried rice', 'noodle', 'noodles', 'chowmein', 'maggi'], {'calories': 170, 'protein': 6.0, 'carbs': 28.0, 'fat': 4.5, 'unit_g': 250.0}),
    (['sandwich', 'burger', 'wrap', 'roll', 'frankie', 'pizza', 'taco', 'burrito'], {'calories': 230, 'protein': 9.0, 'carbs': 26.0, 'fat': 10.0, 'unit_g': 160.0}),
    (['shake', 'smoothie', 'juice'], {'calories': 80, 'protein': 3.5, 'carbs': 15.0, 'fat': 1.0, 'unit_g': 250.0}),
    (['samosa', 'pakora', 'pakoda', 'kachori', 'bhajji', 'vada', 'chips', 'fries', 'namkeen'], {'calories': 320, 'protein': 6.0, 'carbs': 35.0, 'fat': 18.0, 'unit_g': 70.0}),
    (['sweet', 'mithai', 'cake', 'pastry', 'cookie', 'biscuit', 'chocolate', 'halwa', 'ladoo', 'laddu', 'gulab jamun', 'jalebi', 'kheer', 'ice cream'], {'calories': 390, 'protein': 5.0, 'carbs': 55.0, 'fat': 17.0, 'unit_g': 60.0}),
]


def normalize_text(text: str) -> str:
    """Strip conversational prefixes, suffixes, and translate words to numbers."""
    t = text.strip().lower()
    # Strip conversational lead-ins
    t = re.sub(
        r'^(?:i\s+had|i\s+ate|i\s+drank|i\s+consumed|had|ate|drank|consumed|logged|'
        r'breakfast:|lunch:|dinner:|snack:|snacks:|post\s+workout:|pre\s+workout:)\s+',
        '', t
    )
    # Strip conversational suffixes
    t = re.sub(
        r'\s+(?:for\s+breakfast|for\s+lunch|for\s+dinner|for\s+snacks?|'
        r'in\s+breakfast|in\s+lunch|in\s+dinner|in\s+the\s+morning|'
        r'in\s+the\s+evening|at\s+night|post\s+workout|pre\s+workout|today)$',
        '', t
    )
    # Articles to quantity '1'
    t = re.sub(
        r'\b(a|an)\s+(?=(?:bowl|cup|katori|glass|plate|scoop|slice|piece|serving|portion|egg|banana|apple|roti|chapati|paratha)\b)',
        '1 ', t
    )
    # Fractions & words to numbers
    t = re.sub(r'\bhalf\s+(?:a\s+)?', '0.5 ', t)
    t = re.sub(r'\b1/2\b', '0.5', t)
    t = re.sub(r'\b1/4\b', '0.25', t)
    t = re.sub(r'\b3/4\b', '0.75', t)
    word_nums = {
        'one': '1', 'two': '2', 'three': '3', 'four': '4', 'five': '5',
        'six': '6', 'seven': '7', 'eight': '8', 'nine': '9', 'ten': '10'
    }
    for w, n in word_nums.items():
        t = re.sub(rf'\b{w}\b', n, t)
    return t


def split_segments(text: str) -> List[str]:
    """Break sentences into individual food item segments."""
    norm = normalize_text(text)
    # Primary split on commas, newlines, semicolons, plus, and conjunctions
    raw_segs = re.split(
        r'\s*(?:,|\n|;|\+|\b(?:and\s+also|along\s+with|together\s+with|and|&)\b)\s*',
        norm
    )
    final_segs = []
    for s in raw_segs:
        s = s.strip()
        if not s:
            continue
        # Check if 'with' connects two distinct food items
        if ' with ' in s and 'coffee with milk' not in s:
            parts = [p.strip() for p in s.split(' with ') if p.strip()]
            final_segs.extend(parts)
        else:
            final_segs.append(s)
    return final_segs


def extract_qty_unit_food(seg: str) -> Tuple[float, Optional[str], str]:
    """Extract (quantity, unit, food_name) from an item segment."""
    s = seg.strip()
    s = re.sub(r'\bof\s+', '', s)  # 'cup of curd' -> 'cup curd'
    # Detach numbers glued to unit: '250g' -> '250 g', '300ml' -> '300 ml'
    s = re.sub(r'^(\d+(?:\.\d+)?)([a-zA-Z]+)\b', r'\1 \2', s)
    s = re.sub(r'\b(\d+(?:\.\d+)?)([a-zA-Z]+)$', r'\1 \2', s)

    # 1. <qty> <unit> <food>
    m1 = re.match(r'^(\d+(?:\.\d+)?)\s+([a-zA-Z]+)\s+(.+)$', s)
    if m1:
        q_str, u_str, f_str = m1.groups()
        if u_str.lower() in UNIT_ALIASES:
            return float(q_str), u_str.lower(), f_str.strip()

    # 2. <food> <qty> <unit>
    m2 = re.match(r'^(.+?)\s+(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?$', s)
    if m2:
        f_str, q_str, u_str = m2.groups()
        if not re.match(r'^\d', f_str):
            unit = u_str.lower() if u_str and u_str.lower() in UNIT_ALIASES else None
            return float(q_str), unit, f_str.strip()

    # 3. <qty> <food>
    m3 = re.match(r'^(\d+(?:\.\d+)?)\s+(.+)$', s)
    if m3:
        q_str, rem = m3.groups()
        return float(q_str), None, rem.strip()

    # 4. No quantity specified
    return 1.0, None, s


def match_food_key(cleaned_food: str) -> Optional[str]:
    """Multi-tier food dictionary lookup: direct, plural-stem, and substring."""
    cf = cleaned_food.lower().strip()
    if cf in FOOD_ALIASES:
        return FOOD_ALIASES[cf]
    if cf in FOOD_DB:
        return cf

    # Plural stripping
    if cf.endswith('s') and cf[:-1] in FOOD_ALIASES:
        return FOOD_ALIASES[cf[:-1]]
    if cf.endswith('s') and cf[:-1] in FOOD_DB:
        return cf[:-1]
    if cf.endswith('es') and cf[:-2] in FOOD_DB:
        return cf[:-2]

    # Substring search sorted by longest candidate key
    all_keys = sorted(list(FOOD_ALIASES.keys()) + list(FOOD_DB.keys()), key=len, reverse=True)
    for k in all_keys:
        pattern = rf'(?:^|\b){re.escape(k)}(?:\b|$)'
        if re.search(pattern, cf):
            return FOOD_ALIASES.get(k, k)

    return None


def parse_food_text(text: str) -> dict:
    """
    Context-aware natural language food parser.
    Extracts food items, units, quantities, and calculates accurate calories and macros.
    Provides sensible category-based estimates for unlisted items so the user
    never receives 0 or silent failures.
    """
    segments = split_segments(text)
    parsed_items = []
    unrecognised = []
    tot_cal = 0
    tot_p = 0.0
    tot_c = 0.0
    tot_f = 0.0

    for seg in segments:
        qty, unit, raw_food = extract_qty_unit_food(seg)
        cleaned_food = raw_food.lower().strip()
        # Strip common prep adjectives that shouldn't block food matching
        cleaned_food = re.sub(
            r'^(?:fresh|hot|cold|boiled|cooked|grilled|roasted|fried|homemade)\s+',
            '', cleaned_food
        )

        matched_key = match_food_key(raw_food.lower().strip()) or match_food_key(cleaned_food)
        is_estimated = False

        if matched_key and matched_key in FOOD_DB:
            food_name = matched_key
            food_info = FOOD_DB[matched_key]
        else:
            # Ambiguous or unlisted item: Provide a sensible category-based estimate
            is_estimated = True
            matched_est = None
            for kw_list, est_info in CATEGORY_ESTIMATES:
                if any(kw in raw_food.lower() for kw in kw_list):
                    matched_est = est_info
                    break
            if not matched_est:
                matched_est = {'calories': 140, 'protein': 5.0, 'carbs': 20.0, 'fat': 4.5, 'unit_g': 120.0}

            food_info = matched_est
            food_name = raw_food.strip().title()

        # Calculate weight in grams
        if unit:
            u_val = UNIT_ALIASES.get(unit)
            if u_val is not None:
                weight_g = qty * u_val
            else:
                unit_weight = food_info.get('unit_g', 100.0)
                weight_g = qty * unit_weight
        else:
            if 'unit_g' in food_info:
                weight_g = qty * food_info['unit_g']
                unit = 'piece' if qty == 1 else 'pieces'
            else:
                unit = 'g'
                weight_g = qty * 100.0

        cal = round((weight_g / 100.0) * food_info['calories'])
        pro = round((weight_g / 100.0) * food_info['protein'], 1)
        car = round((weight_g / 100.0) * food_info['carbs'], 1)
        fat = round((weight_g / 100.0) * food_info['fat'], 1)

        display_name = food_name + (' (Est.)' if is_estimated else '')
        parsed_items.append({
            'food_name': display_name,
            'quantity': float(qty),
            'unit': unit or 'serving',
            'weight_g': float(round(weight_g, 1)),
            'calories': int(cal),
            'protein_g': float(pro),
            'carbs_g': float(car),
            'fat_g': float(fat),
            'is_estimated': is_estimated,
        })

        tot_cal += cal
        tot_p += pro
        tot_c += car
        tot_f += fat

    return {
        'items': parsed_items,
        'total_calories': int(tot_cal),
        'total_protein_g': round(tot_p, 1),
        'total_carbs_g': round(tot_c, 1),
        'total_fat_g': round(tot_f, 1),
        'unrecognised': unrecognised,
    }

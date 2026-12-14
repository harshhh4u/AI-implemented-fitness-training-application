import re

EXERCISE_DB = {
    'chest': [
        {'exercise_name': 'Barbell Bench Press', 'exercise_type': 'compound', 'sets': 4, 'target_reps': '6-8', 'rest_seconds': 180, 'notes': 'Retract shoulder blades, arch naturally, drive through the bar'},
        {'exercise_name': 'Incline Dumbbell Press', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 120, 'notes': 'Control descent, 30-45° incline'},
        {'exercise_name': 'Cable Crossover', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 90, 'notes': 'Full stretch at top, squeeze at bottom'},
        {'exercise_name': 'Dumbbell Flyes', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 90, 'notes': 'Slight elbow bend, feel the chest stretch'},
        {'exercise_name': 'Decline Bench Press', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '8-10', 'rest_seconds': 120, 'notes': 'Feet locked, lower bar to lower chest'},
        {'exercise_name': 'Push-ups', 'exercise_type': 'compound', 'sets': 3, 'target_reps': 'AMRAP', 'rest_seconds': 60, 'notes': 'Straight body, full range of motion'},
    ],
    'back': [
        {'exercise_name': 'Barbell Deadlift', 'exercise_type': 'compound', 'sets': 4, 'target_reps': '5-6', 'rest_seconds': 240, 'notes': 'Neutral spine, brace core, push floor away'},
        {'exercise_name': 'Pull-ups', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '6-10', 'rest_seconds': 150, 'notes': 'Dead hang start, lead with elbows, chin over bar'},
        {'exercise_name': 'Barbell Row', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '8-10', 'rest_seconds': 120, 'notes': 'Hinge at hip, pull to lower chest, squeeze lats'},
        {'exercise_name': 'Lat Pulldown', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Drive elbows to hips, chest proud'},
        {'exercise_name': 'Seated Cable Row', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 90, 'notes': 'Keep torso upright, squeeze shoulder blades'},
        {'exercise_name': 'Face Pulls', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Pull to forehead height, external rotation'},
        {'exercise_name': 'Single-arm Dumbbell Row', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Full stretch at bottom, row to hip'},
    ],
    'shoulders': [
        {'exercise_name': 'Barbell Overhead Press', 'exercise_type': 'compound', 'sets': 4, 'target_reps': '6-8', 'rest_seconds': 180, 'notes': 'Press straight up, brace core, no excessive arch'},
        {'exercise_name': 'Dumbbell Lateral Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Lead with elbows, slight forward lean'},
        {'exercise_name': 'Rear Delt Fly', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Hinge 45°, squeeze shoulder blades at peak'},
        {'exercise_name': 'Arnold Press', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Rotate from palms-in to palms-forward as you press'},
        {'exercise_name': 'Dumbbell Front Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Controlled, no swinging'},
        {'exercise_name': 'Cable Lateral Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Single-arm, cable at ankle level'},
    ],
    'triceps': [
        {'exercise_name': 'Close-Grip Bench Press', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '8-10', 'rest_seconds': 120, 'notes': 'Hands shoulder-width, elbows tucked'},
        {'exercise_name': 'Skull Crushers', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Lower bar to forehead, elbows stationary'},
        {'exercise_name': 'Tricep Rope Pushdown', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Flare rope at bottom, full extension'},
        {'exercise_name': 'Overhead Tricep Extension', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Keep elbows tight, full stretch overhead'},
        {'exercise_name': 'Diamond Push-ups', 'exercise_type': 'compound', 'sets': 3, 'target_reps': 'AMRAP', 'rest_seconds': 60, 'notes': 'Hands form diamond shape, elbows track back'},
        {'exercise_name': 'Tricep Dips', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-15', 'rest_seconds': 90, 'notes': 'Lean slightly forward, elbows back'},
    ],
    'biceps': [
        {'exercise_name': 'Barbell Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '8-10', 'rest_seconds': 90, 'notes': 'No swinging, full supination at top'},
        {'exercise_name': 'Dumbbell Hammer Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 60, 'notes': 'Neutral grip, targets brachialis'},
        {'exercise_name': 'Incline Dumbbell Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 60, 'notes': 'Arms behind body for full stretch'},
        {'exercise_name': 'Concentration Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Elbow braced on inner thigh, squeeze hard'},
        {'exercise_name': 'Cable Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Constant tension through full range'},
        {'exercise_name': 'Preacher Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Pad against inner upper arm, controlled negative'},
    ],
    'legs': [
        {'exercise_name': 'Barbell Back Squat', 'exercise_type': 'compound', 'sets': 4, 'target_reps': '6-8', 'rest_seconds': 240, 'notes': 'Squat to parallel, knees track toes, chest up'},
        {'exercise_name': 'Leg Press', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 120, 'notes': 'Full range, feet shoulder-width, do not lock knees'},
        {'exercise_name': 'Hack Squat', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 120, 'notes': 'Controlled descent, drive through heels'},
        {'exercise_name': 'Leg Extension', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Full extension at top, controlled negative'},
        {'exercise_name': 'Bulgarian Split Squat', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12 each', 'rest_seconds': 120, 'notes': 'Rear foot elevated, drop back knee'},
        {'exercise_name': 'Front Squat', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '6-8', 'rest_seconds': 180, 'notes': 'Elbows high, more upright torso than back squat'},
    ],
    'hamstrings': [
        {'exercise_name': 'Romanian Deadlift', 'exercise_type': 'compound', 'sets': 4, 'target_reps': '8-10', 'rest_seconds': 150, 'notes': 'Hip hinge, soft knee, feel hamstring stretch'},
        {'exercise_name': 'Lying Leg Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Full range, squeeze at peak contraction'},
        {'exercise_name': 'Seated Leg Curl', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Different angle from lying, constant tension'},
        {'exercise_name': 'Good Mornings', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Bar on back, bow forward, hamstring stretch'},
        {'exercise_name': 'Glute-Ham Raise', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '8-12', 'rest_seconds': 90, 'notes': 'Full control through entire range'},
    ],
    'glutes': [
        {'exercise_name': 'Hip Thrust', 'exercise_type': 'compound', 'sets': 4, 'target_reps': '10-12', 'rest_seconds': 120, 'notes': 'Drive hips up, squeeze glutes hard at top'},
        {'exercise_name': 'Cable Kickback', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Extend leg behind, squeeze glute at peak'},
        {'exercise_name': 'Sumo Squat', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '10-12', 'rest_seconds': 90, 'notes': 'Wide stance, toes out 45°, deep range'},
        {'exercise_name': 'Donkey Kick', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20 each', 'rest_seconds': 60, 'notes': 'Controlled, no hip rotation'},
        {'exercise_name': 'Step-ups', 'exercise_type': 'compound', 'sets': 3, 'target_reps': '12-15 each', 'rest_seconds': 90, 'notes': 'Drive through heel, controlled step down'},
    ],
    'calves': [
        {'exercise_name': 'Standing Calf Raise', 'exercise_type': 'isolation', 'sets': 4, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Full range: stretch at bottom, squeeze at top'},
        {'exercise_name': 'Seated Calf Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Targets soleus, slow and controlled'},
        {'exercise_name': 'Donkey Calf Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Hip hinge position, maximum stretch'},
        {'exercise_name': 'Single-leg Calf Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15 each', 'rest_seconds': 45, 'notes': 'Bodyweight, focus on balance and squeeze'},
    ],
    'abs': [
        {'exercise_name': 'Plank', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '60 sec', 'rest_seconds': 45, 'notes': 'Straight line from head to heels, brace hard'},
        {'exercise_name': 'Hanging Leg Raise', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '12-15', 'rest_seconds': 60, 'notes': 'Control the swing, posterior pelvic tilt at top'},
        {'exercise_name': 'Cable Crunch', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '15-20', 'rest_seconds': 60, 'notes': 'Crunch elbows to knees, rope behind head'},
        {'exercise_name': 'Ab Rollout', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '10-15', 'rest_seconds': 90, 'notes': 'Extend until lower back dips, pull back in'},
        {'exercise_name': 'Russian Twist', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '20-30 total', 'rest_seconds': 60, 'notes': 'Rotate fully each side, feet off floor'},
        {'exercise_name': 'Side Plank', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '30-45 sec each', 'rest_seconds': 45, 'notes': 'Hip up, straight line, brace obliques'},
        {'exercise_name': 'Bicycle Crunch', 'exercise_type': 'isolation', 'sets': 3, 'target_reps': '20-30 total', 'rest_seconds': 45, 'notes': 'Full rotation, elbows to opposite knee'},
    ]
}

MUSCLE_ALIASES = {
    'chest': 'chest', 'pecs': 'chest', 'pectoral': 'chest',
    'back': 'back', 'lats': 'back', 'lat': 'back', 'upper back': 'back',
    'shoulders': 'shoulders', 'shoulder': 'shoulders', 'delts': 'shoulders', 'delt': 'shoulders',
    'triceps': 'triceps', 'tricep': 'triceps', 'tris': 'triceps',
    'biceps': 'biceps', 'bicep': 'biceps', 'bis': 'biceps',
    'legs': 'legs', 'quads': 'legs', 'quad': 'legs', 'quadriceps': 'legs',
    'hamstrings': 'hamstrings', 'hamstring': 'hamstrings', 'hams': 'hamstrings',
    'glutes': 'glutes', 'glute': 'glutes', 'butt': 'glutes', 'booty': 'glutes',
    'calves': 'calves', 'calf': 'calves',
    'abs': 'abs', 'core': 'abs', 'abdominals': 'abs', 'abdominal': 'abs',
}

def generate_workout(muscle_group_text: str) -> dict:
    text = muscle_group_text.lower()
    tokens = re.split(r'[\s,;&/\-]+|\band\b', text)
    tokens = [t.strip() for t in tokens if t.strip()]
    
    detected_groups = []
    unrecognised = []
    
    for t in tokens:
        if t in MUSCLE_ALIASES:
            g = MUSCLE_ALIASES[t]
            if g not in detected_groups:
                detected_groups.append(g)
        else:
            if t not in unrecognised:
                unrecognised.append(t)
                
    exercises_out = []
    
    limit_per_group = 5 if len(detected_groups) < 2 else 4
    
    for g in detected_groups:
        ex_list = EXERCISE_DB.get(g, [])
        compounds = [e for e in ex_list if e['exercise_type'] == 'compound']
        isolations = [e for e in ex_list if e['exercise_type'] == 'isolation']
        sorted_ex = compounds + isolations
        exercises_out.extend(sorted_ex[:limit_per_group])
        
    return {
        'exercises': exercises_out,
        'muscle_groups_detected': detected_groups,
        'unrecognised_groups': unrecognised
    }

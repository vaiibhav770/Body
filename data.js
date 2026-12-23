// Ascend — Exercise & Calisthenics Skill Datasets (100% local, zero network)

window.FORGE_DATA = {
  equipmentOptions: [
    { id: 'bodyweight', label: 'Bodyweight' },
    { id: 'pullup_bar', label: 'Pull-Up Bar' },
    { id: 'dip_bars', label: 'Dip Bars / Parallettes' },
    { id: 'dumbbells', label: 'Dumbbells' },
    { id: 'barbell', label: 'Barbell' },
    { id: 'bands', label: 'Resistance Bands' },
    { id: 'rings', label: 'Gymnastics Rings' },
    { id: 'bench', label: 'Bench' },
    { id: 'kettlebell', label: 'Kettlebell' },
    { id: 'jump_rope', label: 'Jump Rope' },
    { id: 'treadmill', label: 'Treadmill' },
    { id: 'cycle', label: 'Cycle / Bike' },
    { id: 'rowing', label: 'Rowing Machine' }
  ],

  routines: [
    { id: 'ppl', name: 'Push / Pull / Legs', days: ['Push', 'Pull', 'Legs'] },
    { id: 'upper_lower', name: 'Upper / Lower', days: ['Upper', 'Lower'] },
    { id: 'full_body', name: 'Full Body', days: ['Full Body'] },
    { id: 'calisthenics', name: 'Calisthenics Focus', days: ['Push Skill', 'Pull Skill', 'Core & Legs'] },
    { id: 'home_burner', name: 'Home Fatigue Burner', days: ['Conditioning'] },
    { id: 'cardio', name: 'Cardio & Fat Loss', days: ['Fat Loss HIIT', 'Zone 2 / LISS'] }
  ],

  // Each exercise requires ALL items listed in `requires` (empty = bodyweight only).
  exercises: [
    // ===== PUSH =====
    {
      id: 'pushups',
      name: 'Standard Push-Ups',
      category: 'Push',
      muscles: ['Chest', 'Triceps', 'Front Delts'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'endurance', 'calisthenics'],
      cue: 'Keep ribs tucked, glutes tight, and lower chest all the way to the floor with elbows ~45°.',
      fatigueName: 'Push-Ups'
    },
    {
      id: 'diamond_pushups',
      name: 'Diamond Push-Ups',
      category: 'Push',
      muscles: ['Triceps', 'Inner Chest'],
      requires: [],
      levels: ['intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength', 'endurance'],
      cue: 'Index fingers and thumbs form a diamond under your sternum. Control the eccentric for 2 seconds.',
      fatigueName: 'Diamond Push-Ups'
    },
    {
      id: 'pike_pushups',
      name: 'Pike Push-Ups',
      category: 'Push',
      muscles: ['Shoulders', 'Triceps', 'Upper Chest'],
      requires: [],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'calisthenics', 'hypertrophy'],
      cue: 'Hips high in an inverted V. Shift shoulders forward as the top of your head nears the floor.',
      fatigueName: 'Pike Push-Ups'
    },
    {
      id: 'decline_pushups',
      name: 'Decline Push-Ups',
      category: 'Push',
      muscles: ['Upper Chest', 'Shoulders'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'endurance'],
      cue: 'Elevate feet on a sturdy chair or step. Maintain a rigid hollow body from heels to head.',
      fatigueName: 'Decline Push-Ups'
    },
    {
      id: 'pseudo_planche_pushups',
      name: 'Pseudo-Planche Push-Ups',
      category: 'Push',
      muscles: ['Front Delts', 'Chest', 'Core'],
      requires: [],
      levels: ['advanced'],
      goals: ['strength', 'calisthenics'],
      cue: 'Turn hands slightly out and lean shoulders well past your wrists before pressing back up.'
    },
    {
      id: 'parallel_bar_dips',
      name: 'Parallel Bar Dips',
      category: 'Push',
      muscles: ['Chest', 'Triceps', 'Front Delts'],
      requires: ['dip_bars'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy', 'calisthenics'],
      cue: 'Lean forward slightly for chest bias or stay upright for triceps. Lock out elbows cleanly at top.',
      fatigueName: 'Dips'
    },
    {
      id: 'ring_dips',
      name: 'Ring Dips',
      category: 'Push',
      muscles: ['Chest', 'Triceps', 'Stabilizers'],
      requires: ['rings'],
      levels: ['advanced'],
      goals: ['strength', 'calisthenics', 'hypertrophy'],
      cue: 'Keep rings close to your torso and turn rings out (RTO) at the top lockout.'
    },
    {
      id: 'db_bench_press',
      name: 'Dumbbell Floor / Bench Press',
      category: 'Push',
      muscles: ['Chest', 'Triceps'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength'],
      cue: 'Press with wrists stacked over elbows and pause briefly at the bottom without bouncing.'
    },
    {
      id: 'db_incline_press',
      name: 'Incline Dumbbell Press',
      category: 'Push',
      muscles: ['Upper Chest', 'Front Delts'],
      requires: ['dumbbells', 'bench'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength'],
      cue: 'Set bench to 30°. Drive dumbbells up and slightly inward without clanging.'
    },
    {
      id: 'db_overhead_press',
      name: 'Dumbbell Overhead Press',
      category: 'Push',
      muscles: ['Shoulders', 'Triceps'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy'],
      cue: 'Brace abs so ribs stay down. Press straight overhead to full bicep-by-ear lockout.'
    },
    {
      id: 'db_lateral_raise',
      name: 'Dumbbell Lateral Raises',
      category: 'Push',
      muscles: ['Side Delts'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy'],
      cue: 'Lead with elbows slightly forward in the scapular plane and lower slowly.'
    },
    {
      id: 'bb_bench_press',
      name: 'Barbell Bench Press',
      category: 'Push',
      muscles: ['Chest', 'Triceps', 'Shoulders'],
      requires: ['barbell', 'bench'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy'],
      cue: 'Retract shoulder blades into the bench, feet planted firmly, bar touches lower chest.'
    },
    {
      id: 'bb_overhead_press',
      name: 'Barbell Standing Press',
      category: 'Push',
      muscles: ['Shoulders', 'Triceps', 'Core'],
      requires: ['barbell'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy'],
      cue: 'Squeeze glutes and quads. Tuck chin slightly as bar passes, then push head through.'
    },
    {
      id: 'band_chest_fly',
      name: 'Resistance Band Chest Fly',
      category: 'Push',
      muscles: ['Chest'],
      requires: ['bands'],
      levels: ['beginner', 'intermediate'],
      goals: ['hypertrophy', 'endurance'],
      cue: 'Keep a soft bend in elbows and squeeze pecs together hard for 1 second at peak.'
    },
    {
      id: 'kb_clean_press',
      name: 'Kettlebell Overhead Press',
      category: 'Push',
      muscles: ['Shoulders', 'Core', 'Triceps'],
      requires: ['kettlebell'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'endurance'],
      cue: 'Pack the shoulder down in the rack position and press without leaning sideways.'
    },

    // ===== PULL =====
    {
      id: 'pullups',
      name: 'Strict Pull-Ups',
      category: 'Pull',
      muscles: ['Lats', 'Upper Back', 'Biceps'],
      requires: ['pullup_bar'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy', 'calisthenics'],
      cue: 'Start from a dead hang, depress shoulders first, and pull chest smoothly toward the bar.',
      fatigueName: 'Pull-Ups'
    },
    {
      id: 'chinups',
      name: 'Supinated Chin-Ups',
      category: 'Pull',
      muscles: ['Biceps', 'Lats'],
      requires: ['pullup_bar'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy', 'calisthenics'],
      cue: 'Palms facing you shoulder-width apart. Drive elbows down into your back pockets.',
      fatigueName: 'Chin-Ups'
    },
    {
      id: 'inverted_rows',
      name: 'Inverted Rows',
      category: 'Pull',
      muscles: ['Upper Back', 'Rhomboids', 'Biceps'],
      requires: ['rings'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'endurance', 'calisthenics'],
      cue: 'Keep body straight like a moving plank. Pull chest all the way between hands.',
      fatigueName: 'Inverted Rows'
    },
    {
      id: 'australian_pullups',
      name: 'Low-Bar / Australian Rows',
      category: 'Pull',
      muscles: ['Mid Back', 'Biceps'],
      requires: ['dip_bars'],
      levels: ['beginner', 'intermediate'],
      goals: ['hypertrophy', 'endurance', 'calisthenics'],
      cue: 'Squeeze shoulder blades together at the top for 1 full second on every rep.',
      fatigueName: 'Inverted Rows'
    },
    {
      id: 'towel_door_row',
      name: 'Floor Prone Y-T-W Pulls',
      category: 'Pull',
      muscles: ['Rear Delts', 'Lower Traps', 'Posture'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'calisthenics'],
      cue: 'Lift chest slightly off the floor and pause 2 seconds at the top of each Y, T, and W shape.'
    },
    {
      id: 'superman_pull',
      name: 'Floor Lat Pull-Ins',
      category: 'Pull',
      muscles: ['Lats', 'Lower Back'],
      requires: [],
      levels: ['beginner', 'intermediate'],
      goals: ['endurance'],
      cue: 'Lie face down, elevate chest slightly, and draw elbows tightly toward hips.'
    },
    {
      id: 'banded_pull_apart',
      name: 'Band Pull-Aparts',
      category: 'Pull',
      muscles: ['Rear Delts', 'Upper Back'],
      requires: ['bands'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'endurance'],
      cue: 'Arms straight at chest height. Pull band apart by pinching shoulder blades together.'
    },
    {
      id: 'banded_pullups',
      name: 'Band-Assisted Pull-Ups',
      category: 'Pull',
      muscles: ['Lats', 'Biceps'],
      requires: ['pullup_bar', 'bands'],
      levels: ['beginner'],
      goals: ['strength', 'calisthenics'],
      cue: 'Use the lightest band that allows full dead-hang to chin-over-bar control.'
    },
    {
      id: 'db_row',
      name: 'Single-Arm Dumbbell Row',
      category: 'Pull',
      muscles: ['Lats', 'Rhomboids', 'Biceps'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength'],
      cue: 'Pull dumbbell in a slight arc toward your hip pocket. Avoid twisting your torso.'
    },
    {
      id: 'db_hammer_curl',
      name: 'Dumbbell Hammer Curls',
      category: 'Pull',
      muscles: ['Biceps', 'Brachialis', 'Forearms'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy'],
      cue: 'Keep elbows pinned at your sides and lower under full control.'
    },
    {
      id: 'bb_row',
      name: 'Barbell Bent-Over Row',
      category: 'Pull',
      muscles: ['Mid Back', 'Lats', 'Lower Back'],
      requires: ['barbell'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy'],
      cue: 'Hinge to ~45° torso angle with a flat back. Row bar smoothly toward your lower ribs.'
    },
    {
      id: 'ring_face_pull',
      name: 'Ring Face Pulls',
      category: 'Pull',
      muscles: ['Rear Delts', 'Rotator Cuff'],
      requires: ['rings'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'calisthenics'],
      cue: 'Pull hands past your temples with thumbs rotating backward at the finish.'
    },
    {
      id: 'kb_row',
      name: 'Kettlebell Gorilla Row',
      category: 'Pull',
      muscles: ['Lats', 'Core', 'Lower Back'],
      requires: ['kettlebell'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'endurance'],
      cue: 'Deep hinge with flat back. Keep one hand braced firmly as you row the other.'
    },

    // ===== LEGS =====
    {
      id: 'bw_squats',
      name: 'Bodyweight Tempo Squats',
      category: 'Legs',
      muscles: ['Quads', 'Glutes'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'hypertrophy', 'calisthenics'],
      cue: 'Lower in 3 seconds, pause 1 second below parallel, then drive up through full feet.',
      fatigueName: 'Bodyweight Squats'
    },
    {
      id: 'bulgarian_split_squat',
      name: 'Split Squats / Lunges',
      category: 'Legs',
      muscles: ['Quads', 'Glutes', 'Balance'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength', 'calisthenics'],
      cue: 'Let back knee hover just above the floor while keeping front heel grounded.'
    },
    {
      id: 'jump_squats',
      name: 'Explosive Jump Squats',
      category: 'Legs',
      muscles: ['Quads', 'Glutes', 'Power'],
      requires: [],
      levels: ['intermediate', 'advanced'],
      goals: ['endurance', 'calisthenics'],
      cue: 'Land softly through midfoot into the next quarter-squat. Keep reps crisp and explosive.'
    },
    {
      id: 'glute_bridge',
      name: 'Single-Leg Glute Bridges',
      category: 'Legs',
      muscles: ['Glutes', 'Hamstrings'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'endurance'],
      cue: 'Drive through your planted heel and squeeze glutes hard at the top without arching lower back.'
    },
    {
      id: 'db_goblet_squat',
      name: 'Dumbbell Goblet Squat',
      category: 'Legs',
      muscles: ['Quads', 'Glutes', 'Core'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength'],
      cue: 'Hold dumbbell vertically against chest. Keep elbows inside knees at the bottom.'
    },
    {
      id: 'db_rdl',
      name: 'Dumbbell Romanian Deadlift',
      category: 'Legs',
      muscles: ['Hamstrings', 'Glutes', 'Lower Back'],
      requires: ['dumbbells'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['hypertrophy', 'strength'],
      cue: 'Push hips straight back while dragging dumbbells close along your thighs.'
    },
    {
      id: 'bb_back_squat',
      name: 'Barbell Squat',
      category: 'Legs',
      muscles: ['Quads', 'Glutes', 'Core'],
      requires: ['barbell'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy'],
      cue: 'Brace 360° around your waist before descending. Track knees smoothly over toes.'
    },
    {
      id: 'bb_rdl',
      name: 'Barbell Romanian Deadlift',
      category: 'Legs',
      muscles: ['Hamstrings', 'Glutes'],
      requires: ['barbell'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'hypertrophy'],
      cue: 'Maintain a neutral spine and stop lowering once hips stop traveling backward.'
    },
    {
      id: 'kb_swing',
      name: 'Kettlebell Swings',
      category: 'Legs',
      muscles: ['Glutes', 'Hamstrings', 'Conditioning'],
      requires: ['kettlebell'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'strength'],
      cue: 'Snap hips forward powerfully — arms are just ropes guiding the bell to chest height.'
    },
    {
      id: 'nordic_negatives',
      name: 'Assisted Hamstring Negatives',
      category: 'Legs',
      muscles: ['Hamstrings'],
      requires: ['bands'],
      levels: ['intermediate', 'advanced'],
      goals: ['strength', 'calisthenics'],
      cue: 'Stay tall from knees to head and resist gravity slowly on the way down.'
    },

    // ===== CORE =====
    {
      id: 'hollow_hold',
      name: 'Hollow Body Hold',
      category: 'Core',
      muscles: ['Abs', 'Anterior Core'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['calisthenics', 'strength', 'endurance'],
      cue: 'Press lower back flat into the floor. No gap allowed under your lumbar spine.'
    },
    {
      id: 'hanging_leg_raise',
      name: 'Hanging Knee / Leg Raises',
      category: 'Core',
      muscles: ['Lower Abs', 'Hip Flexors', 'Grip'],
      requires: ['pullup_bar'],
      levels: ['intermediate', 'advanced'],
      goals: ['calisthenics', 'strength', 'hypertrophy'],
      cue: 'Curl your pelvis upward toward your ribs rather than just swinging legs.',
      fatigueName: 'Hanging Leg Raises'
    },
    {
      id: 'parallettes_lsit',
      name: 'Tuck L-Sit Hold',
      category: 'Core',
      muscles: ['Abs', 'Triceps', 'Hip Flexors'],
      requires: ['dip_bars'],
      levels: ['intermediate', 'advanced'],
      goals: ['calisthenics', 'strength'],
      cue: 'Push shoulders hard away from the bars and hold knees high above hip crease.'
    },
    {
      id: 'plank_saw',
      name: 'Forearm Body-Saw Plank',
      category: 'Core',
      muscles: ['Abs', 'Shoulders'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'hypertrophy'],
      cue: 'Rock smoothly forward and back on your toes without letting hips sag.'
    },
    {
      id: 'burpees',
      name: 'Controlled Burpees',
      category: 'Core',
      muscles: ['Full Body', 'Conditioning'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance'],
      cue: 'Chest touches floor cleanly, snap feet outside hands, finish with a brisk vertical jump.',
      fatigueName: 'Burpees'
    },

    // ===== CARDIO =====
    {
      id: 'mountain_climbers',
      name: 'Mountain Climbers',
      category: 'Cardio',
      muscles: ['Core', 'Shoulders', 'Cardio'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'hypertrophy'],
      cue: 'Hands stacked under shoulders, hips low and flat. Drive knees rapidly toward chest with steady breathing.',
      fatigueName: 'Mountain Climbers'
    },
    {
      id: 'high_knees',
      name: 'High Knees',
      category: 'Cardio',
      muscles: ['Quads', 'Hip Flexors', 'Cardio'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance'],
      cue: 'Pump arms aggressively and snap knees to hip height on the balls of your feet.',
      fatigueName: 'High Knees'
    },
    {
      id: 'jumping_jacks',
      name: 'Jumping Jacks',
      category: 'Cardio',
      muscles: ['Full Body', 'Calves', 'Cardio'],
      requires: [],
      levels: ['beginner', 'intermediate'],
      goals: ['endurance'],
      cue: 'Light rhythm on midfoot, soft knees, full arm reach overhead each rep.',
      fatigueName: 'Jumping Jacks'
    },
    {
      id: 'shadowboxing',
      name: 'Shadowboxing Rounds',
      category: 'Cardio',
      muscles: ['Shoulders', 'Core', 'Conditioning'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'calisthenics'],
      cue: 'Stay bouncing on toes, rotate hips through punches, keep hands returning to guard.'
    },
    {
      id: 'stair_sprints',
      name: 'Stair / Hill Sprints',
      category: 'Cardio',
      muscles: ['Glutes', 'Quads', 'Calves', 'Cardio'],
      requires: [],
      levels: ['intermediate', 'advanced'],
      goals: ['endurance', 'strength'],
      cue: 'Drive knees high for 15–25s hard effort, walk back down slowly to recover.'
    },
    {
      id: 'brisk_walk',
      name: 'Brisk Outdoor Walk (Zone 2)',
      category: 'Cardio',
      muscles: ['Legs', 'Cardio', 'Fat Loss'],
      requires: [],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance'],
      cue: 'Conversational pace where you can speak short sentences (~60–70% max HR) for 30–45 min.'
    },
    {
      id: 'jump_rope',
      name: 'Jump Rope Intervals',
      category: 'Cardio',
      muscles: ['Calves', 'Forearms', 'Cardio'],
      requires: ['jump_rope'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance', 'calisthenics'],
      cue: 'Small jumps just high enough to clear the rope; spin from wrists, not elbows.'
    },
    {
      id: 'treadmill_incline',
      name: 'Incline Treadmill Walk',
      category: 'Cardio',
      muscles: ['Glutes', 'Calves', 'Fat Loss'],
      requires: ['treadmill'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance'],
      cue: '8–12% incline at 4.5–5.5 km/h. Don’t hold the rails — let glutes & calves work.'
    },
    {
      id: 'bike_intervals',
      name: 'Cycle / Bike Intervals',
      category: 'Cardio',
      muscles: ['Quads', 'Glutes', 'Cardio'],
      requires: ['cycle'],
      levels: ['beginner', 'intermediate', 'advanced'],
      goals: ['endurance'],
      cue: 'Alternate 30s hard resistance push with 60s smooth spinning recovery.'
    },
    {
      id: 'rowing_intervals',
      name: 'Rowing Machine Intervals',
      category: 'Cardio',
      muscles: ['Back', 'Legs', 'Cardio'],
      requires: ['rowing'],
      levels: ['intermediate', 'advanced'],
      goals: ['endurance', 'strength'],
      cue: 'Order of power: legs drive first, slight hip lean, then pull handle to lower ribs.'
    }
  ],

  // Interactive Body Map muscle catalog (matches Front & Back SVG muscle ids)
  muscleGroups: {
    chest: {
      name: 'Chest (Pectorals)',
      side: 'Front',
      role: 'Horizontal pushing, shoulder flexion, and arm adduction across the torso.',
      tip: 'Pause briefly at the bottom stretch on push-ups, dips, and presses for fuller pec growth.',
      exerciseIds: ['pushups', 'diamond_pushups', 'decline_pushups', 'parallel_bar_dips', 'ring_dips', 'db_bench_press', 'db_incline_press', 'bb_bench_press', 'band_chest_fly']
    },
    front_delts: {
      name: 'Front & Side Delts',
      side: 'Front',
      role: 'Raises arms overhead and sideways, giving shoulders their crisp 3D width.',
      tip: 'Lean forward on pike push-ups and keep ribs braced on overhead presses.',
      exerciseIds: ['pike_pushups', 'pseudo_planche_pushups', 'db_overhead_press', 'db_lateral_raise', 'bb_overhead_press', 'kb_clean_press', 'shadowboxing']
    },
    biceps: {
      name: 'Biceps',
      side: 'Front',
      role: 'Elbow flexion and forearm supination — drives all chin-ups and pulling power.',
      tip: 'Control the lowering phase (2–3s eccentric) on chin-ups and curls.',
      exerciseIds: ['chinups', 'pullups', 'inverted_rows', 'db_hammer_curl', 'db_row']
    },
    forearms: {
      name: 'Forearms & Grip',
      side: 'Front',
      role: 'Grip endurance for pull-ups, hanging raises, deadlifts, and calisthenics holds.',
      tip: 'Dead hangs and hammer curls build rock-solid grip and thicker forearms.',
      exerciseIds: ['pullups', 'chinups', 'hanging_leg_raise', 'db_hammer_curl', 'jump_rope', 'kb_swing']
    },
    abs: {
      name: 'Abs (Rectus Abdominis)',
      side: 'Front',
      role: 'Spinal flexion, pelvic tilt, and bracing stability in every compound lift & skill.',
      tip: 'Posteriorly tilt your pelvis (tuck tailbone) instead of just swinging your legs.',
      exerciseIds: ['hollow_hold', 'hanging_leg_raise', 'parallettes_lsit', 'plank_saw', 'mountain_climbers']
    },
    obliques: {
      name: 'Obliques & Side Core',
      side: 'Front',
      role: 'Rotational power, lateral flexion, and waist tightening anti-rotation stability.',
      tip: 'Keep hips square and breathe steadily through holds and unilateral rows.',
      exerciseIds: ['hollow_hold', 'plank_saw', 'mountain_climbers', 'kb_row', 'db_row', 'burpees']
    },
    quads: {
      name: 'Quads (Thighs)',
      side: 'Front',
      role: 'Knee extension and explosive jumping power for squats, lunges, and sprints.',
      tip: 'Allow knees to track smoothly over toes with full depth and grounded heels.',
      exerciseIds: ['bw_squats', 'bulgarian_split_squat', 'jump_squats', 'db_goblet_squat', 'bb_back_squat', 'high_knees', 'bike_intervals', 'stair_sprints']
    },
    calves: {
      name: 'Calves',
      side: 'Front',
      role: 'Ankle plantar flexion, bounce, sprint power, and lower-leg aesthetics.',
      tip: 'Pause at the top contraction and use full stretch on jump rope and stairs.',
      exerciseIds: ['jump_rope', 'jumping_jacks', 'high_knees', 'stair_sprints', 'treadmill_incline', 'jump_squats']
    },
    traps: {
      name: 'Traps & Upper Neck',
      side: 'Back',
      role: 'Stabilizes the shoulder girdle during pulling, pressing, and heavy hinges.',
      tip: 'Squeeze shoulder blades cleanly together without craning your neck forward.',
      exerciseIds: ['towel_door_row', 'banded_pull_apart', 'ring_face_pull', 'bb_row', 'db_row']
    },
    rear_delts: {
      name: 'Rear Delts',
      side: 'Back',
      role: 'Balances shoulder posture, pulls arms back, and creates thick 3D upper back.',
      tip: 'Think about pushing elbows wide and pausing 1–2s at peak squeeze.',
      exerciseIds: ['towel_door_row', 'banded_pull_apart', 'ring_face_pull', 'inverted_rows']
    },
    lats: {
      name: 'Lats (V-Taper Back)',
      side: 'Back',
      role: 'Primary vertical & horizontal pulling muscle — creates wide V-taper aesthetics.',
      tip: 'Initiate every pull-up by depressing shoulders down before bending elbows.',
      exerciseIds: ['pullups', 'chinups', 'banded_pullups', 'db_row', 'bb_row', 'kb_row', 'superman_pull', 'rowing_intervals']
    },
    upper_back: {
      name: 'Upper / Mid Back',
      side: 'Back',
      role: 'Scapular retraction, posture alignment, and row lockout strength.',
      tip: 'Keep chest proud and hold the bar/rings close for a full second at the top.',
      exerciseIds: ['inverted_rows', 'australian_pullups', 'bb_row', 'db_row', 'banded_pull_apart', 'rowing_intervals']
    },
    triceps: {
      name: 'Triceps',
      side: 'Back',
      role: 'Elbow extension — drives lockout on push-ups, dips, handstands, and presses.',
      tip: 'Keep elbows tucked cleanly close on diamond push-ups and upright dips.',
      exerciseIds: ['diamond_pushups', 'parallel_bar_dips', 'ring_dips', 'pushups', 'pike_pushups', 'db_overhead_press']
    },
    lower_back: {
      name: 'Lower Back (Erectors)',
      side: 'Back',
      role: 'Maintains neutral spine under hinges, rows, swings, and athletic movement.',
      tip: 'Brace 360° around your waist and avoid hyperextending at the top.',
      exerciseIds: ['superman_pull', 'bb_rdl', 'db_rdl', 'kb_swing', 'bb_row', 'glute_bridge']
    },
    glutes: {
      name: 'Glutes',
      side: 'Back',
      role: 'Powerful hip extension for sprints, squats, hinges, and pelvic alignment.',
      tip: 'Drive through full feet / heels and lock hips cleanly at the top.',
      exerciseIds: ['glute_bridge', 'bulgarian_split_squat', 'kb_swing', 'db_rdl', 'bb_rdl', 'bb_back_squat', 'stair_sprints', 'treadmill_incline']
    },
    hamstrings: {
      name: 'Hamstrings',
      side: 'Back',
      role: 'Hip extension and knee flexion — protects knees and powers explosive speed.',
      tip: 'Push hips straight back slowly until you feel a crisp deep hamstring stretch.',
      exerciseIds: ['db_rdl', 'bb_rdl', 'nordic_negatives', 'glute_bridge', 'kb_swing', 'stair_sprints']
    }
  },

  skills: [
    {
      id: 'handstand',
      name: 'Handstand',
      category: 'Push',
      difficulty: 'Intermediate',
      equipment: 'Wall / Floor',
      summary: 'Master straight-line overhead balance through wrist prep, hollow alignment, and wall kick-up control.',
      mistakes: [
        'Arching the lower back (banana back) instead of tucking ribs.',
        'Looking straight ahead instead of keeping gaze lightly between thumbs.',
        'Skipping wrist warm-ups before pressing loads.'
      ],
      drills: [
        'Wrist rocks + finger pulses — 2 × 60s before every session.',
        'Chest-to-wall alignment hold — 3 × 30–45s.',
        'Heel pulls off the wall — 3 × 5 slow taps per set.'
      ],
      steps: [
        { title: 'Wall Plank & Hollow Shape', target: '3 × 30s hold', detail: 'Hands shoulder-width, fingers spread wide, protract shoulders and keep glutes squeezed.' },
        { title: 'Chest-to-Wall Handstand', target: '3 × 45s hold', detail: 'Walk feet up with stomach facing the wall. Only toes kiss the wall for alignment.' },
        { title: 'Controlled Kick-Up Drills', target: '5 sets × 3 reps', detail: 'Split-leg kick up softly near the wall, aiming to stick briefly before returning.' },
        { title: 'Wall Toe / Heel Pulls', target: '3 × 6 controlled reps', detail: 'Push through fingertips to float off the wall and catch yourself lightly.' },
        { title: 'Freestanding Balance Hold', target: '3 × 15–30s clean', detail: 'Adjust balance purely with fingers (falling forward) and palm heel (falling back).' }
      ]
    },
    {
      id: 'l_sit',
      name: 'L-Sit',
      category: 'Core',
      difficulty: 'Beginner → Int.',
      equipment: 'Floor or Parallettes',
      summary: 'Build ironclad scapular depression, hip flexor compression, and straight-arm core strength.',
      mistakes: [
        'Shrugging shoulders up toward your ears.',
        'Bending knees to cheat the hold height.',
        'Leaning too far back without active compression.'
      ],
      drills: [
        'Seated leg-lift compression pulses — 3 × 12 reps.',
        'Support hold shrugs on parallettes — 3 × 10 reps.'
      ],
      steps: [
        { title: 'Foot-Supported L-Sit', target: '3 × 30s hold', detail: 'Press hands down firmly, lock elbows, lift hips off the floor with heels resting light.' },
        { title: 'Tuck L-Sit Hold', target: '3 × 20s hold', detail: 'Pull knees tight toward chest while shoulders push strongly down.' },
        { title: 'One-Leg Extended L-Sit', target: '3 × 15s / side', detail: 'Extend one leg straight with pointed toes while the other remains tucked.' },
        { title: 'Full L-Sit (Parallettes)', target: '3 × 15–20s clean', detail: 'Both legs locked straight at 90°, chest proud, steady nasal breathing.' },
        { title: 'Floor L-Sit Mastery', target: '3 × 15s flat floor', detail: 'Push actively into the floor so hips float cleanly above heel line.' }
      ]
    },
    {
      id: 'muscle_up',
      name: 'Bar Muscle-Up',
      category: 'Pull',
      difficulty: 'Advanced',
      equipment: 'Pull-Up Bar',
      summary: 'Combine an explosive high pull-up with a fast wrist turnover and strict bar dip.',
      mistakes: [
        'Pulling straight vertically instead of curving around the bar.',
        'Kipping one arm ahead of the other (chicken-winging).',
        'Neglecting strict chest-to-bar pulling height first.'
      ],
      drills: [
        'Explosive high pull-ups — 4 × 3–5 max-height reps.',
        'Deep straight-bar dips — 3 × 8 controlled reps.'
      ],
      steps: [
        { title: 'Foundation Strength', target: '10 pull-ups + 12 dips', detail: 'Build clean baseline strength before training explosive transitions.' },
        { title: 'Explosive Chest-to-Bar Pulls', target: '4 × 5 fast reps', detail: 'Drive the bar toward your lower chest or upper abs with straight momentum.' },
        { title: 'Slow Transition Negatives', target: '4 × 3 (4s lower)', detail: 'Jump above the bar and slowly roll chest over down through the dead spot.' },
        { title: 'Band-Assisted Muscle-Up', target: '4 × 3 smooth reps', detail: 'Use a light band to groove the curved C-path and fast wrist turnover.' },
        { title: 'Strict Bar Muscle-Up', target: '3 × 2–3 clean reps', detail: 'Pull fast, throw head/shoulders over the bar, and press smoothly to lockout.' }
      ]
    },
    {
      id: 'pistol_squat',
      name: 'Pistol Squat',
      category: 'Legs',
      difficulty: 'Intermediate',
      equipment: 'Bodyweight',
      summary: 'Single-leg strength, deep ankle mobility, and hip control all in one iconic bodyweight move.',
      mistakes: [
        'Heel lifting off the floor at the bottom.',
        'Knee collapsing inward on the ascent.',
        'Crashing uncontrollably into the bottom position.'
      ],
      drills: [
        'Ankle knee-over-toe rocks — 2 × 12 per leg.',
        'Cossack squats — 3 × 8 per side.'
      ],
      steps: [
        { title: 'Assisted Pole / Doorway Pistol', target: '3 × 8 / leg', detail: 'Use minimal finger support to master depth and keep your standing heel flat.' },
        { title: 'Box Pistol Squat', target: '3 × 6 / leg', detail: 'Tap glutes softly onto a knee-height box or bench, then stand without rocking.' },
        { title: 'Negative Pistol Squat', target: '3 × 4 (4s down)', detail: 'Lower slowly on one leg all the way to the bottom, then stand up using both legs.' },
        { title: 'Counterweight Pistol', target: '3 × 5 / leg', detail: 'Hold a light weight forward to counterbalance while mastering the bottom drive.' },
        { title: 'Full Unassisted Pistol', target: '3 × 5 clean / leg', detail: 'Arms forward, non-working leg straight, full depth pause and smooth ascent.' }
      ]
    },
    {
      id: 'front_lever',
      name: 'Front Lever',
      category: 'Pull',
      difficulty: 'Advanced',
      equipment: 'Pull-Up Bar / Rings',
      summary: 'Straight-arm horizontal pull mastery requiring massive lat, scapular, and anti-extension core strength.',
      mistakes: [
        'Bending elbows during holds.',
        'Letting hips drop lower than shoulder height.',
        'Using too hard of a progression with short, shaky 2-second holds.'
      ],
      drills: [
        'Scapular active hangs — 3 × 10 pauses.',
        'Tuck front lever raises — 3 × 6 slow reps.'
      ],
      steps: [
        { title: 'Active Hang & Lat Engagement', target: '3 × 30s', detail: 'Depress shoulders hard and imagine bending the bar downward with straight arms.' },
        { title: 'Tuck Front Lever Hold', target: '4 × 15s hold', detail: 'Back flat and parallel to the floor, knees tucked tight to chest.' },
        { title: 'Advanced Tuck Front Lever', target: '4 × 12s hold', detail: 'Open hip angle to 90° while keeping spine completely flat and elbows locked.' },
        { title: 'One-Leg / Straddle Front Lever', target: '4 × 8–10s', detail: 'Extend one or both legs wide to gradually lengthen the lever arm.' },
        { title: 'Full Front Lever Hold', target: '3 × 5–10s clean', detail: 'Legs together, toes pointed, straight body line horizontal to the floor.' }
      ]
    },
    {
      id: 'planche',
      name: 'Planche',
      category: 'Push',
      difficulty: 'Elite',
      equipment: 'Floor / Parallettes',
      summary: 'Ultimate straight-arm pushing strength — balance your entire body horizontally on your hands.',
      mistakes: [
        'Elbows slightly bent instead of locked straight.',
        'Forgetting full scapular protraction (rounded upper back).',
        'Rushing leans before building strong wrists & biceps tendons.'
      ],
      drills: [
        'Planche lean holds — 4 × 20s with max shoulder protraction.',
        'Pseudo-planche push-ups — 3 × 8 controlled reps.'
      ],
      steps: [
        { title: 'Planche Lean', target: '4 × 25s hold', detail: 'Push upper back high, tuck tailbone, lean shoulders progressively ahead of wrists.' },
        { title: 'Frog Stand (Crow)', target: '3 × 30s hold', detail: 'Rest knees on elbows to learn forward balance sensitivity.' },
        { title: 'Tuck Planche', target: '4 × 15s hold', detail: 'Elbows completely locked, knees float clear of arms, hips level with shoulders.' },
        { title: 'Advanced Tuck Planche', target: '4 × 10s hold', detail: 'Extend knees back until hips open flat, shifting much more load to front delts.' },
        { title: 'Straddle Planche', target: '3 × 5–8s clean', detail: 'Legs locked wide apart, straight horizontal body, pure straight-arm tension.' }
      ]
    },
    {
      id: 'human_flag',
      name: 'Human Flag',
      category: 'Core',
      difficulty: 'Advanced',
      equipment: 'Vertical Pole / Stall Bar',
      summary: 'Iconic lateral strength feat uniting overhead pushing, pulling, and rock-solid oblique tension.',
      mistakes: [
        'Bending the bottom (pushing) arm.',
        'Twisting hips open toward the ceiling instead of staying stacked.',
        'Starting sideways without vertical pole strength.'
      ],
      drills: [
        'Side plank lifts — 3 × 12 / side.',
        'Flag negatives from vertical — 3 × 3 slow lowers.'
      ],
      steps: [
        { title: 'Side Plank & Overhead Push Prep', target: '3 × 40s / side', detail: 'Build strong obliques and scapular stability on both sides.' },
        { title: 'Vertical Flag Hold', target: '3 × 10s / side', detail: 'Bottom arm locked straight pushing pole, top arm pulling hard near vertical.' },
        { title: 'Tuck Human Flag', target: '3 × 8s / side', detail: 'Bring knees tight to chest and hold torso horizontal.' },
        { title: 'Straddle Flag', target: '3 × 6s / side', detail: 'Split legs wide to reduce torque while aligning hips straight sideways.' },
        { title: 'Full Human Flag', target: '3 × 5s clean / side', detail: 'Body stacked vertically in a crisp straight line from hands to pointed toes.' }
      ]
    }
  ]
};

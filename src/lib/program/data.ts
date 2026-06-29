// The seeded transformation program (full gym, fat loss + muscle retention).
// Lives in code as a fixed template; logged sessions reference `key`.

export interface PrescribedExercise {
  name: string;
  sets: number;
  reps: string; // e.g. "6-8"
  note?: string;
  muscle: string;
}

export interface ProgramDay {
  key: string;
  title: string;
  focus: string;
  kind: "lift" | "cardio" | "rest";
  exercises: PrescribedExercise[];
}

/** 4-day Upper/Lower split — primary program. */
export const UPPER_LOWER_4: ProgramDay[] = [
  {
    key: "upper_a",
    title: "Upper A — Strength",
    focus: "Heavier pressing & pulling to hold strength in a deficit.",
    kind: "lift",
    exercises: [
      { name: "Barbell / Machine Bench Press", sets: 3, reps: "6-8", muscle: "Chest" },
      { name: "Lat Pulldown", sets: 3, reps: "8-10", muscle: "Back" },
      { name: "Seated DB Shoulder Press", sets: 3, reps: "8-10", muscle: "Shoulders" },
      { name: "Seated Cable Row", sets: 3, reps: "10-12", muscle: "Back" },
      { name: "Triceps Pushdown", sets: 2, reps: "12-15", muscle: "Triceps" },
      { name: "DB Biceps Curl", sets: 2, reps: "12-15", muscle: "Biceps" },
      { name: "Cable Crunch", sets: 3, reps: "12-15", muscle: "Core" },
    ],
  },
  {
    key: "lower_a",
    title: "Lower A",
    focus: "Squat-pattern strength + posterior chain.",
    kind: "lift",
    exercises: [
      { name: "Back / Goblet Squat", sets: 3, reps: "6-8", muscle: "Quads" },
      { name: "Romanian Deadlift", sets: 3, reps: "8-10", muscle: "Hamstrings" },
      { name: "Leg Press", sets: 3, reps: "10-12", muscle: "Quads" },
      { name: "Seated Leg Curl", sets: 3, reps: "12-15", muscle: "Hamstrings" },
      { name: "Standing Calf Raise", sets: 3, reps: "15", muscle: "Calves" },
      { name: "Plank", sets: 3, reps: "30-45s", muscle: "Core" },
    ],
  },
  {
    key: "cardio_1",
    title: "Active Recovery",
    focus: "Zone-2 walk 30-40 min + hit your step target.",
    kind: "cardio",
    exercises: [
      { name: "Incline treadmill / outdoor walk", sets: 1, reps: "30-40 min", muscle: "Cardio" },
    ],
  },
  {
    key: "upper_b",
    title: "Upper B — Hypertrophy",
    focus: "More reps, more pump, more muscle stimulus.",
    kind: "lift",
    exercises: [
      { name: "Incline DB Press", sets: 3, reps: "8-12", muscle: "Chest" },
      { name: "Chest-Supported Row", sets: 3, reps: "10-12", muscle: "Back" },
      { name: "Lateral Raise", sets: 3, reps: "12-15", muscle: "Shoulders" },
      { name: "Pec Deck", sets: 3, reps: "12-15", muscle: "Chest" },
      { name: "Face Pull", sets: 3, reps: "15", muscle: "Rear delts" },
      { name: "Triceps + Biceps Superset", sets: 2, reps: "12-15", muscle: "Arms" },
      { name: "Hanging Knee Raise", sets: 3, reps: "12-15", muscle: "Core" },
    ],
  },
  {
    key: "lower_b",
    title: "Lower B",
    focus: "Hinge strength + glutes + unilateral work.",
    kind: "lift",
    exercises: [
      { name: "Deadlift / Trap-Bar Deadlift", sets: 3, reps: "5", muscle: "Posterior chain" },
      { name: "Bulgarian Split Squat", sets: 3, reps: "8-10 / leg", muscle: "Quads/Glutes" },
      { name: "Hip Thrust", sets: 3, reps: "10-12", muscle: "Glutes" },
      { name: "Leg Extension", sets: 3, reps: "15", muscle: "Quads" },
      { name: "Seated Calf Raise", sets: 3, reps: "15", muscle: "Calves" },
      { name: "Cable Woodchopper", sets: 3, reps: "15 / side", muscle: "Core" },
    ],
  },
  {
    key: "cardio_2",
    title: "HIIT / Conditioning",
    focus: "15-20 min intervals OR Zone-2 + steps.",
    kind: "cardio",
    exercises: [
      { name: "Bike / rower intervals", sets: 1, reps: "15-20 min", muscle: "Cardio" },
    ],
  },
  {
    key: "rest",
    title: "Full Rest",
    focus: "Recover. Light stroll if you like. Hydrate, sleep well.",
    kind: "rest",
    exercises: [],
  },
];

/** Default 7-day rotation mapping weekday index (Mon=0) → program day. */
export const WEEKLY_ROTATION = [
  "upper_a",
  "lower_a",
  "cardio_1",
  "upper_b",
  "lower_b",
  "cardio_2",
  "rest",
] as const;

export const PROGRAM_PRINCIPLES = [
  "Double progression: hit the top of every rep range, then add weight next session.",
  "Log every working set — what gets measured gets improved.",
  "8,000-10,000 steps daily is the single biggest lever for belly fat.",
  "Spot reduction is a myth — belly fat falls as total fat falls. Track your waist.",
  "If strength drops fast for 2 weeks, your deficit is too steep — ease it.",
] as const;

export function getProgramDay(key: string | null | undefined): ProgramDay | undefined {
  if (!key) return undefined;
  return UPPER_LOWER_4.find((d) => d.key === key);
}

/** Which program day is scheduled for a given ISO date. */
export function programDayForDate(iso: string): ProgramDay {
  const d = new Date(iso + "T00:00:00");
  const weekdayMon0 = (d.getDay() + 6) % 7;
  const key = WEEKLY_ROTATION[weekdayMon0];
  return getProgramDay(key)!;
}

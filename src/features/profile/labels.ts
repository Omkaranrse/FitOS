import type {
  ActivityLevel,
  BiologicalSex,
  FoodBudget,
  FoodPreference,
  PrimaryGoal,
  WorkoutExperience,
  WorkoutTiming,
} from "./types";

export const GOAL_LABELS: Record<PrimaryGoal, { title: string; subtitle: string }> = {
  weight_loss: {
    title: "Weight Loss",
    subtitle: "Moderate calorie deficit focused on steady weekly loss",
  },
  fat_loss_muscle_retention: {
    title: "Fat Loss + Muscle Retention",
    subtitle: "Higher protein and conservative deficit to preserve lean mass",
  },
  muscle_gain: {
    title: "Muscle Gain",
    subtitle: "Controlled surplus paired with strength training progression",
  },
  weight_maintenance: {
    title: "Weight Maintenance",
    subtitle: "Balance energy intake with expenditure for stability",
  },
  general_fitness: {
    title: "General Fitness",
    subtitle: "Sustainable nutrition, hydration, sleep, and daily movement",
  },
};

export const ACTIVITY_LABELS: Record<ActivityLevel, { title: string; subtitle: string }> = {
  sedentary: {
    title: "Sedentary",
    subtitle: "Mostly seated desk/study routine, little intentional exercise",
  },
  lightly_active: {
    title: "Lightly Active",
    subtitle: "Light movement or 1–3 gentle workouts per week",
  },
  moderately_active: {
    title: "Moderately Active",
    subtitle: "Regular workouts 3–5 days/week or active daily errands",
  },
  very_active: {
    title: "Very Active",
    subtitle: "Intense training 6–7 days/week or physically active job",
  },
  extra_active: {
    title: "Extra Active",
    subtitle: "Heavy manual occupation plus demanding daily training",
  },
};

export const SEX_LABELS: Record<BiologicalSex, string> = {
  female: "Female",
  male: "Male",
  prefer_not_to_say: "Prefer not to say",
};

export const EXPERIENCE_LABELS: Record<WorkoutExperience, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const FOOD_PREF_LABELS: Record<FoodPreference, string> = {
  vegetarian: "Vegetarian",
  vegan: "Vegan",
  non_vegetarian: "Non-vegetarian",
};

export const BUDGET_LABELS: Record<FoodBudget, { title: string; subtitle: string }> = {
  budget_friendly: {
    title: "Budget-friendly",
    subtitle: "Staples like lentils, eggs, oats, rice, seasonal produce",
  },
  moderate: {
    title: "Moderate",
    subtitle: "Balanced mix of everyday staples and specialty items",
  },
  flexible: {
    title: "Flexible",
    subtitle: "Open to gourmet, organic, and convenience ingredients",
  },
};

export const WORKOUT_TIMING_LABELS: Record<WorkoutTiming, string> = {
  early_morning: "Early morning",
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
  flexible: "Flexible",
};

export const CUISINE_OPTIONS = [
  "Indian",
  "Mediterranean",
  "East Asian",
  "Mexican",
  "Continental",
  "Middle Eastern",
  "Thai",
  "Japanese",
];

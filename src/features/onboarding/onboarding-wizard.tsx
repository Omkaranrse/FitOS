"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_ONBOARDING_VALUES,
  ONBOARDING_STEP_FIELDS,
  onboardingSchema,
} from "@/features/profile/schemas";
import {
  ACTIVITY_LABELS,
  BUDGET_LABELS,
  CUISINE_OPTIONS,
  EXPERIENCE_LABELS,
  FOOD_PREF_LABELS,
  GOAL_LABELS,
  SEX_LABELS,
  WORKOUT_TIMING_LABELS,
} from "@/features/profile/labels";
import {
  localProfileRepository,
  profileToOnboardingForm,
} from "@/features/profile/profile-repository";
import type {
  ActivityLevel,
  BiologicalSex,
  FoodBudget,
  FoodPreference,
  OnboardingFormData,
  PrimaryGoal,
  WorkoutExperience,
  WorkoutTiming,
} from "@/features/profile/types";
import { calculatePersonalizedTargets } from "@/lib/goal-engine";
import { useWellness } from "@/features/wellness/wellness-provider";
import { cn } from "@/lib/utils";
import { ChoiceCard, FieldError, ONBOARDING_STEPS } from "./onboarding-steps";
import { OnboardingReview } from "./onboarding-review";

export function OnboardingWizard() {
  const router = useRouter();
  const { userProfile, completeOnboarding, hydrated } = useWellness();
  const [step, setStep] = useState(0);
  const [draftLoaded, setDraftLoaded] = useState(false);

  const form = useForm<OnboardingFormData>({
    resolver: zodResolver(onboardingSchema),
    defaultValues: DEFAULT_ONBOARDING_VALUES,
    mode: "onTouched",
  });

  const {
    register,
    control,
    setValue,
    trigger,
    reset,
    handleSubmit,
    formState: { errors },
  } = form;

  const values = useWatch({ control }) as OnboardingFormData;

  // Hydrate draft or existing profile client-side without SSR hydration mismatches
  useEffect(() => {
    if (!hydrated || draftLoaded) return;
    const id = window.setTimeout(() => {
      const draft = localProfileRepository.loadDraft();
      if (draft?.data) {
        reset({ ...DEFAULT_ONBOARDING_VALUES, ...draft.data });
        setStep(Math.min(ONBOARDING_STEPS.length - 1, Math.max(0, draft.currentStep)));
      } else if (userProfile) {
        reset(profileToOnboardingForm(userProfile));
      }
      setDraftLoaded(true);
    }, 0);
    return () => window.clearTimeout(id);
  }, [hydrated, draftLoaded, reset, userProfile]);

  // Persist progress between steps automatically
  const saveDraftAtStep = (targetStep: number) => {
    localProfileRepository.saveDraft({
      currentStep: targetStep,
      updatedAt: new Date().toISOString(),
      data: form.getValues(),
    });
  };

  const liveTargets = useMemo(() => {
    const safeAge = Number(values.age) || 26;
    const safeHeight = Number(values.heightCm) || 170;
    const safeWeight = Number(values.weightKg) || 70;
    const safeTarget = Number(values.targetWeightKg) || safeWeight;
    return calculatePersonalizedTargets({
      age: safeAge,
      heightCm: safeHeight,
      weightKg: safeWeight,
      targetWeightKg: safeTarget,
      biologicalSex: values.biologicalSex ?? "prefer_not_to_say",
      primaryGoal: values.primaryGoal ?? "general_fitness",
      activityLevel: values.activityLevel ?? "moderately_active",
      workoutFrequencyPerWeek: Number(values.workoutFrequencyPerWeek) || 3,
      targetTimelineWeeks: values.targetTimelineWeeks,
      wakeUpTime: values.wakeUpTime,
      sleepTime: values.sleepTime,
    });
  }, [values]);

  const handleNext = async () => {
    const fields = ONBOARDING_STEP_FIELDS[step] ?? [];
    const valid = fields.length === 0 ? true : await trigger(fields);
    if (!valid) return;
    const nextStep = Math.min(ONBOARDING_STEPS.length - 1, step + 1);
    saveDraftAtStep(nextStep);
    setStep(nextStep);
  };

  const handleBack = () => {
    const prevStep = Math.max(0, step - 1);
    saveDraftAtStep(prevStep);
    setStep(prevStep);
  };

  const handleJump = (target: number) => {
    saveDraftAtStep(target);
    setStep(target);
  };

  const onSubmit = (data: OnboardingFormData) => {
    completeOnboarding(data);
    router.push("/?onboarded=1");
  };

  const toggleCuisine = (cuisine: string) => {
    const current = values.cuisinePreferences ?? [];
    const next = current.includes(cuisine)
      ? current.filter((c) => c !== cuisine)
      : [...current, cuisine];
    setValue("cuisinePreferences", next, { shouldValidate: true });
  };

  const progressPct = Math.round(((step + 1) / ONBOARDING_STEPS.length) * 100);
  const meta = ONBOARDING_STEPS[step];

  return (
    <div className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        {/* Top bar */}
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[#000000] text-[#FFFFFF] ">
              <Leaf className="h-4.5 w-4.5" />
            </div>
            <div className="leading-none">
              <span className="block text-sm font-semibold tracking-[0.08em] text-[#000000]">
                FITOS
              </span>
              <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-[0.12em] text-[#000000]">
                Personal Setup
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="rounded-full border border-[#000000] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-medium text-[#000000] transition-colors hover:bg-[#FFFFFF]"
          >
            Back to Dashboard
          </Link>
        </div>

        {/* Progress indicator */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-medium text-[#000000]">
            <span>
              Step {step + 1} of {ONBOARDING_STEPS.length} ·{" "}
              <strong className="text-[#000000]">{meta.label}</strong>
            </span>
            <span className="tabular-nums">{progressPct}%</span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#000000]">
            <motion.div
              className="h-full rounded-full bg-[#000000]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
          <div className="mt-3 hidden sm:flex items-center justify-between gap-2">
            {ONBOARDING_STEPS.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                onClick={() => idx <= step && handleJump(idx)}
                className={cn(
                  "text-[10.5px] font-medium transition-colors",
                  idx === step
                    ? "text-[#000000] font-semibold"
                    : idx < step
                      ? "text-[#000000] hover:text-[#000000] cursor-pointer"
                      : "text-[#000000] cursor-default"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main glass card */}
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="glass-panel rounded-[28px] p-6 sm:p-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={meta.id}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mb-6">
                  <h1 className="text-[24px] font-semibold tracking-tight text-[#000000] sm:text-[28px]">
                    {meta.title}
                  </h1>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#000000]">
                    {meta.description}
                  </p>
                </div>

                {/* Step 1: Personal info */}
                {step === 0 && (
                  <div className="space-y-5">
                    <div className="space-y-1.5">
                      <Label htmlFor="ob-name">First name</Label>
                      <Input
                        id="ob-name"
                        placeholder="e.g. Aarav or Elena"
                        {...register("name")}
                      />
                      <FieldError message={errors.name?.message} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-age">Age</Label>
                        <Input
                          id="ob-age"
                          type="number"
                          {...register("age", { valueAsNumber: true })}
                        />
                        <FieldError message={errors.age?.message} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-height">Height (cm)</Label>
                        <Input
                          id="ob-height"
                          type="number"
                          {...register("heightCm", { valueAsNumber: true })}
                        />
                        <FieldError message={errors.heightCm?.message} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-weight">Current weight (kg)</Label>
                        <Input
                          id="ob-weight"
                          type="number"
                          step="0.1"
                          {...register("weightKg", { valueAsNumber: true })}
                        />
                        <FieldError message={errors.weightKg?.message} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Biological sex (for energy equation)</Label>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {(["female", "male", "prefer_not_to_say"] as BiologicalSex[]).map(
                          (sex) => (
                            <ChoiceCard
                              key={sex}
                              compact
                              selected={values.biologicalSex === sex}
                              title={SEX_LABELS[sex]}
                              onClick={() =>
                                setValue("biologicalSex", sex, { shouldValidate: true })
                              }
                            />
                          )
                        )}
                      </div>
                      <p className="text-[11px] text-[#000000]">
                        Optional — if you prefer not to say, FitOS uses the midpoint of the
                        standard Mifflin-St Jeor equation constants.
                      </p>
                    </div>
                  </div>
                )}

                {/* Step 2: Goal */}
                {step === 1 && (
                  <div className="space-y-5">
                    <div className="space-y-2.5">
                      {(Object.keys(GOAL_LABELS) as PrimaryGoal[]).map((goal) => (
                        <ChoiceCard
                          key={goal}
                          selected={values.primaryGoal === goal}
                          title={GOAL_LABELS[goal].title}
                          subtitle={GOAL_LABELS[goal].subtitle}
                          onClick={() =>
                            setValue("primaryGoal", goal, { shouldValidate: true })
                          }
                        />
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-target-wt">Target weight (kg)</Label>
                        <Input
                          id="ob-target-wt"
                          type="number"
                          step="0.1"
                          {...register("targetWeightKg", { valueAsNumber: true })}
                        />
                        <FieldError message={errors.targetWeightKg?.message} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-timeline">Optional timeline (weeks)</Label>
                        <Input
                          id="ob-timeline"
                          type="number"
                          placeholder="e.g. 12"
                          {...register("targetTimelineWeeks", {
                            setValueAs: (v) =>
                              v === "" || v === null || Number.isNaN(Number(v))
                                ? undefined
                                : Number(v),
                          })}
                        />
                        <FieldError message={errors.targetTimelineWeeks?.message} />
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 3: Activity & experience */}
                {step === 2 && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <Label>Daily activity level</Label>
                      <div className="space-y-2">
                        {(Object.keys(ACTIVITY_LABELS) as ActivityLevel[]).map((level) => (
                          <ChoiceCard
                            key={level}
                            compact
                            selected={values.activityLevel === level}
                            title={ACTIVITY_LABELS[level].title}
                            subtitle={ACTIVITY_LABELS[level].subtitle}
                            onClick={() =>
                              setValue("activityLevel", level, { shouldValidate: true })
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-occ">Occupation / day routine</Label>
                        <Input
                          id="ob-occ"
                          placeholder="e.g. Student, Software engineer, Teacher"
                          {...register("occupation")}
                        />
                        <FieldError message={errors.occupation?.message} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-freq">Workout frequency (days / week)</Label>
                        <Input
                          id="ob-freq"
                          type="number"
                          min={0}
                          max={7}
                          {...register("workoutFrequencyPerWeek", { valueAsNumber: true })}
                        />
                        <FieldError message={errors.workoutFrequencyPerWeek?.message} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Workout experience</Label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {(["beginner", "intermediate", "advanced"] as WorkoutExperience[]).map(
                          (exp) => (
                            <ChoiceCard
                              key={exp}
                              compact
                              selected={values.workoutExperience === exp}
                              title={EXPERIENCE_LABELS[exp]}
                              onClick={() =>
                                setValue("workoutExperience", exp, { shouldValidate: true })
                              }
                            />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 4: Food & restrictions */}
                {step === 3 && (
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <Label>Primary food preference</Label>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                        {(["vegetarian", "vegan", "non_vegetarian"] as FoodPreference[]).map(
                          (pref) => (
                            <ChoiceCard
                              key={pref}
                              compact
                              selected={values.foodPreference === pref}
                              title={FOOD_PREF_LABELS[pref]}
                              onClick={() => {
                                setValue("foodPreference", pref, { shouldValidate: true });
                                if (pref === "vegan") {
                                  setValue("eggsPreference", "no_eggs");
                                }
                              }}
                            />
                          )
                        )}
                      </div>
                    </div>

                    {values.foodPreference !== "vegan" && (
                      <div className="space-y-2">
                        <Label>Eggs preference</Label>
                        <div className="grid grid-cols-2 gap-2.5">
                          <ChoiceCard
                            compact
                            selected={values.eggsPreference === "eats_eggs"}
                            title="Includes eggs"
                            onClick={() => setValue("eggsPreference", "eats_eggs")}
                          />
                          <ChoiceCard
                            compact
                            selected={values.eggsPreference === "no_eggs"}
                            title="No eggs"
                            onClick={() => setValue("eggsPreference", "no_eggs")}
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label htmlFor="ob-allergies">Allergies (optional, comma-separated)</Label>
                      <Input
                        id="ob-allergies"
                        placeholder="e.g. Peanuts, Shellfish, Lactose"
                        {...register("allergiesText")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ob-restrict">
                        Dietary restrictions (optional, comma-separated)
                      </Label>
                      <Input
                        id="ob-restrict"
                        placeholder="e.g. Gluten-free, Jain, Low-sodium"
                        {...register("dietaryRestrictionsText")}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="ob-dislike">
                        Disliked foods (optional, comma-separated)
                      </Label>
                      <Input
                        id="ob-dislike"
                        placeholder="e.g. Mushrooms, Olives, Broccoli"
                        {...register("dislikedFoodsText")}
                      />
                    </div>
                  </div>
                )}

                {/* Step 5: Cuisines & budget */}
                {step === 4 && (
                  <div className="space-y-6">
                    <div className="space-y-2.5">
                      <Label>Favorite cuisines (select one or more)</Label>
                      <div className="flex flex-wrap gap-2">
                        {CUISINE_OPTIONS.map((cuisine) => {
                          const selected = (values.cuisinePreferences ?? []).includes(cuisine);
                          return (
                            <button
                              key={cuisine}
                              type="button"
                              onClick={() => toggleCuisine(cuisine)}
                              className={cn(
                                "rounded-full border px-4 py-2 text-xs font-medium transition-all cursor-pointer",
                                selected
                                  ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                                  : "border-[#000000] bg-[#FFFFFF] text-[#000000] hover:bg-[#FFFFFF]"
                              )}
                            >
                              {cuisine}
                            </button>
                          );
                        })}
                      </div>
                      <FieldError message={errors.cuisinePreferences?.message} />
                    </div>

                    <div className="space-y-2.5">
                      <Label>Food budget</Label>
                      <div className="space-y-2">
                        {(Object.keys(BUDGET_LABELS) as FoodBudget[]).map((budget) => (
                          <ChoiceCard
                            key={budget}
                            compact
                            selected={values.foodBudget === budget}
                            title={BUDGET_LABELS[budget].title}
                            subtitle={BUDGET_LABELS[budget].subtitle}
                            onClick={() =>
                              setValue("foodBudget", budget, { shouldValidate: true })
                            }
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Step 6: Daily rhythm & health */}
                {step === 5 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-wake">Wake-up time</Label>
                        <Input id="ob-wake" type="time" {...register("wakeUpTime")} />
                        <FieldError message={errors.wakeUpTime?.message} />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="ob-sleep">Sleep time</Label>
                        <Input id="ob-sleep" type="time" {...register("sleepTime")} />
                        <FieldError message={errors.sleepTime?.message} />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ob-schedule">College / work schedule</Label>
                      <Input
                        id="ob-schedule"
                        placeholder="e.g. 9:00 AM – 6:00 PM weekdays"
                        {...register("workSchedule")}
                      />
                      <FieldError message={errors.workSchedule?.message} />
                    </div>

                    <div className="space-y-2">
                      <Label>Preferred workout timing</Label>
                      <div className="flex flex-wrap gap-2">
                        {(Object.keys(WORKOUT_TIMING_LABELS) as WorkoutTiming[]).map(
                          (timing) => (
                            <button
                              key={timing}
                              type="button"
                              onClick={() => setValue("workoutTiming", timing)}
                              className={cn(
                                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer",
                                values.workoutTiming === timing
                                  ? "border-[#000000] bg-[#000000] text-[#FFFFFF]"
                                  : "border-[#000000] bg-[#FFFFFF] text-[#000000] hover:bg-[#FFFFFF]"
                              )}
                            >
                              {WORKOUT_TIMING_LABELS[timing]}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ob-conditions">
                        Optional health considerations (comma-separated)
                      </Label>
                      <Input
                        id="ob-conditions"
                        placeholder="e.g. Knee sensitivity, Thyroid, None"
                        {...register("healthConditionsText")}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="ob-notes">Additional notes (optional)</Label>
                      <Input
                        id="ob-notes"
                        placeholder="Anything else you'd like noted for future coaching"
                        {...register("healthNotes")}
                      />
                    </div>
                  </div>
                )}

                {/* Step 7: Review */}
                {step === 6 && (
                  <OnboardingReview
                    values={values}
                    targets={liveTargets}
                    onJumpToStep={handleJump}
                  />
                )}
              </motion.div>
            </AnimatePresence>

            {/* Footer controls */}
            <div className="mt-8 flex items-center justify-between gap-3 border-t border-[#000000]/[0.08] pt-5">
              <Button
                type="button"
                variant="outline"
                onClick={handleBack}
                disabled={step === 0}
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>

              {step < ONBOARDING_STEPS.length - 1 ? (
                <Button type="button" onClick={handleNext}>
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" size="lg">
                  <Check className="h-4 w-4" />
                  Apply Personalized Targets
                </Button>
              )}
            </div>
          </div>
        </form>

        <p className="mt-4 text-center text-[11px] text-[#000000]">
          Progress is saved automatically in your browser · No account or backend storage yet
        </p>
      </div>
    </div>
  );
}

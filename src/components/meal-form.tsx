"use client";

import { useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Sparkles, Loader2, SlidersHorizontal } from "lucide-react";
import { addMeal } from "@/app/actions";
import { Card, inputClass, labelClass, buttonClass } from "@/components/ui";

function AddButton({ aiOn }: { aiOn: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
      {pending ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {aiOn ? "Estimating macros..." : "Adding..."}
        </>
      ) : (
        <>
          <Plus className="h-4 w-4" /> Add meal
        </>
      )}
    </button>
  );
}

export function MealForm({ date, aiEnabled }: { date: string; aiEnabled: boolean }) {
  const [manual, setManual] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <Card>
      <form
        ref={formRef}
        action={async (fd) => {
          await addMeal(fd);
          formRef.current?.reset();
          setManual(false);
        }}
        className="space-y-3"
      >
        <input type="hidden" name="date" value={date} />
        <div className="grid grid-cols-3 gap-2">
          <select name="mealType" className={`${inputClass} col-span-1`} defaultValue="breakfast">
            <option value="breakfast">Breakfast</option>
            <option value="lunch">Lunch</option>
            <option value="dinner">Dinner</option>
            <option value="snack">Snack</option>
          </select>
          <input
            name="description"
            required
            placeholder="e.g. 2 roti, dal, paneer sabzi, curd"
            className={`${inputClass} col-span-2`}
          />
        </div>

        {aiEnabled && !manual && (
          <p className="flex items-center gap-1.5 text-xs text-accent">
            <Sparkles className="h-3.5 w-3.5" /> AI will estimate the macros for you.
          </p>
        )}

        <button
          type="button"
          onClick={() => setManual((m) => !m)}
          className="flex items-center gap-1.5 text-xs font-medium text-muted"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          {manual ? "Hide manual macros" : "Enter macros manually"}
        </button>

        {manual && (
          <div className="grid grid-cols-5 gap-2">
            {[
              { name: "kcal", label: "kcal" },
              { name: "proteinG", label: "Protein" },
              { name: "carbG", label: "Carbs" },
              { name: "fatG", label: "Fat" },
              { name: "fiberG", label: "Fiber" },
            ].map((f) => (
              <div key={f.name}>
                <label className="mb-0.5 block text-[10px] text-muted">{f.label}</label>
                <input name={f.name} type="number" step="0.1" className={`${inputClass} px-2 py-1.5 text-sm`} />
              </div>
            ))}
          </div>
        )}

        <AddButton aiOn={aiEnabled && !manual} />
      </form>
    </Card>
  );
}

export { labelClass };

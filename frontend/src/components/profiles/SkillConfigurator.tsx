"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { FieldImportance, ProfileSkillCategory } from "@/lib/types";

const importanceOptions: FieldImportance[] = ["low", "medium", "high", "critical"];

export function SkillConfigurator({
  categories,
  onChange,
}: {
  categories: ProfileSkillCategory[];
  onChange: (categories: ProfileSkillCategory[]) => void;
}) {
  const [categoryName, setCategoryName] = useState("");

  function addCategory() {
    if (!categoryName.trim()) {
      return;
    }
    onChange([...categories, { id: `skill-category-${Date.now()}`, name: categoryName.trim(), skills: [] }]);
    setCategoryName("");
  }

  function addSkill(categoryId: string) {
    onChange(
      categories.map((category) =>
        category.id === categoryId
          ? {
              ...category,
              skills: [
                ...category.skills,
                { id: `profile-skill-${Date.now()}`, name: "New Skill", importance: "medium", priority: "preferred" },
              ],
            }
          : category,
      ),
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-slate-950">Skills Configuration</h2>
        <p className="text-sm text-slate-500">Profile skills are recommendations. They do not become candidate skills automatically.</p>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Add dynamic category" aria-label="Skill category name" />
        <Button onClick={addCategory} disabled={!categoryName.trim()}>
          <Plus className="h-4 w-4" />
          Add Category
        </Button>
      </div>
      <div className="space-y-3">
        {categories.map((category) => (
          <div key={category.id} className="rounded-lg border bg-white p-4">
            <div className="flex items-center justify-between gap-3">
              <Input
                value={category.name}
                onChange={(event) => onChange(categories.map((item) => (item.id === category.id ? { ...item, name: event.target.value } : item)))}
                aria-label="Category name"
              />
              <Button variant="ghost" size="icon" aria-label={`Remove ${category.name}`} onClick={() => onChange(categories.filter((item) => item.id !== category.id))}>
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
            <div className="mt-3 space-y-2">
              {category.skills.map((skill) => (
                <div key={skill.id} className="grid gap-2 rounded-md bg-slate-50 p-2 sm:grid-cols-[1fr_130px_140px_auto]">
                  <Input
                    value={skill.name}
                    onChange={(event) =>
                      onChange(
                        categories.map((item) =>
                          item.id === category.id
                            ? { ...item, skills: item.skills.map((entry) => (entry.id === skill.id ? { ...entry, name: event.target.value } : entry)) }
                            : item,
                        ),
                      )
                    }
                    aria-label="Skill name"
                  />
                  <select
                    className="h-9 rounded-md border bg-white px-2 text-sm"
                    value={skill.importance}
                    onChange={(event) =>
                      onChange(categories.map((item) => item.id === category.id ? { ...item, skills: item.skills.map((entry) => entry.id === skill.id ? { ...entry, importance: event.target.value as FieldImportance } : entry) } : item))
                    }
                    aria-label="Skill importance"
                  >
                    {importanceOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                  <select
                    className="h-9 rounded-md border bg-white px-2 text-sm"
                    value={skill.priority}
                    onChange={(event) =>
                      onChange(categories.map((item) => item.id === category.id ? { ...item, skills: item.skills.map((entry) => entry.id === skill.id ? { ...entry, priority: event.target.value as "required" | "preferred" } : entry) } : item))
                    }
                    aria-label="Required or preferred"
                  >
                    <option value="required">Required</option>
                    <option value="preferred">Preferred</option>
                  </select>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${skill.name}`}
                    onClick={() =>
                      onChange(categories.map((item) => item.id === category.id ? { ...item, skills: item.skills.filter((entry) => entry.id !== skill.id) } : item))
                    }
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                  </Button>
                </div>
              ))}
            </div>
            <Button className="mt-3" variant="outline" size="sm" onClick={() => addSkill(category.id)}>
              <Plus className="h-4 w-4" />
              Add Skill
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

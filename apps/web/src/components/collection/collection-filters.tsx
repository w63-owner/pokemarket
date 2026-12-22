"use client";

import { Search } from "lucide-react";
import {
  CARD_CONDITIONS,
  CONDITION_LABELS,
  type CardCondition,
} from "@deckdealr/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import type { CollectionListFilters } from "@/lib/collection-client";

const SORT_OPTIONS: Array<{
  value: NonNullable<CollectionListFilters["sort"]>;
  label: string;
}> = [
  { value: "value", label: "Valeur" },
  { value: "change", label: "Variation" },
  { value: "recent", label: "Ajout récent" },
  { value: "name", label: "Nom" },
  { value: "set", label: "Extension" },
];

export function CollectionFilters({
  filters,
  onChange,
}: {
  filters: CollectionListFilters;
  onChange: (next: CollectionListFilters) => void;
}) {
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          value={filters.q ?? ""}
          onChange={(event) =>
            onChange({ ...filters, q: event.target.value || undefined })
          }
          placeholder="Rechercher dans votre collection…"
          className="pl-8"
          aria-label="Rechercher dans votre collection"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label>Trier par</Label>
          <Select
            value={filters.sort ?? "value"}
            onValueChange={(value) =>
              onChange({
                ...filters,
                sort: (value ?? "value") as CollectionListFilters["sort"],
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue>
                {(value: string | null) =>
                  SORT_OPTIONS.find((option) => option.value === value)
                    ?.label ?? "Valeur"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1">
          <Label>État</Label>
          <Select
            value={filters.condition ?? ""}
            onValueChange={(value) =>
              onChange({
                ...filters,
                condition: value ? (value as CardCondition) : undefined,
              })
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Tous">
                {(value: string | null) =>
                  value && value in CONDITION_LABELS
                    ? CONDITION_LABELS[value as CardCondition]
                    : "Tous"
                }
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Tous</SelectItem>
              {CARD_CONDITIONS.map((condition) => (
                <SelectItem key={condition} value={condition}>
                  {CONDITION_LABELS[condition]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={filters.graded === "true"}
            onCheckedChange={(checked) =>
              onChange({
                ...filters,
                graded: checked === true ? "true" : undefined,
              })
            }
          />
          Gradées
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={filters.unpriced === "true"}
            onCheckedChange={(checked) =>
              onChange({
                ...filters,
                unpriced: checked === true ? "true" : undefined,
              })
            }
          />
          Sans cote
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={filters.unidentified === "true"}
            onCheckedChange={(checked) =>
              onChange({
                ...filters,
                unidentified: checked === true ? "true" : undefined,
              })
            }
          />
          À identifier
        </label>
      </div>
    </div>
  );
}

"use client";

import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useCollectionPreferences,
  usePatchCollectionPreferences,
} from "@/hooks/use-collection";

export function CollectionPreferencesMenu() {
  const { data } = useCollectionPreferences();
  const patch = usePatchCollectionPreferences();
  const enabled = data?.auto_add_purchases ?? true;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Options de la collection"
          />
        }
      >
        <MoreHorizontal className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72 p-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Ajout automatique</p>
            <p className="text-muted-foreground mt-1 text-xs">
              Ajouter à votre collection les cartes que vous achetez sur
              DeckDealr.
            </p>
          </div>
          <Switch
            checked={enabled}
            disabled={patch.isPending}
            onCheckedChange={(checked) => patch.mutate(checked === true)}
            aria-label="Ajouter automatiquement les achats"
          />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

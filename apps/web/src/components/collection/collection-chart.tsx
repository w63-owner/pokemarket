"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Info, RotateCcw } from "lucide-react";
import type { CollectionPeriod } from "@deckdealr/shared";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useCollectionHistory } from "@/hooks/use-collection";
import { formatCollectionAmount } from "./collection-amount";

const PERIOD_LABELS: Record<CollectionPeriod, string> = {
  "30d": "30 j",
  "90d": "3 mois",
  "1y": "1 an",
  all: "Tout",
};

function formatChartDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
  }).format(new Date(`${value}T00:00:00`));
}

export function CollectionChart({ hideAmounts }: { hideAmounts: boolean }) {
  const [period, setPeriod] = useState<CollectionPeriod>("30d");
  const { data, isLoading, isError, isFetching, refetch } =
    useCollectionHistory(period);

  return (
    <section className="bg-card ring-foreground/10 rounded-xl p-4 ring-1">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-heading text-sm font-semibold">Évolution</h2>
        <div
          className="flex flex-wrap gap-1"
          role="group"
          aria-label="Période du graphique"
        >
          {(Object.keys(PERIOD_LABELS) as CollectionPeriod[]).map((value) => (
            <Button
              key={value}
              type="button"
              size="xs"
              variant={period === value ? "secondary" : "ghost"}
              disabled={
                !!data &&
                data.available_periods.length > 0 &&
                !data.available_periods.includes(value)
              }
              aria-pressed={period === value}
              onClick={() => setPeriod(value)}
            >
              {PERIOD_LABELS[value]}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-40 w-full rounded-xl" />
      ) : isError || !data ? (
        <div className="flex items-center gap-3 py-6">
          <p className="text-muted-foreground flex-1 text-sm">
            Historique de valeur indisponible.
          </p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isFetching}
            onClick={() => void refetch()}
          >
            <RotateCcw className="size-3.5" />
            Réessayer
          </Button>
        </div>
      ) : data.history_status !== "ready" ? (
        <div className="bg-muted/40 rounded-xl p-5 text-center">
          <Info className="text-muted-foreground mx-auto size-5" />
          <p className="mt-2 text-sm font-medium">Historique en constitution</p>
          <p className="text-muted-foreground mt-1 text-xs">
            {data.history_status === "single"
              ? "Un premier relevé réel est disponible. La courbe apparaîtra après le prochain snapshot."
              : "Aucun historique réel n’est encore disponible. Aucune extrapolation n’est affichée."}
          </p>
        </div>
      ) : (
        <div
          className="h-40"
          role="img"
          aria-label="Courbe de valeur de votre collection"
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.points}
              margin={{ top: 8, right: 4, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient
                  id="collectionValueGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="var(--foreground)"
                    stopOpacity={0.18}
                  />
                  <stop
                    offset="100%"
                    stopColor="var(--foreground)"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tickFormatter={formatChartDate}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                hide={hideAmounts}
                width={48}
                tick={{ fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) =>
                  hideAmounts ? "" : `${Math.round(value)}€`
                }
              />
              <Tooltip
                labelFormatter={(label) => formatChartDate(String(label))}
                formatter={(value) => [
                  formatCollectionAmount(
                    typeof value === "number" ? value : Number(value),
                    hideAmounts,
                  ),
                  "Valeur",
                ]}
              />
              <Area
                type="monotone"
                dataKey="value"
                stroke="var(--foreground)"
                strokeWidth={2}
                fill="url(#collectionValueGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}

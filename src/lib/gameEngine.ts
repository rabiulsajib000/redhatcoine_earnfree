import { supabase } from "@/integrations/supabase/client";

/**
 * Server-fairness-friendly RNG with admin override.
 * The admin panel controls outcomes via game_settings:
 *  - manual_mode + manual_next_outcome: force the very next round's result
 *  - wins_before_forced_loss / forced_loss_count: after N consecutive wins,
 *    force the next M rounds to losses (anti-jackpot guard)
 *  - house_edge_pct: skews the distribution toward the house
 */

export interface GameSettings {
  aviator_enabled: boolean;
  chicken_enabled: boolean;
  house_edge_pct: number;
  min_bet_usd: number;
  max_bet_usd: number;
  min_crash_multiplier: number;
  max_crash_multiplier: number;
  wins_before_forced_loss: number;
  forced_loss_count: number;
  manual_mode: boolean;
  manual_next_outcome: "win" | "loss" | "random" | null;
}

export async function getGameSettings(): Promise<GameSettings> {
  const { data } = await supabase.from("game_settings").select("*").eq("id", 1).maybeSingle();
  return (data ?? {
    aviator_enabled: true, chicken_enabled: true, house_edge_pct: 5,
    min_bet_usd: 0.1, max_bet_usd: 10, min_crash_multiplier: 1, max_crash_multiplier: 50,
    wins_before_forced_loss: 5, forced_loss_count: 3,
    manual_mode: false, manual_next_outcome: "random",
  }) as GameSettings;
}

/** Count user's recent consecutive wins for forced-loss logic */
export async function getRecentWinStreak(userId: string, game: "aviator" | "chicken_road") {
  const { data } = await supabase
    .from("game_rounds")
    .select("result")
    .eq("user_id", userId).eq("game", game)
    .order("created_at", { ascending: false })
    .limit(20);
  if (!data) return { wins: 0, recentLosses: 0 };
  let wins = 0;
  for (const r of data) {
    if (r.result === "cashout" || r.result === "win") wins++;
    else break;
  }
  // count losses immediately after a win streak
  let recentLosses = 0;
  for (const r of data) {
    if (r.result === "loss") recentLosses++;
    else break;
  }
  return { wins, recentLosses };
}

/**
 * Decide the AVIATOR crash multiplier for the *next* round.
 * Returns the value at which the plane will crash.
 */
export async function decideAviatorCrash(userId: string, settings: GameSettings): Promise<number> {
  const min = Number(settings.min_crash_multiplier);
  const max = Number(settings.max_crash_multiplier);

  // 1) Manual override
  if (settings.manual_mode && settings.manual_next_outcome === "loss") return Math.max(1.0, min);
  if (settings.manual_mode && settings.manual_next_outcome === "win") {
    return Math.min(max, 5 + Math.random() * 10); // generous win
  }

  // 2) Forced-loss after N wins
  const streak = await getRecentWinStreak(userId, "aviator");
  if (streak.wins >= settings.wins_before_forced_loss && streak.recentLosses < settings.forced_loss_count) {
    return Math.max(1.0, 1 + Math.random() * 0.3); // crash almost instantly
  }

  // 3) Distribution with house edge — exponential decay
  const edge = Number(settings.house_edge_pct) / 100;
  const r = Math.random();
  // crash = 1 / (1 - r * (1 - edge))  -> classic provably-fair shape
  const raw = 1 / Math.max(0.001, 1 - r * (1 - edge));
  return Math.min(max, Math.max(min, +raw.toFixed(2)));
}

/**
 * Decide CHICKEN ROAD outcome.
 * The user clicks "next step" up to N times. We pre-decide at which step
 * the chicken dies. Each successful step multiplies payout by ~1.3x.
 */
export async function decideChickenDeath(userId: string, settings: GameSettings, maxSteps = 10): Promise<number> {
  if (settings.manual_mode && settings.manual_next_outcome === "loss") return 1;
  if (settings.manual_mode && settings.manual_next_outcome === "win") return maxSteps + 1; // never dies

  const streak = await getRecentWinStreak(userId, "chicken_road");
  if (streak.wins >= settings.wins_before_forced_loss && streak.recentLosses < settings.forced_loss_count) {
    return 1 + Math.floor(Math.random() * 2); // dies very early
  }

  const edge = Number(settings.house_edge_pct) / 100;
  // Probability of survival per step decreases; expected steps ≈ 1/edge
  let step = 1;
  while (step <= maxSteps && Math.random() > edge + step * 0.05) step++;
  return step;
}

export const stepMultiplier = (step: number) => +(1.3 ** step).toFixed(2);

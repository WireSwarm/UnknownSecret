// Rôle : types minimaux du paquet `zxcvbn` (sans types officiels installés) : seulement ce que l'interface lira.
declare module "zxcvbn" {
  export interface ZxcvbnResult {
    score: 0 | 1 | 2 | 3 | 4;
    guesses: number;
    crack_times_seconds: {
      online_throttling_100_per_hour: number;
      online_no_throttling_10_per_second: number;
      offline_slow_hashing_1e4_per_second: number;
      offline_fast_hashing_1e10_per_second: number;
    };
    feedback: { warning: string; suggestions: string[] };
  }
  export default function zxcvbn(password: string): ZxcvbnResult;
}

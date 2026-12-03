import { describe, expect, it } from "vitest";
import {
  type ActiveSet,
  ASCII_CHECKS,
  buildActiveGroups,
  type Config,
  type ConfigState,
  canGuaranteeAscii,
  checksFromTokens,
  DEFAULT_CONFIG,
  defaultConfig,
  displayedCustomWeight,
  editCustomCharset,
  editLength,
  editMax,
  editPercent,
  emojiStatsEnabled,
  findConflictChars,
  formatSetPercent,
  hasUnicodeCompatRisk,
  isAddingCharsMode,
  limitToBcrypt,
  parseConfig,
  randomLengthRange,
  readSavedParams,
  removeConflictFromExclude,
  removeConflictFromInclude,
  resetConfig,
  SETS_ORDER,
  selectSet,
  serializeSavedParams,
  setByteTarget,
  setCustomWeightEnabled,
  setEnsureCommon,
  setHighlight,
  setRank,
  setStandardCharsetEnabled,
  sliderBounds,
  sliderDrag,
  sliderRelease,
  syncChecksFromTokens,
  toggleCheck,
  tokensFromChecks,
} from "./config";
import { readFixture } from "./parite.test-utils";

const ALL_SETS: (ActiveSet | null)[] = [null, "ascii", ...SETS_ORDER];

describe("DEFAULT_CONFIG (GeneratorPanel.jsx:78-99)", () => {
  it("a les mêmes clés, le même ordre et les mêmes valeurs que l'oracle", () => {
    const oracle = readFixture<Record<string, unknown>>("config-default");
    expect(Object.keys(DEFAULT_CONFIG)).toEqual(Object.keys(oracle));
    expect(JSON.stringify(DEFAULT_CONFIG)).toBe(JSON.stringify(oracle));
  });
  it("démarre en mode octets 72 au premier lancement", () => {
    expect(DEFAULT_CONFIG.targetByteSize).toBe(72);
    expect(DEFAULT_CONFIG.length).toBe(50);
  });
  it("defaultConfig() rend une copie sans tableau partagé", () => {
    const a = defaultConfig();
    a.tokens.push("x");
    expect(DEFAULT_CONFIG.tokens).toHaveLength(5);
    expect(defaultConfig().tokens).toHaveLength(5);
  });
});

describe("parseConfig : lecture tolérante", () => {
  it("équivaut à { ...DEFAULT_CONFIG, ...saved } pour une configuration valide", () => {
    const saved = {
      length: 20,
      maxPossible: 99,
      targetByteSize: null,
      exclude: "ab",
      lower: false,
    };
    expect(parseConfig(saved)).toEqual({ ...DEFAULT_CONFIG, ...saved });
    expect(JSON.stringify(parseConfig(saved))).toBe(
      JSON.stringify({ ...DEFAULT_CONFIG, ...saved }),
    );
  });
  it("champ du mauvais type = défaut, les autres sont gardés", () => {
    const out = parseConfig({ length: "beaucoup", tokens: "x", ensureCommon: 1, maxPossible: 77 });
    expect(out.length).toBe(DEFAULT_CONFIG.length);
    expect(out.tokens).toEqual(DEFAULT_CONFIG.tokens);
    expect(out.ensureCommon).toBe(true);
    expect(out.maxPossible).toBe(77);
  });
  it("accepte null pour targetByteSize (mode longueur) mais pas pour les autres champs", () => {
    expect(parseConfig({ targetByteSize: null }).targetByteSize).toBeNull();
    expect(parseConfig({ length: null }).length).toBe(50);
  });
  it("entrée non objet, null ou tableau : tous les défauts", () => {
    for (const bad of [undefined, null, 5, "x", []])
      expect(parseConfig(bad)).toEqual(DEFAULT_CONFIG);
  });
  it("écarte les clés inconnues", () => {
    expect(Object.keys(parseConfig({ zzz: 1 }))).toEqual(Object.keys(DEFAULT_CONFIG));
  });
});

describe("readSavedParams / serializeSavedParams (GeneratorPanel.jsx:110-132, 311-317)", () => {
  it("rien d'enregistré : défauts et jeu null", () => {
    expect(readSavedParams(null)).toEqual({ config: DEFAULT_CONFIG, activeSet: null });
    expect(readSavedParams(undefined).activeSet).toBeNull();
    expect(readSavedParams("").activeSet).toBeNull();
  });
  it("JSON illisible : défauts", () => {
    expect(readSavedParams("{pas du json")).toEqual({ config: DEFAULT_CONFIG, activeSet: null });
  });
  it("aller-retour", () => {
    const params = {
      config: { ...DEFAULT_CONFIG, length: 12, targetByteSize: null },
      activeSet: "emojis" as const,
    };
    expect(readSavedParams(serializeSavedParams(params))).toEqual(params);
  });
  it("activeSet vide ou inconnu = null (parsed.activeSet || null)", () => {
    expect(readSavedParams(JSON.stringify({ config: {}, activeSet: "" })).activeSet).toBeNull();
    expect(readSavedParams(JSON.stringify({ config: {}, activeSet: "zzz" })).activeSet).toBeNull();
    expect(readSavedParams(JSON.stringify({ config: {}, activeSet: "ascii" })).activeSet).toBe(
      "ascii",
    );
  });
  it("config absente : défauts mais jeu conservé", () => {
    expect(readSavedParams(JSON.stringify({ activeSet: "all_unicode" }))).toEqual({
      config: DEFAULT_CONFIG,
      activeSet: "all_unicode",
    });
  });
});

describe("jeu actif et visibilité", () => {
  it("setRank : -1 pour null et ascii", () => {
    expect(setRank(null)).toBe(-1);
    expect(setRank("ascii")).toBe(-1);
    expect(setRank("all_unicode")).toBe(4);
  });
  it("Garantir ASCII visible seulement avec Emojis ou Tout Unicode (l.1846)", () => {
    for (const s of ALL_SETS)
      expect(canGuaranteeAscii(s)).toBe(["emojis", "all_unicode"].includes(s as string));
  });
  it("emojis comptés seulement si jeu >= emojis (l.1087)", () => {
    for (const s of ALL_SETS) {
      const oracle =
        ["ascii_extended", "symbols_set", "active_languages", "emojis", "all_unicode"].indexOf(
          s as string,
        ) >= 3;
      expect(emojiStatsEnabled(s)).toBe(oracle);
    }
  });
  it("risque de compatibilité Unicode (l.1090), toutes combinaisons", () => {
    const order = ["ascii_extended", "symbols_set", "active_languages", "emojis", "all_unicode"];
    for (const s of ALL_SETS)
      for (const disabled of [true, false])
        expect(hasUnicodeCompatRisk(s, disabled)).toBe(
          disabled !== true && order.indexOf(s as string) > order.indexOf("ascii_extended"),
        );
  });
  it("setHighlight reprend isSetHighlighted (l.366-381)", () => {
    const oracle = (setKey: string, activeSet: string | null, hovered: string | null) => {
      const order = ["ascii_extended", "symbols_set", "active_languages", "emojis", "all_unicode"];
      const setIndex = order.indexOf(setKey);
      const activeIndex = order.indexOf(activeSet as string);
      const hoveredIndex = hovered ? order.indexOf(hovered) : -1;
      if (activeSet === setKey) return "active";
      if (hovered && setIndex < hoveredIndex) return "included";
      if (setIndex < activeIndex) return "child";
      return null;
    };
    for (const key of SETS_ORDER)
      for (const active of ALL_SETS)
        for (const hovered of [null, ...SETS_ORDER])
          expect(setHighlight(key, active, hovered)).toBe(oracle(key, active, hovered));
  });
  it("formatSetPercent (l.1602)", () => {
    expect(formatSetPercent(0, 57457)).toBe("<0.01%");
    expect(formatSetPercent(527, 57457)).toBe("0.92%");
    expect(formatSetPercent(57457, 57457)).toBe("100%");
    expect(formatSetPercent(10, 0)).toBe("100%");
  });
});

describe("tokens et cases", () => {
  it("tokensFromChecks garde l'ordre fixe (l.536-542)", () => {
    expect(
      tokensFromChecks({ lower: true, upper: false, numbers: true, basic: false, advanced: true }),
    ).toEqual(["lowercase", "numbers", "advanced_symbols"]);
    expect(tokensFromChecks(DEFAULT_CONFIG)).toEqual(ASCII_CHECKS.map((c) => c.token));
  });
  it("checksFromTokens reprend loadPreset (l.596-614)", () => {
    const oracle = (tokens: string[]) => {
      const hasHighSet = tokens.some((t) =>
        [
          "ascii",
          "ascii_extended",
          "symbols_set",
          "active_languages",
          "emojis",
          "all_unicode",
        ].includes(t),
      );
      const hasAlphanum = tokens.includes("alphanums");
      return {
        lower: hasHighSet || hasAlphanum || tokens.includes("lowercase"),
        upper: hasHighSet || hasAlphanum || tokens.includes("uppercase"),
        numbers: hasHighSet || hasAlphanum || tokens.includes("numbers"),
        basic: hasHighSet || tokens.includes("basic_symbols"),
        advanced: hasHighSet || tokens.includes("advanced_symbols"),
      };
    };
    const samples = [
      [],
      ["lowercase"],
      ["alphanums"],
      ["alphanums", "basic_symbols"],
      ["all_unicode"],
      ["ascii"],
      ["lowercase", "uppercase", "numbers", "basic_symbols"],
      ["advanced_symbols"],
    ];
    for (const tokens of samples) expect(checksFromTokens(tokens)).toEqual(oracle(tokens));
  });
  it("syncChecksFromTokens : Basic perd les symboles avancés", () => {
    const basic: Config = {
      ...DEFAULT_CONFIG,
      tokens: ["lowercase", "uppercase", "numbers", "basic_symbols"],
      advanced: true,
    };
    expect(syncChecksFromTokens(basic).advanced).toBe(false);
  });

  // Référence : handleCheckboxToggle, GeneratorPanel.jsx:524-548.
  const oracleToggle = (
    state: ConfigState,
    field: "lower" | "upper" | "numbers" | "basic" | "advanced",
  ) => {
    const next = { ...state.config, [field]: !state.config[field] };
    const isAscii = next.lower && next.upper && next.numbers && next.basic && next.advanced;
    const tokens: string[] = [];
    if (next.lower) tokens.push("lowercase");
    if (next.upper) tokens.push("uppercase");
    if (next.numbers) tokens.push("numbers");
    if (next.basic) tokens.push("basic_symbols");
    if (next.advanced) tokens.push("advanced_symbols");
    next.tokens = tokens;
    return { config: next, activeSet: isAscii ? "ascii" : null };
  };
  it("toggleCheck = handleCheckboxToggle sur toutes les combinaisons de cases", () => {
    for (let mask = 0; mask < 32; mask++) {
      const config: Config = {
        ...DEFAULT_CONFIG,
        lower: !!(mask & 1),
        upper: !!(mask & 2),
        numbers: !!(mask & 4),
        basic: !!(mask & 8),
        advanced: !!(mask & 16),
      };
      for (const active of ALL_SETS)
        for (const { field } of ASCII_CHECKS)
          expect(toggleCheck({ config, activeSet: active }, field)).toEqual(
            oracleToggle({ config, activeSet: active }, field),
          );
    }
  });
  it("cinq cases cochées = jeu ascii ; une décochée = aucun jeu", () => {
    const four: ConfigState = toggleCheck(
      { config: DEFAULT_CONFIG, activeSet: "ascii" },
      "advanced",
    );
    expect(four.activeSet).toBeNull();
    expect(four.config.tokens).toEqual(["lowercase", "uppercase", "numbers", "basic_symbols"]);
    expect(toggleCheck(four, "advanced").activeSet).toBe("ascii");
  });
  it("cocher une case avec un jeu étendu actif fait perdre ce jeu (comportement d'origine)", () => {
    const out = toggleCheck(
      { config: { ...DEFAULT_CONFIG, tokens: ["all_unicode"] }, activeSet: "all_unicode" },
      "lower",
    );
    expect(out.activeSet).toBeNull();
    expect(out.config.tokens).toEqual([
      "uppercase",
      "numbers",
      "basic_symbols",
      "advanced_symbols",
    ]);
  });
});

describe("selectSet (handleSetChange, l.488-523)", () => {
  // Référence recopiée de l'oracle.
  const oracleSetChange = (config: Config, activeSet: ActiveSet | null, setId: string) => {
    if (setId === activeSet) {
      return {
        activeSet: null,
        config: {
          ...config,
          lower: true,
          upper: true,
          numbers: true,
          basic: true,
          advanced: true,
          tokens: ["lowercase", "uppercase", "numbers", "basic_symbols", "advanced_symbols"],
          standardCharsetDisabled: false,
          ensureMinAscii: false,
        },
      };
    }
    const SETS: Record<string, string[]> = Object.fromEntries(SETS_ORDER.map((s) => [s, [s]]));
    const newConfig = {
      ...config,
      tokens: SETS[setId] ? SETS[setId] : config.tokens,
      standardCharsetDisabled: false,
    };
    if (!["emojis", "all_unicode"].includes(setId)) newConfig.ensureMinAscii = false;
    if (setId && (SETS_ORDER as readonly string[]).includes(setId)) {
      newConfig.lower = true;
      newConfig.upper = true;
      newConfig.numbers = true;
      newConfig.basic = true;
      newConfig.advanced = true;
    }
    return { config: newConfig, activeSet: setId };
  };
  it("identique à l'oracle pour chaque jeu, depuis chaque jeu actif", () => {
    const base: Config = {
      ...DEFAULT_CONFIG,
      ensureMinAscii: true,
      standardCharsetDisabled: true,
      lower: false,
      customCharset: "xy",
    };
    for (const active of ALL_SETS)
      for (const setId of ["ascii", ...SETS_ORDER] as ActiveSet[])
        expect(selectSet({ config: base, activeSet: active }, setId)).toEqual(
          oracleSetChange(base, active, setId),
        );
  });
  it("recliquer sur le jeu actif désélectionne et revient aux 5 cases", () => {
    const first = selectSet({ config: DEFAULT_CONFIG, activeSet: null }, "emojis");
    expect(first.activeSet).toBe("emojis");
    expect(first.config.tokens).toEqual(["emojis"]);
    const second = selectSet(first, "emojis");
    expect(second.activeSet).toBeNull();
    expect(second.config.tokens).toEqual(DEFAULT_CONFIG.tokens);
    expect(second.config.ensureMinAscii).toBe(false);
  });
  it("Garantir ASCII est coupé sauf pour Emojis et Tout Unicode", () => {
    const base = { ...DEFAULT_CONFIG, ensureMinAscii: true };
    expect(selectSet({ config: base, activeSet: null }, "emojis").config.ensureMinAscii).toBe(true);
    expect(selectSet({ config: base, activeSet: null }, "all_unicode").config.ensureMinAscii).toBe(
      true,
    );
    expect(selectSet({ config: base, activeSet: null }, "symbols_set").config.ensureMinAscii).toBe(
      false,
    );
  });
  it("réactive le jeu standard et ne touche pas au mode octets", () => {
    const out = selectSet(
      { config: { ...DEFAULT_CONFIG, standardCharsetDisabled: true }, activeSet: null },
      "symbols_set",
    );
    expect(out.config.standardCharsetDisabled).toBe(false);
    expect(out.config.targetByteSize).toBe(72);
  });
});

describe("resetConfig (l.634-639)", () => {
  it("remet DEFAULT_CONFIG et le jeu ascii", () => {
    expect(resetConfig()).toEqual({ config: DEFAULT_CONFIG, activeSet: "ascii" });
  });
});

describe("longueur et maximum (l.549-581)", () => {
  // Références recopiées de l'oracle (setConfig(prev => ...)).
  const oracleMax = (config: Config, raw: string) => {
    let val = Number.parseInt(raw, 10);
    if (!Number.isNaN(val) && val > 0) {
      if (config.ensureCommon && val < 4) val = 4;
      let newLen = Math.min(config.length, val);
      if (config.ensureCommon && newLen < 4) newLen = 4;
      return { ...config, maxPossible: val, length: newLen, targetByteSize: null };
    }
    return config;
  };
  const oracleLength = (config: Config, raw: string) => {
    let val = Number.parseInt(raw, 10);
    if (!Number.isNaN(val) && val > 0) {
      if (config.ensureCommon && val < 4) val = 4;
      const newMax = Math.max(config.maxPossible, val);
      return { ...config, length: val, maxPossible: newMax, targetByteSize: null };
    }
    return config;
  };
  const inputs = [
    "1",
    "2",
    "3",
    "4",
    "5",
    "12",
    "50",
    "128",
    "129",
    "300",
    "0",
    "-4",
    "abc",
    "",
    "12abc",
    " 7",
    "3.9",
  ];
  it("editMax et editLength = oracle sur une grille de saisies et d'états", () => {
    for (const ensureCommon of [true, false])
      for (const length of [1, 4, 30, 128, 200])
        for (const maxPossible of [4, 50, 128])
          for (const targetByteSize of [null, 72]) {
            const config: Config = {
              ...DEFAULT_CONFIG,
              ensureCommon,
              length,
              maxPossible,
              targetByteSize,
            };
            for (const raw of inputs) {
              expect(editMax(config, raw)).toEqual(oracleMax(config, raw));
              expect(editLength(config, raw)).toEqual(oracleLength(config, raw));
            }
          }
  });
  it("max relevé quand la longueur le dépasse", () => {
    const out = editLength({ ...DEFAULT_CONFIG, length: 30, maxPossible: 40 }, "90");
    expect(out.length).toBe(90);
    expect(out.maxPossible).toBe(90);
  });
  it("longueur réduite quand le max passe dessous", () => {
    const out = editMax({ ...DEFAULT_CONFIG, length: 60, maxPossible: 128 }, "20");
    expect(out.maxPossible).toBe(20);
    expect(out.length).toBe(20);
  });
  it("sortie du mode octets par les deux éditions", () => {
    expect(editLength(DEFAULT_CONFIG, "10").targetByteSize).toBeNull();
    expect(editMax(DEFAULT_CONFIG, "100").targetByteSize).toBeNull();
  });
  it("minimum 4 avec la compatibilité, entier > 0 sinon inchangé", () => {
    expect(editLength({ ...DEFAULT_CONFIG, ensureCommon: true }, "2").length).toBe(4);
    expect(editLength({ ...DEFAULT_CONFIG, ensureCommon: false }, "2").length).toBe(2);
    const same = { ...DEFAULT_CONFIG };
    expect(editLength(same, "0")).toBe(same);
    expect(editLength(same, "x")).toBe(same);
    expect(editMax(same, "-3")).toBe(same);
  });
  it("accepte aussi un nombre", () => {
    expect(editLength(DEFAULT_CONFIG, 33).length).toBe(33);
  });
  it("cible en octets : entier > 0 active le mode octets (EntropyMeter.jsx:130-134)", () => {
    expect(setByteTarget({ ...DEFAULT_CONFIG, targetByteSize: null }, "40").targetByteSize).toBe(
      40,
    );
    const same = { ...DEFAULT_CONFIG, targetByteSize: null };
    expect(setByteTarget(same, "0")).toBe(same);
    expect(setByteTarget(same, "abc")).toBe(same);
    expect(limitToBcrypt(same).targetByteSize).toBe(72);
  });
});

describe("curseur (l.1532-1544)", () => {
  it("bornes : min 4 si compatibilité, sinon 1 ; max = maxPossible", () => {
    expect(sliderBounds({ ensureCommon: true, maxPossible: 90 })).toEqual({ min: 4, max: 90 });
    expect(sliderBounds({ ensureCommon: false, maxPossible: 90 })).toEqual({ min: 1, max: 90 });
  });
  it("glisser en mode octets repasse en mode longueur ; en mode longueur rien ne bouge", () => {
    expect(sliderDrag(DEFAULT_CONFIG, 33)).toMatchObject({ length: 33, targetByteSize: null });
    const lengthMode = { ...DEFAULT_CONFIG, targetByteSize: null };
    expect(sliderDrag(lengthMode, 33)).toBe(lengthMode);
  });
  it("le relâchement valide la longueur en mode longueur", () => {
    expect(sliderRelease(DEFAULT_CONFIG, 20)).toMatchObject({ length: 20, targetByteSize: null });
  });
  it("activer la compatibilité remonte une longueur sous 4 (l.1764-1768)", () => {
    expect(
      setEnsureCommon({ ...DEFAULT_CONFIG, ensureCommon: false, length: 2 }, true).length,
    ).toBe(4);
    expect(
      setEnsureCommon({ ...DEFAULT_CONFIG, ensureCommon: true, length: 2 }, false).length,
    ).toBe(2);
    expect(setEnsureCommon({ ...DEFAULT_CONFIG, length: 30 }, true).length).toBe(30);
  });
  it("surprise : max < 4 sans compatibilité, puis compatibilité, donne un curseur min 4 > max (Q15)", () => {
    const c = setEnsureCommon(editMax({ ...DEFAULT_CONFIG, ensureCommon: false }, "2"), true);
    const { min, max } = sliderBounds(c);
    expect(c.maxPossible).toBe(2);
    expect(min).toBeGreaterThan(max);
    expect(c.length).toBe(4);
  });
});

describe("longueur aléatoire (passwordGen.js:333-343)", () => {
  const oracle = (length: number, dev: number, randomize: boolean) => {
    let actualLength = length;
    let lo = length;
    if (randomize && dev > 0) {
      const minLen = Math.floor(length * (1 - dev / 100));
      const safeMin = Math.max(1, minLen);
      const range = length - safeMin + 1;
      if (range > 0) {
        lo = safeMin;
        actualLength = safeMin + range - 1;
      }
    }
    return { min: lo, max: actualLength };
  };
  it("plage [floor(L(1-d)), L] pour toute la grille, dont les flottants limites", () => {
    for (let length = 1; length <= 300; length++)
      for (const dev of [0, 1, 5, 7, 10, 15, 33, 50, 99, 100])
        for (const on of [true, false])
          expect(randomLengthRange(length, dev, on)).toEqual(oracle(length, dev, on));
  });
  it("exemple de l'oracle : 100 et 5 % donnent [95, 100]", () => {
    expect(randomLengthRange(100, 5, true)).toEqual({ min: 95, max: 100 });
    expect(randomLengthRange(100, 5, false)).toEqual({ min: 100, max: 100 });
    expect(randomLengthRange(100, 0, true)).toEqual({ min: 100, max: 100 });
    expect(randomLengthRange(3, 100, true)).toEqual({ min: 1, max: 3 });
  });
});

describe("pourcentages et jeu personnalisé", () => {
  it("editPercent : entier de 0 à 100, sinon inchangé (l.1715-1721, 1866-1872, 1972-1978)", () => {
    for (const field of ["lengthDeviation", "minAsciiPercent", "customWeight"] as const) {
      expect(editPercent(DEFAULT_CONFIG, field, "0")[field]).toBe(0);
      expect(editPercent(DEFAULT_CONFIG, field, "100")[field]).toBe(100);
      expect(editPercent(DEFAULT_CONFIG, field, "42")[field]).toBe(42);
      const same = { ...DEFAULT_CONFIG };
      expect(editPercent(same, field, "101")).toBe(same);
      expect(editPercent(same, field, "-1")).toBe(same);
      expect(editPercent(same, field, "x")).toBe(same);
    }
  });
  it("saisie du jeu personnalisé : non vide désactive le standard, vide remet tout à zéro (l.1911-1925)", () => {
    const filled = editCustomCharset(DEFAULT_CONFIG, "ñç");
    expect(filled).toMatchObject({ customCharset: "ñç", standardCharsetDisabled: true });
    const withWeight = { ...filled, standardCharsetDisabled: false, customWeight: 30 };
    expect(editCustomCharset(withWeight, "")).toMatchObject({
      customCharset: "",
      standardCharsetDisabled: false,
      customWeight: 0,
    });
  });
  it("interrupteur du jeu standard : l'éteindre efface le jeu actif (l.1940-1946)", () => {
    const state: ConfigState = { config: DEFAULT_CONFIG, activeSet: "emojis" };
    expect(setStandardCharsetEnabled(state, false)).toEqual({
      config: { ...DEFAULT_CONFIG, standardCharsetDisabled: true },
      activeSet: null,
    });
    expect(setStandardCharsetEnabled(state, true).activeSet).toBe("emojis");
  });
  it("poids : 5 à l'allumage, 0 à l'extinction, affichage 5 si nul (l.1956, 1967)", () => {
    expect(setCustomWeightEnabled(DEFAULT_CONFIG, true).customWeight).toBe(5);
    expect(
      setCustomWeightEnabled({ ...DEFAULT_CONFIG, customWeight: 40 }, false).customWeight,
    ).toBe(0);
    expect(displayedCustomWeight({ customWeight: 0 })).toBe(5);
    expect(displayedCustomWeight({ customWeight: 40 })).toBe(40);
  });
  it("mode « Ajouter des caractères » (l.1897)", () => {
    expect(isAddingCharsMode({ customCharset: "a", standardCharsetDisabled: false })).toBe(true);
    expect(isAddingCharsMode({ customCharset: "a", standardCharsetDisabled: true })).toBe(false);
    expect(isAddingCharsMode({ customCharset: "", standardCharsetDisabled: false })).toBe(false);
  });
});

describe("conflits obligatoires et interdits (l.459-464, 2021, 2075)", () => {
  // Référence recopiée de getConflictChars.
  const oracle = (include: string, exclude: string) => {
    if (!include || !exclude) return [];
    const includeSet = new Set(include);
    const excludeSet = new Set(exclude);
    return [...includeSet].filter((x) => excludeSet.has(x));
  };
  it("identique à l'oracle", () => {
    const cases: [string, string][] = [
      ["", ""],
      ["abc", ""],
      ["", "abc"],
      ["abc", "cde"],
      ["aab", "aab"],
      ["@ö5", "5ö"],
      ["a😀b", "😀"],
      ["abc", "xyz"],
    ];
    for (const [i, e] of cases) expect(findConflictChars(i, e)).toEqual(oracle(i, e));
  });
  it("supprime le doublon côté obligatoires puis côté interdits", () => {
    const c = { ...DEFAULT_CONFIG, include: "abc", exclude: "cd" };
    expect(findConflictChars(c.include, c.exclude)).toEqual(["c"]);
    expect(removeConflictFromInclude(c).include).toBe("ab");
    expect(removeConflictFromExclude(c).exclude).toBe("d");
    const fixed = removeConflictFromInclude(c);
    expect(findConflictChars(fixed.include, fixed.exclude)).toEqual([]);
  });
  it("surprise (Q14) : un emoji en conflit n'est pas retiré, le découpage est par unité UTF-16", () => {
    const c = { ...DEFAULT_CONFIG, include: "a😀", exclude: "😀" };
    expect(findConflictChars(c.include, c.exclude)).toEqual(["😀"]);
    expect(removeConflictFromInclude(c).include).toBe("a😀");
    expect(findConflictChars(removeConflictFromInclude(c).include, c.exclude)).toEqual(["😀"]);
  });
});

describe("activeGroups (l.431-436)", () => {
  it("symboles : basiques prioritaires, sinon avancés, sinon false", () => {
    const oracle = (c: Pick<Config, "lower" | "upper" | "numbers" | "basic" | "advanced">) => ({
      lower: c.lower,
      upper: c.upper,
      numbers: c.numbers,
      symbols: c.basic ? ["basic"] : c.advanced ? ["advanced"] : false,
    });
    for (let mask = 0; mask < 32; mask++) {
      const c = {
        lower: !!(mask & 1),
        upper: !!(mask & 2),
        numbers: !!(mask & 4),
        basic: !!(mask & 8),
        advanced: !!(mask & 16),
      };
      expect(buildActiveGroups(c)).toEqual(oracle(c));
    }
  });
});

describe("surprise (Q16) : plancher flottant de la longueur aléatoire", () => {
  it("L*(1-d/100) tombe parfois sous l'entier exact : 10 et 80 % donnent un minimum de 1 et non 2", () => {
    expect(randomLengthRange(10, 80, true).min).toBe(1);
    expect(Math.floor((10 * (100 - 80)) / 100)).toBe(2);
    expect(randomLengthRange(5, 80, true).min).toBe(1);
  });
});

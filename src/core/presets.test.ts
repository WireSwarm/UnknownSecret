import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type ActiveSet, type Config, DEFAULT_CONFIG, parseConfig, SETS_ORDER } from "./config";
import { legacyDefaultConfig, legacyPath } from "./legacy-oracle";
import {
  advanceClearConfirm,
  applyPreset,
  buildDefaultPresets,
  CLEAR_CONFIRM_RESET_MS,
  computeConfigDiff,
  DEFAULT_PRESETS,
  defaultPresetId,
  deletePreset,
  EXPORT_FILENAME,
  ExchangeFileSchema,
  exportPresets,
  findActivePresetId,
  importedPresetId,
  type Preset,
  parseImport,
  planImport,
  readPresets,
  rebuildConfig,
  resolveImport,
  saveCurrentAsPreset,
  savedPresetId,
  serializePresets,
} from "./presets";

const DEFAULT = DEFAULT_CONFIG as Record<string, unknown>;

/** Préréglage de test avec une configuration variée. */
function preset(
  id: number,
  name: string,
  over: Partial<Config> = {},
  activeSet: ActiveSet | null = null,
): Preset {
  return { id, name, activeSet, config: parseConfig({ ...DEFAULT_CONFIG, ...over }) };
}

// Référence recopiée de l'oracle : exportPresets, GeneratorPanel.jsx:642-670.
function oracleExport(
  presets: { name: string; activeSet: unknown; config: Record<string, unknown> }[],
): string {
  const dataToExport = presets.map((p) => {
    const configDiff: Record<string, unknown> = {};
    Object.keys(p.config).forEach((key) => {
      const isArray = Array.isArray(p.config[key]) && Array.isArray(DEFAULT[key]);
      const areValuesDifferent = isArray
        ? JSON.stringify(p.config[key]) !== JSON.stringify(DEFAULT[key])
        : p.config[key] !== DEFAULT[key];
      if (areValuesDifferent) configDiff[key] = p.config[key];
    });
    return { name: p.name, activeSet: p.activeSet, configDiff };
  });
  return JSON.stringify(dataToExport, null, 2);
}

const SAMPLES: Preset[] = [
  preset(1, "Défaut"),
  preset(2, "Court", { length: 12, targetByteSize: null, maxPossible: 40 }),
  preset(
    3,
    "Octets",
    { targetByteSize: 30, tokens: ["lowercase", "numbers"], lower: true, upper: false },
    null,
  ),
  preset(
    4,
    "Unicode",
    { tokens: ["all_unicode"], exclude: "\\<>", randomLength: true, lengthDeviation: 10 },
    "all_unicode",
  ),
  preset(
    5,
    "Perso",
    {
      customCharset: "ñç😀",
      standardCharsetDisabled: true,
      include: "@ö5",
      customWeight: 25,
      isPostQuantum: true,
    },
    "emojis",
  ),
  preset(6, "ASCII", {}, "ascii"),
];

describe("export (GeneratorPanel.jsx:642-670)", () => {
  it("nom du fichier d'échange", () => {
    expect(EXPORT_FILENAME).toBe("unknown_secret_presets.json");
  });
  it("chaîne JSON identique à celle de l'oracle, préréglage par préréglage et en liste", () => {
    for (const p of SAMPLES) expect(exportPresets([p])).toBe(oracleExport([p]));
    expect(exportPresets(SAMPLES)).toBe(oracleExport(SAMPLES));
  });
  it("liste vide : []", () => {
    expect(exportPresets([])).toBe(oracleExport([]));
    expect(exportPresets([])).toBe("[]");
  });
  it("mêmes clés dans le même ordre, indentation de 2 espaces, pas de retour final", () => {
    const out = exportPresets([SAMPLES[1] as Preset]);
    expect(
      out.startsWith('[\n  {\n    "name": "Court",\n    "activeSet": null,\n    "configDiff": {'),
    ).toBe(true);
    expect(out.endsWith("}\n]")).toBe(true);
    expect(Object.keys(JSON.parse(out)[0])).toEqual(["name", "activeSet", "configDiff"]);
  });
  it("configDiff ne garde que les clés différentes, tableaux comparés par JSON", () => {
    expect(computeConfigDiff(DEFAULT_CONFIG)).toEqual({});
    expect(computeConfigDiff({ ...DEFAULT_CONFIG, tokens: ["a"] })).toEqual({ tokens: ["a"] });
    expect(computeConfigDiff({ ...DEFAULT_CONFIG, tokens: [...DEFAULT_CONFIG.tokens] })).toEqual(
      {},
    );
    expect(Object.keys(computeConfigDiff(SAMPLES[4]?.config as Config))).toEqual([
      "include",
      "customCharset",
      "standardCharsetDisabled",
      "customWeight",
      "isPostQuantum",
    ]);
  });
  it("le fichier produit passe le schéma d'échange", () => {
    expect(ExchangeFileSchema.safeParse(JSON.parse(exportPresets(SAMPLES))).success).toBe(true);
  });
});

// Référence recopiée de l'oracle : processImportFile, GeneratorPanel.jsx:671-701.
function oracleImport(text: string, presets: { name: string }[]) {
  const importedData = JSON.parse(text);
  if (!Array.isArray(importedData)) throw new Error("Invalid format");
  const newPresets = importedData.map((item, i) => ({
    id: i + 0.5,
    name: item.name,
    activeSet: item.activeSet,
    config: { ...DEFAULT_CONFIG, ...item.configDiff },
  }));
  const existingNames = new Set(presets.map((p) => p.name.toLowerCase()));
  const duplicates = newPresets.filter((p) => existingNames.has(p.name.toLowerCase()));
  const newOnly = newPresets.filter((p) => !existingNames.has(p.name.toLowerCase()));
  return { duplicates, newOnly, all: newPresets };
}

describe("import (GeneratorPanel.jsx:671-725)", () => {
  let n = 0;
  const makeId = () => {
    n += 1;
    return n - 0.5;
  };
  const reset = () => {
    n = 0;
  };

  it("aller-retour export puis import : mêmes préréglages", () => {
    reset();
    const res = parseImport(exportPresets(SAMPLES), makeId);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value.map((p) => [p.name, p.activeSet, p.config])).toEqual(
      SAMPLES.map((p) => [p.name, p.activeSet, p.config]),
    );
  });
  it("tolère ce que l'oracle tolère : clés en trop, configDiff ou activeSet absents", () => {
    reset();
    const res = parseImport(
      JSON.stringify([{ name: "A" }, { name: "B", configDiff: { length: 9, zzz: 1 }, extra: 1 }]),
      makeId,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.value[0]?.config).toEqual(DEFAULT_CONFIG);
    expect(res.value[0]?.activeSet).toBeNull();
    expect(res.value[1]?.config.length).toBe(9);
    expect("zzz" in (res.value[1]?.config ?? {})).toBe(false);
  });
  it("le configDiff reconstruit vaut { ...DEFAULT_CONFIG, ...configDiff } (même ordre de clés)", () => {
    const diff = { length: 7, targetByteSize: null, tokens: ["emojis"] };
    expect(JSON.stringify(rebuildConfig(diff))).toBe(
      JSON.stringify({ ...legacyDefaultConfig(), ...diff }),
    );
  });
  it("champ de configDiff invalide = défaut", () => {
    expect(rebuildConfig({ length: "x", exclude: 3 }).length).toBe(50);
    expect(rebuildConfig(null)).toEqual(DEFAULT_CONFIG);
    expect(rebuildConfig([1, 2])).toEqual(DEFAULT_CONFIG);
  });
  it("erreurs typées là où l'oracle levait une exception", () => {
    expect(parseImport("{pas json", makeId)).toEqual({
      ok: false,
      error: { code: "invalid_json" },
    });
    expect(parseImport('{"name":"x"}', makeId)).toEqual({
      ok: false,
      error: { code: "not_array" },
    });
    expect(parseImport("42", makeId)).toEqual({ ok: false, error: { code: "not_array" } });
    expect(parseImport("[{}]", makeId)).toEqual({
      ok: false,
      error: { code: "invalid_entry", index: 0 },
    });
    expect(parseImport('[{"name":"ok"},null]', makeId)).toEqual({
      ok: false,
      error: { code: "invalid_entry", index: 1 },
    });
    expect(parseImport('[{"name":5}]', makeId)).toEqual({
      ok: false,
      error: { code: "invalid_entry", index: 0 },
    });
    expect(parseImport('["texte"]', makeId)).toEqual({
      ok: false,
      error: { code: "invalid_entry", index: 0 },
    });
    for (const bad of ["{pas json", '{"a":1}', "[{}]", '[{"name":5}]', "[null]"]) {
      expect(() => oracleImport(bad, [])).toThrow();
    }
  });
  it("un nom vide ou en double dans le fichier est accepté, comme l'oracle", () => {
    reset();
    const res = parseImport('[{"name":""},{"name":"x"},{"name":"x"}]', makeId);
    expect(res.ok && res.value.map((p) => p.name)).toEqual(["", "x", "x"]);
  });
  it("génération des ids", () => {
    expect(savedPresetId(1700000000000)).toBe(1700000000000);
    expect(importedPresetId(1700000000000, 0.25)).toBe(1700000000000.25);
  });

  const existing = [preset(10, "Alpha"), preset(11, "beta")];
  const file = JSON.stringify([
    { name: "ALPHA", activeSet: null, configDiff: { length: 8 } },
    { name: "Gamma", activeSet: "ascii", configDiff: {} },
    { name: "BETA", activeSet: null, configDiff: { length: 9 } },
    { name: "Delta", activeSet: null, configDiff: {} },
  ]);
  it("sans doublon : tout est ajouté", () => {
    reset();
    const res = parseImport('[{"name":"Nouveau"}]', makeId);
    if (!res.ok) throw new Error("import");
    const plan = planImport(existing, res.value);
    expect(plan.kind).toBe("direct");
    if (plan.kind === "direct")
      expect(plan.presets.map((p) => p.name)).toEqual(["Alpha", "beta", "Nouveau"]);
  });
  it("doublons sans casse, comme l'oracle (existants seulement)", () => {
    reset();
    const res = parseImport(file, makeId);
    if (!res.ok) throw new Error("import");
    const plan = planImport(existing, res.value);
    const oracle = oracleImport(file, existing);
    expect(plan.kind).toBe("conflict");
    if (plan.kind !== "conflict") return;
    expect(plan.duplicates.map((p) => p.name)).toEqual(oracle.duplicates.map((p) => p.name));
    expect(plan.newOnly.map((p) => p.name)).toEqual(oracle.newOnly.map((p) => p.name));
    expect(plan.all).toHaveLength(4);
    expect(plan.duplicates.map((p) => p.name)).toEqual(["ALPHA", "BETA"]);
  });
  it("issue Écraser : [...restants, ...doublons, ...nouveaux] (l.702-713)", () => {
    reset();
    const res = parseImport(file, makeId);
    if (!res.ok) throw new Error("import");
    const plan = planImport(existing, res.value);
    if (plan.kind !== "conflict") throw new Error("conflit attendu");
    const out = resolveImport(existing, plan, "overwrite");
    expect(out.map((p) => p.name)).toEqual(["ALPHA", "BETA", "Gamma", "Delta"]);
    expect(out[0]?.config.length).toBe(8);
    // Référence de l'oracle.
    const o = oracleImport(file, existing);
    const duplicateNames = new Set(o.duplicates.map((d) => d.name.toLowerCase()));
    const filtered = existing.filter((p) => !duplicateNames.has(p.name.toLowerCase()));
    expect(out.map((p) => p.name)).toEqual(
      [...filtered, ...o.duplicates, ...o.newOnly].map((p) => p.name),
    );
  });
  it("issue Ignorer : seuls les nouveaux sont ajoutés (l.714-722)", () => {
    reset();
    const res = parseImport(file, makeId);
    if (!res.ok) throw new Error("import");
    const plan = planImport(existing, res.value);
    if (plan.kind !== "conflict") throw new Error("conflit attendu");
    expect(resolveImport(existing, plan, "skip").map((p) => p.name)).toEqual([
      "Alpha",
      "beta",
      "Gamma",
      "Delta",
    ]);
    const dupOnly = parseImport('[{"name":"alpha"}]', makeId);
    if (!dupOnly.ok) throw new Error("import");
    const onlyDup = planImport(existing, dupOnly.value);
    if (onlyDup.kind !== "conflict") throw new Error("conflit attendu");
    expect(resolveImport(existing, onlyDup, "skip")).toEqual(existing);
  });
  it("issue Annuler (fond ou croix) : rien ne change (l.723)", () => {
    reset();
    const res = parseImport(file, makeId);
    if (!res.ok) throw new Error("import");
    const plan = planImport(existing, res.value);
    if (plan.kind !== "conflict") throw new Error("conflit attendu");
    expect(resolveImport(existing, plan, "cancel")).toEqual(existing);
  });
});

describe("enregistrement, suppression, effacement, application", () => {
  it("sauvegarde : nom rogné, ajout en fin, nom vide ignoré (l.583-594)", () => {
    const base = [preset(1, "A")];
    const out = saveCurrentAsPreset(base, "  Mon profil  ", DEFAULT_CONFIG, "ascii", 99);
    expect(out.created?.name).toBe("Mon profil");
    expect(out.presets.map((p) => p.id)).toEqual([1, 99]);
    expect(out.created?.activeSet).toBe("ascii");
    const empty = saveCurrentAsPreset(base, "   ", DEFAULT_CONFIG, null, 100);
    expect(empty.created).toBeNull();
    expect(empty.presets).toEqual(base);
  });
  it("suppression par id (l.615-619)", () => {
    expect(deletePreset([preset(1, "A"), preset(2, "B")], 1).map((p) => p.name)).toEqual(["B"]);
  });
  it("triple confirmation : Effacer, Sûr ?, VRAIMENT ?, puis efface (l.620-633)", () => {
    expect(CLEAR_CONFIRM_RESET_MS).toBe(3000);
    expect(advanceClearConfirm(0)).toEqual({ level: 1, cleared: false });
    expect(advanceClearConfirm(1)).toEqual({ level: 2, cleared: false });
    expect(advanceClearConfirm(2)).toEqual({ level: 0, cleared: true });
  });
  it("applyPreset resynchronise les cases depuis les jetons (l.596-614)", () => {
    const basic = DEFAULT_PRESETS.find((p) => p.name === "Basic") as Preset;
    const applied = applyPreset(basic);
    expect(applied.config.advanced).toBe(false);
    expect(applied.config.basic).toBe(true);
    expect(applied.activeSet).toBeNull();
    const full = applyPreset(DEFAULT_PRESETS.find((p) => p.name === "Full") as Preset);
    expect(full.config).toMatchObject({
      lower: true,
      upper: true,
      numbers: true,
      basic: true,
      advanced: true,
    });
  });
  it("stockage : aller-retour, entrées invalides écartées, illisible = liste vide (l.134-141)", () => {
    expect(readPresets(serializePresets(SAMPLES))).toEqual(SAMPLES);
    expect(readPresets(null)).toEqual([]);
    expect(readPresets("pas du json")).toEqual([]);
    expect(readPresets('{"a":1}')).toEqual([]);
    const mixed = JSON.stringify([
      { id: 1, name: "ok", config: { length: 9 }, activeSet: "zzz" },
      { id: 2 },
      null,
      { name: "sans id" },
    ]);
    const out = readPresets(mixed);
    expect(out).toHaveLength(1);
    expect(out[0]?.config.length).toBe(9);
    expect(out[0]?.activeSet).toBeNull();
  });
  it("accepte les ids texte comme numériques", () => {
    expect(
      readPresets(JSON.stringify([{ id: "def_x", name: "n", config: {}, activeSet: null }]))[0]?.id,
    ).toBe("def_x");
  });
});

describe("préréglages par défaut (GeneratorPanel.jsx:260-277)", () => {
  it("defaults.json est identique à celui de l'oracle", () => {
    const mine = readFileSync(new URL("./data/defaults.json", import.meta.url), "utf8");
    expect(mine).toBe(readFileSync(legacyPath("data/default_presets/defaults.json"), "utf8"));
  });
  it("ids, noms, jeux et configurations comme l'oracle", () => {
    const raw = JSON.parse(
      readFileSync(legacyPath("data/default_presets/defaults.json"), "utf8"),
    ) as {
      name: string;
      activeSet: string | null;
      configDiff: Record<string, unknown>;
    }[];
    const oracle = raw.map((p) => ({
      id: `def_${p.name.toLowerCase().replace(/[^a-z0-9]/g, "_")}`,
      name: p.name,
      activeSet: p.activeSet,
      config: { ...DEFAULT_CONFIG, ...p.configDiff },
    }));
    expect(DEFAULT_PRESETS.map((p) => p.id)).toEqual(["def_basic", "def_extended", "def_full"]);
    expect(JSON.stringify(DEFAULT_PRESETS)).toBe(JSON.stringify(oracle));
  });
  it("Basic, Extended et Full", () => {
    const [basic, extended, full] = DEFAULT_PRESETS;
    expect(basic?.config).toMatchObject({
      length: 32,
      maxPossible: 72,
      targetByteSize: null,
      advanced: false,
    });
    expect(basic?.config.tokens).toEqual(["lowercase", "uppercase", "numbers", "basic_symbols"]);
    expect(extended?.activeSet).toBe("ascii");
    expect(extended?.config).toEqual(DEFAULT_CONFIG);
    expect(full?.config).toMatchObject({
      length: 256,
      maxPossible: 1000,
      randomLength: true,
      exclude: "\\<>",
      targetByteSize: null,
      tokens: ["all_unicode"],
    });
    expect(full?.activeSet).toBe("all_unicode");
  });
  it("defaultPresetId remplace tout hors a-z0-9", () => {
    expect(defaultPresetId("Mon Profil-2")).toBe("def_mon_profil_2");
    expect(buildDefaultPresets([{ name: "X Y", activeSet: null, configDiff: {} }])[0]?.id).toBe(
      "def_x_y",
    );
  });
});

describe("détection du préréglage actif (GeneratorPanel.jsx:171-178)", () => {
  // Référence recopiée de l'oracle, avec la comparaison JSON.stringify.
  const oracleActive = (all: Preset[], config: Config, activeSet: ActiveSet | null) => {
    const m = all.find(
      (p) => p.activeSet === activeSet && JSON.stringify(p.config) === JSON.stringify(config),
    );
    return m ? m.id : null;
  };
  const user = [...SAMPLES];
  it("même résultat que l'oracle sur tous les préréglages, jeux et configurations d'essai", () => {
    const configs: Config[] = [
      DEFAULT_CONFIG,
      ...[...DEFAULT_PRESETS, ...user].map((p) => p.config),
      { ...DEFAULT_CONFIG, length: 51 },
      { ...DEFAULT_CONFIG, targetByteSize: null },
    ];
    const sets: (ActiveSet | null)[] = [null, "ascii", ...SETS_ORDER];
    for (const config of configs)
      for (const activeSet of sets)
        expect(findActivePresetId(DEFAULT_PRESETS, user, config, activeSet)).toBe(
          oracleActive([...DEFAULT_PRESETS, ...user], config, activeSet),
        );
  });
  it("premier lancement : rien n'est allumé, Extended compris (Q6)", () => {
    expect(findActivePresetId(DEFAULT_PRESETS, [], DEFAULT_CONFIG, null)).toBeNull();
  });
  it("après Réinitialiser (jeu ascii) : Extended s'allume", () => {
    expect(findActivePresetId(DEFAULT_PRESETS, [], DEFAULT_CONFIG, "ascii")).toBe("def_extended");
  });
  it("applyPreset puis détection : Basic et Full se retrouvent", () => {
    for (const name of ["Basic", "Full"]) {
      const p = DEFAULT_PRESETS.find((d) => d.name === name) as Preset;
      const applied = applyPreset(p);
      expect(findActivePresetId(DEFAULT_PRESETS, [], applied.config, applied.activeSet)).toBe(p.id);
    }
  });
  it("les préréglages par défaut passent avant ceux de l'utilisateur", () => {
    const twin: Preset = { ...(DEFAULT_PRESETS[1] as Preset), id: 5 };
    expect(findActivePresetId(DEFAULT_PRESETS, [twin], DEFAULT_CONFIG, "ascii")).toBe(
      "def_extended",
    );
  });
  it("indépendant de l'ordre des clés (comparaison de valeurs)", () => {
    const reordered = Object.fromEntries(Object.entries(DEFAULT_CONFIG).reverse()) as Config;
    expect(findActivePresetId(DEFAULT_PRESETS, [], reordered, "ascii")).toBe("def_extended");
  });
});

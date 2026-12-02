// Rôle : panneau « Configuration » (parité P28 à P38), reproduction fidèle de l'origine : longueur et curseur, groupe ASCII, jeux de caractères, options, avancé, popovers d'aide.
// Contrainte : toute la logique vient de `src/core/config.ts` et du magasin (qui régénère à chaque changement de configuration) ; couleurs par tokens, dimensions de l'origine nommées dans `src/app/styles.css` ; tout changement passe par le magasin.
import { useEffect, useMemo, useState } from "react";

import {
  ASCII_CHECKS,
  ASCII_GROUP_APPLE_STAGE,
  CHECK_CHAR_COUNTS,
  type CheckField,
  type Config,
  canGuaranteeAscii,
  displayedCustomWeight,
  editCustomCharset,
  editLength,
  editMax,
  editPercent,
  findConflictChars,
  formatSetPercent,
  getCharsetSizes,
  isAddingCharsMode,
  isNestedSet,
  type NestedSet,
  type PercentField,
  removeConflictFromExclude,
  removeConflictFromInclude,
  resetConfig,
  SET_APPLE_STAGE,
  SETS_ORDER,
  selectSet,
  setCustomWeightEnabled,
  setEnsureCommon,
  setHighlight,
  setStandardCharsetEnabled,
  sliderBounds,
  sliderDrag,
  sliderRelease,
  toggleCheck,
} from "@/core";
import { type TFunction, useT } from "../i18n";
import { AppleIcon, Icon } from "../icons";
import { useApp } from "../store";
import {
  actualLength,
  isCommit,
  reversed,
  setAppearance,
  sizeTooltip,
  sliderLengthAfterGeneration,
} from "./config-logic";
import { CfgCheck, CfgField, CfgHelp, CfgSlider, CfgToggle } from "./config-parts";

const CHECK_IDS: Record<CheckField, { id: string; label: Parameters<TFunction>[0] }> = {
  lower: { id: "chk-lower", label: "lowercase" },
  upper: { id: "chk-upper", label: "uppercase" },
  numbers: { id: "chk-numbers", label: "numbers" },
  basic: { id: "chk-basic", label: "basic_symbols" },
  advanced: { id: "chk-advanced", label: "advanced_symbols" },
};

/** Pourcentage éditable au clic (longueur aléatoire, ASCII garanti, poids du jeu perso) : champ en place, validé à Entrée ou à la perte de focus. */
function PercentEditor(props: {
  value: number;
  title: string;
  editing: boolean;
  setEditing: (editing: boolean) => void;
  onCommit: (raw: string) => void;
  initial?: number;
}) {
  const { value, title, editing, setEditing, onCommit } = props;
  return editing ? (
    <input
      // biome-ignore lint/a11y/noAutofocus: le champ n'apparaît qu'après le clic sur le pourcentage, comme à l'origine.
      autoFocus
      aria-label={title}
      className="cfg-ghost-input cfg-ghost-percent"
      defaultValue={props.initial ?? value}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          setEditing(false);
          onCommit(e.currentTarget.value);
        }
      }}
      onBlur={(e) => {
        setEditing(false);
        onCommit(e.currentTarget.value);
      }}
      onClick={(e) => e.stopPropagation()}
      onFocus={(e) => e.target.select()}
    />
  ) : (
    // biome-ignore lint/a11y/useSemanticElements: reproduit le `span` d'origine (dans un libellé d'interrupteur) ; le rôle et le clavier sont ajoutés.
    <span
      className="cfg-percent"
      role="button"
      tabIndex={0}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        setEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          setEditing(true);
        }
      }}
      title={title}
    >
      {value}%
    </span>
  );
}

export function ConfigPanel() {
  const t = useT();
  const config = useApp((s) => s.config);
  const activeSet = useApp((s) => s.activeSet);
  const result = useApp((s) => s.result);
  const dragging = useApp((s) => s.sliderDrag.active);
  const setConfig = useApp((s) => s.setConfig);

  const [isEditingLength, setIsEditingLength] = useState(false);
  const [isEditingMax, setIsEditingMax] = useState(false);
  const [isEditingPercent, setIsEditingPercent] = useState(false);
  const [isEditingAsciiPercent, setIsEditingAsciiPercent] = useState(false);
  const [isEditingWeight, setIsEditingWeight] = useState(false);
  const [isAdvancedOpen, setIsAdvancedOpen] = useState(false);
  const [hoveredSet, setHoveredSet] = useState<NestedSet | null>(null);
  // Valeur affichée par le curseur : suit la configuration, et en mode octets la longueur réelle du mot de passe (l.250-257 et 452).
  const [sliderLength, setSliderLength] = useState(config.length);

  const charsetSizes = useMemo(() => getCharsetSizes(), []);

  useEffect(() => {
    setSliderLength(config.length);
  }, [config.length]);

  // Nouveau mot de passe : le curseur se cale en mode octets, le « scramble » s'arrête (`handleGenerate`, l.449-455).
  useEffect(() => {
    const synced = sliderLengthAfterGeneration(
      useApp.getState().config.targetByteSize,
      result.password,
    );
    if (synced !== null) setSliderLength(synced);
    const drag = useApp.getState().sliderDrag;
    if (drag.active) useApp.getState().setSliderDrag({ active: false, length: drag.length });
  }, [result]);

  const patch = (next: Config) => {
    if (next !== config) setConfig(next);
  };
  const percent = (field: PercentField) => (raw: string) => patch(editPercent(config, field, raw));

  const conflictChars = findConflictChars(config.include, config.exclude);
  const hasConflict = conflictChars.length > 0;
  const included = isNestedSet(activeSet);
  const { min, max } = sliderBounds(config);
  const customMode = isAddingCharsMode(config);

  const commitLength = (type: string, key: string, raw: string) => {
    if (!isCommit(type, key)) return;
    patch(editLength(config, raw));
    setIsEditingLength(false);
  };
  const commitMax = (type: string, key: string, raw: string) => {
    if (!isCommit(type, key)) return;
    patch(editMax(config, raw));
    setIsEditingMax(false);
  };

  const setSets = (state: {
    config: Config;
    activeSet: ReturnType<typeof useApp.getState>["activeSet"];
  }) => useApp.setState(state);

  const dupeButton = (title: string, onClick: () => void) => (
    <button type="button" className="cfg-dupe" onClick={onClick} title={title}>
      <Icon name="eraser" size={10} />
      {t("remove_duplicate")}
    </button>
  );

  return (
    <div
      id="config-portal-content"
      className="cfg-root"
      data-scramble={dragging ? "true" : "false"}
    >
      <div className="cfg-section" id="config-section">
        <div className="cfg-row justify-between">
          <h3 className="cfg-title">
            <Icon name="settings" size={18} />
            {t("configuration")}
          </h3>
          <button
            type="button"
            className="cfg-btn-ghost"
            onClick={() => setSets(resetConfig())}
            title={t("reset_config_title")}
          >
            <Icon name="reset" size={13} />
            {t("reset_config")}
          </button>
        </div>

        <div className="cfg-length" id="length-slider-area">
          <div className="cfg-length-row" id="length-label-row">
            <label className="cfg-label" id="length-label" htmlFor="length-slider">
              {t("password_length")}
            </label>
            <div className="cfg-row gap-2" id="length-value-container">
              {isEditingLength ? (
                <input
                  id="length-editor"
                  // biome-ignore lint/a11y/noAutofocus: le champ n'apparaît qu'après le clic sur la longueur, comme à l'origine.
                  autoFocus
                  aria-label={t("click_edit_length")}
                  defaultValue={config.length}
                  onKeyDown={(e) => commitLength(e.type, e.key, e.currentTarget.value)}
                  onBlur={(e) => commitLength(e.type, "", e.currentTarget.value)}
                  onFocus={(e) => e.target.select()}
                  className="cfg-ghost-input"
                />
              ) : (
                // biome-ignore lint/a11y/useSemanticElements: reproduit le `div` d'origine ; le rôle et le clavier sont ajoutés.
                <div
                  className="cfg-length-value"
                  id="current-length-val"
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsEditingLength(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setIsEditingLength(true);
                    }
                  }}
                  title={t("click_edit_length")}
                >
                  {config.randomLength ? (
                    <>
                      ~{sliderLength}{" "}
                      <span style={{ fontSize: "inherit" }}>({actualLength(result.password)})</span>
                    </>
                  ) : (
                    sliderLength
                  )}
                  <Icon name="pencil" size={10} />
                </div>
              )}
              <span className="cfg-muted" id="length-sep">
                /
              </span>
              {isEditingMax ? (
                <input
                  id="max-length-editor"
                  // biome-ignore lint/a11y/noAutofocus: le champ n'apparaît qu'après le clic sur le maximum, comme à l'origine.
                  autoFocus
                  aria-label={t("click_edit_max")}
                  defaultValue={config.maxPossible}
                  onKeyDown={(e) => commitMax(e.type, e.key, e.currentTarget.value)}
                  onBlur={(e) => commitMax(e.type, "", e.currentTarget.value)}
                  onFocus={(e) => e.target.select()}
                  className="cfg-ghost-input"
                  data-plain=""
                />
              ) : (
                // biome-ignore lint/a11y/useSemanticElements: reproduit le `div` d'origine ; le rôle et le clavier sont ajoutés.
                <div
                  id="max-length-display"
                  className="cfg-max-value"
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsEditingMax(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setIsEditingMax(true);
                    }
                  }}
                  title={t("click_edit_max")}
                >
                  {config.maxPossible}
                  <Icon name="pencil" size={10} />
                </div>
              )}
            </div>
          </div>
          <CfgSlider
            id="length-slider"
            label={t("password_length")}
            value={sliderLength}
            min={min}
            max={max}
            onChange={(val) => {
              setSliderLength(val);
              // Pendant le glisser, on repasse en mode longueur ; la génération attend le relâchement.
              patch(sliderDrag(config, val));
              if (!dragging) useApp.getState().setSliderDrag({ active: true, length: val });
              else useApp.getState().setSliderDrag({ active: true, length: val });
            }}
            onCommit={(val) => setConfig(sliderRelease(config, val))}
          />
        </div>

        <div className="cfg-ascii" id="ascii-checkbox-group-wrapper">
          <span
            id="ascii-group-label"
            className="cfg-ascii-label"
            style={{ cursor: "help" }}
            title={sizeTooltip(
              t("ascii_group_tooltip"),
              charsetSizes.ascii,
              t("charset_characters"),
            )}
          >
            ASCII
            <AppleIcon stage={ASCII_GROUP_APPLE_STAGE} size={14} className="cfg-apple-glow" />
          </span>
          <div style={{ position: "relative" }}>
            <div className="cfg-checks" id="ascii-checkboxes-container">
              {ASCII_CHECKS.map(({ field }) => (
                <CfgCheck
                  key={field}
                  id={CHECK_IDS[field].id}
                  label={t(CHECK_IDS[field].label)}
                  tooltip={t("chars_count", CHECK_CHAR_COUNTS[field])}
                  checked={config[field]}
                  included={included}
                  onChange={() => setSets(toggleCheck({ config, activeSet }, field))}
                />
              ))}
            </div>
            {included && (
              <span className="cfg-included-badge" id="ascii-included-by-msg">
                <Icon name="lock" size={10} strokeWidth={2.5} />
                {t("included_by")} <strong>{t(`set_title_${activeSet}` as const)}</strong>
              </span>
            )}
          </div>
        </div>

        <div>
          <h3 className="cfg-label mb-4 text-center" id="charset-title">
            {t("charset_title")}
          </h3>
          <div className="cfg-sets" id="charset-selectors">
            {reversed(SETS_ORDER).map((key) => {
              const { look, scale } = setAppearance(
                setHighlight(key, activeSet, hoveredSet),
                hoveredSet === key,
              );
              return (
                <button
                  type="button"
                  id={`charset-btn-${key}`}
                  key={key}
                  className="cfg-set"
                  data-look={look}
                  data-scale={scale}
                  aria-pressed={activeSet === key}
                  onClick={() => setSets(selectSet({ config, activeSet }, key))}
                  onMouseEnter={() => setHoveredSet(key)}
                  onMouseLeave={() => setHoveredSet(null)}
                  title={sizeTooltip(
                    t(`set_desc_${key}` as const),
                    charsetSizes[key],
                    t("charset_characters"),
                  )}
                >
                  <span className="cfg-set-inner">
                    {t(`set_title_${key}` as const)}
                    <AppleIcon
                      stage={SET_APPLE_STAGE[key]}
                      size={16}
                      className={SET_APPLE_STAGE[key] === 4 ? "cfg-apple-glow" : ""}
                    />
                    <span className="cfg-set-pct">
                      {formatSetPercent(charsetSizes[key], charsetSizes.all_unicode)}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-8" id="settings-grid">
          <div className="cfg-col gap-6" id="settings-col-1">
            <div className="cfg-col gap-3" id="options-group">
              <h3 className="cfg-label cfg-sub-title cfg-options-title" id="options-title">
                {t("options_title")}
              </h3>
              <CfgToggle
                id="opt-random-length"
                secondary
                checked={config.randomLength}
                onChange={(v) => setConfig({ ...config, randomLength: v })}
                label={
                  <span className="cfg-row gap-1">
                    {t("randomize_length_label")}
                    <PercentEditor
                      value={config.lengthDeviation}
                      title={t("click_change_deviation")}
                      editing={isEditingPercent}
                      setEditing={setIsEditingPercent}
                      onCommit={percent("lengthDeviation")}
                    />
                    )
                    <CfgHelp
                      title={t("randomize_length_help_title")}
                      content={t("randomize_length_help")}
                    />
                  </span>
                }
              />
              <div className="cfg-card mt-4 gap-3" id="compatibility-section">
                <CfgToggle
                  id="compat-toggle"
                  checked={config.ensureCommon}
                  onChange={(v) => setConfig(setEnsureCommon(config, v))}
                  label={
                    <div className="cfg-row">
                      {t("ensure_compat_label")}
                      <CfgHelp
                        title={t("ensure_compat_help_title")}
                        content={t("ensure_compat_help")}
                      />
                    </div>
                  }
                />
                <p className="cfg-xs cfg-relaxed cfg-muted" id="compat-desc">
                  {t("compat_desc")}
                </p>
              </div>
            </div>
          </div>

          <div className="cfg-col gap-4" id="settings-col-2">
            <button
              type="button"
              className="cfg-advanced-toggle"
              aria-expanded={isAdvancedOpen}
              onClick={() => setIsAdvancedOpen(!isAdvancedOpen)}
            >
              <h3 className="cfg-label cfg-sub-title" id="advanced-title">
                {t("advanced_title")}
              </h3>
              <Icon
                name="chevron-down"
                size={18}
                className={`cfg-chevron ${isAdvancedOpen ? "cfg-chevron-open" : ""}`}
              />
            </button>
            {isAdvancedOpen && (
              <div className="cfg-advanced-body">
                <div className="cfg-card mb-2 gap-2">
                  <CfgToggle
                    id="opt-post-quantum"
                    checked={config.isPostQuantum}
                    onChange={(v) => setConfig({ ...config, isPostQuantum: v })}
                    label={
                      <div className="cfg-row">
                        {t("post_quantum_label")}
                        <CfgHelp
                          title={t("post_quantum_help_title")}
                          content={t("post_quantum_help")}
                        />
                      </div>
                    }
                  />
                  <p className="cfg-xs cfg-relaxed cfg-muted">{t("post_quantum_desc")}</p>
                </div>
                {canGuaranteeAscii(activeSet) && (
                  <CfgToggle
                    id="opt-min-ascii"
                    checked={config.ensureMinAscii}
                    onChange={(v) => setConfig({ ...config, ensureMinAscii: v })}
                    label={
                      <span className="cfg-row gap-1">
                        {t("guarantee_ascii_label")}
                        <PercentEditor
                          value={config.minAsciiPercent}
                          title={t("click_change_ascii")}
                          editing={isEditingAsciiPercent}
                          setEditing={setIsEditingAsciiPercent}
                          onCommit={percent("minAsciiPercent")}
                        />
                        )
                      </span>
                    }
                  />
                )}
                <div className="mt-4 mb-4">
                  <CfgField
                    id="custom-charset-input"
                    ariaLabel={t(customMode ? "add_chars_label" : "custom_charset_label")}
                    label={
                      <div>
                        <div className="cfg-row gap-1">
                          {t(customMode ? "add_chars_label" : "custom_charset_label")}
                          <CfgHelp
                            title={t(
                              customMode ? "add_chars_help_title" : "custom_charset_help_title",
                            )}
                            content={t(customMode ? "add_chars_help" : "custom_charset_help")}
                          />
                        </div>
                        <span className="cfg-field-hint" id="custom-charset-desc">
                          {t(customMode ? "add_chars_desc" : "custom_charset_desc")}
                        </span>
                      </div>
                    }
                    placeholder={t("custom_charset_placeholder")}
                    value={config.customCharset}
                    onChange={(e) => setConfig(editCustomCharset(config, e.target.value))}
                    icon={<Icon name="keyboard" size={14} />}
                  />
                  {config.customCharset && (
                    <CfgToggle
                      id="opt-enable-std"
                      secondary
                      className="mt-4 mb-2"
                      label={t("enable_std_charset")}
                      checked={!config.standardCharsetDisabled}
                      onChange={(v) => setSets(setStandardCharsetEnabled({ config, activeSet }, v))}
                    />
                  )}
                  {!config.standardCharsetDisabled && config.customCharset && (
                    <CfgToggle
                      id="opt-custom-weight"
                      secondary
                      checked={config.customWeight > 0}
                      onChange={(v) => setConfig(setCustomWeightEnabled(config, v))}
                      label={
                        <span className="cfg-row gap-1">
                          {t("boost_custom_label")}
                          <PercentEditor
                            value={displayedCustomWeight(config)}
                            title={t("click_change_weight")}
                            editing={isEditingWeight}
                            setEditing={setIsEditingWeight}
                            onCommit={percent("customWeight")}
                          />
                          )
                          <CfgHelp
                            title={t("boost_custom_help_title")}
                            content={t("boost_custom_help")}
                          />
                        </span>
                      }
                    />
                  )}
                </div>
                <CfgField
                  id="must-include-input"
                  ariaLabel={t("must_include_label")}
                  label={
                    <div className="cfg-row gap-1">
                      {t("must_include_label")}
                      <CfgHelp
                        title={t("must_include_help_title")}
                        content={t("must_include_help")}
                      />
                    </div>
                  }
                  placeholder={t("must_include_placeholder")}
                  value={config.include}
                  onChange={(e) => setConfig({ ...config, include: e.target.value })}
                  icon={<Icon name="sparkles" size={14} />}
                  conflict={hasConflict}
                  wide
                  rightElement={
                    hasConflict &&
                    dupeButton(t("remove_forbidden_dupe"), () =>
                      setConfig(removeConflictFromInclude(config)),
                    )
                  }
                />
                <CfgField
                  id="forbidden-input"
                  ariaLabel={t("forbidden_label")}
                  label={
                    <div className="cfg-row gap-1">
                      {t("forbidden_label")}
                      <CfgHelp title={t("forbidden_help_title")} content={t("forbidden_help")} />
                    </div>
                  }
                  placeholder={t("forbidden_placeholder")}
                  value={config.exclude}
                  onChange={(e) => setConfig({ ...config, exclude: e.target.value })}
                  icon={<Icon name="shield-alert" size={14} />}
                  conflict={hasConflict}
                  wide
                  rightElement={
                    hasConflict &&
                    dupeButton(t("remove_include_dupe"), () =>
                      setConfig(removeConflictFromExclude(config)),
                    )
                  }
                />
                {hasConflict && (
                  <div className="cfg-warn">
                    <Icon name="warn" size={18} />
                    <div className="cfg-col gap-1">
                      <h4>{t("conflict_title")}</h4>
                      <p>
                        {t("conflict_desc_pre")}
                        <b>{conflictChars.join(" ")}</b>
                        {t("conflict_desc_post")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

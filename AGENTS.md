# AutoGestão — orientação para agentes

## Estratégia de UI (Opção A)

Manter **React + Vite + Tailwind**, com visual **SAP Fiori / Horizon** via design tokens oficiais.

Não reescrever em OpenUI5 neste momento.

## Design tokens SAP

- Tokens extraídos do **Theming Base Content** em:
  - `public/themes/sap_horizon/css_variables.css`
  - `public/themes/sap_horizon_dark/css_variables.css`
  - `public/themes/sap_fiori_3/css_variables.css`
- Aplicados em `src/themes/*.tokens.css` + `src/themes/sap-bridge.css`
- Skill de referência: `.agents/skills/ui-theme-designer-design-tokens/SKILL.md`
  (plugin SAP *ui-theme-designer-plugins-for-coding-agents*)

Ao ajustar cores/estilos:

1. Preferir parâmetros oficiais `--sapBrandColor`, `--sapBackgroundColor`, `--sapButton_Emphasized_Background`, etc.
2. Tema padrão: **sap_horizon** (claro) / **sap_horizon_dark** (escuro).
3. Não inventar cores fora da paleta Fiori quando houver token equivalente.

## Stack

- Frontend: React 19, Vite 6, Tailwind 4
- Backend: Python (SQLite multi-tenant)
- Entregável de atualização: `AutoGestao-SaaS-v3.1-update.zip`

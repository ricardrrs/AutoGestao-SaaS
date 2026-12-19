# Temas SAP (Theming Base Content)

Arquivos oficiais em `public/themes/*/css_variables.css` (pacote SAP Theming Base Content).

Tokens extraídos e aplicados em:
- `sap_horizon.tokens.css` — tema claro padrão
- `sap_horizon_dark.tokens.css` — tema escuro (`html.dark`)
- `sap_fiori_3.tokens.css` — opcional (`html[data-sap-theme="sap_fiori_3"]`)
- `sap-bridge.css` — mapeamento para variáveis `--sap-*` do AutoGestão

Para forçar Fiori 3:
```js
document.documentElement.setAttribute('data-sap-theme', 'sap_fiori_3');
```

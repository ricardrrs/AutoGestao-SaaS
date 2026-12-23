# HRApp Portal (landpage)

Página inicial estilo **SAP Fiori Launchpad** (Meu Home + tiles/cards).

## Publicar na EC2

```bash
cd /caminho/AutoGestao-SaaS
sudo git pull origin main
sudo bash scripts/deploy-portal.sh
```

Nginx serve em **porta 80** para `hrapp.com.br` e `www.hrapp.com.br`.
`gestao.hrapp.com.br` continua no bloco do AutoGestão.

## Adicionar um app

Edite `apps.js` e inclua um item em `HRAPP_APPS`.

/**
 * Catálogo de aplicativos do portal HRApp.
 * Edite este arquivo para incluir novos sistemas.
 */
window.HRAPP_APPS = [
  {
    id: "autogestao",
    title: "AutoGestão",
    subtitle: "Serviços, propostas, RDO, medições e ordens de serviço",
    group: "operacoes",
    url: "https://gestao.hrapp.com.br",
    openInNewTab: true,
    color: "#0A6ED1",
    icon: "clipboard",
    status: "live",
    keywords: "gestao servicos proposta rdo medicao ordem obra"
  },
  {
    id: "autogestao-health",
    title: "Status do sistema",
    subtitle: "Health check da API AutoGestão",
    group: "admin",
    url: "https://gestao.hrapp.com.br/api/health",
    openInNewTab: true,
    color: "#107E3E",
    icon: "pulse",
    status: "live",
    keywords: "health api status monitor"
  },
  {
    id: "rh",
    title: "RH & Pessoas",
    subtitle: "Folha, ponto e gestão de colaboradores",
    group: "soon",
    url: "#",
    openInNewTab: false,
    color: "#5B36A0",
    icon: "users",
    status: "soon",
    keywords: "rh people folha ponto"
  },
  {
    id: "financeiro",
    title: "Financeiro",
    subtitle: "Contas a pagar/receber e conciliação",
    group: "soon",
    url: "#",
    openInNewTab: false,
    color: "#E76500",
    icon: "wallet",
    status: "soon",
    keywords: "financeiro contas pagar receber"
  },
  {
    id: "estoque",
    title: "Estoque",
    subtitle: "Materiais, entradas e inventário",
    group: "soon",
    url: "#",
    openInNewTab: false,
    color: "#C14646",
    icon: "box",
    status: "soon",
    keywords: "estoque material inventario"
  },
  {
    id: "bi",
    title: "Analytics",
    subtitle: "Indicadores e painéis gerenciais",
    group: "soon",
    url: "#",
    openInNewTab: false,
    color: "#07838F",
    icon: "chart",
    status: "soon",
    keywords: "bi analytics dashboard kpi"
  }
];

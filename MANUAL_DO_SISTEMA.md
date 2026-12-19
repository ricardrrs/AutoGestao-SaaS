# Manual do Sistema & Guia de Implantação Operacional
**AutoGestão Serviços — Versão de Produção v2.4**

Plataforma de alta performance para empresas de engenharia, isolamento térmico/acústico, caldeiraria, montagens industriais e prestação de serviços técnicos.

---

## 1. Arquitetura Soberana & Autonomia

Este sistema foi concebido para eliminar a dependência de plataformas SaaS de terceiros, cobranças recorrentes por usuário e servidores vulneráveis.

* **Banco de Dados Relacional SQLite3 Local:** Todos os registros (empresas, filiais, usuários, clientes, orçamentos, ordens de serviço, RDOs, apontamentos de horas e lançamentos financeiros) são armazenados no arquivo de banco de dados `data/autogestao.db` via interface nativa Python DB-API 2.0 (PEP 249), sem dependência de LocalStorage no navegador.
* **Zero Envio de Dados a Terceiros:** Informações estratégicas de preços, custos e margem líquida nunca trafegam por servidores externos.
* **Segurança & Portabilidade:** O arquivo de banco de dados `autogestao.db` pode ser copiado, inspecionado via `sqlite3` CLI, `sqlite-web` ou DB Browser for SQLite, além de contar com backups em `.JSON` e `.CSV` para Excel.

---

## 2. Acesso do Administrador (Ambiente de Produção)

O sistema vem configurado com **Zero Dados de Demonstração**, pronto para uso operacional real, possuindo um único usuário administrador master habilitado:

* **E-mail de Acesso:** `admin@sistema.com`
* **Senha Inicial:** `admin`
* **Perfil:** Administrador Geral (`admin`) com todas as permissões ativas.

> **Importante:** Após o primeiro acesso, o Administrador pode acessar o menu **Usuários do Sistema** para alterar seu nome, e-mail pessoal e cadastrar sua senha definitiva.

---

## 3. Gestão de Empresas & Filiais

A plataforma suporta grupos empresariais que operam com Matriz e Filiais regionais ou múltiplos CNPJs.

1. **Cadastro da Matriz:**
   * Acesse **Ajustes & Backup** ou **Empresas & Filiais**.
   * Preencha Razão Social, Nome Fantasia, CNPJ, Inscrição Estadual, Inscrição Municipal, Endereço e Chave Pix.
   * Faça o upload do logotipo da empresa (SVG, PNG ou JPEG até 4MB). O logo será impresso automaticamente em todas as propostas, ordens de serviço e relatórios diários de obra.
2. **Cadastro de Filiais:**
   * No menu **Empresas & Filiais**, clique em `+ Nova Filial / Empresa`.
   * Configure os dados cadastrais da filial.
   * O sistema permite alternar a unidade ativa a qualquer momento no topo do menu lateral.

---

## 4. Gestão de Usuários, Cargos & Vínculos

Cadastre sua equipe técnica, comercial e administrativa no menu **Usuários do Sistema**:

### Perfis de Acesso:
* **Administrador (`admin`):** Acesso irrestrito a configurações, dados financeiros, exclusões e cadastros.
* **Gerente (`manager`):** Aprovação de propostas, coordenação de equipes, emissão de OS e gestão de clientes.
* **Técnico / Encarregado (`technician`):** Preenchimento de RDOs, checklists técnicos de campo e apontamento de horas (DHT).
* **Financeiro (`finance`):** Fluxo de caixa, controle de recebíveis, baixa de medições e DRE.

### Vínculo com Clientes & Filiais:
* Cada colaborador pode ser vinculado a **Filiais Específicas** onde tem permissão de atuar.
* Cada usuário pode ter sua **Carteira de Atendimento** configurada: escolha entre *Todos os Clientes* ou selecione os clientes sob sua responsabilidade direta.

---

## 5. Orçamentos & Propostas por Contrato/Projeto

O módulo comercial permite estruturar propostas amarradas à gestão de contratos industriais:

### Campos Especializados:
* **Nº do Contrato / PO:** Código formal do contrato ou pedido de compras (ex: `CT-2026/01`, `PO-9482`). O sistema oferece sugestões automáticas baseadas em contratos já cadastrados.
* **Nome do Projeto / Frente de Obra:** Título da obra específica (ex: *Adequação Térmica Linha Vapor A2*, *Parada Geral 2026*).
* **Código WBS / Tag do Projeto:** Estrutura analítica de engenharia (ex: `WBS-2.4.1`, `TAG-CALD-01`).
* **Empresa / Filial Emissora:** Filial responsável pelo faturamento da proposta.

### Modos de Visualização:
* **Lista / Tabela Geral:** Visualização padrão com busca textual ampla e filtros de status.
* **Agrupado por Contrato:** Agrupa propostas sob o mesmo contrato com cálculo instantâneo do valor total contratado e valor já aprovado.
* **Agrupado por Projeto:** Visão consolidada por projeto e código WBS.

### Conversão em 1 Clique para Ordem de Serviço:
* Ao aprovar a proposta, clique no botão **"Gerar OS"**.
* O sistema cria a Ordem de Serviço preservando automaticamente o Contrato, o Projeto, a WBS, os itens técnicos e os valores orçados.

---

## 6. Ordens de Serviço (OS) & Checklists Técnicos

Acompanhamento do ciclo de execução física:

1. **Status da OS:** Pendente (`pending`), Em Andamento (`in_progress`), Aguardando Materiais (`waiting_materials`), Concluída (`completed`) ou Cancelada (`cancelled`).
2. **Prioridades:** Baixa, Média, Alta e Urgente.
3. **Checklist Operacional:** Lista de verificações técnicas com marcação de data e hora de cumprimento.
4. **Assinaturas Digitais na Tela:** Coleta da assinatura do técnico encarregado e do fiscal do cliente diretamente na tela do dispositivo (touchscreen ou mouse).
5. **Emissão de Laudo Técnico:** Impressão e PDF formatado com dados contratuais, materiais aplicados e assinaturas.

---

## 7. Diário de Obra (RDO) com Fotos & Clima

O RDO é o relatório diário de evidências técnicas da obra:

* **Condições Climáticas:** Manhã e tarde (Claro, Nublado, Chuvoso) e praticabilidade do canteiro.
* **Efetivo no Canteiro:** Relação nominal ou quantitativa da equipe presente (Encarregados, Funileiros, Calafetadores, Ajudantes).
* **Equipamentos Utilizados:** Relação de ferramentas, máquinas e andaimes operantes.
* **Atividades Executadas & DDS:** Descrição minuciosa dos serviços e temas de segurança abordados no Diálogo Diário de Segurança.
* **Galeria Fotográfica com Legenda:** Fotos de antes, durante e depois da execução com laudo para aprovação do fiscal.

---

## 8. Apontamento de Horas (DHT) & Homem-Hora

Para contratos faturados por hora ou para controle de custo real da folha de campo:

* **Apontamento Nominal:** Registro por colaborador, função exercida e data.
* **Classificação de Horas:**
  * Horas Normais: Multiplicador `1.0`
  * Horas Extras 50%: Multiplicador `1.5`
  * Horas Extras 100% (Domingos e Feriados): Multiplicador `2.0`
* **Espelho de Horas:** Relatório pronto para conferência e visto da fiscalização do contratante.

---

## 9. Boletim de Medição (BM) & Retenções

Instrumento formal para faturamento de contratos de médio e longo prazo:

* **Medição Física Acumulada:** Lançamento de quantidades do período vs. acumulado anterior vs. saldo a executar.
* **Retenção Contratual:** Dedução de garantia contratual (ex: 5% caução de garantia retida até o término da obra).
* **Retenção Tributária:** Impostos retidos na fonte (ISS, INSS).
* **Valor Líquido a Faturar:** Apuração exata do montante para emissão da Nota Fiscal de Serviços.

---

## 10. Módulo Financeiro & Fluxo de Caixa

* **Lançamentos de Receitas e Despesas:** Categorização em insumos, mão de obra, locação de equipamentos, combustível e faturamento de OS.
* **Status:** Pago (`paid`) e Pendente (`pending`) para controle de inadimplência e contas a vencer.
* **DRE Operacional:** Demonstração do resultado líquido do período.

---

## 11. Rotina de Backup & Segurança dos Dados

### Como fazer backup:
1. No menu lateral, acesse **Ajustes & Backup**.
2. Clique no botão **Fazer Backup Completo (JSON)**.
3. Um arquivo com formato `backup-empresa-servicos-AAAA-MM-DD.json` será baixado para o seu computador.
4. Salve este arquivo em um local seguro (Google Drive, OneDrive ou servidor local da empresa).

### Como restaurar dados em outra máquina:
1. Abra o sistema em qualquer navegador.
2. Acesse **Ajustes & Backup**.
3. Na seção "Importar / Restaurar Backup JSON", selecione o arquivo previamente salvo.
4. O sistema carregará instantaneamente todos os dados com total integridade.

---

## 12. Checklist de Implantação Rápida (Go-Live)

| Etapa | Ação Recomendada | Local no Sistema |
|---|---|---|
| **1** | Acessar com `admin@sistema.com` e senha `admin` | Tela de Login |
| **2** | Atualizar dados da empresa (CNPJ, endereço, Pix e logo) | Ajustes & Backup |
| **3** | Cadastrar novos usuários da equipe (técnicos e gerentes) | Usuários do Sistema |
| **4** | Cadastrar filiais operacionais (se houver) | Empresas & Filiais |
| **5** | Cadastrar os clientes ativos e contatos dos fiscais | Clientes (CRM) |
| **6** | Criar as propostas vinculadas aos Contratos e Projetos | Orçamentos & Propostas |
| **7** | Converter orçamentos aprovados em Ordens de Serviço | Botão "Gerar OS" |
| **8** | Baixar o primeiro arquivo de Backup JSON do dia | Ajustes & Backup |

---
*AutoGestão Serviços — Desenvolvido para máxima soberania operacional e independência tecnológica.*

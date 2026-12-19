import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Printer,
  ShieldCheck,
  Building2,
  Users,
  FileSpreadsheet,
  Wrench,
  Camera,
  Clock,
  DollarSign,
  HardDrive,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  FileText,
  ChevronRight,
  ExternalLink,
  Sparkles,
  KeyRound,
  Download,
  Share2,
  Layers,
  ArrowRight,
} from 'lucide-react';

interface ManualChapter {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  tags: string[];
  content: React.ReactNode;
}

export const ManualView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeChapterId, setActiveChapterId] = useState<string>('intro');

  const chapters: ManualChapter[] = [
    {
      id: 'intro',
      number: '01',
      title: 'Introdução & Primeiro Acesso',
      subtitle: 'Estrutura da plataforma, primeiro acesso do Administrador e visão geral',
      icon: ShieldCheck,
      tags: ['login', 'admin', 'senha', 'acesso', 'segurança', 'arquitetura'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            Bem-vindo ao sistema de autogestão de serviços técnicos e obras industriais. Esta aplicação foi
            desenvolvida com arquitetura <strong>100% autônoma e soberana</strong>: todos os dados cadastrais,
            propostas, ordens de serviço, relatórios de campo e lançamentos financeiros são processados e
            armazenados de forma persistente no próprio navegador do usuário, garantindo privacidade absoluta e zero
            dependência de servidores externos ou cobranças de mensalidades SaaS.
          </p>

          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <KeyRound className="w-4 h-4" />
              Credenciais Padrão do Usuário Administrador (Produção)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-neutral-200">
              <div>
                <span className="text-neutral-400 block text-[11px]">E-mail de Acesso:</span>
                <span className="font-mono font-bold text-amber-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-700">
                  admin@sistema.com
                </span>
              </div>
              <div>
                <span className="text-neutral-400 block text-[11px]">Senha Inicial:</span>
                <span className="font-mono font-bold text-amber-400 bg-neutral-900 px-2 py-0.5 rounded border border-neutral-700">
                  admin
                </span>
              </div>
            </div>
            <p className="text-[11px] text-neutral-400">
              * Recomendação de segurança: Após o primeiro login, acesse o módulo <strong>Usuários</strong> para
              atualizar seu nome, e-mail e senha de acesso conforme a política da empresa.
            </p>
          </div>

          <h4 className="text-sm font-bold text-neutral-100 pt-2">Principais Pilares da Plataforma</h4>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <li className="p-3 rounded-lg bg-neutral-800/60 border border-neutral-700/60 space-y-1">
              <strong className="text-amber-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Ciclo de Vida Técnico Completo
              </strong>
              <p className="text-neutral-300">
                Do orçamento comercial e amarração por contrato até a ordem de serviço, apontamento diário (RDO),
                medição (BM) e faturamento.
              </p>
            </li>
            <li className="p-3 rounded-lg bg-neutral-800/60 border border-neutral-700/60 space-y-1">
              <strong className="text-amber-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Multi-Empresa & Multi-Filiais
              </strong>
              <p className="text-neutral-300">
                Gestão centralizada de Matriz e Filiais operacionais, com isolamento ou compartilhamento de
                contratos e colaboradores.
              </p>
            </li>
            <li className="p-3 rounded-lg bg-neutral-800/60 border border-neutral-700/60 space-y-1">
              <strong className="text-amber-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Apontamento de Homem-Hora (DHT)
              </strong>
              <p className="text-neutral-300">
                Controle minucioso de horas normais e extras (50% e 100%) por função para faturamento transparente ao
                cliente.
              </p>
            </li>
            <li className="p-3 rounded-lg bg-neutral-800/60 border border-neutral-700/60 space-y-1">
              <strong className="text-amber-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Segurança & Exportação Universal
              </strong>
              <p className="text-neutral-300">
                Backups estruturados em JSON legível e exportações em planilhas CSV prontas para Excel ou ERPs
                externos.
              </p>
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'companies',
      number: '02',
      title: 'Gestão de Empresas & Filiais',
      subtitle: 'Configuração da Matriz, filiais operacionais, CNPJs e dados fiscais',
      icon: Building2,
      tags: ['empresas', 'filiais', 'cnpj', 'matriz', 'logotipo', 'inscrição'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O módulo <strong>Empresas & Filiais</strong> permite cadastrar diferentes pessoas jurídicas ou unidades
            operacionais do seu grupo comercial. Cada proposta, contrato e boletim de medição pode ser emitido por
            uma filial específica, mantendo os dados de faturamento e CNPJ organizados.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Passo a Passo para Cadastrar uma Filial</h4>
          <ol className="space-y-2.5 text-xs text-neutral-300 list-decimal list-inside bg-neutral-950/60 p-4 rounded-xl border border-neutral-800">
            <li>
              Acesse o menu lateral em <strong>Empresas & Filiais</strong> e clique no botão{' '}
              <span className="text-amber-400 font-semibold">+ Nova Filial / Empresa</span>.
            </li>
            <li>
              Informe o <strong>Nome Fantasia</strong> (usado na identificação do sistema) e a{' '}
              <strong>Razão Social</strong> completa.
            </li>
            <li>
              Preencha o <strong>CNPJ</strong>, <strong>Inscrição Estadual</strong> e <strong>Inscrição Municipal</strong>{' '}
              correspondentes.
            </li>
            <li>
              Defina os dados de contato oficiais: E-mail, Telefone fixo, WhatsApp de atendimento e chave Pix para
              recebimento.
            </li>
            <li>
              Carregue o <strong>Logotipo</strong> da unidade (SVG, PNG ou JPEG de alta definição).
            </li>
            <li>
              Caso esta seja a empresa prioritária, selecione a opção <strong>Definir como Matriz Padrão</strong>.
            </li>
          </ol>

          <div className="p-3.5 rounded-xl bg-blue-950/30 border border-blue-500/30 text-xs text-blue-200 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <strong>Alternância Rápida de Filiais:</strong> No topo da barra lateral (Sidebar), clique no nome da
              empresa para abrir o seletor rápido e alternar a visualização ativa entre Matriz e Filiais em apenas um
              clique.
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'users',
      number: '03',
      title: 'Usuários, Perfis & Permissões',
      subtitle: 'Controle de colaboradores, níveis de acesso e vínculos com clientes e filiais',
      icon: Users,
      tags: ['usuários', 'permissões', 'vínculo', 'colaboradores', 'papéis', 'técnicos'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O controle de acesso permite que engenheiros, encarregados de campo, orçamentistas e analistas
            financeiros utilizem o sistema com seus devidos limites de permissão e responsabilidade.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Cargos do Sistema</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <span className="text-amber-400 font-bold uppercase tracking-wider text-[11px] block">
                1. Administrador (Admin)
              </span>
              <p className="text-neutral-400">
                Acesso irrestrito a configurações, criação de usuários, faturamento financeiro, exclusão e auditoria.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <span className="text-cyan-400 font-bold uppercase tracking-wider text-[11px] block">
                2. Gerente de Operações
              </span>
              <p className="text-neutral-400">
                Aprova propostas, gerencia contratos, emite ordens de serviço e coordena equipes técnicas.
              </p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <span className="text-emerald-400 font-bold uppercase tracking-wider text-[11px] block">
                3. Técnico / Encarregado de Campo
              </span>
              <p className="text-neutral-400">
                Acesso operacional para preenchimento de Diários de Obra (RDO), checklists de OS e apontamento de
                horas (DHT).
              </p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <span className="text-purple-400 font-bold uppercase tracking-wider text-[11px] block">
                4. Financeiro & Faturamento
              </span>
              <p className="text-neutral-400">
                Controle de fluxo de caixa, baixa de pagamentos, análise de DRE e emissão de cobranças de medições.
              </p>
            </div>
          </div>

          <h4 className="text-sm font-bold text-neutral-100 pt-1">Vínculo com Empresas & Clientes Atendidos</h4>
          <p className="text-xs text-neutral-300 leading-relaxed">
            Ao cadastrar ou editar um usuário no modal, utilize as seções dedicadas:
          </p>
          <ul className="list-disc list-inside space-y-1 text-xs text-neutral-400 pl-1">
            <li>
              <strong>Vínculo com Empresas/Filiais:</strong> Selecione em quais filiais o colaborador tem autorização
              para operar.
            </li>
            <li>
              <strong>Vínculo com Clientes Atendidos:</strong> É possível definir se o usuário atende{' '}
              <em>Todos os Clientes</em> ou selecionar clientes específicos da carteira (com busca e marcação rápida).
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'clients',
      number: '04',
      title: 'Clientes (CRM) & Carteira',
      subtitle: 'Cadastro de pessoas físicas e jurídicas, contatos técnicos e histórico',
      icon: Building2,
      tags: ['clientes', 'crm', 'contatos', 'carteira', 'responsável'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O CRM centraliza as informações estratégicas dos clientes contratantes (indústrias químicas, laticínios,
            hospitais, construtoras ou clientes residenciais), associando cada conta a uma filial de faturamento e a
            um técnico ou gerente de conta responsável.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Campos Principais do Cliente</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">Razão & Nome Fantasia</span>
              <span className="text-neutral-200 font-medium">Identificação formal e usual da planta</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">CNPJ ou CPF</span>
              <span className="text-neutral-200 font-medium">Com validação e formatação automática</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">Contato & Cargo</span>
              <span className="text-neutral-200 font-medium">Nome do fiscal, engenheiro ou gestor</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">WhatsApp Direto</span>
              <span className="text-neutral-200 font-medium">Link de 1-clique para envio de propostas</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">Filial Vinculada</span>
              <span className="text-neutral-200 font-medium">Unidade emissora responsável pelo cliente</span>
            </div>
            <div className="p-2.5 rounded-lg bg-neutral-950/70 border border-neutral-800">
              <span className="text-neutral-400 block text-[10px] uppercase font-bold">Técnico Responsável</span>
              <span className="text-neutral-200 font-medium">Profissional encarregado do atendimento</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'quotes',
      number: '05',
      title: 'Orçamentos & Propostas por Contrato/Projeto',
      subtitle: 'Composição de custos, amarração por Contrato e WBS, PDF e conversão em OS',
      icon: FileSpreadsheet,
      tags: ['orçamentos', 'propostas', 'contrato', 'projeto', 'wbs', 'conversão', 'pdf'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O módulo comercial foi concebido para empresas de engenharia e prestação de serviços que operam com{' '}
            <strong>Contratos de Longo Prazo</strong>, <strong>Paradas de Manutenção</strong> e{' '}
            <strong>Frentes de Obras por WBS (Work Breakdown Structure)</strong>.
          </p>

          <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
            <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Funcionalidades de Orçamentos por Contrato & Projeto
            </h4>
            <ul className="list-disc list-inside space-y-1.5 text-xs text-neutral-300">
              <li>
                <strong>Nº do Contrato / PO:</strong> Identifica o código contratual (ex: <code>CT-2026/01</code> ou{' '}
                <code>PO-9482</code>), com autocompletar inteligente com base em contratos anteriores.
              </li>
              <li>
                <strong>Nome do Projeto / Frente:</strong> Descreve a obra específica (ex:{' '}
                <em>Adequação Térmica Linha Vapor A2</em>).
              </li>
              <li>
                <strong>Código WBS / Tag do Projeto:</strong> Código de engenharia para conciliação física (ex:{' '}
                <code>WBS-2.4.1</code>).
              </li>
              <li>
                <strong>Visualização Agrupada:</strong> Alterne entre a exibição em tabela, <em>Agrupado por Contrato</em>{' '}
                ou <em>Agrupado por Projeto</em> para enxergar o valor total acumulado e fechado em cada contrato.
              </li>
            </ul>
          </div>

          <h4 className="text-sm font-bold text-neutral-100">Fluxo: Do Orçamento à Ordem de Serviço em 1 Clique</h4>
          <div className="flex flex-col sm:flex-row items-center gap-3 text-xs">
            <div className="flex-1 p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-center">
              <span className="font-bold text-amber-400 block mb-1">1. Elaboração Técnica</span>
              <p className="text-neutral-400">Adicione serviços e insumos, calcule margem de lucro e emita a proposta.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-neutral-500 shrink-0 hidden sm:block" />
            <div className="flex-1 p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-center">
              <span className="font-bold text-cyan-400 block mb-1">2. Envio & Validação</span>
              <p className="text-neutral-400">Envie via WhatsApp ou PDF oficial com logotipo e termos de garantia.</p>
            </div>
            <ArrowRight className="w-4 h-4 text-neutral-500 shrink-0 hidden sm:block" />
            <div className="flex-1 p-3 rounded-lg bg-neutral-900 border border-neutral-800 text-center">
              <span className="font-bold text-emerald-400 block mb-1">3. Botão "Gerar OS"</span>
              <p className="text-neutral-400">
                O sistema cria a OS preservando automaticamente o Contrato, Projeto, WBS e itens orçados.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'workorders',
      number: '06',
      title: 'Ordens de Serviço (OS) & Checklists',
      subtitle: 'Controle operacional de execução, checklists técnicos e assinaturas digitais',
      icon: Wrench,
      tags: ['os', 'ordem de serviço', 'checklist', 'assinatura', 'execução'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            A Ordem de Serviço é a espinha dorsal da operação de campo. Ela reúne todas as informações necessárias
            para o encarregado executar o trabalho com segurança e conformidade técnica.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Recursos da Ordem de Serviço</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <strong className="text-neutral-200">Checklist Dinâmico de Tarefas:</strong>
              <p className="text-neutral-400">
                Itens com status de conclusão e timestamp (data e hora em que a tarefa foi cumprida pelo técnico).
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <strong className="text-neutral-200">Assinaturas Digitais na Tela:</strong>
              <p className="text-neutral-400">
                Coleta da assinatura do técnico e do cliente na tela touch ou mouse, impressa no laudo formal.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <strong className="text-neutral-200">Histórico de Ocorrências (Timeline):</strong>
              <p className="text-neutral-400">
                Log cronológico de todas as alterações de status, apontamentos e eventos ocorridos na obra.
              </p>
            </div>
            <div className="p-3.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
              <strong className="text-neutral-200">Status & Prioridades:</strong>
              <p className="text-neutral-400">
                Classificação em Pendente, Em Andamento, Aguardando Materiais, Concluída ou Cancelada.
              </p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'dailyreports',
      number: '07',
      title: 'Diário de Obra (RDO) com Fotos & Clima',
      subtitle: 'Evidências fotográficas diárias, efetivo no canteiro, DDS e condições do tempo',
      icon: Camera,
      tags: ['rdo', 'diário de obra', 'fotos', 'antes e depois', 'clima', 'dds'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O <strong>Relatório Diário de Obra (RDO)</strong> é o instrumento jurídico e técnico que comprova tudo
            o que aconteceu no canteiro em determinado dia. Em obras industriais, ele é indispensável para aprovação de
            medições e defesa contra eventuais pleitos ou penalidades.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">O que registrar no RDO:</h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-neutral-300">
            <li className="p-3 rounded-lg bg-neutral-950/70 border border-neutral-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Condições Climáticas:</strong> Tempo de manhã e à tarde (ensolarado, nublado, chuvoso) e
                praticabilidade da frente.
              </span>
            </li>
            <li className="p-3 rounded-lg bg-neutral-950/70 border border-neutral-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Efetivo Presente:</strong> Quantidade de encarregados, funileiros, calafetadores e ajudantes.
              </span>
            </li>
            <li className="p-3 rounded-lg bg-neutral-950/70 border border-neutral-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Equipamentos em Operação:</strong> Andaimes montados, viradeiras, geradores ou termovisores.
              </span>
            </li>
            <li className="p-3 rounded-lg bg-neutral-950/70 border border-neutral-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                <strong>Evidências Fotográficas:</strong> Fotos de antes, durante e depois da execução com legendas
                técnicas.
              </span>
            </li>
          </ul>
        </div>
      ),
    },
    {
      id: 'timesheets',
      number: '08',
      title: 'Apontamento de Horas (DHT) & Homem-Hora',
      subtitle: 'Controle de horas normais e extras (50% e 100%) por função e colaborador',
      icon: Clock,
      tags: ['dht', 'horas', 'homem-hora', 'apontamento', 'extra', 'faturamento'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O <strong>Demonstrativo de Horas Trabalhadas (DHT)</strong> registra a alocação de mão de obra para
            contratos faturados no regime de Homem-Hora (HH) ou para apuração de custos internos de produção.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Cálculo de Remuneração e Faturamento</h4>
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-2 text-xs text-neutral-300">
            <p>
              O sistema calcula o valor de faturamento de cada linha aplicando os multiplicadores contratuais
              padrão:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-center pt-1">
              <div className="p-2 rounded bg-neutral-900 border border-neutral-800">
                <span className="text-neutral-400 text-[10px] block">Horas Normais</span>
                <span className="text-amber-400 font-bold">1.0 × Taxa Hora</span>
              </div>
              <div className="p-2 rounded bg-neutral-900 border border-neutral-800">
                <span className="text-neutral-400 text-[10px] block">Horas Extras 50%</span>
                <span className="text-amber-400 font-bold">1.5 × Taxa Hora</span>
              </div>
              <div className="p-2 rounded bg-neutral-900 border border-neutral-800">
                <span className="text-neutral-400 text-[10px] block">Horas Extras 100%</span>
                <span className="text-amber-400 font-bold">2.0 × Taxa Hora</span>
              </div>
            </div>
            <p className="text-[11px] text-neutral-400 pt-1">
              Cada apontamento gera um espelho de horas formatado para assinatura e conferência da fiscalização do
              cliente contratante.
            </p>
          </div>
        </div>
      ),
    },
    {
      id: 'bulletins',
      number: '09',
      title: 'Boletim de Medição (BM) & Retenções',
      subtitle: 'Apuração acumulada de serviços, saldos contratuais, retenções de garantia e impostos',
      icon: FileSpreadsheet,
      tags: ['bm', 'medição', 'boletim', 'retenção', 'faturamento', 'saldo'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O <strong>Boletim de Medição de Serviços (BM)</strong> é o instrumento formal utilizado em contratos
            industriais para aprovar e liberar o faturamento de etapas físicas executadas no período.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Estrutura de Cálculo do Boletim</h4>
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-2 text-xs">
            <div className="flex justify-between items-center text-neutral-300 border-b border-neutral-800/80 pb-2">
              <span>(+) Subtotal do Período Medido:</span>
              <span className="font-mono font-bold text-neutral-100">Soma dos Itens Aferidos</span>
            </div>
            <div className="flex justify-between items-center text-neutral-400 border-b border-neutral-800/80 pb-2">
              <span>(-) Retenção Contratual Técnica (ex: 5% caução de garantia):</span>
              <span className="font-mono text-red-400">Deduzido do Líquido</span>
            </div>
            <div className="flex justify-between items-center text-neutral-400 border-b border-neutral-800/80 pb-2">
              <span>(-) Retenção Tributária (ISS / INSS retido na fonte):</span>
              <span className="font-mono text-red-400">Deduzido do Líquido</span>
            </div>
            <div className="flex justify-between items-center text-emerald-400 font-bold pt-1 text-sm">
              <span>(=) Valor Líquido a Faturar (Nota Fiscal):</span>
              <span className="font-mono">Valor Final para Faturamento</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'financial',
      number: '10',
      title: 'Módulo Financeiro & Fluxo de Caixa',
      subtitle: 'Contas a pagar e receber, DRE simplificado e conciliação por ordem de serviço',
      icon: DollarSign,
      tags: ['financeiro', 'fluxo de caixa', 'dre', 'contas a pagar', 'receitas', 'despesas'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            O módulo financeiro registra todas as entradas provenientes de medições e propostas aprovadas, bem como
            todas as saídas operacionais (compra de insumos, combustível, diárias e locação de ferramentas).
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Indicadores Disponíveis</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800">
              <span className="text-emerald-400 font-bold block mb-1">Receitas Realizadas</span>
              <p className="text-neutral-400">Valores efetivamente compensados no caixa da empresa.</p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800">
              <span className="text-amber-400 font-bold block mb-1">Previsão de Recebimento</span>
              <p className="text-neutral-400">Saldos de contratos e parcelas a vencer com base no cronograma.</p>
            </div>
            <div className="p-3 rounded-lg bg-neutral-900 border border-neutral-800">
              <span className="text-red-400 font-bold block mb-1">Custos Diretos & Margem</span>
              <p className="text-neutral-400">Conciliação do custo real incorrido frente ao valor orçado na proposta.</p>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'backup',
      number: '11',
      title: 'Backup Soberano, CSV & Modo Produção',
      subtitle: 'Exportação completa em JSON, planilhas CSV e reinicialização para produção',
      icon: HardDrive,
      tags: ['backup', 'json', 'csv', 'restauração', 'produção', 'segurança'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            Por operar com armazenamento contínuo no navegador do usuário (sem bancos externos centralizados), o
            sistema oferece ferramentas de cópia de segurança (backup) universais e instantâneas.
          </p>

          <h4 className="text-sm font-bold text-neutral-100">Recomendações de Backup</h4>
          <div className="p-4 rounded-xl bg-neutral-950/60 border border-neutral-800 space-y-3 text-xs text-neutral-300">
            <div className="flex items-start gap-2.5">
              <Download className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <strong>Backup JSON Completo (Semanal / Mensal):</strong> Acesse <em>Ajustes & Backup</em> e clique
                em <strong>Fazer Backup Completo (JSON)</strong>. Guarde esse arquivo em seu Google Drive, nuvem ou
                pen-drive.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Share2 className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div>
                <strong>Exportações em Planilhas CSV:</strong> Na mesma tela, você pode exportar relatórios
                completos de Clientes, Ordens de Serviço, Relatórios Diários, Horas DHT e Financeiro para análise no
                Excel.
              </div>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: 'checklist',
      number: '12',
      title: 'Checklist de Implantação em Produção',
      subtitle: 'Guia prático para colocar a empresa em operação real a partir de hoje',
      icon: CheckCircle2,
      tags: ['implantação', 'produção', 'checklist', 'passo a passo', 'go live'],
      content: (
        <div className="space-y-4">
          <p className="text-neutral-300 leading-relaxed">
            Siga este roteiro prático para configurar o sistema para a operação real da sua empresa prestadora de
            serviços:
          </p>

          <div className="space-y-3 text-xs">
            {[
              {
                step: '1',
                title: 'Atualizar os Dados da Matriz',
                desc: 'Acesse "Ajustes & Backup" e preencha Razão Social, CNPJ, Inscrição Estadual, Telefone, Chave Pix e Termos Padrão de Garantia da sua empresa.',
              },
              {
                step: '2',
                title: 'Carregar o Logotipo Oficial',
                desc: 'Faça o upload do logo da sua empresa em formato SVG, PNG ou JPEG. Ele aparecerá automaticamente no cabeçalho de todas as propostas, ordens de serviço e diários.',
              },
              {
                step: '3',
                title: 'Cadastrar Filiais Adicionais (se aplicável)',
                desc: 'Se o grupo possuir mais de uma filial ou unidade regional, cadastre-as no módulo "Empresas & Filiais".',
              },
              {
                step: '4',
                title: 'Cadastrar os Colaboradores & Encarregados',
                desc: 'Acesse "Usuários do Sistema" e crie os logins para os técnicos de campo, orçamentistas e gerentes, definindo suas permissões e filiais autorizadas.',
              },
              {
                step: '5',
                title: 'Cadastrar os Primeiros Clientes',
                desc: 'No módulo "Clientes", cadastre os clientes com CNPJ, endereço da planta fabril e contato de WhatsApp do fiscal técnico responsável.',
              },
              {
                step: '6',
                title: 'Elaborar a Primeira Proposta por Contrato',
                desc: 'Vá até "Orçamentos & Propostas", informe o Número do Contrato (ex: CT-2026/01) e WBS do Projeto, insira a mão de obra e insumos e gere a primeira OS.',
              },
              {
                step: '7',
                title: 'Gerar o Primeiro Backup JSON de Segurança',
                desc: 'Ao finalizar o primeiro dia de lançamentos, baixe o arquivo de backup e guarde em um local seguro.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="p-3.5 rounded-xl bg-neutral-900 border border-neutral-800 flex items-start gap-3"
              >
                <div className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 font-bold flex items-center justify-center shrink-0 text-xs border border-amber-500/30">
                  {item.step}
                </div>
                <div>
                  <h5 className="font-bold text-neutral-100">{item.title}</h5>
                  <p className="text-neutral-400 mt-0.5 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ];

  // Search filtering
  const filteredChapters = useMemo(() => {
    if (!searchTerm.trim()) return chapters;
    const term = searchTerm.toLowerCase();
    return chapters.filter(
      (c) =>
        c.title.toLowerCase().includes(term) ||
        c.subtitle.toLowerCase().includes(term) ||
        c.tags.some((t) => t.toLowerCase().includes(term))
    );
  }, [chapters, searchTerm]);

  const activeChapter = chapters.find((c) => c.id === activeChapterId) || chapters[0];

  const handlePrintManual = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-neutral-100">Manual do Sistema & Guia de Operação</h1>
            <span className="rounded-full bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
              Versão Produção v2.4
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            Documentação passo a passo de processos, módulos, implantação em produção e boas práticas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handlePrintManual}
            className="flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-800 px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-700 hover:text-white transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-400" />
            <span>Imprimir / Salvar PDF</span>
          </button>
        </div>
      </div>

      {/* Quick Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-neutral-500" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Buscar no manual (ex: RDO, Medição BM, Contrato, Homem-Hora, Senha do Administrador...)"
          className="w-full rounded-xl border border-neutral-800 bg-neutral-900 pl-10 pr-4 py-2.5 text-xs text-neutral-100 placeholder-neutral-500 focus:border-amber-500 focus:outline-none shadow-sm"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute right-3.5 top-2.5 text-xs text-neutral-400 hover:text-neutral-200"
          >
            Limpar
          </button>
        )}
      </div>

      {/* Main Manual Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chapters Navigation (Left) */}
        <div className="lg:col-span-4 space-y-1.5">
          <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider px-2 pb-1">
            Sumário de Capítulos ({filteredChapters.length})
          </div>

          <div className="space-y-1 max-h-[700px] overflow-y-auto pr-1">
            {filteredChapters.map((chapter) => {
              const Icon = chapter.icon;
              const isActive = chapter.id === activeChapter.id;
              return (
                <button
                  key={chapter.id}
                  onClick={() => setActiveChapterId(chapter.id)}
                  className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 cursor-pointer border ${
                    isActive
                      ? 'bg-neutral-800 border-amber-500/40 text-neutral-100 shadow-sm'
                      : 'bg-neutral-900/70 border-neutral-800/80 text-neutral-400 hover:bg-neutral-800/60 hover:text-neutral-200 hover:border-neutral-700'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 mt-0.5 ${
                      isActive
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                        : 'bg-neutral-800 text-neutral-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-amber-400">
                        {chapter.number}
                      </span>
                      <h3 className="text-xs font-bold truncate text-neutral-100">{chapter.title}</h3>
                    </div>
                    <p className="text-[11px] text-neutral-400 line-clamp-1 mt-0.5">
                      {chapter.subtitle}
                    </p>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      isActive ? 'text-amber-400 translate-x-0.5' : 'text-neutral-600'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Chapter Content Card (Right) */}
        <div className="lg:col-span-8">
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 sm:p-8 space-y-6 shadow-sm">
            {/* Chapter Header */}
            <div className="border-b border-neutral-800 pb-5 space-y-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded">
                  Capítulo {activeChapter.number}
                </span>
                <span className="text-xs text-neutral-500">· Manual de Instruções</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-neutral-100 tracking-tight">
                {activeChapter.title}
              </h2>
              <p className="text-xs text-neutral-400 leading-relaxed">{activeChapter.subtitle}</p>
            </div>

            {/* Chapter Body */}
            <div className="text-sm leading-relaxed">{activeChapter.content}</div>

            {/* Footer Navigation */}
            <div className="border-t border-neutral-800 pt-5 flex items-center justify-between text-xs">
              <span className="text-neutral-500">
                AI Studio · Plataforma de Gestão de Serviços & Engenharia
              </span>

              <div className="flex items-center gap-2">
                {/* Next Chapter Button */}
                {(() => {
                  const currentIndex = chapters.findIndex((c) => c.id === activeChapter.id);
                  const nextChapter = chapters[currentIndex + 1];
                  if (!nextChapter) return null;
                  return (
                    <button
                      onClick={() => setActiveChapterId(nextChapter.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors font-medium cursor-pointer"
                    >
                      <span>Próximo: {nextChapter.title}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-amber-400" />
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

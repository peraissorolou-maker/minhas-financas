/* =========================================================
   MINHAS FINANÇAS
   Partes deste arquivo:
   1. Configurações (categorias, meses)
   2. Dados (salvar e carregar no navegador)
   3. Ajudantes (dinheiro e datas)
   4. Cálculos
   5. Desenhar as telas
   6. Janelas e formulários
   7. Dados de exemplo
   8. Backup (exportar e importar)
   9. Cliques e início do app

   Importante: todo dinheiro é guardado em CENTAVOS (número
   inteiro). Assim R$ 10,50 vira 1050 e não há erro de conta.
   ========================================================= */

/* ---------- 1. Configurações ---------- */

const CHAVE_DO_ARMAZENAMENTO = 'minhasFinancas';

// nome da categoria -> ícone
const TIPOS_DE_ENTRADA = {
  'Salário': '💼',
  'Freelance': '🧑‍💻',
  'Rendimentos': '📈',
  'Presente': '🎁',
  'Outras entradas': '💰'
};

const CATEGORIAS_DE_SAIDA = {
  'Moradia': '🏠',
  'Alimentação': '🍎',
  'Transporte': '🚌',
  'Saúde': '💊',
  'Educação': '📚',
  'Lazer': '🎉',
  'Compras': '🛍️',
  'Contas': '🧾',
  'Outros': '📦'
};

const NOMES_DOS_MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

/* ---------- 2. Dados ---------- */

function dadosVazios() {
  return {
    movimentacoes: [],   // { id, tipo: 'entrada' ou 'saida', descricao, valor, data: '2026-12-22', categoria }
    caixinhas: [],       // { id, nome, icone, valorAlvo, valorGuardado, prazo: '2027-06' ou '' }
    meta: { valorAlvo: 0, prazo: '2027-12' },
    saldoInicial: 0
  };
}

function carregarDados() {
  try {
    const textoSalvo = localStorage.getItem(CHAVE_DO_ARMAZENAMENTO);
    return textoSalvo ? { ...dadosVazios(), ...JSON.parse(textoSalvo) } : dadosVazios();
  } catch (erro) {
    console.error('Não consegui ler os dados salvos:', erro);
    return dadosVazios();
  }
}

function salvarDados() {
  try {
    localStorage.setItem(CHAVE_DO_ARMAZENAMENTO, JSON.stringify(dados));
  } catch (erro) {
    alert('Não consegui salvar os dados neste navegador. Verifique se ele não está em modo anônimo ou sem espaço.');
  }
}

// salva e redesenha tudo (use depois de qualquer mudança)
function salvarEAtualizar() {
  salvarDados();
  desenharTudo();
}

let dados = carregarDados();

/* ---------- 3. Ajudantes ---------- */

const formatadorDeDinheiro = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

function formatarDinheiro(centavos) {
  return formatadorDeDinheiro.format(centavos / 100);
}

// transforma "1.234,56" em 123456 (centavos). Devolve null se não for um número.
function lerDinheiro(texto) {
  let limpo = texto.replace('R$', '').replace(/\s/g, '');
  if (limpo.includes(',')) {
    limpo = limpo.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    limpo = limpo.replace(/\./g, '');   // "5.000" é cinco mil
  }
  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) return null;
  return Math.round(Number(limpo) * 100);
}

// transforma 123456 em "1234,56", para preencher um campo
function dinheiroParaCampo(centavos) {
  return (centavos / 100).toFixed(2).replace('.', ',');
}

function doisDigitos(numero) {
  return String(numero).padStart(2, '0');
}

// "2026-12" a partir de uma data
function chaveDoMes(data) {
  return data.getFullYear() + '-' + doisDigitos(data.getMonth() + 1);
}

function dataDeHoje() {
  const agora = new Date();
  return chaveDoMes(agora) + '-' + doisDigitos(agora.getDate());
}

// somarMeses('2026-12', 1) devolve '2027-01'
function somarMeses(mes, quantidade) {
  const [ano, numeroDoMes] = mes.split('-').map(Number);
  return chaveDoMes(new Date(ano, numeroDoMes - 1 + quantidade, 1));
}

// quantos meses existem entre o mês inicial e o final
function mesesEntre(mesInicial, mesFinal) {
  const [anoA, mesA] = mesInicial.split('-').map(Number);
  const [anoB, mesB] = mesFinal.split('-').map(Number);
  return (anoB - anoA) * 12 + (mesB - mesA);
}

function nomeDoMes(mes) {
  const [ano, numeroDoMes] = mes.split('-').map(Number);
  return NOMES_DOS_MESES[numeroDoMes - 1] + ' de ' + ano;
}

function nomeCurtoDoMes(mes) {
  return NOMES_DOS_MESES[Number(mes.slice(5)) - 1].slice(0, 3);
}

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// evita que um texto digitado seja interpretado como HTML
function protegerTexto(texto) {
  const caixa = document.createElement('div');
  caixa.textContent = texto;
  return caixa.innerHTML.replace(/"/g, '&quot;');
}

function elemento(id) {
  return document.getElementById(id);
}

/* ---------- 4. Cálculos ---------- */

function movimentacoesDoMes(mes) {
  return dados.movimentacoes.filter(item => item.data.startsWith(mes));
}

function somar(lista) {
  return lista.reduce((total, item) => total + item.valor, 0);
}

function resumoDoMes(mes) {
  const doMes = movimentacoesDoMes(mes);
  const entrou = somar(doMes.filter(item => item.tipo === 'entrada'));
  const saiu = somar(doMes.filter(item => item.tipo === 'saida'));
  return { entrou, saiu, sobrou: entrou - saiu };
}

// todo o dinheiro que você tem hoje (lançamentos futuros ainda não contam)
function dinheiroTotal() {
  const hoje = dataDeHoje();
  return dados.movimentacoes
    .filter(item => item.data <= hoje)
    .reduce((total, item) => total + (item.tipo === 'entrada' ? item.valor : -item.valor), dados.saldoInicial);
}

function totalNasCaixinhas() {
  return dados.caixinhas.reduce((total, caixinha) => total + caixinha.valorGuardado, 0);
}

// o que não está reservado em nenhuma caixinha
function dinheiroLivre() {
  return dinheiroTotal() - totalNasCaixinhas();
}

// quanto costuma sobrar por mês: média dos últimos 3 meses fechados
function ritmoMensal() {
  const mesAtual = chaveDoMes(new Date());
  const mesesFechados = [1, 2, 3]
    .map(volta => somarMeses(mesAtual, -volta))
    .filter(mes => movimentacoesDoMes(mes).length > 0);

  if (mesesFechados.length > 0) {
    const soma = mesesFechados.reduce((total, mes) => total + resumoDoMes(mes).sobrou, 0);
    const explicacao = mesesFechados.length === 1
      ? 'no último mês fechado'
      : `na média dos últimos ${mesesFechados.length} meses fechados`;
    return { valor: Math.round(soma / mesesFechados.length), explicacao };
  }
  if (movimentacoesDoMes(mesAtual).length > 0) {
    return { valor: resumoDoMes(mesAtual).sobrou, explicacao: 'neste mês (ainda não há meses anteriores)' };
  }
  return null;
}

/* ---------- 5. Desenhar as telas ---------- */

let telaAtual = 'visao';
let mesSelecionado = chaveDoMes(new Date());

function desenharTudo() {
  elemento('nomeDoMes').textContent = nomeDoMes(mesSelecionado);
  desenharVisaoGeral();
  desenharMovimentacoes();
  desenharCaixinhas();
  desenharMeta();
}

function mostrarTela(nomeDaTela) {
  telaAtual = nomeDaTela;
  document.querySelectorAll('.tela').forEach(tela => {
    tela.hidden = tela.id !== 'tela-' + nomeDaTela;
  });
  document.querySelectorAll('.menu button').forEach(botao => {
    const ativo = botao.dataset.tela === nomeDaTela;
    botao.classList.toggle('ativo', ativo);
    botao.setAttribute('aria-current', ativo ? 'page' : 'false');
  });
  elemento('navegadorMes').hidden = !(nomeDaTela === 'visao' || nomeDaTela === 'movimentacoes');
  window.scrollTo(0, 0);
}

function desenharVisaoGeral() {
  const { entrou, saiu, sobrou } = resumoDoMes(mesSelecionado);
  elemento('boasVindas').hidden = dados.movimentacoes.length > 0;

  elemento('totalEntrou').textContent = formatarDinheiro(entrou);
  elemento('totalSaiu').textContent = formatarDinheiro(saiu);
  elemento('totalSobrou').textContent = formatarDinheiro(sobrou);
  elemento('totalSobrou').classList.toggle('negativo', sobrou < 0);

  const indice = entrou > 0 ? Math.round((sobrou / entrou) * 100) : null;
  elemento('indicePoupanca').textContent = indice === null ? '—' : indice + '%';
  elemento('indicePoupanca').classList.toggle('negativo', indice !== null && indice < 0);

  let frase = 'Sem entradas neste mês';
  if (indice !== null) {
    if (indice >= 20) frase = 'Ótimo ritmo! 👏';
    else if (indice >= 10) frase = 'Bom começo 🌱';
    else if (indice >= 0) frase = 'Dá para guardar mais';
    else frase = 'Gastou mais do que entrou';
  }
  elemento('textoPoupanca').textContent = frase;

  desenharGraficoCategorias();
  desenharGraficoMeses();
}

function desenharGraficoCategorias() {
  const saidas = movimentacoesDoMes(mesSelecionado).filter(item => item.tipo === 'saida');
  const area = elemento('graficoCategorias');

  if (saidas.length === 0) {
    area.innerHTML = '<p class="vazio">Nada por aqui ainda 🍃<br>Nenhum gasto neste mês.</p>';
    return;
  }

  const totalPorCategoria = {};
  saidas.forEach(item => {
    totalPorCategoria[item.categoria] = (totalPorCategoria[item.categoria] || 0) + item.valor;
  });
  const emOrdem = Object.entries(totalPorCategoria).sort((a, b) => b[1] - a[1]);
  const maiorValor = emOrdem[0][1];
  const totalGasto = somar(saidas);

  area.innerHTML = emOrdem.map(([categoria, valor]) => `
    <div class="categoria">
      <div class="categoria-texto">
        <span>${CATEGORIAS_DE_SAIDA[categoria] || '📦'} ${protegerTexto(categoria)}</span>
        <span><strong>${formatarDinheiro(valor)}</strong> · ${Math.round(valor / totalGasto * 100)}%</span>
      </div>
      <div class="categoria-barra" style="width: ${valor / maiorValor * 100}%"></div>
    </div>`).join('');
}

// arredonda o topo do gráfico para um número "bonito" (ex.: 8.000)
function topoDoGrafico(maiorValor) {
  const tamanho = Math.pow(10, Math.floor(Math.log10(maiorValor)));
  const opcoes = [1, 2, 4, 5, 6, 8, 10];
  return opcoes.find(opcao => opcao * tamanho >= maiorValor) * tamanho;
}

function valorDoEixo(centavos) {
  const reais = centavos / 100;
  return reais >= 1000 ? (reais / 1000).toLocaleString('pt-BR') + ' mil' : reais.toLocaleString('pt-BR');
}

function desenharGraficoMeses() {
  // os 6 meses que terminam no mês selecionado
  const meses = [5, 4, 3, 2, 1, 0].map(volta => somarMeses(mesSelecionado, -volta));
  const resumos = meses.map(mes => ({ mes, ...resumoDoMes(mes) }));
  const maiorValor = Math.max(...resumos.map(r => Math.max(r.entrou, r.saiu)));
  const area = elemento('graficoMeses');

  if (maiorValor === 0) {
    area.innerHTML = '<p class="vazio">Nada por aqui ainda 🍃<br>Sem movimentações nesses meses.</p>';
    return;
  }

  const topo = topoDoGrafico(maiorValor);
  const tabelaEstavaAberta = area.querySelector('details')?.open;

  area.innerHTML = `
    <div class="legenda">
      <span><i class="cor-entrada"></i>Entradas</span>
      <span><i class="cor-saida"></i>Saídas</span>
    </div>
    <div class="grafico-colunas">
      <div class="eixo" aria-hidden="true">
        <span>${valorDoEixo(topo)}</span><span>${valorDoEixo(topo / 2)}</span><span>0</span>
      </div>
      <div class="area">
        <div class="colunas">
          ${resumos.map(r => `
            <div class="grupo" tabindex="0" data-dica="${nomeDoMes(r.mes)}
Entrou: ${formatarDinheiro(r.entrou)}
Saiu: ${formatarDinheiro(r.saiu)}
Sobrou: ${formatarDinheiro(r.sobrou)}">
              <div class="coluna cor-entrada" style="height: ${r.entrou / topo * 100}%"></div>
              <div class="coluna cor-saida" style="height: ${r.saiu / topo * 100}%"></div>
            </div>`).join('')}
        </div>
        <div class="meses">${meses.map(mes => `<span>${nomeCurtoDoMes(mes)}</span>`).join('')}</div>
      </div>
    </div>
    <details ${tabelaEstavaAberta ? 'open' : ''}>
      <summary>Ver em tabela</summary>
      <table>
        <tr><th>Mês</th><th>Entrou</th><th>Saiu</th></tr>
        ${resumos.map(r => `<tr><td>${nomeCurtoDoMes(r.mes)}/${r.mes.slice(2, 4)}</td>
          <td>${formatarDinheiro(r.entrou)}</td><td>${formatarDinheiro(r.saiu)}</td></tr>`).join('')}
      </table>
    </details>`;
}

function desenharMovimentacoes() {
  const filtro = elemento('filtroTipo').value;
  const lista = movimentacoesDoMes(mesSelecionado)
    .filter(item => filtro === 'todas' || item.tipo === filtro)
    .sort((a, b) => b.data.localeCompare(a.data));

  if (lista.length === 0) {
    elemento('listaMovimentacoes').innerHTML =
      '<li class="vazio">Nada por aqui ainda 🍃<br>Use os botões acima para registrar uma movimentação.</li>';
    return;
  }

  elemento('listaMovimentacoes').innerHTML = lista.map(item => {
    const icones = item.tipo === 'entrada' ? TIPOS_DE_ENTRADA : CATEGORIAS_DE_SAIDA;
    const [ano, mes, dia] = item.data.split('-');
    const sinal = item.tipo === 'entrada' ? '+' : '−';
    return `
      <li class="item ${item.tipo}">
        <span class="item-icone" aria-hidden="true">${icones[item.categoria] || '📦'}</span>
        <div class="item-texto">
          ${protegerTexto(item.descricao)}
          <small>${protegerTexto(item.categoria)} · ${dia}/${mes}/${ano}</small>
        </div>
        <span class="item-valor">${sinal} ${formatarDinheiro(item.valor)}</span>
        <div class="item-botoes">
          <button type="button" class="botao-icone" data-acao="editar-movimentacao" data-id="${item.id}" aria-label="Editar ${protegerTexto(item.descricao)}">✏️</button>
          <button type="button" class="botao-icone" data-acao="excluir-movimentacao" data-id="${item.id}" aria-label="Excluir ${protegerTexto(item.descricao)}">🗑️</button>
        </div>
      </li>`;
  }).join('');
}

// texto de "quanto preciso guardar por mês" de uma caixinha
function planoDaCaixinha(caixinha) {
  const falta = caixinha.valorAlvo - caixinha.valorGuardado;
  if (falta <= 0) return '🎉 Sonho alcançado!';
  if (!caixinha.prazo) return 'Sem prazo. Defina um para ver quanto guardar por mês.';

  const mesAtual = chaveDoMes(new Date());
  if (caixinha.prazo < mesAtual) return '⏰ O prazo já passou. Edite para escolher um novo.';

  const meses = Math.max(1, mesesEntre(mesAtual, caixinha.prazo));
  return `Guarde <strong>${formatarDinheiro(Math.ceil(falta / meses))}</strong> por mês até ${nomeDoMes(caixinha.prazo).toLowerCase()}.`;
}

function desenharCaixinhas() {
  const livre = dinheiroLivre();
  elemento('totalNasCaixinhas').textContent = formatarDinheiro(totalNasCaixinhas());
  elemento('dinheiroLivre').textContent = formatarDinheiro(livre);
  elemento('dinheiroLivre').classList.toggle('negativo', livre < 0);

  elemento('avisoLivre').hidden = livre >= 0;
  elemento('avisoLivre').textContent =
    'Suas caixinhas somam mais do que o dinheiro que você tem. Resgate um pouco ou confira suas movimentações.';

  if (dados.caixinhas.length === 0) {
    elemento('listaCaixinhas').innerHTML =
      '<div class="cartao vazio">Nada por aqui ainda 🐷<br>Crie uma caixinha para o seu primeiro sonho.</div>';
    return;
  }

  elemento('listaCaixinhas').innerHTML = dados.caixinhas.map(caixinha => {
    const porcentagem = Math.min(100, Math.floor(caixinha.valorGuardado / caixinha.valorAlvo * 100));
    return `
      <article class="cartao caixinha">
        <header>
          <span class="item-icone" aria-hidden="true">${caixinha.icone}</span>
          <h3>${protegerTexto(caixinha.nome)}</h3>
          <button type="button" class="botao-icone" data-acao="editar-caixinha" data-id="${caixinha.id}" aria-label="Editar caixinha">✏️</button>
          <button type="button" class="botao-icone" data-acao="excluir-caixinha" data-id="${caixinha.id}" aria-label="Excluir caixinha">🗑️</button>
        </header>
        <div><strong>${formatarDinheiro(caixinha.valorGuardado)}</strong> <span class="suave">de ${formatarDinheiro(caixinha.valorAlvo)}</span></div>
        <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${porcentagem}">
          <div style="width: ${porcentagem}%"></div>
        </div>
        <small class="suave">${porcentagem}% concluído</small>
        <p class="suave">${planoDaCaixinha(caixinha)}</p>
        <div class="caixinha-botoes">
          <button type="button" class="botao principal" data-acao="guardar" data-id="${caixinha.id}">Guardar</button>
          <button type="button" class="botao discreto" data-acao="resgatar" data-id="${caixinha.id}">Resgatar</button>
        </div>
      </article>`;
  }).join('');
}

function desenharMeta() {
  const { valorAlvo, prazo } = dados.meta;
  const total = dinheiroTotal();
  const painel = elemento('painelMeta');
  const anoDaMeta = prazo.slice(0, 4);

  if (!valorAlvo) {
    painel.innerHTML = `
      <h2>Meta ${anoDaMeta}</h2>
      <p class="vazio">Nada por aqui ainda 🎯<br>Diga abaixo quanto você quer ter até ${nomeDoMes(prazo).toLowerCase()}.</p>`;
    return;
  }

  const falta = Math.max(0, valorAlvo - total);
  const mesesRestantes = mesesEntre(chaveDoMes(new Date()), prazo);
  const porMes = Math.ceil(falta / Math.max(1, mesesRestantes));
  const porcentagem = Math.max(0, Math.min(100, Math.floor(total / valorAlvo * 100)));
  const ritmo = ritmoMensal();

  let veredito = '';
  let classe = 'atencao';

  if (falta === 0) {
    classe = 'bom';
    veredito = '🎉 <strong>Você chegou na meta!</strong> Que tal definir a próxima?';
  } else if (mesesRestantes < 0) {
    veredito = '⏰ <strong>O prazo da meta já passou.</strong> Escolha uma nova data abaixo.';
  } else if (!ritmo) {
    veredito = 'Registre suas movimentações para eu calcular se você chega lá.';
  } else {
    const previsao = total + ritmo.valor * mesesRestantes;
    const base = `Sobraram <strong>${formatarDinheiro(ritmo.valor)}</strong> por mês ${ritmo.explicacao}.`;
    if (previsao >= valorAlvo) {
      classe = 'bom';
      veredito = `✅ <strong>Sim, no ritmo atual você chega lá!</strong><br>${base} Previsão para ${nomeDoMes(prazo).toLowerCase()}: <strong>${formatarDinheiro(previsao)}</strong>.`;
    } else {
      const extra = Math.max(0, porMes - ritmo.valor);
      veredito = `⚠️ <strong>No ritmo atual, ainda não.</strong><br>${base} Previsão para ${nomeDoMes(prazo).toLowerCase()}: <strong>${formatarDinheiro(previsao)}</strong>. Para chegar, guarde <strong>${formatarDinheiro(extra)} a mais</strong> por mês.`;
    }
  }

  painel.innerHTML = `
    <h2>Meta ${anoDaMeta}: ${formatarDinheiro(valorAlvo)} até ${nomeDoMes(prazo).toLowerCase()}</h2>
    <p class="suave">Você tem hoje</p>
    <p class="numero-grande ${total < 0 ? 'negativo' : ''}">${formatarDinheiro(total)}</p>
    <div class="progresso" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${porcentagem}">
      <div style="width: ${porcentagem}%"></div>
    </div>
    <small class="suave">${porcentagem}% da meta</small>
    <div class="meta-detalhes">
      <div><span>Falta</span><strong>${formatarDinheiro(falta)}</strong></div>
      <div><span>Meses restantes</span><strong>${Math.max(0, mesesRestantes)}</strong></div>
      <div><span>Guardar por mês</span><strong>${mesesRestantes < 0 ? '—' : formatarDinheiro(porMes)}</strong></div>
    </div>
    <p class="veredito ${classe}">${veredito}</p>`;
}

// preenche o formulário da meta com o que está salvo
function preencherFormularioMeta() {
  const { valorAlvo, prazo } = dados.meta;
  const [ano, mes] = prazo.split('-');
  elemento('campoMetaValor').value = valorAlvo ? dinheiroParaCampo(valorAlvo) : '';
  elemento('campoSaldoInicial').value = dados.saldoInicial ? dinheiroParaCampo(dados.saldoInicial) : '';
  preencherSeletores(elemento('campoMetaMes'), elemento('campoMetaAno'), Number(ano));
  elemento('campoMetaMes').value = mes;
  elemento('campoMetaAno').value = ano;
  elemento('erroMeta').textContent = '';
}

// monta as opções de mês e ano
function preencherSeletores(seletorMes, seletorAno, anoSalvo, textoSemPrazo) {
  const anoAtual = new Date().getFullYear();
  const primeiroAno = Math.min(anoAtual, anoSalvo || anoAtual);
  const ultimoAno = Math.max(anoAtual + 30, anoSalvo || anoAtual);

  const opcaoVazia = textoSemPrazo ? `<option value="">${textoSemPrazo}</option>` : '';
  seletorMes.innerHTML = opcaoVazia + NOMES_DOS_MESES
    .map((nome, posicao) => `<option value="${doisDigitos(posicao + 1)}">${nome}</option>`).join('');

  let anos = '';
  for (let ano = primeiroAno; ano <= ultimoAno; ano++) anos += `<option value="${ano}">${ano}</option>`;
  seletorAno.innerHTML = anos;
}

/* ---------- 6. Janelas e formulários ---------- */

// guardam o que está sendo editado no momento
let idEmEdicao = null;
let tipoEmEdicao = 'saida';
let operacaoCaixinha = 'guardar';
let acaoConfirmada = null;

function pedirConfirmacao(texto, aoConfirmar) {
  elemento('textoConfirmar').textContent = texto;
  acaoConfirmada = aoConfirmar;
  elemento('janelaConfirmar').showModal();
}

function abrirMovimentacao(tipo, item) {
  idEmEdicao = item ? item.id : null;
  tipoEmEdicao = tipo;
  const ehEntrada = tipo === 'entrada';
  const opcoes = ehEntrada ? TIPOS_DE_ENTRADA : CATEGORIAS_DE_SAIDA;

  elemento('tituloMovimentacao').textContent = (item ? 'Editar ' : 'Nova ') + (ehEntrada ? 'entrada' : 'saída');
  elemento('rotuloCategoria').textContent = ehEntrada ? 'Tipo' : 'Categoria';
  elemento('campoCategoria').innerHTML = Object.keys(opcoes).map(nome => `<option>${nome}</option>`).join('');

  // se estiver vendo outro mês, a data sugerida é o dia 1 dele
  const hoje = dataDeHoje();
  const dataSugerida = hoje.startsWith(mesSelecionado) ? hoje : mesSelecionado + '-01';

  elemento('campoDescricao').value = item ? item.descricao : '';
  elemento('campoValor').value = item ? dinheiroParaCampo(item.valor) : '';
  elemento('campoData').value = item ? item.data : dataSugerida;
  if (item) elemento('campoCategoria').value = item.categoria;
  elemento('erroMovimentacao').textContent = '';
  elemento('janelaMovimentacao').showModal();
}

function salvarMovimentacao(evento) {
  evento.preventDefault();
  const descricao = elemento('campoDescricao').value.trim();
  const valor = lerDinheiro(elemento('campoValor').value);
  const data = elemento('campoData').value;
  const categoria = elemento('campoCategoria').value;

  let problema = '';
  if (!valor) problema = 'Digite um valor maior que zero, como 150,00.';
  else if (!data) problema = 'Escolha a data.';
  if (problema) {
    elemento('erroMovimentacao').textContent = problema;
    return;
  }

  const movimentacao = { id: idEmEdicao || novoId(), tipo: tipoEmEdicao, descricao: descricao || categoria, valor, data, categoria };
  if (idEmEdicao) {
    dados.movimentacoes = dados.movimentacoes.map(item => item.id === idEmEdicao ? movimentacao : item);
  } else {
    dados.movimentacoes.push(movimentacao);
  }

  mesSelecionado = data.slice(0, 7);   // mostra o mês do que foi salvo
  elemento('janelaMovimentacao').close();
  salvarEAtualizar();
}

function abrirCaixinha(caixinha) {
  idEmEdicao = caixinha ? caixinha.id : null;
  const [ano, mes] = caixinha && caixinha.prazo ? caixinha.prazo.split('-') : ['', ''];

  elemento('tituloCaixinha').textContent = caixinha ? 'Editar caixinha' : 'Nova caixinha';
  elemento('campoNomeCaixinha').value = caixinha ? caixinha.nome : '';
  elemento('campoIcone').value = caixinha ? caixinha.icone : '⭐';
  elemento('campoValorAlvo').value = caixinha ? dinheiroParaCampo(caixinha.valorAlvo) : '';
  preencherSeletores(elemento('campoPrazoMes'), elemento('campoPrazoAno'), Number(ano) || 0, 'Sem prazo');
  elemento('campoPrazoMes').value = mes;
  elemento('campoPrazoAno').value = ano || String(new Date().getFullYear() + 1);
  elemento('erroCaixinha').textContent = '';
  elemento('janelaCaixinha').showModal();
}

function salvarCaixinha(evento) {
  evento.preventDefault();
  const nome = elemento('campoNomeCaixinha').value.trim();
  const valorAlvo = lerDinheiro(elemento('campoValorAlvo').value);
  const mes = elemento('campoPrazoMes').value;
  const prazo = mes ? elemento('campoPrazoAno').value + '-' + mes : '';
  const antiga = dados.caixinhas.find(caixinha => caixinha.id === idEmEdicao);

  let problema = '';
  if (!nome) problema = 'Dê um nome para o seu sonho.';
  else if (!valorAlvo) problema = 'Digite um valor alvo maior que zero.';
  else if (prazo && prazo < chaveDoMes(new Date())) problema = 'O prazo precisa ser deste mês em diante.';
  if (problema) {
    elemento('erroCaixinha').textContent = problema;
    return;
  }

  const caixinha = {
    id: idEmEdicao || novoId(),
    nome,
    icone: elemento('campoIcone').value,
    valorAlvo,
    valorGuardado: antiga ? antiga.valorGuardado : 0,
    prazo
  };
  if (antiga) {
    dados.caixinhas = dados.caixinhas.map(item => item.id === idEmEdicao ? caixinha : item);
  } else {
    dados.caixinhas.push(caixinha);
  }

  elemento('janelaCaixinha').close();
  salvarEAtualizar();
}

function abrirValor(operacao, caixinha) {
  idEmEdicao = caixinha.id;
  operacaoCaixinha = operacao;
  const guardando = operacao === 'guardar';

  elemento('tituloValor').textContent = (guardando ? 'Guardar em ' : 'Resgatar de ') + caixinha.nome;
  elemento('dicaValor').textContent = guardando
    ? 'Dinheiro livre: ' + formatarDinheiro(Math.max(0, dinheiroLivre()))
    : 'Guardado aqui: ' + formatarDinheiro(caixinha.valorGuardado);
  elemento('botaoConfirmarValor').textContent = guardando ? 'Guardar' : 'Resgatar';
  elemento('campoQuantia').value = '';
  elemento('erroValor').textContent = '';
  elemento('janelaValor').showModal();
}

function confirmarValor(evento) {
  evento.preventDefault();
  const caixinha = dados.caixinhas.find(item => item.id === idEmEdicao);
  const quantia = lerDinheiro(elemento('campoQuantia').value);

  let problema = '';
  if (!quantia) {
    problema = 'Digite um valor maior que zero.';
  } else if (operacaoCaixinha === 'guardar' && quantia > dinheiroLivre()) {
    problema = 'Você não tem esse valor livre. Registre suas entradas ou informe, na tela Meta, o dinheiro que já tinha.';
  } else if (operacaoCaixinha === 'resgatar' && quantia > caixinha.valorGuardado) {
    problema = 'Essa caixinha não tem tudo isso.';
  }
  if (problema) {
    elemento('erroValor').textContent = problema;
    return;
  }

  caixinha.valorGuardado += operacaoCaixinha === 'guardar' ? quantia : -quantia;
  elemento('janelaValor').close();
  salvarEAtualizar();
}

function salvarMeta(evento) {
  evento.preventDefault();
  const valorAlvo = lerDinheiro(elemento('campoMetaValor').value);
  const textoSaldo = elemento('campoSaldoInicial').value.trim();
  const saldoInicial = textoSaldo ? lerDinheiro(textoSaldo) : 0;
  const prazo = elemento('campoMetaAno').value + '-' + elemento('campoMetaMes').value;

  let problema = '';
  if (!valorAlvo) problema = 'Digite quanto você quer ter, como 50.000,00.';
  else if (saldoInicial === null) problema = 'Confira o valor que você já tinha.';
  else if (prazo < chaveDoMes(new Date())) problema = 'Escolha um mês daqui para a frente.';
  if (problema) {
    elemento('erroMeta').textContent = problema;
    return;
  }

  dados.meta = { valorAlvo, prazo };
  dados.saldoInicial = saldoInicial;
  salvarEAtualizar();
  preencherFormularioMeta();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ---------- 7. Dados de exemplo ---------- */

function criarDadosDeExemplo() {
  const exemplo = dadosVazios();
  const mesAtual = chaveDoMes(new Date());
  const hoje = new Date().getDate();

  function lancar(mes, dia, tipo, categoria, descricao, reais) {
    // no mês atual, nada fica com data no futuro
    const diaCerto = mes === mesAtual ? Math.min(dia, hoje) : dia;
    exemplo.movimentacoes.push({
      id: novoId(), tipo, categoria, descricao,
      valor: Math.round(reais * 100),
      data: mes + '-' + doisDigitos(diaCerto)
    });
  }

  for (let volta = 5; volta >= 0; volta--) {
    const mes = somarMeses(mesAtual, -volta);
    const variacao = [120, -80, 210, -150, 60, 0][volta];   // para os meses não ficarem iguais

    lancar(mes, 5, 'entrada', 'Salário', 'Salário', 6200);
    lancar(mes, 12, 'entrada', 'Freelance', 'Projeto extra', 800 + variacao * 2);
    lancar(mes, 20, 'entrada', 'Rendimentos', 'Rendimento da poupança', 95);

    lancar(mes, 6, 'saida', 'Moradia', 'Aluguel e condomínio', 1900);
    lancar(mes, 8, 'saida', 'Contas', 'Luz, água e internet', 390 + variacao / 2);
    lancar(mes, 9, 'saida', 'Alimentação', 'Mercado', 950 + variacao);
    lancar(mes, 14, 'saida', 'Transporte', 'Combustível e transporte', 420);
    lancar(mes, 16, 'saida', 'Lazer', 'Cinema e restaurantes', 480 - variacao);
    lancar(mes, 18, 'saida', 'Saúde', 'Farmácia e academia', 230);
    if (volta === 0) lancar(mes, 19, 'saida', 'Compras', 'Presentes de Natal', 650);
  }

  const anoQueVem = new Date().getFullYear() + 1;
  function caixinha(nome, icone, alvo, guardado, prazo) {
    exemplo.caixinhas.push({ id: novoId(), nome, icone, valorAlvo: alvo * 100, valorGuardado: guardado * 100, prazo });
  }
  caixinha('Comprar um carro', '🚗', 35000, 4500, (anoQueVem + 1) + '-06');
  caixinha('Entrada do apê', '🏠', 60000, 7000, (anoQueVem + 2) + '-12');
  caixinha('Viagem dos sonhos', '✈️', 12000, 3000, anoQueVem + '-10');
  caixinha('Reserva de emergência', '🛟', 18000, 9000, '');

  exemplo.saldoInicial = 12000 * 100;
  exemplo.meta = { valorAlvo: 60000 * 100, prazo: anoQueVem + '-12' };
  return exemplo;
}

function temDados() {
  return dados.movimentacoes.length > 0 || dados.caixinhas.length > 0 ||
    dados.meta.valorAlvo > 0 || dados.saldoInicial > 0;
}

function substituirDados(novosDados) {
  dados = novosDados;
  mesSelecionado = chaveDoMes(new Date());
  salvarEAtualizar();
  preencherFormularioMeta();
}

/* ---------- 8. Backup (exportar e importar) ---------- */

function avisarBackup(texto) {
  elemento('avisoBackup').textContent = texto;
}

async function exportarBackup() {
  const backup = { app: 'minhas-financas', versao: 1, exportadoEm: new Date().toISOString(), dados };
  const nomeDoArquivo = 'backup-financas-' + dataDeHoje() + '.json';
  const arquivo = new File([JSON.stringify(backup, null, 2)], nomeDoArquivo, { type: 'application/json' });

  // no celular, abre o menu "Compartilhar" (Drive, WhatsApp, e-mail...)
  const ehCelular = window.matchMedia('(pointer: coarse)').matches;
  if (ehCelular && navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo] });
      avisarBackup('Backup compartilhado ✅');
      return;
    } catch (erro) {
      if (erro.name === 'AbortError') return;   // a pessoa fechou o menu
    }
  }

  // no computador (ou se compartilhar não funcionar), baixa o arquivo
  const link = document.createElement('a');
  link.href = URL.createObjectURL(arquivo);
  link.download = nomeDoArquivo;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  avisarBackup('Backup salvo como ' + nomeDoArquivo + ' ✅');
}

// confere o arquivo importado e copia só o que o app conhece.
// Devolve null se algo estiver errado.
function lerBackup(texto) {
  const ehId = valor => typeof valor === 'string' && /^[a-z0-9]+$/i.test(valor);
  const ehDinheiro = valor => Number.isSafeInteger(valor) && valor >= 0;
  const ehMes = valor => typeof valor === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(valor);
  const ehData = valor => typeof valor === 'string' && ehMes(valor.slice(0, 7)) && /^-(0[1-9]|[12]\d|3[01])$/.test(valor.slice(7));

  try {
    const backup = JSON.parse(texto);
    if (backup.app !== 'minhas-financas' || backup.versao !== 1) return null;
    const { movimentacoes, caixinhas, meta, saldoInicial } = backup.dados;

    const movimentacoesOk = movimentacoes.every(m => ehId(m.id) && (m.tipo === 'entrada' || m.tipo === 'saida') &&
      typeof m.descricao === 'string' && typeof m.categoria === 'string' && ehDinheiro(m.valor) && ehData(m.data));
    const caixinhasOk = caixinhas.every(c => ehId(c.id) && typeof c.nome === 'string' && typeof c.icone === 'string' &&
      c.icone.length <= 4 && !/[<>&"]/.test(c.icone) && ehDinheiro(c.valorAlvo) && c.valorAlvo > 0 &&
      ehDinheiro(c.valorGuardado) && (c.prazo === '' || ehMes(c.prazo)));
    if (!movimentacoesOk || !caixinhasOk || !ehDinheiro(meta.valorAlvo) || !ehMes(meta.prazo) || !ehDinheiro(saldoInicial)) {
      return null;
    }

    return {
      movimentacoes: movimentacoes.map(({ id, tipo, descricao, valor, data, categoria }) =>
        ({ id, tipo, descricao, valor, data, categoria })),
      caixinhas: caixinhas.map(({ id, nome, icone, valorAlvo, valorGuardado, prazo }) =>
        ({ id, nome, icone, valorAlvo, valorGuardado, prazo })),
      meta: { valorAlvo: meta.valorAlvo, prazo: meta.prazo },
      saldoInicial
    };
  } catch (erro) {
    return null;
  }
}

async function importarBackup(evento) {
  const arquivo = evento.target.files[0];
  evento.target.value = '';   // permite escolher o mesmo arquivo de novo
  if (!arquivo) return;

  const novosDados = lerBackup(await arquivo.text());
  if (!novosDados) {
    avisarBackup('Esse arquivo não é um backup válido deste app. Nada foi alterado.');
    return;
  }

  const restaurar = () => {
    substituirDados(novosDados);
    avisarBackup('Backup importado ✅');
  };
  if (!temDados()) return restaurar();
  pedirConfirmacao(`Importar o backup substitui tudo o que está neste aparelho por ${novosDados.movimentacoes.length} movimentações e ${novosDados.caixinhas.length} caixinhas do arquivo.`, restaurar);
}

/* ---------- 9. Cliques e início do app ---------- */

// o que cada botão com "data-acao" faz
const ACOES = {
  'nova-entrada': () => abrirMovimentacao('entrada'),
  'nova-saida': () => abrirMovimentacao('saida'),
  'nova-caixinha': () => abrirCaixinha(),

  'editar-movimentacao': id => {
    const item = dados.movimentacoes.find(m => m.id === id);
    abrirMovimentacao(item.tipo, item);
  },
  'excluir-movimentacao': id => {
    const item = dados.movimentacoes.find(m => m.id === id);
    pedirConfirmacao(`Excluir "${item.descricao}" (${formatarDinheiro(item.valor)})?`, () => {
      dados.movimentacoes = dados.movimentacoes.filter(m => m.id !== id);
      salvarEAtualizar();
    });
  },

  'editar-caixinha': id => abrirCaixinha(dados.caixinhas.find(c => c.id === id)),
  'excluir-caixinha': id => {
    const caixinha = dados.caixinhas.find(c => c.id === id);
    pedirConfirmacao(`Excluir a caixinha "${caixinha.nome}"? O dinheiro guardado nela volta a ficar livre.`, () => {
      dados.caixinhas = dados.caixinhas.filter(c => c.id !== id);
      salvarEAtualizar();
    });
  },
  'guardar': id => abrirValor('guardar', dados.caixinhas.find(c => c.id === id)),
  'resgatar': id => abrirValor('resgatar', dados.caixinhas.find(c => c.id === id)),

  'exportar': exportarBackup,
  'importar': () => elemento('campoArquivo').click(),

  'carregar-exemplo': () => {
    if (!temDados()) return substituirDados(criarDadosDeExemplo());
    pedirConfirmacao('Os dados de exemplo vão substituir tudo o que você cadastrou.', () => {
      substituirDados(criarDadosDeExemplo());
    });
  },
  'apagar-tudo': () => {
    pedirConfirmacao('Isso apaga todas as movimentações, caixinhas e a meta. Não dá para desfazer.', () => {
      substituirDados(dadosVazios());
    });
  }
};

document.addEventListener('click', evento => {
  const botaoDeTela = evento.target.closest('[data-tela]');
  if (botaoDeTela) mostrarTela(botaoDeTela.dataset.tela);

  const botaoDeAcao = evento.target.closest('[data-acao]');
  if (botaoDeAcao) ACOES[botaoDeAcao.dataset.acao](botaoDeAcao.dataset.id);

  const botaoFechar = evento.target.closest('[data-fechar]');
  if (botaoFechar) botaoFechar.closest('dialog').close();
});

elemento('botaoMesAnterior').addEventListener('click', () => {
  mesSelecionado = somarMeses(mesSelecionado, -1);
  desenharTudo();
});
elemento('botaoProximoMes').addEventListener('click', () => {
  mesSelecionado = somarMeses(mesSelecionado, 1);
  desenharTudo();
});

elemento('campoArquivo').addEventListener('change', importarBackup);
elemento('filtroTipo').addEventListener('change', desenharMovimentacoes);
elemento('formularioMovimentacao').addEventListener('submit', salvarMovimentacao);
elemento('formularioCaixinha').addEventListener('submit', salvarCaixinha);
elemento('formularioValor').addEventListener('submit', confirmarValor);
elemento('formularioMeta').addEventListener('submit', salvarMeta);

elemento('botaoSim').addEventListener('click', () => {
  elemento('janelaConfirmar').close();
  if (acaoConfirmada) acaoConfirmada();
  acaoConfirmada = null;
});

// caixinha de informação que aparece sobre o gráfico
function mostrarDica(evento) {
  const alvo = evento.target.closest('[data-dica]');
  const dica = elemento('dicaGrafico');
  if (!alvo) {
    dica.hidden = true;
    return;
  }
  dica.textContent = alvo.dataset.dica;
  dica.hidden = false;
  const posicao = alvo.getBoundingClientRect();
  const esquerda = posicao.left + posicao.width / 2 - dica.offsetWidth / 2;
  dica.style.left = Math.max(8, Math.min(esquerda, window.innerWidth - dica.offsetWidth - 8)) + 'px';
  dica.style.top = Math.max(8, posicao.top - dica.offsetHeight - 6) + 'px';
}
document.addEventListener('pointerover', mostrarDica);
document.addEventListener('focusin', mostrarDica);
window.addEventListener('scroll', () => { elemento('dicaGrafico').hidden = true; });

desenharTudo();
preencherFormularioMeta();
mostrarTela('visao');

// permite instalar e abrir sem internet (só funciona quando o app está num site https)
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(erro => console.warn('Sem modo offline:', erro));
}

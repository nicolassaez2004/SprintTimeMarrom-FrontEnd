import { API_BASE } from '../comum/config.mjs';
import { camposDoDicionario, enderecosDaApi, fichaDoArquivo } from './modelo.mjs';

const enderecos = enderecosDaApi(API_BASE);
const el = id => document.getElementById(id);

el('link-guia-api').href = enderecos.guia;
el('link-contrato-api').href = enderecos.contrato;

function elemento(tag, texto) {
  const no = document.createElement(tag);
  if (texto !== undefined) no.textContent = texto;
  return no;
}

function mostrarFicha(dicionario) {
  const linhas = fichaDoArquivo(dicionario).map(({ rotulo, valor, url }) => {
    const grupo = elemento('div');
    const dd = elemento('dd');
    if (url) {
      const link = elemento('a', valor);
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      dd.append(link);
    } else {
      dd.textContent = valor;
    }
    grupo.append(elemento('dt', rotulo), dd);
    return grupo;
  });
  el('dicionario-ficha').replaceChildren(...linhas);
}

function mostrarCampos(campos) {
  const linhas = campos.map(({ nome, tipo, descricao, anulavel }) => {
    const tr = elemento('tr');
    const th = elemento('th');
    th.scope = 'row';
    th.append(elemento('code', nome));
    const td = elemento('td', descricao);
    if (anulavel) td.append(elemento('span', ' Pode vir vazio.'));
    tr.append(th, elemento('td', tipo), td);
    return tr;
  });
  el('dicionario-campos').replaceChildren(...linhas);
}

async function carregarDicionario() {
  el('dicionario-erro').hidden = true;
  el('dicionario-conteudo').hidden = true;
  el('dicionario-carregando').hidden = false;
  try {
    const resposta = await fetch(enderecos.dicionario, { headers: { Accept: 'application/json' } });
    const corpo = await resposta.json().catch(() => null);
    if (!resposta.ok || !corpo) {
      throw new Error(corpo?.erro?.mensagem || 'O serviço respondeu com um erro. Tente de novo em alguns instantes.');
    }
    mostrarFicha(corpo);
    mostrarCampos(camposDoDicionario(corpo));
    el('dicionario-conteudo').hidden = false;
  } catch (erro) {
    el('dicionario-erro-texto').textContent = erro instanceof TypeError
      ? 'Não foi possível conectar ao serviço. Verifique a conexão e tente novamente.'
      : erro.message === 'DICIONARIO_INVALIDO' ? 'O serviço devolveu um dicionário sem campos.' : erro.message;
    el('dicionario-erro').hidden = false;
  } finally {
    el('dicionario-carregando').hidden = true;
  }
}

el('dicionario-tentar').addEventListener('click', carregarDicionario);
carregarDicionario();

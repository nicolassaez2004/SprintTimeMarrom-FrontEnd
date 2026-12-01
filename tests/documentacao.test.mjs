import assert from 'node:assert/strict';
import test from 'node:test';

import { camposDoDicionario, enderecosDaApi, fichaDoArquivo, urlSegura } from '../js/documentacao/modelo.mjs';

test('endereços da API partem da mesma base, com ou sem barra final', () => {
  assert.deepEqual(enderecosDaApi('http://127.0.0.1:5000/'), {
    guia: 'http://127.0.0.1:5000/docs/indicadores',
    contrato: 'http://127.0.0.1:5000/docs/indicadores/openapi.yaml',
    dicionario: 'http://127.0.0.1:5000/api/downloads/brutos/dicionario',
  });
  assert.equal(enderecosDaApi('https://api.exemplo.org').guia, 'https://api.exemplo.org/docs/indicadores');
});

test('ficha mostra só o que a API informou e nunca um link perigoso', () => {
  const ficha = fichaDoArquivo({
    arquivo: 'registros_gps_AAAA-MM-DD.parquet', formato: 'Parquet', fonte: 'SPTrans Olho Vivo',
    fonte_url: 'https://www.sptrans.com.br/desenvolvedores/', licenca: 'Livre', licenca_url: 'javascript:alert(1)',
  });
  assert.deepEqual(ficha.map(i => i.rotulo), ['Arquivo', 'Formato', 'Fonte', 'Licença']);
  assert.equal(ficha.find(i => i.rotulo === 'Fonte').url, 'https://www.sptrans.com.br/desenvolvedores/');
  assert.equal(ficha.find(i => i.rotulo === 'Licença').url, null);
  assert.equal(urlSegura('nao é url'), null);
});

test('campos trazem tipo com unidade e marcam os que podem vir vazios', () => {
  const campos = camposDoDicionario({ campos: [
    { nome: 'latitude', tipo: 'double', unidade: 'graus decimais', descricao: 'Latitude.', anulavel: true },
    { nome: 'id', tipo: 'int64', unidade: null, descricao: '', anulavel: false },
    { tipo: 'string' },
  ] });
  assert.deepEqual(campos, [
    { nome: 'latitude', tipo: 'double, em graus decimais', descricao: 'Latitude.', anulavel: true },
    { nome: 'id', tipo: 'int64', descricao: 'Sem descrição.', anulavel: false },
  ]);
  assert.throws(() => camposDoDicionario({}), /DICIONARIO_INVALIDO/);
});

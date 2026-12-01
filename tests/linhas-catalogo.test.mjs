import assert from 'node:assert/strict';
import test from 'node:test';

import {
  codigoOlhoVivo, letreiroDoCodigo, linhaConhecida, linhasParecidas, mensagemLinhaDesconhecida, normalizarLetreiro,
} from '../js/comum/linhas.mjs';

const CATALOGO = {
  linhas: { '8000-10': '#509E2F', '8000-21': '#509E2F', '3762-10': '#DA291C', '875A-10': '#0082BA' },
  olho_vivo: { '33887:1': '3762-10', '33888:2': '3762-10', '1100:1': '8000-10', '34268:2': '8000-10' },
};

test('reconhece a linha digitada com espaços ou minúsculas', () => {
  assert.equal(normalizarLetreiro(' 875a - 10 '), '875A-10');
  assert.equal(linhaConhecida(CATALOGO, '875a-10'), '875A-10');
  assert.equal(linhaConhecida(CATALOGO, '8000-10'), '8000-10');
  assert.equal(linhaConhecida(CATALOGO, 'XYZ-99'), null);
  assert.equal(linhaConhecida(null, '8000-10'), null);
});

test('linha inexistente vem com sugestões parecidas', () => {
  assert.deepEqual(linhasParecidas(CATALOGO, '8000-99'), ['8000-10', '8000-21']);
  assert.equal(mensagemLinhaDesconhecida(CATALOGO, '8000-99'), 'A linha 8000-99 não existe. Você quis dizer 8000-10, 8000-21?');
  assert.match(mensagemLinhaDesconhecida(CATALOGO, 'XYZ-99'), /não existe\. Escolha uma das sugestões/);
});

test('letreiro + sentido viram o código Olho Vivo, e o caminho inverso também', () => {
  assert.equal(codigoOlhoVivo(CATALOGO, '3762-10', '1'), '33887');
  assert.equal(codigoOlhoVivo(CATALOGO, '3762-10', '2'), '33888');
  assert.equal(codigoOlhoVivo(CATALOGO, '8000-21', '1'), null);  // sem código no catálogo
  assert.equal(codigoOlhoVivo(CATALOGO, 'XYZ-99', '1'), null);
  assert.deepEqual(letreiroDoCodigo(CATALOGO, '34268'), { letreiro: '8000-10', sentido: '2' });
  assert.equal(letreiroDoCodigo(CATALOGO, '999'), null);
});

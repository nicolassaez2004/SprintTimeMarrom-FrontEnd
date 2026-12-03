// avisarNoCampo: o aviso "clique de novo para consultar mesmo assim" não pode travar o reenvio.
// DOM mínimo simulado: campo com validade personalizada dentro de um formulário.
import test from 'node:test';
import assert from 'node:assert/strict';
import { avisarNoCampo } from '../js/comum/campos.mjs';

class Alvo {
  constructor() { this.ouvintes = []; }
  addEventListener(tipo, f, captura) { this.ouvintes.push({ tipo, f, captura }); }
  removeEventListener(tipo, f, captura) { this.ouvintes = this.ouvintes.filter(o => !(o.tipo === tipo && o.f === f && o.captura === captura)); }
  disparar(tipo, evento = {}) { for (const o of [...this.ouvintes]) if (o.tipo === tipo) o.f(evento); }
}

function montar() {
  const form = new Alvo();
  const campo = new Alvo();
  Object.assign(campo, {
    form, mensagem: '', relatado: 0,
    setCustomValidity(m) { this.mensagem = m; },
    reportValidity() { this.relatado++; return !this.mensagem; },
    closest: () => null,
  });
  const botao = sel => ({ closest: s => (s.includes(sel) ? {} : null) });
  return { form, campo, enviar: botao('button[type="submit"]'), outroBotao: { closest: () => null } };
}

test('com liberarNoReenvio, o clique em enviar limpa o aviso antes da validação nativa', () => {
  const { form, campo, enviar } = montar();
  avisarNoCampo(campo, 'A linha X não existe.', { liberarNoReenvio: true });
  assert.equal(campo.mensagem, 'A linha X não existe.');
  assert.equal(campo.relatado, 1);
  form.disparar('click', { target: enviar });
  assert.equal(campo.mensagem, '', 'o reenvio precisa passar pela validação');
  assert.equal(form.ouvintes.length, 0, 'o ouvinte do formulário é removido');
  assert.equal(campo.ouvintes.length, 0);
});

test('clique fora do botão de enviar mantém o aviso', () => {
  const { form, campo, outroBotao } = montar();
  avisarNoCampo(campo, 'A linha X não existe.', { liberarNoReenvio: true });
  form.disparar('click', { target: outroBotao });
  assert.equal(campo.mensagem, 'A linha X não existe.');
});

test('sem a opção, só editar o campo limpa o aviso (erros que precisam de correção)', () => {
  const { form, campo, enviar } = montar();
  avisarNoCampo(campo, 'O fim deve ser depois do início.');
  assert.equal(form.ouvintes.length, 0);
  form.disparar('click', { target: enviar });
  assert.equal(campo.mensagem, 'O fim deve ser depois do início.');
  campo.disparar('input');
  assert.equal(campo.mensagem, '');
  assert.equal(campo.ouvintes.length, 0);
});

test('editar o campo também remove o ouvinte do formulário', () => {
  const { form, campo } = montar();
  avisarNoCampo(campo, 'A linha X não existe.', { liberarNoReenvio: true });
  campo.disparar('change');
  assert.equal(campo.mensagem, '');
  assert.equal(form.ouvintes.length, 0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { horario } from '../js/comum/formatacao.mjs';

test('horário válido continua no fuso de São Paulo, com e sem data', () => {
  assert.equal(horario('2026-11-18T02:50:00Z'), '23:50');
  assert.equal(horario('2026-11-18T02:50:00Z', true), '17/11, 23:50');
});

test('horário ausente continua como não registrado', () => {
  for (const valor of [null, undefined, '']) assert.equal(horario(valor), 'Não registrado');
});

test('horário malformado não lança erro e é identificado como inválido', () => {
  for (const valor of ['abc', '2026-13-45T99:99:00Z', 'ontem']) {
    assert.doesNotThrow(() => horario(valor));
    assert.equal(horario(valor), 'Horário inválido');
    assert.equal(horario(valor, true), 'Horário inválido');
  }
});

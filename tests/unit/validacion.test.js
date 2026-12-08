'use strict';

const v = require('../../src/services/validacion');

describe('Validación de entradas', () => {
  test('entero acepta dígitos y rechaza texto, decimales y fuera de rango', () => {
    expect(v.entero('12', 'x')).toBe(12);
    expect(v.entero(undefined, 'x')).toBeUndefined();
    expect(() => v.entero('1 OR 1=1', 'x')).toThrow(v.ErrorValidacion);
    expect(() => v.entero('1.5', 'x')).toThrow();
    expect(() => v.entero('0', 'page', { min: 1 })).toThrow();
  });

  test('semestre solo admite romanos I–XII', () => {
    expect(v.semestre('IV')).toBe('IV');
    expect(() => v.semestre('13')).toThrow();
  });

  test('isbn normaliza guiones y valida largo', () => {
    expect(v.isbn('978-0-13-235088-4')).toBe('9780132350884');
    expect(v.isbn('020163361X')).toBe('020163361X');
    expect(() => v.isbn('123')).toThrow();
  });

  test('texto recorta y limita el largo', () => {
    expect(v.texto('  hola ', 't')).toBe('hola');
    expect(() => v.texto('x'.repeat(101), 't')).toThrow();
    expect(() => v.texto(5, 't')).toThrow();
  });
});

'use strict';

class ErrorValidacion extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.status = 400;
  }
}

const SEMESTRE = /^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII)$/;

function entero(valor, nombre, { min = 1, max = Number.MAX_SAFE_INTEGER, opcional = true } = {}) {
  if (valor === undefined || valor === '') {
    if (opcional) return undefined;
    throw new ErrorValidacion(`${nombre} es obligatorio.`);
  }
  if (typeof valor === 'number' ? !Number.isInteger(valor) : !/^\d+$/.test(String(valor))) {
    throw new ErrorValidacion(`${nombre} debe ser un número entero.`);
  }
  const n = Number(valor);
  if (n < min || n > max) throw new ErrorValidacion(`${nombre} debe estar entre ${min} y ${max}.`);
  return n;
}

function texto(valor, nombre, { max = 100, opcional = true } = {}) {
  if (valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '')) {
    if (opcional) return undefined;
    throw new ErrorValidacion(`${nombre} es obligatorio.`);
  }
  if (typeof valor !== 'string') throw new ErrorValidacion(`${nombre} debe ser texto.`);
  const v = valor.trim();
  if (v.length > max) throw new ErrorValidacion(`${nombre} admite como máximo ${max} caracteres.`);
  return v;
}

function semestre(valor) {
  const v = texto(valor, 'semestre', { max: 5 });
  if (v !== undefined && !SEMESTRE.test(v)) throw new ErrorValidacion('semestre debe ser un número romano entre I y XII.');
  return v;
}

function isbn(valor) {
  const v = texto(valor, 'isbn', { max: 20 });
  if (v === undefined) return undefined;
  const limpio = v.replace(/[-\s]/g, '').toUpperCase();
  if (!/^(\d{9}[\dX]|\d{13})$/.test(limpio)) throw new ErrorValidacion('isbn debe tener 10 o 13 dígitos.');
  return limpio;
}

function booleano(valor, nombre) {
  if (valor === true || valor === 1 || valor === '1') return true;
  if (valor === false || valor === 0 || valor === '0') return false;
  throw new ErrorValidacion(`${nombre} debe ser verdadero o falso.`);
}

module.exports = { ErrorValidacion, entero, texto, semestre, isbn, booleano };

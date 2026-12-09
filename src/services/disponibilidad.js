'use strict';

const MENSAJES = {
  verificada: (d) => `${d.disponibles} de ${d.total} ejemplares disponibles`,
  sin_registro: () => 'Sin registro en biblioteca',
  no_verificada: () => 'Disponibilidad no verificada; intente más tarde',
};

/**
 * Consulta la disponibilidad con un único intento, timeout total y caché con TTL
 * (DA-05, AC-04, AC-06, RNF-CON-01). Nunca lanza: ante fallo devuelve "no_verificada".
 */
function crearServicioDisponibilidad({ adaptador, timeoutMs = 3000, cacheTtlMs = 60000, ahora = Date.now }) {
  const cache = new Map();

  async function consultar(isbn) {
    const origen = adaptador.origen;
    if (!isbn) return { estado: 'sin_registro', origen, mensaje: MENSAJES.sin_registro() };

    const enCache = cache.get(isbn);
    if (enCache && enCache.expira > ahora()) return enCache.valor;

    let timer;
    try {
      const limite = new Promise((_, rechazar) => {
        timer = setTimeout(() => rechazar(new Error('timeout')), timeoutMs);
      });
      const r = await Promise.race([adaptador.consultar(isbn), limite]);
      const valor = r.registrado
        ? { estado: 'verificada', origen, total: r.total, disponibles: r.disponibles, mensaje: MENSAJES.verificada(r) }
        : { estado: 'sin_registro', origen, mensaje: MENSAJES.sin_registro() };
      cache.set(isbn, { valor, expira: ahora() + cacheTtlMs });
      return valor;
    } catch (e) {
      console.warn(`[disponibilidad] ${origen} isbn=${isbn}: ${e.message}`);
      return { estado: 'no_verificada', origen, mensaje: MENSAJES.no_verificada() };
    } finally {
      clearTimeout(timer);
    }
  }

  return { consultar, limpiarCache: () => cache.clear() };
}

module.exports = { crearServicioDisponibilidad };

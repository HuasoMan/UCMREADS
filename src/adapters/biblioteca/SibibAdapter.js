'use strict';

/**
 * Adaptador para un servicio real de SIBIB (PBI-05, postergado).
 * SPIKE-02 concluyó que SIBIB no ofrece una API pública autorizada, por lo que este
 * adaptador solo se activa con SIBIB_MODE=real y SIBIB_BASE_URL configurada. No se usa
 * scraping del catálogo web (ADR-02, alternativa 2 descartada).
 *
 * Contrato esperado (por acordar con la Dirección de Bibliotecas):
 *   GET {baseUrl}/disponibilidad?isbn=978... -> { "registrado": true, "total": 3, "disponibles": 1 }
 */
class SibibAdapter {
  constructor({ baseUrl, timeoutMs = 3000 }) {
    this.baseUrl = baseUrl;
    this.timeoutMs = timeoutMs;
    this.origen = 'sibib';
  }

  async consultar(isbn) {
    if (!this.baseUrl) throw new Error('SIBIB_BASE_URL no configurada');
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const url = `${this.baseUrl.replace(/\/$/, '')}/disponibilidad?isbn=${encodeURIComponent(isbn)}`;
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (res.status === 404) return { registrado: false };
      if (!res.ok) throw new Error(`SIBIB respondió ${res.status}`);
      const json = await res.json();
      return {
        registrado: Boolean(json.registrado),
        total: Number(json.total) || 0,
        disponibles: Number(json.disponibles) || 0,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

module.exports = SibibAdapter;

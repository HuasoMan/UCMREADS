/* UCM Reads · interfaz web.
 * Regla de seguridad (DEF-07, AC-13): los datos del servidor se insertan SIEMPRE con
 * textContent o atributos; nunca con innerHTML. */
(function () {
  'use strict';

  const API = (window.UCMREADS_API_URL || '') + '/api/v1';
  const SEMESTRES = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  const PAGE_SIZE = 10;
  const $ = (id) => document.getElementById(id);

  const estado = {
    token: sessionStorage.getItem('ucmreads.token'),
    usuario: JSON.parse(sessionStorage.getItem('ucmreads.usuario') || 'null'),
    page: 1,
    asignaturas: [],
  };

  // ------------------------------------------------------------------ utilidades
  function el(tag, props, ...hijos) {
    const n = document.createElement(tag);
    Object.assign(n, props || {});
    hijos.forEach((h) => n.append(h));
    return n;
  }

  async function api(ruta, opciones = {}) {
    const headers = { Accept: 'application/json' };
    if (opciones.body) headers['Content-Type'] = 'application/json';
    if (estado.token) headers.Authorization = 'Bearer ' + estado.token;
    const res = await fetch(API + ruta, {
      method: opciones.method || 'GET',
      headers,
      body: opciones.body ? JSON.stringify(opciones.body) : undefined,
    });
    let datos = null;
    try { datos = await res.json(); } catch { /* respuesta sin cuerpo */ }
    if (res.status === 401 && estado.token && ruta !== '/login') {
      cerrarSesionLocal();
      throw new Error('Tu sesión expiró. Vuelve a iniciar sesión.');
    }
    if (!res.ok) throw new Error((datos && datos.error) || 'Error de comunicación con el servidor.');
    return datos;
  }

  function avisar(nodo, texto, esError) {
    nodo.textContent = texto;
    nodo.className = esError ? 'mensaje-error' : 'nota';
  }

  // ------------------------------------------------------------------ sesión
  function pintarSesion() {
    const area = $('areaSesion');
    area.replaceChildren();
    const banner = $('bannerUsuario');
    const u = estado.usuario;
    if (u) {
      banner.replaceChildren('👤 Conectado: ', el('strong', { textContent: u.nombre }),
        ' — Perfil ' + u.rol.toUpperCase() + ' (' + (u.carrera || 'General') + ')');
      const salir = el('button', { type: 'button', className: 'btn-salir', textContent: 'Cerrar Sesión' });
      salir.addEventListener('click', cerrarSesion);
      area.append(salir);
    } else {
      banner.replaceChildren('🌐 Estás navegando como ', el('strong', { textContent: 'Invitado / Visitante Público' }));
      const entrar = el('button', { type: 'button', className: 'btn-ucm btn-nav', textContent: '🔑 Ingresar' });
      entrar.addEventListener('click', mostrarLogin);
      area.append(entrar);
    }
    $('panelProfesor').classList.toggle('hidden', !(u && u.rol === 'profesor'));
  }

  function mostrarLogin() {
    $('vistaLogin').classList.remove('hidden');
    $('errorLogin').textContent = '';
    $('emailLogin').focus();
  }

  function ocultarLogin() {
    $('vistaLogin').classList.add('hidden');
  }

  async function procesarLogin(ev) {
    ev.preventDefault();
    const correo = $('emailLogin').value.trim();
    const contrasenia = $('passLogin').value;
    if (!correo || !contrasenia) return avisar($('errorLogin'), 'Ingresa correo y contraseña.', true);
    try {
      const r = await api('/login', { method: 'POST', body: { correo, contrasenia } });
      estado.token = r.token;
      estado.usuario = r.usuario;
      sessionStorage.setItem('ucmreads.token', r.token);
      sessionStorage.setItem('ucmreads.usuario', JSON.stringify(r.usuario));
      $('passLogin').value = '';
      ocultarLogin();
      pintarSesion();
      cargarLecturas();
    } catch (e) {
      avisar($('errorLogin'), e.message, true);
    }
    return undefined;
  }

  function cerrarSesionLocal() {
    estado.token = null;
    estado.usuario = null;
    sessionStorage.removeItem('ucmreads.token');
    sessionStorage.removeItem('ucmreads.usuario');
    pintarSesion();
  }

  async function cerrarSesion() {
    try { await api('/logout', { method: 'POST' }); } catch { /* ya expirada */ }
    cerrarSesionLocal();
    cargarLecturas();
  }

  // ------------------------------------------------------------------ catálogo
  async function cargarCarreras() {
    const sel = $('selectCarrera');
    const carreras = await api('/carreras');
    carreras.forEach((c) => sel.append(el('option', { value: String(c.id), textContent: c.nombre })));
    SEMESTRES.forEach((s) => $('selectSemestre').append(el('option', { value: s, textContent: 'Semestre ' + s })));
  }

  function parametrosBusqueda() {
    const p = new URLSearchParams({ page: String(estado.page), pageSize: String(PAGE_SIZE) });
    const campos = { carreraId: 'selectCarrera', semestre: 'selectSemestre', q: 'inputQ', asignatura: 'inputAsignatura', profesor: 'inputProfesor' };
    Object.entries(campos).forEach(([k, id]) => {
      const v = $(id).value.trim();
      if (v) p.set(k, v);
    });
    return p;
  }

  async function cargarLecturas() {
    const lista = $('listaLecturas');
    const resumen = $('resumenResultados');
    resumen.textContent = 'Buscando…';
    try {
      const r = await api('/libros?' + parametrosBusqueda().toString());
      lista.replaceChildren();
      if (!r.items.length) {
        resumen.textContent = '';
        const vacio = el('div', { className: 'card card-vacia' },
          el('p', { textContent: 'No se encontraron lecturas para este criterio.' }));
        const limpiar = el('button', { type: 'button', className: 'btn-ucm btn-secundario btn-filtrar', textContent: 'Limpiar filtros' });
        limpiar.addEventListener('click', limpiarFiltros);
        vacio.append(limpiar);
        lista.append(vacio);
      } else {
        resumen.textContent = r.total + ' lectura(s) encontradas · página ' + r.page + ' de ' + Math.ceil(r.total / r.pageSize);
        r.items.forEach((item) => lista.append(tarjeta(item)));
      }
      pintarPaginacion(r);
    } catch (e) {
      resumen.textContent = e.message;
    }
  }

  function tarjeta(item) {
    const n = $('tplTarjeta').content.firstElementChild.cloneNode(true);
    n.querySelector('.card-titulo').textContent = '📘 ' + item.titulo;
    n.querySelector('.tag-carrera').textContent = '🎓 ' + item.carreras;
    const tipo = n.querySelector('.tag-tipo');
    tipo.textContent = item.esObligatorio ? '📕 Obligatorio' : '📘 Complementario';
    tipo.className = item.esObligatorio ? 'tag-obligatorio' : 'tag-complementario';
    n.querySelector('.c-autor').textContent = item.autor;
    n.querySelector('.c-profesor').textContent = item.profesor;
    n.querySelector('.c-asignatura').replaceChildren(el('strong', { textContent: 'Asignatura:' }),
      ' ' + item.asignatura + ' (' + item.codigo + ')' + (item.semestre ? ' — Semestre ' + item.semestre : ''));
    n.querySelector('.c-votos').textContent = '⭐ ' + Number(item.promedioVotos || 0).toFixed(1)
      + ' (' + item.totalVotos + ' votos)';
    n.querySelector('.btn-ficha').addEventListener('click', () => abrirFicha(item.libroId));

    const u = estado.usuario;
    const aviso = n.querySelector('.aviso-voto');
    if (u && u.rol === 'profesor') {
      const b = n.querySelector('.btn-eliminar');
      b.classList.remove('hidden');
      b.addEventListener('click', () => eliminarLectura(item));
    }
    if (u && u.rol === 'estudiante') {
      const carreras = String(item.carreras || '').split(', ');
      if (!u.carrera || carreras.includes(u.carrera)) {
        const f = n.querySelector('.voto-box');
        f.classList.remove('hidden');
        f.addEventListener('submit', (ev) => votar(ev, item, f));
      } else {
        aviso.textContent = '🔒 No puedes calificar este texto porque pertenece a otra carrera.';
        aviso.classList.add('bloqueado');
        aviso.classList.remove('hidden');
      }
    } else if (!u) {
      const enlace = el('a', { href: '#', textContent: 'Inicia sesión como estudiante' });
      enlace.addEventListener('click', (e) => { e.preventDefault(); mostrarLogin(); });
      aviso.replaceChildren('🔒 ', enlace, ' para calificar este texto.');
      aviso.classList.remove('hidden');
    }
    return n;
  }

  function pintarPaginacion(r) {
    const nav = $('paginacion');
    nav.replaceChildren();
    const paginas = Math.ceil(r.total / r.pageSize);
    if (paginas <= 1) return;
    const boton = (texto, destino, deshabilitado) => {
      const b = el('button', { type: 'button', className: 'btn-ucm btn-secundario', textContent: texto, disabled: deshabilitado });
      b.addEventListener('click', () => { estado.page = destino; cargarLecturas(); window.scrollTo(0, 0); });
      return b;
    };
    nav.append(boton('← Anterior', r.page - 1, r.page <= 1),
      el('span', { textContent: r.page + ' / ' + paginas }),
      boton('Siguiente →', r.page + 1, r.page >= paginas));
  }

  function limpiarFiltros() {
    $('formFiltros').reset();
    estado.page = 1;
    cargarLecturas();
  }

  // ------------------------------------------------------------------ ficha
  async function abrirFicha(libroId) {
    const cont = $('fichaContenido');
    cont.replaceChildren(el('p', { textContent: 'Cargando ficha…' }));
    $('vistaFicha').classList.remove('hidden');
    $('btnCerrarFicha').focus();
    try {
      const f = await api('/libros/' + libroId);
      const fila = (k, v) => el('tr', {}, el('th', { scope: 'row', textContent: k }), el('td', { textContent: v || 'No informado' }));
      const d = f.disponibilidad;
      const disp = el('div', { className: 'disponibilidad disp-' + d.estado, textContent: d.mensaje });
      disp.append(el('span', { className: 'origen', textContent: 'Origen del dato: ' + (d.origen === 'sibib' ? 'SIBIB' : 'simulado (SIBIB no disponible)') }));
      const usos = el('ul');
      f.usos.forEach((u) => usos.append(el('li', {
        textContent: u.codigo + ' · ' + u.asignatura + ' (' + u.carreras + ') — ' + u.profesor + ' — ' + (u.esObligatorio ? 'Obligatoria' : 'Complementaria'),
      })));
      cont.replaceChildren(
        el('h2', { id: 'fichaTitulo', textContent: f.titulo }),
        el('table', { className: 'ficha-tabla' }, el('tbody', {},
          fila('Autor', f.autor), fila('ISBN', f.isbn), fila('Editorial', f.editorial),
          fila('Edición', f.edicion), fila('Año', f.anio ? String(f.anio) : ''))),
        disp,
        el('h3', { textContent: 'Asignaturas que la utilizan' }),
        usos,
      );
    } catch (e) {
      cont.replaceChildren(el('p', { className: 'mensaje-error', textContent: e.message }));
    }
  }

  function cerrarFicha() {
    $('vistaFicha').classList.add('hidden');
  }

  // ------------------------------------------------------------------ acciones
  async function votar(ev, item, form) {
    ev.preventDefault();
    try {
      const r = await api('/votos', {
        method: 'POST',
        body: {
          lecturaId: item.lecturaId,
          puntuacion: Number(form.querySelector('.voto-puntuacion').value),
          comentario: form.querySelector('.voto-comentario').value.trim() || undefined,
        },
      });
      alert((r && r.mensaje) || 'Voto registrado.');
      cargarLecturas();
    } catch (e) {
      alert(e.message);
    }
  }

  async function eliminarLectura(item) {
    if (!confirm('¿Eliminar "' + item.titulo + '" de la malla de ' + item.asignatura + '?')) return;
    try {
      await api('/lecturas/' + item.lecturaId, { method: 'DELETE' });
      cargarLecturas();
    } catch (e) {
      alert(e.message);
    }
  }

  async function publicarLectura(ev) {
    ev.preventDefault();
    const msg = $('mensajeLectura');
    const codigo = $('addRamoCodigo').value;
    if (!$('addTitulo').value.trim() || !$('addAutor').value.trim() || !codigo) {
      return avisar(msg, 'Completa título, autor y elige una asignatura de la lista.', true);
    }
    const cuerpo = {
      titulo: $('addTitulo').value.trim(),
      autor: $('addAutor').value.trim(),
      asignaturaCodigo: codigo,
      esObligatorio: $('addObligatorio').value === '1',
    };
    ['isbn', 'editorial', 'edicion'].forEach((k) => {
      const v = $('add' + k.charAt(0).toUpperCase() + k.slice(1)).value.trim();
      if (v) cuerpo[k] = v;
    });
    if ($('addAnio').value) cuerpo.anio = Number($('addAnio').value);
    try {
      const r = await api('/lecturas', { method: 'POST', body: cuerpo });
      avisar(msg, r.mensaje, false);
      $('formLectura').reset();
      $('addRamoCodigo').value = '';
      cargarLecturas();
    } catch (e) {
      avisar(msg, e.message, true);
    }
    return undefined;
  }

  // Autocompletado de asignaturas del panel docente
  function filtrarAsignaturas(texto) {
    const lista = $('sugerenciasAsignaturas');
    const input = $('inputAsignaturaDocente');
    $('addRamoCodigo').value = '';
    lista.replaceChildren();
    const t = texto.trim().toLowerCase();
    if (t.length < 2) { lista.classList.add('hidden'); input.setAttribute('aria-expanded', 'false'); return; }
    const hits = estado.asignaturas.filter((a) => a.nombre.toLowerCase().includes(t) || a.codigo.toLowerCase().includes(t)).slice(0, 12);
    if (!hits.length) {
      lista.append(el('li', { textContent: 'No se encontraron asignaturas' }));
    }
    hits.forEach((a) => {
      const li = el('li', { role: 'option', tabIndex: 0, textContent: a.codigo + ' · ' + a.nombre + ' (' + a.carreras + ')' });
      const elegir = () => {
        input.value = a.codigo + ' · ' + a.nombre;
        $('addRamoCodigo').value = a.codigo;
        lista.classList.add('hidden');
        input.setAttribute('aria-expanded', 'false');
      };
      li.addEventListener('click', elegir);
      li.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); elegir(); } });
      lista.append(li);
    });
    lista.classList.remove('hidden');
    input.setAttribute('aria-expanded', 'true');
  }

  // ------------------------------------------------------------------ arranque
  function enlazar() {
    $('formLogin').addEventListener('submit', procesarLogin);
    $('btnCancelarLogin').addEventListener('click', ocultarLogin);
    $('btnIngresar').addEventListener('click', mostrarLogin);
    $('formFiltros').addEventListener('submit', (e) => { e.preventDefault(); estado.page = 1; cargarLecturas(); });
    $('selectCarrera').addEventListener('change', () => { estado.page = 1; cargarLecturas(); });
    $('selectSemestre').addEventListener('change', () => { estado.page = 1; cargarLecturas(); });
    $('btnLimpiar').addEventListener('click', limpiarFiltros);
    $('btnCerrarFicha').addEventListener('click', cerrarFicha);
    $('vistaFicha').addEventListener('click', (e) => { if (e.target === $('vistaFicha')) cerrarFicha(); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { cerrarFicha(); ocultarLogin(); }
    });
    $('formLectura').addEventListener('submit', publicarLectura);
    $('inputAsignaturaDocente').addEventListener('input', (e) => filtrarAsignaturas(e.target.value));
  }

  async function iniciar() {
    enlazar();
    pintarSesion();
    try {
      await cargarCarreras();
      estado.asignaturas = await api('/asignaturas');
    } catch (e) {
      $('resumenResultados').textContent = e.message;
    }
    cargarLecturas();
  }

  iniciar();
}());

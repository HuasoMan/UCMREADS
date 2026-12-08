'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const v = require('../services/validacion');
const { requiereSesion, requiereRol } = require('../middleware/seguridad');

// Hash de relleno: compara aunque el correo no exista, para no revelar qué cuentas existen.
const HASH_FICTICIO = bcrypt.hashSync('cuenta-inexistente', 10);

function crearRouterApi({ repos, disponibilidad, sesiones }) {
  const r = express.Router();
  const sesion = requiereSesion(sesiones);

  // ---------------------------------------------------------------- autenticación
  r.post('/login', async (req, res) => {
    const correo = v.texto(req.body?.correo, 'correo', { max: 100, opcional: false }).toLowerCase();
    const contrasenia = v.texto(req.body?.contrasenia, 'contrasenia', { max: 100, opcional: false });
    const u = await repos.usuarios.buscarCredenciales(correo);
    const ok = await bcrypt.compare(contrasenia, u ? u.contrasenia_hash : HASH_FICTICIO);
    if (!u || !ok) return res.status(401).json({ error: 'Credenciales inválidas.' });
    const usuario = { id: u.id, nombre: u.nombre, rol: u.rol, carreraId: u.carrera_id, carrera: u.carrera };
    const token = sesiones.crear(usuario);
    return res.json({ token, usuario });
  });

  r.post('/logout', sesion, (req, res) => {
    sesiones.eliminar(req.token);
    res.json({ ok: true });
  });

  r.get('/sesion', sesion, (req, res) => res.json({ usuario: req.usuario }));

  // ---------------------------------------------------------------- catálogo público
  r.get('/carreras', async (req, res) => {
    res.json(await repos.catalogo.listarCarreras());
  });

  r.get('/asignaturas', async (req, res) => {
    const carreraId = v.entero(req.query.carreraId, 'carreraId');
    res.json(await repos.catalogo.listarAsignaturas({ carreraId }));
  });

  r.get('/libros', async (req, res) => {
    const criterios = {
      carreraId: v.entero(req.query.carreraId, 'carreraId'),
      semestre: v.semestre(req.query.semestre),
      asignatura: v.texto(req.query.asignatura, 'asignatura'),
      profesor: v.texto(req.query.profesor, 'profesor'),
      q: v.texto(req.query.q, 'q'),
    };
    const page = v.entero(req.query.page, 'page', { min: 1, max: 10000 }) || 1;
    const pageSize = v.entero(req.query.pageSize, 'pageSize', { min: 1, max: 50 }) || 20;
    const { total, items } = await repos.catalogo.buscarLecturas(criterios, { page, pageSize });
    res.set('Cache-Control', 'no-store');
    res.json({ total, page, pageSize, items });
  });

  r.get('/libros/:id', async (req, res) => {
    const id = v.entero(req.params.id, 'id', { opcional: false });
    const libro = await repos.catalogo.obtenerLibro(id);
    if (!libro) return res.status(404).json({ error: 'Libro inexistente' });
    // La disponibilidad se consulta solo en la ficha, una vez por solicitud (DA-05).
    libro.disponibilidad = await disponibilidad.consultar(libro.isbn);
    return res.json(libro);
  });

  // ---------------------------------------------------------------- gestión docente
  r.post('/lecturas', sesion, requiereRol('profesor'), async (req, res) => {
    const b = req.body || {};
    const datos = {
      titulo: v.texto(b.titulo, 'titulo', { max: 255, opcional: false }),
      autor: v.texto(b.autor, 'autor', { max: 150, opcional: false }),
      asignaturaCodigo: v.texto(b.asignaturaCodigo, 'asignaturaCodigo', { max: 15, opcional: false }),
      esObligatorio: v.booleano(b.esObligatorio ?? true, 'esObligatorio'),
      isbn: v.isbn(b.isbn),
      editorial: v.texto(b.editorial, 'editorial', { max: 120 }),
      edicion: v.texto(b.edicion, 'edicion', { max: 20 }),
      anio: v.entero(b.anio, 'anio', { min: 1450, max: new Date().getFullYear() + 1 }),
      profesorId: req.usuario.id, // nunca desde el body
    };
    if (!(await repos.catalogo.existeAsignatura(datos.asignaturaCodigo))) {
      return res.status(400).json({ error: 'La asignatura no existe.' });
    }
    const creado = await repos.lecturas.crear(datos);
    return res.status(201).json({ ...creado, mensaje: 'Lectura indexada correctamente.' });
  });

  r.delete('/lecturas/:id', sesion, requiereRol('profesor'), async (req, res) => {
    const id = v.entero(req.params.id, 'id', { opcional: false });
    const ok = await repos.lecturas.eliminar(id);
    if (!ok) return res.status(404).json({ error: 'Lectura inexistente' });
    return res.json({ ok: true, mensaje: 'Lectura retirada del catálogo.' });
  });

  // ---------------------------------------------------------------- votaciones (Inc. 1)
  r.post('/votos', sesion, requiereRol('estudiante'), async (req, res) => {
    const b = req.body || {};
    const lecturaId = v.entero(b.lecturaId, 'lecturaId', { opcional: false });
    const puntuacion = v.entero(b.puntuacion, 'puntuacion', { min: 1, max: 5, opcional: false });
    const comentario = v.texto(b.comentario, 'comentario', { max: 500 });
    if (!(await repos.lecturas.existe(lecturaId))) return res.status(404).json({ error: 'Lectura inexistente' });
    const carreras = await repos.lecturas.carrerasDeLectura(lecturaId);
    if (req.usuario.carreraId && !carreras.includes(req.usuario.carreraId)) {
      return res.status(403).json({ error: `Solo puedes calificar lecturas de tu carrera (${req.usuario.carrera}).` });
    }
    await repos.lecturas.registrarVoto({ lecturaId, usuarioId: req.usuario.id, puntuacion, comentario });
    return res.json({ ok: true, mensaje: 'Voto registrado.' });
  });

  return r;
}

module.exports = { crearRouterApi };

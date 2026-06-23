-- ════════════════════════════════════════════════════════════════════════
--  Taller — Datos semilla (DEMO)
--  Resp∴ Log∴ "Luz del Oriente" N° 7 — Oriente de Santa Cruz de la Sierra.
--
--  Estos son LOS MISMOS datos de src/lib/data/seed.ts, para que la versión
--  real con Supabase se vea idéntica al MODO DEMO.
--
--  NOTA RLS: este script se corre con la service role (Editor SQL del panel),
--  que bypassa RLS. Para asociar un usuario real a esta logia, crea su fila
--  en `profile` con el auth.uid() correspondiente (ver supabase/README.md).
--
--  Ejecutar DESPUÉS de 0001_init.sql.
-- ════════════════════════════════════════════════════════════════════════

-- Idempotente: limpia datos previos de la logia demo.
delete from asistencia  where tenida_id in (select id from tenida where logia_id = 'log_luz_oriente');
delete from recordatorio where logia_id = 'log_luz_oriente';
delete from certificado  where logia_id = 'log_luz_oriente';
delete from acta         where logia_id = 'log_luz_oriente';
delete from plancha      where logia_id = 'log_luz_oriente';
delete from movimiento   where logia_id = 'log_luz_oriente';
delete from obolo        where logia_id = 'log_luz_oriente';
delete from post         where logia_id = 'log_luz_oriente';
delete from tenida       where logia_id = 'log_luz_oriente';
delete from oficio       where logia_id = 'log_luz_oriente';
delete from miembro      where logia_id = 'log_luz_oriente';
delete from logia        where id = 'log_luz_oriente';

-- ───────────────────────────────── logia ─────────────────────────────────
insert into logia (id, nombre, numero, oriente, valle, rito, potencia, fundacion, lema, logo_url, color_primario, slug, activa, created_at)
values (
  'log_luz_oriente', 'Luz del Oriente', 7, 'Santa Cruz de la Sierra', 'Santa Cruz',
  'REAA', 'Gran Logia de Bolivia', '1998-06-24', 'Ciencia, Justicia, Trabajo',
  null, '#0b1437', 'luz-del-oriente', true, '2024-01-01T00:00:00Z'
);

-- ──────────────────────────────── miembros ───────────────────────────────
insert into miembro (id, logia_id, nombres, apellidos, ci, fecha_nacimiento, email, telefono, direccion, profesion, foto_url, grado, estado, fecha_iniciacion, fecha_companero, fecha_maestro, matricula, notas, created_at) values
  ('m_ramirez',     'log_luz_oriente', 'Carlos',  'Ramírez Áñez',        null, null, 'm_ramirez@demo.taller.bo',     '+59170011001', null, 'Ingeniero Civil',         null, 3, 'activo',    '2008-03-15', '2009-05-20', '2010-08-12', null, null, '2024-01-01T00:00:00Z'),
  ('m_suarez',      'log_luz_oriente', 'Jorge',   'Suárez Vaca',         null, null, 'm_suarez@demo.taller.bo',      '+59170011002', null, 'Médico Cirujano',         null, 3, 'activo',    '2005-07-10', '2006-09-01', '2007-11-15', null, null, '2024-01-01T00:00:00Z'),
  ('m_paz',         'log_luz_oriente', 'Luis',    'Paz Mendoza',         null, null, 'm_paz@demo.taller.bo',         '+59170011003', null, 'Abogado',                 null, 3, 'activo',    '2010-02-20', '2011-04-10', '2012-06-25', null, null, '2024-01-01T00:00:00Z'),
  ('m_gutierrez',   'log_luz_oriente', 'Roberto', 'Gutiérrez Roca',      null, null, 'm_gutierrez@demo.taller.bo',   '+59170011004', null, 'Arquitecto',              null, 3, 'activo',    '2012-09-05', '2013-11-20', '2015-01-30', null, null, '2024-01-01T00:00:00Z'),
  ('m_arce',        'log_luz_oriente', 'Fernando','Arce Bowles',         null, null, 'm_arce@demo.taller.bo',        '+59170011005', null, 'Empresario',              null, 3, 'activo',    '2009-06-18', '2010-08-22', '2011-10-14', null, null, '2024-01-01T00:00:00Z'),
  ('m_montero',     'log_luz_oriente', 'Andrés',  'Montero Justiniano',  null, null, 'm_montero@demo.taller.bo',     '+59170011006', null, 'Contador',                null, 2, 'activo',    '2021-03-12', '2022-05-18', null,         null, null, '2024-01-01T00:00:00Z'),
  ('m_cuellar',     'log_luz_oriente', 'Pablo',   'Cuéllar Saucedo',     null, null, 'm_cuellar@demo.taller.bo',     '+59170011007', null, 'Docente',                 null, 2, 'activo',    '2021-08-20', '2022-10-05', null,         null, null, '2024-01-01T00:00:00Z'),
  ('m_vargas',      'log_luz_oriente', 'Diego',   'Vargas Landívar',     null, null, 'm_vargas@demo.taller.bo',      '+59170011008', null, 'Estudiante de Derecho',   null, 1, 'activo',    '2024-09-15', null,         null,         null, null, '2024-01-01T00:00:00Z'),
  ('m_rojas',       'log_luz_oriente', 'Marco',   'Rojas Banegas',       null, null, 'm_rojas@demo.taller.bo',       '+59170011009', null, 'Ingeniero de Sistemas',   null, 1, 'activo',    '2025-02-10', null,         null,         null, null, '2024-01-01T00:00:00Z'),
  ('m_durán',       'log_luz_oriente', 'Sergio',  'Durán Parada',        null, null, 'm_durán@demo.taller.bo',       '+59170011010', null, 'Comerciante',             null, 3, 'sueno',     '2007-04-22', '2008-06-10', '2009-08-18', null, null, '2024-01-01T00:00:00Z'),
  ('m_salvatierra', 'log_luz_oriente', 'Hugo',    'Salvatierra Áñez',    null, null, 'm_salvatierra@demo.taller.bo', '+59170011011', null, 'Notario',                 null, 3, 'honorario', '1999-05-01', '2000-07-12', '2001-09-20', null, null, '2024-01-01T00:00:00Z'),
  ('m_velasco',     'log_luz_oriente', 'Iván',    'Velasco Camacho',     null, null, 'm_velasco@demo.taller.bo',     '+59170011012', null, 'Veterinario',             null, 2, 'activo',    '2020-11-08', '2021-12-14', null,         null, null, '2024-01-01T00:00:00Z');

-- ──────────────────────────────── oficios ────────────────────────────────
insert into oficio (id, logia_id, miembro_id, cargo, periodo, desde, hasta, activo) values
  ('of_1', 'log_luz_oriente', 'm_ramirez',   'Venerable Maestro', '2025-2026', '2025-06-24', '2026-06-24', true),
  ('of_2', 'log_luz_oriente', 'm_suarez',    'Primer Vigilante',  '2025-2026', '2025-06-24', '2026-06-24', true),
  ('of_3', 'log_luz_oriente', 'm_paz',       'Segundo Vigilante', '2025-2026', '2025-06-24', '2026-06-24', true),
  ('of_4', 'log_luz_oriente', 'm_arce',      'Orador',            '2025-2026', '2025-06-24', '2026-06-24', true),
  ('of_5', 'log_luz_oriente', 'm_gutierrez', 'Secretario',        '2025-2026', '2025-06-24', '2026-06-24', true),
  ('of_6', 'log_luz_oriente', 'm_paz',       'Tesorero',          '2025-2026', '2025-06-24', '2026-06-24', true);

-- ──────────────────────────────── tenidas ────────────────────────────────
insert into tenida (id, logia_id, fecha, tipo, grado, lugar, orden_del_dia, estado, created_at) values
  ('ten_1', 'log_luz_oriente', '2026-06-04T20:00:00Z', 'ordinaria', 1, 'Templo Principal', 'Lectura de plancha de arquitectura · Instrucción de Aprendices · Tronco de beneficencia', 'realizada',  '2026-05-20T00:00:00Z'),
  ('ten_2', 'log_luz_oriente', '2026-06-18T20:00:00Z', 'ordinaria', 1, 'Templo Principal', 'Balance semestral de Tesorería · Trabajo del Q∴H∴ Arce',                                  'programada', '2026-06-01T00:00:00Z'),
  ('ten_3', 'log_luz_oriente', '2026-05-21T20:00:00Z', 'ordinaria', 2, 'Templo Principal', 'Aumento de salario · Cámara de Compañeros',                                               'realizada',  '2026-05-05T00:00:00Z'),
  ('ten_4', 'log_luz_oriente', '2026-06-24T20:00:00Z', 'magna',     3, 'Templo Principal', 'Tenida magna de San Juan · Instalación de oficiales',                                     'programada', '2026-06-01T00:00:00Z');

-- ─────────────────────────────── asistencias ─────────────────────────────
insert into asistencia (id, tenida_id, miembro_id, visitante_nombre, visitante_logia, estado, es_visitante) values
  ('as_ten_1_m_ramirez',   'ten_1', 'm_ramirez',   null, null, 'presente',    false),
  ('as_ten_1_m_suarez',    'ten_1', 'm_suarez',    null, null, 'presente',    false),
  ('as_ten_1_m_paz',       'ten_1', 'm_paz',       null, null, 'presente',    false),
  ('as_ten_1_m_gutierrez', 'ten_1', 'm_gutierrez', null, null, 'presente',    false),
  ('as_ten_1_m_arce',      'ten_1', 'm_arce',      null, null, 'justificado', false),
  ('as_ten_1_m_montero',   'ten_1', 'm_montero',   null, null, 'presente',    false),
  ('as_ten_1_m_cuellar',   'ten_1', 'm_cuellar',   null, null, 'presente',    false),
  ('as_ten_1_m_vargas',    'ten_1', 'm_vargas',    null, null, 'presente',    false),
  ('as_ten_1_m_rojas',     'ten_1', 'm_rojas',     null, null, 'ausente',     false),
  ('as_ten_1_m_velasco',   'ten_1', 'm_velasco',   null, null, 'presente',    false),
  ('as_ten_1_vis1',        'ten_1', null, 'Q∴H∴ Mario Áñez', 'Estrella del Sur N° 12', 'presente', true);

-- ──────────────────────────────── óbolos ─────────────────────────────────
insert into obolo (id, logia_id, miembro_id, periodo, concepto, monto, moneda, estado, fecha_vencimiento, fecha_pago, metodo, created_at) values
  ('ob_1',  'log_luz_oriente', 'm_ramirez',     '2026-06', 'Capitación', 150, 'BOB', 'pagado',    '2026-06-10', '2026-06-03', 'Transferencia', '2026-06-01T00:00:00Z'),
  ('ob_2',  'log_luz_oriente', 'm_suarez',      '2026-06', 'Capitación', 150, 'BOB', 'pagado',    '2026-06-10', '2026-06-05', 'Transferencia', '2026-06-01T00:00:00Z'),
  ('ob_3',  'log_luz_oriente', 'm_paz',         '2026-06', 'Capitación', 150, 'BOB', 'pagado',    '2026-06-10', '2026-06-02', 'Transferencia', '2026-06-01T00:00:00Z'),
  ('ob_4',  'log_luz_oriente', 'm_gutierrez',   '2026-06', 'Capitación', 150, 'BOB', 'pendiente', '2026-06-10', null,         null,            '2026-06-01T00:00:00Z'),
  ('ob_5',  'log_luz_oriente', 'm_arce',        '2026-06', 'Capitación', 150, 'BOB', 'mora',      '2026-05-10', null,         null,            '2026-06-01T00:00:00Z'),
  ('ob_6',  'log_luz_oriente', 'm_montero',     '2026-06', 'Capitación', 150, 'BOB', 'pendiente', '2026-06-10', null,         null,            '2026-06-01T00:00:00Z'),
  ('ob_7',  'log_luz_oriente', 'm_cuellar',     '2026-06', 'Capitación', 150, 'BOB', 'pagado',    '2026-06-10', '2026-06-06', 'Transferencia', '2026-06-01T00:00:00Z'),
  ('ob_8',  'log_luz_oriente', 'm_vargas',      '2026-06', 'Capitación', 150, 'BOB', 'pendiente', '2026-06-10', null,         null,            '2026-06-01T00:00:00Z'),
  ('ob_9',  'log_luz_oriente', 'm_rojas',       '2026-06', 'Capitación', 150, 'BOB', 'mora',      '2026-05-10', null,         null,            '2026-06-01T00:00:00Z'),
  ('ob_10', 'log_luz_oriente', 'm_velasco',     '2026-06', 'Capitación', 150, 'BOB', 'pagado',    '2026-06-10', '2026-06-04', 'Transferencia', '2026-06-01T00:00:00Z'),
  ('ob_11', 'log_luz_oriente', 'm_salvatierra', '2026-06', 'Capitación', 150, 'BOB', 'exento',    '2026-06-10', null,         null,            '2026-06-01T00:00:00Z');

-- ────────────────────────────── movimientos ──────────────────────────────
insert into movimiento (id, logia_id, tipo, categoria, descripcion, monto, moneda, fecha, miembro_id, obolo_id, registrado_por, es_beneficencia, created_at) values
  ('mv_1', 'log_luz_oriente', 'ingreso', 'Capitación',            'Capitaciones junio (6 HH∴)',          900,  'BOB', '2026-06-06', null,      null, 'm_paz',     false, '2026-06-06T00:00:00Z'),
  ('mv_2', 'log_luz_oriente', 'ingreso', 'Tronco de Beneficencia','Recolección tenida 04/06',            320,  'BOB', '2026-06-04', null,      null, 'm_paz',     true,  '2026-06-04T00:00:00Z'),
  ('mv_3', 'log_luz_oriente', 'egreso',  'Alquiler',              'Alquiler del templo - junio',         1200, 'BOB', '2026-06-01', null,      null, 'm_paz',     false, '2026-06-01T00:00:00Z'),
  ('mv_4', 'log_luz_oriente', 'egreso',  'Beneficencia',          'Ayuda a familia del Q∴H∴ Durán',      500,  'BOB', '2026-06-05', 'm_durán', null, 'm_ramirez', true,  '2026-06-05T00:00:00Z'),
  ('mv_5', 'log_luz_oriente', 'egreso',  'Ágape',                 'Ágape fraternal tenida 04/06',        450,  'BOB', '2026-06-04', null,      null, 'm_paz',     false, '2026-06-04T00:00:00Z');

-- ──────────────────────────────── planchas ───────────────────────────────
insert into plancha (id, logia_id, titulo, autor_id, grado, tema, resumen, archivo_url, tenida_id, estado, fecha, created_at) values
  ('pl_1', 'log_luz_oriente', 'La Escuadra y el Compás como símbolos del equilibrio', 'm_arce',      1, 'Simbolismo', 'Análisis del simbolismo de las herramientas en el primer grado.', null, 'ten_1', 'presentada', '2026-06-04', '2026-06-04T00:00:00Z'),
  ('pl_2', 'log_luz_oriente', 'El sentido del trabajo en la Masonería operativa',     'm_gutierrez', 2, 'Historia',   'Del gremio operativo a la especulación filosófica.',             null, 'ten_3', 'aprobada',   '2026-05-21', '2026-05-21T00:00:00Z'),
  ('pl_3', 'log_luz_oriente', 'La piedra bruta y el perfeccionamiento interior',      'm_montero',   1, 'Desarrollo', 'El trabajo del Aprendiz sobre sí mismo.',                         null, null,    'borrador',   '2026-06-18', '2026-06-10T00:00:00Z');

-- ────────────────────────────────── actas ────────────────────────────────
insert into acta (id, logia_id, tenida_id, contenido, audio_url, transcripcion, estado, aprobada_por, created_at) values
  ('ac_1', 'log_luz_oriente', 'ten_1',
   E'Siendo las 20:00 horas, el V∴M∴ abre los trabajos en el primer grado...\n\nSe dio lectura a la plancha del Q∴H∴ Arce sobre el simbolismo de la escuadra y el compás, recibida con beneplácito.\n\nEl Tronco de Beneficencia recolectó Bs 320.\n\nNo habiendo más asuntos, se cerraron los trabajos a las 22:15.',
   null, null, 'aprobada', 'm_ramirez', '2026-06-05T00:00:00Z');

-- ────────────────────────────── certificados ─────────────────────────────
insert into certificado (id, logia_id, miembro_id, tipo, tenida_id, titulo, descripcion, pdf_url, codigo, emitido, created_at) values
  ('ce_1', 'log_luz_oriente', 'm_vargas', 'presencia', 'ten_1', 'Certificado de presencia', 'Tenida ordinaria del 04/06/2026', null, 'LO7-PRE-0001', '2026-06-05', '2026-06-05T00:00:00Z');

-- ───────────────────────────────── posts ─────────────────────────────────
insert into post (id, logia_id, titulo, slug, extracto, contenido, portada_url, publicado, publico, autor_id, fecha, created_at) values
  ('po_1', 'log_luz_oriente', '¿Qué es la Masonería?', 'que-es-la-masoneria',
   'Una institución filosófica, filantrópica y progresista.',
   'La Masonería es una institución esencialmente filosófica, filantrópica y progresista, que tiene por objeto la búsqueda de la verdad y el perfeccionamiento del ser humano...',
   null, true, true, 'm_arce', '2026-05-01', '2026-05-01T00:00:00Z'),
  ('po_2', 'log_luz_oriente', 'Historia de nuestra Respetable Logia', 'historia-luz-del-oriente',
   'Fundada en el Oriente de Santa Cruz en 1998.',
   'La Resp∴ Log∴ Luz del Oriente N° 7 fue fundada el 24 de junio de 1998...',
   null, true, true, 'm_gutierrez', '2026-04-15', '2026-04-15T00:00:00Z');

-- ─────────────────────────────── recordatorios ───────────────────────────
insert into recordatorio (id, logia_id, miembro_id, tipo, canal, mensaje, estado, programado_para, enviado_at, created_at) values
  ('re_1', 'log_luz_oriente', 'm_arce', 'obolo',    'whatsapp', 'Q∴H∴ Fernando, le recordamos fraternalmente su capitación de mayo (Bs 150) pendiente. T∴A∴F∴', 'pendiente', '2026-06-08T14:00:00Z', null, '2026-06-07T00:00:00Z'),
  ('re_2', 'log_luz_oriente', null,     'citacion', 'whatsapp', 'Se cita a tenida magna de San Juan el 24/06 a horas 20:00 en el Templo Principal.',            'pendiente', '2026-06-22T14:00:00Z', null, '2026-06-07T00:00:00Z');

-- ════════════════════════════════════════════════════════════════════════
--  FIN — seed.sql
-- ════════════════════════════════════════════════════════════════════════

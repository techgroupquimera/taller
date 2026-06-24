-- ════════════════════════════════════════════════════════════════════════
--  Taller — Datos semilla (DEMO) — SUPREMO CONSEJO MASÓNICO DE SANTA CRUZ
--  Escocismo REAA, grados IV–XXXIII. Espejo de src/lib/data/seed.ts.
--
--  NOTA RLS: correr con la service role (Editor SQL del panel), que bypassa RLS.
--  Ejecutar DESPUÉS de 0001_init.sql y 0002_escocismo.sql.
-- ════════════════════════════════════════════════════════════════════════

-- Idempotente: borrar la obediencia limpia en cascada todas sus filas hijas.
delete from logia where id in ('log_scmsc', 'log_luz_oriente');

-- ───────────────────────────────── logia (tenant) ─────────────────────────────────
insert into logia (id, nombre, numero, oriente, valle, rito, potencia, fundacion, lema, logo_url, color_primario, slug, activa, created_at)
values ('log_scmsc', 'Supremo Consejo Masónico de Santa Cruz', null, 'Santa Cruz de la Sierra', 'Santa Cruz', 'REAA', 'Supremo Consejo del Grado 33° para Bolivia', '1929-08-24', 'Ordo Ab Chao', null, '#0b1437', 'supremo-consejo-scz', true, '2024-01-01T00:00:00Z');

-- ───────────────────────────────── cuerpos ─────────────────────────────────
insert into cuerpo (id, logia_id, nombre, abreviatura, grado_tope, grados_que_trabaja, orden, descripcion, created_at) values
 ('cu_perfeccion','log_scmsc','Respetable y Augusta Logia de Perfección','Logia de Perfección',14,'{4,9,14}',1,'Grados IV, IX y XIV.','2024-01-01T00:00:00Z'),
 ('cu_rosacruz','log_scmsc','Sublime Capítulo Rosacruz','Capítulo Rosacruz',18,'{18}',2,'Grado XVIII.','2024-01-01T00:00:00Z'),
 ('cu_tabernaculo','log_scmsc','Ilustre Consejo Filosófico o Tribunal de Príncipes del Tabernáculo','Tribunal del Tabernáculo',24,'{24}',3,'Grado XXIV.','2024-01-01T00:00:00Z'),
 ('cu_sol','log_scmsc','Areópago o Santuario de Caballeros del Sol','Caballeros del Sol',28,'{28}',4,'Grado XXVIII.','2024-01-01T00:00:00Z'),
 ('cu_kadosh','log_scmsc','Sublime Areópago de Grandes Inspectores y Grandes Elegidos Caballeros Kadosh','Areópago Kadosh',30,'{30}',5,'Grado XXX.','2024-01-01T00:00:00Z'),
 ('cu_tribunal','log_scmsc','Soberano Tribunal de Grandes Jueces Inquisidores Comendadores','Soberano Tribunal',31,'{31}',6,'Grado XXXI.','2024-01-01T00:00:00Z'),
 ('cu_consistorio','log_scmsc','Muy Poderoso Consistorio de Sublimes Príncipes del Real Secreto','Consistorio',32,'{32}',7,'Grado XXXII.','2024-01-01T00:00:00Z'),
 ('cu_supremo','log_scmsc','Supremo Consejo','Supremo Consejo',33,'{33}',8,'Grado XXXIII.','2024-01-01T00:00:00Z');

-- ───────────────────────────────── talleres ─────────────────────────────────
insert into taller (id, logia_id, cuerpo_id, nombre, numero, oriente, activo, created_at) values
 ('ta_lealtad','log_scmsc','cu_perfeccion','Lealtad',1,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_libertad','log_scmsc','cu_perfeccion','Libertad',2,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_fortaleza','log_scmsc','cu_perfeccion','Fortaleza',6,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_unidad','log_scmsc','cu_perfeccion','Unidad',12,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_honorvirtud','log_scmsc','cu_perfeccion','Honor y Virtud Ñandereko',13,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_grigota','log_scmsc','cu_rosacruz','Estrella de Grigota',1,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_union','log_scmsc','cu_rosacruz','Unión y Armonía',7,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_arcadia','log_scmsc','cu_tabernaculo','Arcadia',1,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_solinvictus','log_scmsc','cu_sol','Sol Invictus',1,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_paititi','log_scmsc','cu_kadosh','Paititi',1,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_osiris','log_scmsc','cu_tribunal','Osiris',1,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_lucero','log_scmsc','cu_consistorio','Lucero del Alba',2,'Santa Cruz',true,'2024-01-01T00:00:00Z'),
 ('ta_santoimperio','log_scmsc','cu_supremo','Santo Imperio',null,'Santa Cruz',true,'2024-01-01T00:00:00Z');

-- ───────────────────────────────── miembros ─────────────────────────────────
insert into miembro (id, logia_id, nombres, apellidos, ci, fecha_nacimiento, email, telefono, direccion, profesion, foto_url, grado, estado, fecha_iniciacion, fecha_companero, fecha_maestro, matricula, notas, created_at, codigo_masonico, cuerpo_id, tratamiento) values
 ('m_franco','log_scmsc','Oscar Antonio','Franco Vaca','1527358 S.C.','1962-10-25','tonin@cotas.com.bo','+59177200070','Calle Cochabamba No 780 Dpto. 4A','Empresario',null,33,'activo','1995-10-25','1997-04-30','1998-08-12',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1109','cu_supremo','Soberano Gran Inspector General 33° (Miembro Efectivo)'),
 ('m_subieta','log_scmsc','Raúl','Subieta Áñez',null,null,'m_subieta@demo.taller.bo','+59177200071',null,'Ingeniero Industrial',null,32,'activo','1996-05-12','1998-06-10','1999-08-18',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1140','cu_consistorio','Sublime Príncipe del Real Secreto 32°'),
 ('m_pinto','log_scmsc','Germán','Pinto Roca',null,null,'m_pinto@demo.taller.bo','+59177200072',null,'Médico',null,30,'activo','1999-03-15','2000-05-20','2001-08-12',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1210','cu_kadosh','Caballero Kadosch 30°'),
 ('m_arce','log_scmsc','Mauricio','Arce Banegas',null,null,'m_arce@demo.taller.bo','+59177200073',null,'Arquitecto',null,18,'activo','2004-09-05','2005-11-20','2007-01-30',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1305','cu_rosacruz','Soberano Príncipe Rosacruz 18°'),
 ('m_soliz','log_scmsc','Iván','Solíz Mendoza',null,null,'m_soliz@demo.taller.bo','+59177200074',null,'Abogado',null,14,'activo','2010-02-20','2011-04-10','2012-06-25',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1402','cu_perfeccion','Gran Elegido Perfecto y Sublime Masón 14°'),
 ('m_mendez','log_scmsc','Carlos','Méndez Saucedo',null,null,'m_mendez@demo.taller.bo','+59177200075',null,'Contador',null,9,'activo','2013-03-12','2014-05-18','2015-07-22',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1455','cu_perfeccion','Maestro Elegido de los Nueve 9°'),
 ('m_rojas','log_scmsc','Diego','Rojas Landívar',null,null,'m_rojas@demo.taller.bo','+59177200076',null,'Ingeniero de Sistemas',null,4,'activo','2017-09-15','2018-11-10','2019-12-05',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1501','cu_perfeccion','Maestro Secreto 4°'),
 ('m_vega','log_scmsc','Sergio','Vega Justiniano',null,null,'m_vega@demo.taller.bo','+59177200077',null,'Docente',null,4,'activo','2018-08-20','2019-10-05','2020-11-22',null,null,'2024-01-01T00:00:00Z','SCMSC-B 1502','cu_perfeccion','Maestro Secreto 4°');

insert into miembro_taller (id, logia_id, miembro_id, taller_id, desde, activo) values
 ('mt_1','log_scmsc','m_franco','ta_lealtad',null,true),('mt_2','log_scmsc','m_franco','ta_grigota',null,true),('mt_3','log_scmsc','m_franco','ta_paititi',null,true),('mt_4','log_scmsc','m_franco','ta_lucero',null,true),('mt_5','log_scmsc','m_franco','ta_santoimperio',null,true),
 ('mt_6','log_scmsc','m_subieta','ta_lealtad',null,true),('mt_7','log_scmsc','m_subieta','ta_lucero',null,true),
 ('mt_8','log_scmsc','m_pinto','ta_lealtad',null,true),('mt_9','log_scmsc','m_pinto','ta_paititi',null,true),
 ('mt_10','log_scmsc','m_arce','ta_lealtad',null,true),('mt_11','log_scmsc','m_arce','ta_grigota',null,true),
 ('mt_12','log_scmsc','m_soliz','ta_lealtad',null,true),
 ('mt_13','log_scmsc','m_mendez','ta_libertad',null,true),
 ('mt_14','log_scmsc','m_rojas','ta_lealtad',null,true),
 ('mt_15','log_scmsc','m_vega','ta_lealtad',null,true);

-- ───────────────────────────────── oficios ─────────────────────────────────
insert into oficio (id, logia_id, miembro_id, cargo, periodo, desde, hasta, activo, cuerpo_id, taller_id, grado) values
 ('of_1','log_scmsc','m_franco','Gran Secretario','2024-2026','2024-06-24','2026-06-24',true,'cu_supremo','ta_santoimperio',33),
 ('of_2','log_scmsc','m_subieta','Ilustre Comendador','2024-2026','2024-06-24','2026-06-24',true,'cu_consistorio','ta_lucero',32),
 ('of_3','log_scmsc','m_pinto','Muy Eminente Comendador','2024-2026','2024-06-24','2026-06-24',true,'cu_kadosh','ta_paititi',30),
 ('of_4','log_scmsc','m_arce','Muy Sabio','2024-2026','2024-06-24','2026-06-24',true,'cu_rosacruz','ta_grigota',18),
 ('of_5','log_scmsc','m_soliz','Tres Veces Poderoso Gran Maestro','2024-2026','2024-06-24','2026-06-24',true,'cu_perfeccion','ta_lealtad',14),
 ('of_6','log_scmsc','m_franco','Inspector Litúrgico XIV','2024-2026','2024-06-24','2026-06-24',true,'cu_perfeccion','ta_lealtad',14);

-- ───────────────────────────────── tenidas / actas / asistencias ─────────────────────────────────
insert into tenida (id, logia_id, fecha, tipo, grado, lugar, orden_del_dia, estado, created_at, cuerpo_id, taller_id) values
 ('ten_iv','log_scmsc','2026-06-05T20:00:00Z','ordinaria',4,'Templo Escocés','Instrucción del grado IV · Balaustrada · Cuestionario del Inspector','realizada','2026-05-20T00:00:00Z','cu_perfeccion','ta_lealtad'),
 ('ten_ix','log_scmsc','2026-06-12T20:00:00Z','ordinaria',9,'Templo Escocés','Cámara del grado IX','realizada','2026-05-25T00:00:00Z','cu_perfeccion','ta_libertad'),
 ('ten_xiv','log_scmsc','2026-06-26T20:00:00Z','ordinaria',14,'Templo Escocés','Tenida de Perfección XIV','programada','2026-06-05T00:00:00Z','cu_perfeccion','ta_lealtad'),
 ('ten_xviii','log_scmsc','2026-06-20T20:00:00Z','magna',18,'Templo Rosacruz','Exaltación al grado XVIII','realizada','2026-06-01T00:00:00Z','cu_rosacruz','ta_grigota'),
 ('ten_xxx','log_scmsc','2026-07-03T20:00:00Z','ordinaria',30,'Areópago','Tenida del Areópago Kadosh','programada','2026-06-10T00:00:00Z','cu_kadosh','ta_paititi');

insert into asistencia (id, tenida_id, miembro_id, visitante_nombre, visitante_logia, estado, es_visitante) values
 ('as_iv_1','ten_iv','m_franco',null,null,'presente',false),('as_iv_2','ten_iv','m_subieta',null,null,'presente',false),('as_iv_3','ten_iv','m_pinto',null,null,'justificado',false),('as_iv_4','ten_iv','m_arce',null,null,'presente',false),('as_iv_5','ten_iv','m_soliz',null,null,'presente',false),('as_iv_6','ten_iv','m_mendez',null,null,'presente',false),('as_iv_7','ten_iv','m_rojas',null,null,'presente',false),('as_iv_8','ten_iv','m_vega',null,null,'ausente',false),
 ('as_ix_1','ten_ix','m_franco',null,null,'presente',false),('as_ix_2','ten_ix','m_soliz',null,null,'presente',false),('as_ix_3','ten_ix','m_mendez',null,null,'presente',false),('as_ix_4','ten_ix','m_arce',null,null,'presente',false),
 ('as_xviii_1','ten_xviii','m_franco',null,null,'presente',false),('as_xviii_2','ten_xviii','m_subieta',null,null,'presente',false),('as_xviii_3','ten_xviii','m_pinto',null,null,'presente',false),('as_xviii_4','ten_xviii','m_arce',null,null,'presente',false);

insert into acta (id, logia_id, tenida_id, contenido, audio_url, transcripcion, estado, aprobada_por, created_at, grado, cuerpo_id, taller_id, pdf_url, cuestionario_id) values
 ('ac_iv','log_scmsc','ten_iv','Siendo las 20:00 horas se abren los trabajos en el grado IV...','','',  'aprobada','m_franco','2026-06-06T00:00:00Z',4,'cu_perfeccion','ta_lealtad',null,'ql_iv'),
 ('ac_xviii','log_scmsc','ten_xviii','Tenida magna del Sublime Capítulo Rosacruz. Exaltación al grado XVIII...','','','revision',null,'2026-06-21T00:00:00Z',18,'cu_rosacruz','ta_grigota',null,null);

insert into cuestionario_liturgico (id, logia_id, tenida_id, acta_id, inspector_id, respuestas, observaciones, estado, created_at) values
 ('ql_iv','log_scmsc','ten_iv','ac_iv','m_franco','{"¿Se cumplió el ritual del grado correctamente?":"Sí","¿Hubo quórum reglamentario?":"Sí"}','Tenida desarrollada con corrección litúrgica.','completado','2026-06-05T22:30:00Z');

-- ───────────────────────────────── planchas / balaustradas ─────────────────────────────────
insert into plancha (id, logia_id, titulo, autor_id, grado, tema, resumen, archivo_url, tenida_id, estado, fecha, created_at, cuerpo_id, taller_id) values
 ('pl_1','log_scmsc','El Discernimiento','m_rojas',4,'Filosofía del grado IV','El deber del silencio del Maestro Secreto.',null,'ten_iv','presentada','2026-06-05','2026-06-05T00:00:00Z','cu_perfeccion','ta_lealtad'),
 ('pl_2','log_scmsc','Deberes y Obligaciones del Maestro Elegido','m_mendez',9,'Grado IX','La justicia en el grado IX.',null,'ten_ix','aprobada','2026-06-12','2026-06-12T00:00:00Z','cu_perfeccion','ta_libertad'),
 ('pl_3','log_scmsc','El Simbolismo del Pan y del Vino','m_arce',18,'Grado XVIII','La cena mística rosacruz.',null,'ten_xviii','aprobada','2026-06-20','2026-06-20T00:00:00Z','cu_rosacruz','ta_grigota');

-- ───────────────────────────────── óbolos / tesorería ─────────────────────────────────
insert into obolo (id, logia_id, miembro_id, periodo, concepto, monto, moneda, estado, fecha_vencimiento, fecha_pago, metodo, created_at) values
 ('ob_1','log_scmsc','m_franco','2026-06','Capitación',200,'BOB','pagado','2026-06-10','2026-06-03','Transferencia','2026-06-01T00:00:00Z'),
 ('ob_2','log_scmsc','m_subieta','2026-06','Capitación',200,'BOB','pagado','2026-06-10','2026-06-05','Transferencia','2026-06-01T00:00:00Z'),
 ('ob_3','log_scmsc','m_pinto','2026-06','Capitación',200,'BOB','pendiente','2026-06-10',null,null,'2026-06-01T00:00:00Z'),
 ('ob_4','log_scmsc','m_arce','2026-06','Capitación',200,'BOB','mora','2026-06-10',null,null,'2026-06-01T00:00:00Z'),
 ('ob_5','log_scmsc','m_soliz','2026-06','Capitación',200,'BOB','pagado','2026-06-10','2026-06-06','Transferencia','2026-06-01T00:00:00Z');

insert into movimiento (id, logia_id, tipo, categoria, descripcion, monto, moneda, fecha, miembro_id, obolo_id, registrado_por, es_beneficencia, created_at) values
 ('mv_1','log_scmsc','ingreso','Capitación','Capitaciones junio',800,'BOB','2026-06-06',null,null,'m_franco',false,'2026-06-06T00:00:00Z'),
 ('mv_2','log_scmsc','ingreso','Tronco de Beneficencia','Recolección tenida XVIII',450,'BOB','2026-06-20',null,null,'m_franco',true,'2026-06-20T00:00:00Z'),
 ('mv_3','log_scmsc','egreso','Alquiler','Alquiler del Templo Escocés - junio',1500,'BOB','2026-06-01',null,null,'m_franco',false,'2026-06-01T00:00:00Z');

insert into certificado (id, logia_id, miembro_id, tipo, tenida_id, titulo, descripcion, pdf_url, codigo, emitido, created_at) values
 ('ce_1','log_scmsc','m_rojas','grado','ten_iv','Diploma de grado IV','Maestro Secreto',null,'SCMSC-IV-0001','2026-06-06','2026-06-06T00:00:00Z');

insert into post (id, logia_id, titulo, slug, extracto, contenido, portada_url, publicado, publico, autor_id, fecha, created_at) values
 ('po_1','log_scmsc','El Rito Escocés Antiguo y Aceptado','rito-escoces-antiguo-aceptado','Los grados filosóficos del IV al XXXIII.','El REAA es un sistema de grados que profundiza la enseñanza simbólica...',null,true,true,'m_franco','2026-05-01','2026-05-01T00:00:00Z'),
 ('po_2','log_scmsc','El Supremo Consejo de Santa Cruz','supremo-consejo-santa-cruz','Estructura y cuerpos del escocismo.','El Supremo Consejo administra los cuerpos del grado IV al XXXIII...',null,true,true,'m_franco','2026-04-15','2026-04-15T00:00:00Z');

insert into recordatorio (id, logia_id, miembro_id, tipo, canal, mensaje, estado, programado_para, enviado_at, created_at) values
 ('re_1','log_scmsc','m_arce','obolo','whatsapp','Q∴H∴ Mauricio, le recordamos su capitación pendiente (Bs 200).','pendiente','2026-06-22T14:00:00Z',null,'2026-06-21T00:00:00Z'),
 ('re_2','log_scmsc',null,'citacion','whatsapp','Se cita a Tenida de Perfección grado XIV el 26/06 a horas 20:00.','pendiente','2026-06-24T14:00:00Z',null,'2026-06-21T00:00:00Z');

-- ───────────────────────────────── Hoja de Vida (m_franco) ─────────────────────────────────
insert into miembro_ficha (id, logia_id, miembro_id, apellido_paterno, apellido_materno, grupo_sanguineo, lugar_nacimiento, nacionalidad, idioma, estado_civil, donador_sangre, donador_medula, donador_organos, padre_nombre, madre_nombre, ciudad, telefono_domicilio, situacion_laboral, areas_especializacion, trabajo_lugar, trabajo_cargo, trabajo_telefono, trabajo_direccion, trabajo_ciudad, pareja_nombre, pareja_contacto, created_at) values
 ('fi_franco','log_scmsc','m_franco','Franco','Vaca','A+','Santa Cruz','Boliviana','Español','Divorciado',true,false,true,'Antonio Vicente Franco Monasterio','Mercedes Yolanda Vaca El Hage','Santa Cruz de la Sierra','(3) 3520780','Independiente','Gestión empresarial',null,null,null,null,'Santa Cruz de la Sierra',null,null,'2024-01-01T00:00:00Z');

insert into miembro_hijo (id, logia_id, miembro_id, apellidos, nombres, fecha_nacimiento, sexo) values
 ('hi_1','log_scmsc','m_franco','Franco Amelunge','Oscar Antonio','1986-12-26','Masculino'),
 ('hi_2','log_scmsc','m_franco','Franco Amelunge','María Laura','1989-04-03','Femenino'),
 ('hi_3','log_scmsc','m_franco','Franco Ortiz','Ezequiel','2002-01-18','Masculino'),
 ('hi_4','log_scmsc','m_franco','Franco Ortiz','Isabella','2004-05-07','Femenino');

insert into miembro_estudio (id, logia_id, miembro_id, nivel, institucion, titulo, ciudad_pais, anio) values
 ('es_1','log_scmsc','m_franco','universitario','Universidad Autónoma Gabriel René Moreno','Administración de Empresas','Santa Cruz, Bolivia',1985);

insert into registro_simbolismo (id, logia_id, miembro_id, logia_iniciacion, valle, rito, fecha_iniciacion, fecha_aumento_salario, fecha_exaltacion, logia_aumento, logia_exaltacion, afiliacion_rls, cenit, fecha_afiliacion, ritual) values
 ('rs_franco','log_scmsc','m_franco','Llanos de Grigota N° 26','Santa Cruz','REAA','1995-10-25','1997-04-30','1998-08-12','Llanos de Grigota N° 26','Llanos de Grigota N° 26','Nikola Tesla 3,6,9 N° 121','Santa Cruz','2025-07-13',null);

insert into cargo_simbolismo (id, logia_id, miembro_id, gestion, cargo, logia) values
 ('cs_1','log_scmsc','m_franco','1999','Guarda Templo','Llanos de Grigota N° 26'),
 ('cs_2','log_scmsc','m_franco','2001','Orador','Llanos de Grigota N° 26'),
 ('cs_3','log_scmsc','m_franco','2005','Venerable Maestro','Llanos de Grigota N° 26'),
 ('cs_4','log_scmsc','m_franco','2021','Inmediato Past Master','Nikola Tesla 3,6,9 N° 121');

insert into registro_escocismo (id, logia_id, miembro_id, grado, cuerpo_id, taller, fecha_promocion, numero_diploma, cenit) values
 ('re_iv','log_scmsc','m_franco',4,'cu_perfeccion','Lealtad N° 06','2000-04-24','—','Santa Cruz'),
 ('re_ix','log_scmsc','m_franco',9,'cu_perfeccion','Lealtad N° 06','2002-03-25','—','Santa Cruz'),
 ('re_xiv','log_scmsc','m_franco',14,'cu_perfeccion','Lealtad N° 06','2007-02-26','—','Santa Cruz'),
 ('re_xviii','log_scmsc','m_franco',18,'cu_rosacruz','Estrella de Grigota N° 04','2010-10-18','—','Santa Cruz'),
 ('re_xxiv','log_scmsc','m_franco',24,'cu_tabernaculo','Arcadia N° 01','2012-06-29','238','Santa Cruz'),
 ('re_xxviii','log_scmsc','m_franco',28,'cu_sol','Sol Invictus N° 01','2012-06-29','238','Santa Cruz'),
 ('re_xxx','log_scmsc','m_franco',30,'cu_kadosh','Paititi N° 01','2013-06-03','535','Santa Cruz'),
 ('re_xxxi','log_scmsc','m_franco',31,'cu_tribunal','Lucero del Alba N° 01','2014-11-07','923','Santa Cruz'),
 ('re_xxxii','log_scmsc','m_franco',32,'cu_consistorio','Lucero del Alba N° 01','2015-04-14','992','Santa Cruz'),
 ('re_xxxiii','log_scmsc','m_franco',33,'cu_supremo','Supremo Consejo','2020-11-05','Decreto-12-2020','Santa Cruz');

insert into cargo_escocismo (id, logia_id, miembro_id, gestion, grado, cargo, cuerpo) values
 ('ce_e1','log_scmsc','m_franco','2008-2009',14,'Experto','Lealtad N° 6'),
 ('ce_e4','log_scmsc','m_franco','2013',30,'Tres Veces Poderoso Gran Maestro','Lealtad N° 01'),
 ('ce_e7','log_scmsc','m_franco','2021',33,'Gran Maestro de Ceremonia','Supremo Consejo'),
 ('ce_e8','log_scmsc','m_franco','2023-2026',33,'Gran Secretario','Supremo Consejo');

insert into balaustrada (id, logia_id, miembro_id, fecha, grado, cuerpo, nombre) values
 ('ba_1','log_scmsc','m_franco','1999-2000',4,'Lealtad N° 6','El Discernimiento'),
 ('ba_3','log_scmsc','m_franco','2001-2002',9,'Lealtad N° 6','Deberes y Obligaciones del Maestro Secreto'),
 ('ba_4','log_scmsc','m_franco','2008-2009',14,'Lealtad N° 6','La Medida del Hombre'),
 ('ba_5','log_scmsc','m_franco','2010-2011',18,'Estrella de Grigota N° 01','La Exaltación al Grado XVIII'),
 ('ba_7','log_scmsc','m_franco','2016',32,'Lucero del Alba N° 01','La Armonía Interior');

-- ───────────────────────────────── cargos por cuerpo (oficialidad — extracto) ─────────────────────────────────
insert into cargo_cuerpo (id, logia_id, cuerpo_id, nombre, orden) values
 ('cc_p1','log_scmsc','cu_perfeccion','Tres Veces Poderoso Gran Maestro',1),
 ('cc_p2','log_scmsc','cu_perfeccion','Primer Gran Inspector',2),
 ('cc_p3','log_scmsc','cu_perfeccion','Gran Orador',3),
 ('cc_p4','log_scmsc','cu_perfeccion','Gran Secretario',4),
 ('cc_p5','log_scmsc','cu_perfeccion','Gran Tesorero',5),
 ('cc_p6','log_scmsc','cu_perfeccion','Inspector Litúrgico XIV',6),
 ('cc_r1','log_scmsc','cu_rosacruz','Muy Sabio',1),
 ('cc_r2','log_scmsc','cu_rosacruz','Caballero Tesorero',2),
 ('cc_r3','log_scmsc','cu_rosacruz','Inspector Litúrgico XVIII',3),
 ('cc_s1','log_scmsc','cu_supremo','Soberano Gran Comendador',1),
 ('cc_s2','log_scmsc','cu_supremo','Gran Secretario',2);

-- Nota: la oficialidad COMPLETA de cada cuerpo está en docs/IMPLEMENTACION-CLIENTE.txt
-- y en el seed demo (src/lib/data/seed.ts). Cargar el resto al pasar a producción.

import Database from 'better-sqlite3';
import path from 'path';

export interface FaqRow {
  id: number;
  category: string;
  question: string;
  answer: string;
  keywords: string;
  created_at: string;
  updated_at: string;
}

export interface ChatInteractionRow {
  id: number;
  session_id: string;
  user_question: string;
  assistant_answer: string;
  match_status: 'exact' | 'ambiguous' | 'not_found';
  matched_faq_id: number | null;
  created_at: string;
}

export interface SupportTicketRow {
  id: number;
  ticket_code: string;
  full_name: string;
  company: string | null;
  phone: string;
  email: string;
  question: string;
  source: string;
  created_at: string;
}

const DB_PATH = path.resolve(process.cwd(), 'protecno_faq.db');

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS faqs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    keywords TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS chat_interactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    user_question TEXT NOT NULL,
    assistant_answer TEXT NOT NULL,
    match_status TEXT NOT NULL CHECK (match_status IN ('exact', 'ambiguous', 'not_found')),
    matched_faq_id INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS satisfaction_ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    target_type TEXT NOT NULL CHECK (target_type IN ('chat', 'faq')),
    target_id INTEGER NOT NULL,
    rating INTEGER NOT NULL CHECK (rating IN (1, 2, 3)),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS support_tickets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    ticket_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    company TEXT,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    question TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'escalation',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const INITIAL_FAQS: Array<{
  category: string;
  question: string;
  answer: string;
  keywords: string;
}> = [
  {
    category: 'Planes e Internet',
    question: '¿Qué planes de internet residencial y estándar ofrece Protecno Networks?',
    answer:
      'Protecno Networks ofrece planes residenciales y estándar adaptados a distintas necesidades de navegación: Plan Gold (hasta 3 Mbps), Plan Platinum (hasta 5 Mbps), Plan Diamond (hasta 10 Mbps) y la línea de alta velocidad Planes Turbo: Turbo 20 (hasta 20 Mbps), Turbo 30 (hasta 30 Mbps), Turbo 50 (hasta 50 Mbps) y Turbo 100 (hasta 100 Mbps).',
    keywords: 'planes, residencial, gold, platinum, diamond, turbo, megas, mbps, velocidad, internet',
  },
  {
    category: 'Planes e Internet',
    question: '¿En qué consiste el servicio de Internet Dedicado y Corporativo?',
    answer:
      'El servicio de Internet Dedicado está diseñado a la medida para empresas, eventos y clientes VIP que requieren alta disponibilidad y estabilidad continua. Ofrece capacidades escalables desde 1 Mbps hasta 1 Gbps, respaldado por infraestructura inalámbrica de alto desempeño o fibra óptica según factibilidad.',
    keywords: 'dedicado, corporativo, empresa, eventos, vip, 1 gbps, alta disponibilidad, enlace',
  },
  {
    category: 'Planes e Internet',
    question: '¿Qué beneficios tienen los Planes para Gamers?',
    answer:
      'Los Planes para Gamers de Protecno Networks están optimizados en enrutamiento y diseño de red para priorizar baja latencia y estabilidad en juegos en línea frente a servidores internacionales.',
    keywords: 'gamer, gaming, latencia, ping, juegos en linea, servidores internacionales',
  },
  {
    category: 'Planes e Internet',
    question: '¿Qué ofrecen los Planes para Generadores de Contenido?',
    answer:
      'Están enfocados en creadores de contenido (YouTubers, TikTokers, streamers, estaciones de radio y TV), priorizando velocidades de subida (upstream) óptimas para transmisiones en vivo y envío de archivos pesados hasta en calidad 4K.',
    keywords: 'generadores de contenido, creadores, streaming, subida, upstream, 4k, youtube, radio, tv',
  },
  {
    category: 'Planes e Internet',
    question: '¿Protecno Networks ofrece servicio de Conexión VPN?',
    answer:
      'Sí. Protecno Networks dispone de planes con conexión VPN mediante enrutadores preconfigurados hacia servidores VPN internacionales para navegación anónima y sin restricciones, permitiendo conectar hasta 10 dispositivos de forma simultánea.',
    keywords: 'vpn, router preconfigurado, dispositivos, anonima, red privada virtual',
  },
  {
    category: 'Cobertura e Instalación',
    question: '¿En qué zonas tienen cobertura de internet?',
    answer:
      'La cobertura principal de Protecno Networks abarca el Distrito Capital y los Altos Mirandinos en Venezuela, con acceso inalámbrico y opciones de fibra óptica en zonas selectas. Si te encuentras fuera de estas zonas, puedes contactar directamente a nuestro equipo para evaluar tu ubicación.',
    keywords: 'cobertura, zonas, caracas, distrito capital, altos mirandinos, fibra optica, inalambrico',
  },
  {
    category: 'Cobertura e Instalación',
    question: '¿Cómo es el proceso de contratación e instalación del servicio?',
    answer:
      'El proceso consta de 4 pasos: 1) Contacto a través de nuestros canales oficiales (teléfono, WhatsApp o correo). 2) Evaluación de factibilidad técnica en tu localidad por el equipo de ingeniería. 3) Formalización administrativa y firma del contrato de servicio. 4) Instalación física y activación por el equipo de operaciones.',
    keywords: 'contratacion, instalacion, pasos, factibilidad, contrato, activar, contratar',
  },
  {
    category: 'Ingeniería y Redes',
    question: '¿Qué servicios de ingeniería de redes y telecomunicaciones realizan?',
    answer:
      'Ofrecemos diseño, configuración y mantenimiento de redes cableadas e inalámbricas (LAN/WAN), control de tráfico, redes de fibra óptica (FTTx), infraestructura para telefonía celular, sistemas de radiodifusión (Radio y TV) y soluciones para Proveedores de Servicios de Internet (ISP).',
    keywords: 'ingenieria, redes, lan, wan, fttx, fibra, telecomunicaciones, isp, radiodifusion, trafico',
  },
  {
    category: 'Ingeniería y Redes',
    question: '¿Venden equipos especializados para redes inalámbricas y WISP?',
    answer:
      'Sí. Protecno Networks cuenta con una línea de comercialización de equipos especializados para redes inalámbricas y WISP, incluyendo antenas y accesorios orientados al aislamiento de ruido y escalabilidad del espectro de marcas como RF Elements y NetPoint.',
    keywords: 'tienda, equipos, antenas, wisp, rf elements, netpoint, hardware, venta',
  },
  {
    category: 'Seguridad y Energía',
    question: '¿Ofrecen soluciones de seguridad electrónica y CCTV?',
    answer:
      'Sí. Implementamos soluciones de seguridad informática y electrónica para entornos residenciales y corporativos, incluyendo sistemas de seguridad remota y Circuito Cerrado de Televisión (CCTV).',
    keywords: 'cctv, camaras, seguridad electronica, seguridad informatica, monitoreo, remota',
  },
  {
    category: 'Seguridad y Energía',
    question: '¿Cuentan con sistemas de respaldo energético?',
    answer:
      'Sí. Protecno Networks provee soluciones de continuidad operativa eléctrica mediante motogeneradores, sistemas UPS y soluciones de energía solar para proteger equipos y mantener la conectividad ante fallas eléctricas.',
    keywords: 'respaldo energetico, ups, motogeneradores, energia solar, electricidad, continuidad',
  },
  {
    category: 'Soporte y Contacto',
    question: '¿Cuáles son los canales oficiales de atención, ubicación y contacto?',
    answer:
      'Puedes comunicarte por Teléfono o WhatsApp al +58 424-1737142 o +58 424-1724335, escribir al correo ventas@protecnonetworks.com, seguirnos en Instagram (@protecnonetworks) o visitarnos en Av. Francisco de Miranda, Edificio Seguros Venezuela, Piso 10, Oficina PROTECNO, Urb. Campo Alegre, Caracas.',
    keywords: 'contacto, telefono, whatsapp, correo, email, direccion, oficina, campo alegre, instagram',
  },
  {
    category: 'Soporte y Contacto',
    question: '¿Cómo puedo consultar tarifas vigentes o solicitar una cotización personalizada?',
    answer:
      'Las tarifas y cotizaciones se ajustan según el tipo de plan, capacidad requerida y factibilidad técnica de tu zona. Para recibir los precios vigentes, comunícate por WhatsApp al +58 424-1737142, escribe a ventas@protecnonetworks.com o envía tus datos mediante el formulario de soporte en esta página.',
    keywords: 'precios, tarifas, costo, cotizacion, presupuesto, mensualidad, cuanto cuesta',
  },
  {
    category: 'Soporte y Contacto',
    question: '¿Qué hago si presento una falla técnica o necesito soporte especializado?',
    answer:
      'Si ya eres cliente y presentas una incidencia o requieres asistencia técnica especializada, puedes escribir directamente a nuestras líneas de atención (+58 424-1737142 / +58 424-1724335) o escalar tu caso mediante el formulario de soporte técnico indicando tu nombre, teléfono y correo para que un especialista te contacte.',
    keywords: 'falla, averia, soporte tecnico, sin internet, lento, ticket, ayuda, asistencia',
  },
];

const countRow = db.prepare('SELECT COUNT(*) as total FROM faqs').get() as { total: number };
if (countRow.total === 0) {
  const insertStmt = db.prepare(
    'INSERT INTO faqs (category, question, answer, keywords) VALUES (?, ?, ?, ?)'
  );
  const seedAll = db.transaction(() => {
    for (const item of INITIAL_FAQS) {
      insertStmt.run(item.category, item.question, item.answer, item.keywords);
    }
  });
  seedAll();
}

export function listFaqs(category?: string, query?: string): FaqRow[] {
  const cleanCat = category?.trim();
  const cleanQuery = query?.trim().toLowerCase();

  let rows: FaqRow[];
  if (cleanCat && cleanCat !== 'Todas') {
    rows = db
      .prepare('SELECT * FROM faqs WHERE category = ? ORDER BY id ASC')
      .all(cleanCat) as FaqRow[];
  } else {
    rows = db.prepare('SELECT * FROM faqs ORDER BY id ASC').all() as FaqRow[];
  }

  if (!cleanQuery) {
    return rows;
  }

  return rows.filter((row) => {
    const haystack = `${row.category} ${row.question} ${row.answer} ${row.keywords}`.toLowerCase();
    return haystack.includes(cleanQuery);
  });
}

export function getAllFaqs(): FaqRow[] {
  return db.prepare('SELECT * FROM faqs ORDER BY id ASC').all() as FaqRow[];
}

export function createFaq(input: {
  category: string;
  question: string;
  answer: string;
  keywords: string;
}): FaqRow {
  const info = db
    .prepare('INSERT INTO faqs (category, question, answer, keywords) VALUES (?, ?, ?, ?)')
    .run(input.category.trim(), input.question.trim(), input.answer.trim(), input.keywords.trim());
  return db.prepare('SELECT * FROM faqs WHERE id = ?').get(info.lastInsertRowid) as FaqRow;
}

export function deleteFaq(id: number): boolean {
  const info = db.prepare('DELETE FROM faqs WHERE id = ?').run(id);
  return info.changes > 0;
}

export function recordChatInteraction(input: {
  sessionId: string;
  userQuestion: string;
  assistantAnswer: string;
  matchStatus: 'exact' | 'ambiguous' | 'not_found';
  matchedFaqId: number | null;
}): number {
  const info = db
    .prepare(
      'INSERT INTO chat_interactions (session_id, user_question, assistant_answer, match_status, matched_faq_id) VALUES (?, ?, ?, ?, ?)'
    )
    .run(
      input.sessionId,
      input.userQuestion,
      input.assistantAnswer,
      input.matchStatus,
      input.matchedFaqId
    );
  return Number(info.lastInsertRowid);
}

export function recordRating(input: {
  targetType: 'chat' | 'faq';
  targetId: number;
  rating: 1 | 2 | 3;
}): { id: number; targetType: string; targetId: number; rating: number } {
  const info = db
    .prepare('INSERT INTO satisfaction_ratings (target_type, target_id, rating) VALUES (?, ?, ?)')
    .run(input.targetType, input.targetId, input.rating);
  return {
    id: Number(info.lastInsertRowid),
    targetType: input.targetType,
    targetId: input.targetId,
    rating: input.rating,
  };
}

export function createSupportTicket(input: {
  fullName: string;
  company: string | null;
  phone: string;
  email: string;
  question: string;
  source: string;
}): SupportTicketRow {
  const count = db.prepare('SELECT COUNT(*) as total FROM support_tickets').get() as {
    total: number;
  };
  const nextNumber = count.total + 1;
  const ticketCode = `PTN-${String(nextNumber).padStart(4, '0')}`;

  const info = db
    .prepare(
      'INSERT INTO support_tickets (ticket_code, full_name, company, phone, email, question, source) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
    .run(
      ticketCode,
      input.fullName.trim(),
      input.company?.trim() || null,
      input.phone.trim(),
      input.email.trim(),
      input.question.trim(),
      input.source
    );

  return db
    .prepare('SELECT * FROM support_tickets WHERE id = ?')
    .get(info.lastInsertRowid) as SupportTicketRow;
}

export function getEvaluationMetrics() {
  const faqCount = (db.prepare('SELECT COUNT(*) as total FROM faqs').get() as { total: number })
    .total;
  const chatCount = (
    db.prepare('SELECT COUNT(*) as total FROM chat_interactions').get() as { total: number }
  ).total;
  const ticketCount = (
    db.prepare('SELECT COUNT(*) as total FROM support_tickets').get() as { total: number }
  ).total;

  const ratingRows = db
    .prepare('SELECT rating, COUNT(*) as count FROM satisfaction_ratings GROUP BY rating')
    .all() as Array<{ rating: number; count: number }>;

  const ratingsBreakdown = {
    sad: 0,
    neutral: 0,
    happy: 0,
  };

  for (const row of ratingRows) {
    if (row.rating === 1) ratingsBreakdown.sad = row.count;
    if (row.rating === 2) ratingsBreakdown.neutral = row.count;
    if (row.rating === 3) ratingsBreakdown.happy = row.count;
  }

  const recentTickets = db
    .prepare('SELECT * FROM support_tickets ORDER BY id DESC LIMIT 10')
    .all() as SupportTicketRow[];

  return {
    faqCount,
    chatCount,
    ticketCount,
    ratingsBreakdown,
    recentTickets,
  };
}

import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import type { FaqRow } from './db.ts';

export interface GeminiFaqResult {
  status: 'exact' | 'ambiguous' | 'not_found';
  matchedFaqId: number | null;
  answer: string;
  isClosestMatch: boolean;
  needsEscalation: boolean;
  suggestedFaqIds: number[];
}

export interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export async function askFaqAgent(params: {
  question: string;
  faqs: FaqRow[];
  history?: ChatTurnInput[];
}): Promise<GeminiFaqResult> {
  const ai = getAiClient();

  const kbContext = params.faqs
    .map(
      (f) =>
        `[FAQ_ID=${f.id}] | Categoría: ${f.category}\nPregunta: ${f.question}\nRespuesta: ${f.answer}\nPalabras clave: ${f.keywords}`
    )
    .join('\n\n---\n\n');

  const historyContext =
    params.history && params.history.length > 0
      ? params.history
          .slice(-6)
          .map((turn) => `${turn.role === 'user' ? 'Usuario' : 'Asistente'}: ${turn.text}`)
          .join('\n')
      : 'Sin historial previo.';

  const systemInstruction = `Eres el agente oficial de atención y Preguntas Frecuentes (FAQ) de Protecno Networks (Proveedores Tecnológicos Pk, C.A.).

REGLAS ESTRICTAS DE VERACIDAD Y ALCANCE:
1. Responde EXCLUSIVAMENTE usando los hechos contenidos en la Base de Conocimientos SQLite proporcionada abajo.
2. PROHIBIDO INVENTAR DATOS: Si falta información (precios exactos, horarios específicos no indicados, cobertura en zonas no listadas, promociones, tiempos exactos de instalación, diagnóstico de cuenta personal o fallas puntuales), NO la inventes ni la supongas.
3. Clasifica tu respuesta obligatoriamente en uno de estos tres valores de "status":
   - "exact": La base de conocimientos responde de forma clara y directa a la pregunta del usuario. En este caso: isClosestMatch = false, needsEscalation = false.
   - "ambiguous": La pregunta del usuario tiene ambigüedad, es muy general o solo coincide parcialmente con una FAQ existente. En este caso: isClosestMatch = true, needsEscalation = true, y en "answer" debes indicar explícitamente que esa respuesta es la que más se acerca a su pregunta y ofrecer escalar la consulta con soporte técnico especializado.
   - "not_found": No existe información en la base de conocimientos para responder la consulta (por ejemplo: preguntas sobre temas ajenos a Protecno Networks, solicitudes de tarifas exactas no publicadas, o fallas técnicas específicas del cliente). En este caso: isClosestMatch = false, needsEscalation = true, matchedFaqId = 0, y en "answer" indica con claridad y amabilidad que no cuentas con esa información en la base de conocimientos para no inventar datos, e invita al usuario a completar el formulario de contacto para escalar su consulta con soporte técnico especializado.
4. Escribe siempre en español profesional, cercano, claro y conciso.
5. Si haces referencia a canales de contacto oficiales, usa únicamente los que constan en la base de conocimientos (+58 424-1737142, +58 424-1724335, ventas@protecnonetworks.com, @protecnonetworks, Av. Francisco de Miranda, Edificio Seguros Venezuela, Piso 10, Campo Alegre, Caracas).`;

  const prompt = `BASE DE CONOCIMIENTOS ACTUAL (SQLite):
${kbContext}

HISTORIAL RECIENTE DE CONVERSACIÓN:
${historyContext}

CONSULTA ACTUAL DEL USUARIO:
${params.question}`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          status: {
            type: Type.STRING,
            description: 'Exactamente uno de: "exact", "ambiguous", "not_found".',
          },
          matchedFaqId: {
            type: Type.INTEGER,
            description:
              'El FAQ_ID numérico más relevante de la base de conocimientos, o 0 si no aplica.',
          },
          answer: {
            type: Type.STRING,
            description:
              'Respuesta clara en español basada únicamente en la base de conocimientos.',
          },
          isClosestMatch: {
            type: Type.BOOLEAN,
            description:
              'True si existe ambigüedad y la respuesta es la que más se acerca a la pregunta.',
          },
          needsEscalation: {
            type: Type.BOOLEAN,
            description:
              'True si se debe ofrecer o mostrar el formulario de escalación a soporte técnico especializado.',
          },
          suggestedFaqIds: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: 'Hasta 2 IDs de FAQs relacionadas si aportan contexto útil.',
          },
        },
        required: [
          'status',
          'matchedFaqId',
          'answer',
          'isClosestMatch',
          'needsEscalation',
          'suggestedFaqIds',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('EMPTY_GEMINI_RESPONSE');
  }

  const parsed = JSON.parse(rawText) as {
    status?: string;
    matchedFaqId?: number;
    answer?: string;
    isClosestMatch?: boolean;
    needsEscalation?: boolean;
    suggestedFaqIds?: number[];
  };

  const validStatus: 'exact' | 'ambiguous' | 'not_found' =
    parsed.status === 'exact' || parsed.status === 'ambiguous' || parsed.status === 'not_found'
      ? parsed.status
      : 'not_found';

  const validFaqIds = new Set(params.faqs.map((f) => f.id));
  const matchedFaqId =
    typeof parsed.matchedFaqId === 'number' && validFaqIds.has(parsed.matchedFaqId)
      ? parsed.matchedFaqId
      : null;

  const suggestedFaqIds = Array.isArray(parsed.suggestedFaqIds)
    ? parsed.suggestedFaqIds.filter((id) => typeof id === 'number' && validFaqIds.has(id)).slice(0, 2)
    : [];

  return {
    status: validStatus,
    matchedFaqId,
    answer:
      typeof parsed.answer === 'string' && parsed.answer.trim().length > 0
        ? parsed.answer.trim()
        : 'No cuento con información confirmada sobre tu consulta en la base de conocimientos. Puedes escalar tu solicitud mediante el formulario de contacto.',
    isClosestMatch: validStatus === 'ambiguous' ? true : Boolean(parsed.isClosestMatch),
    needsEscalation: validStatus !== 'exact' ? true : Boolean(parsed.needsEscalation),
    suggestedFaqIds,
  };
}

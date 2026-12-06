import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  createFaq,
  createSupportTicket,
  deleteFaq,
  getAllFaqs,
  getEvaluationMetrics,
  listFaqs,
  recordChatInteraction,
  recordRating,
} from './server/db.ts';
import { askFaqAgent, type ChatTurnInput } from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'protecno-faq-api' });
  });

  app.get('/api/faqs', (req, res) => {
    try {
      const category = typeof req.query.category === 'string' ? req.query.category : undefined;
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const faqs = listFaqs(category, q);
      res.json({ faqs });
    } catch (error) {
      console.error('Error listing FAQs:', error);
      res.status(500).json({ error: 'No se pudo consultar la base de conocimientos.' });
    }
  });

  app.post('/api/faqs', (req, res) => {
    try {
      const { category, question, answer, keywords } = req.body ?? {};
      if (
        typeof category !== 'string' ||
        category.trim().length < 2 ||
        typeof question !== 'string' ||
        question.trim().length < 5 ||
        typeof answer !== 'string' ||
        answer.trim().length < 10
      ) {
        return res.status(400).json({
          error:
            'Categoría, pregunta (mín. 5 caracteres) y respuesta (mín. 10 caracteres) son obligatorias.',
        });
      }

      const created = createFaq({
        category,
        question,
        answer,
        keywords: typeof keywords === 'string' ? keywords : '',
      });

      return res.status(201).json({ faq: created });
    } catch (error) {
      console.error('Error creating FAQ:', error);
      return res.status(500).json({ error: 'No se pudo guardar la nueva pregunta frecuente.' });
    }
  });

  app.delete('/api/faqs/:id', (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Identificador inválido.' });
      }
      const deleted = deleteFaq(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Pregunta frecuente no encontrada.' });
      }
      return res.json({ ok: true });
    } catch (error) {
      console.error('Error deleting FAQ:', error);
      return res.status(500).json({ error: 'No se pudo eliminar la pregunta frecuente.' });
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { question, sessionId, history } = req.body ?? {};
      if (typeof question !== 'string' || question.trim().length < 2) {
        return res.status(400).json({ error: 'Por favor escribe una pregunta o consulta válida.' });
      }

      const cleanQuestion = question.trim().slice(0, 1000);
      const cleanSession =
        typeof sessionId === 'string' && sessionId.trim().length > 0
          ? sessionId.trim().slice(0, 64)
          : 'anon';

      const sanitizedHistory: ChatTurnInput[] = Array.isArray(history)
        ? history
            .filter(
              (item): item is ChatTurnInput =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.text === 'string'
            )
            .slice(-6)
        : [];

      const faqs = getAllFaqs();
      const result = await askFaqAgent({
        question: cleanQuestion,
        faqs,
        history: sanitizedHistory,
      });

      const interactionId = recordChatInteraction({
        sessionId: cleanSession,
        userQuestion: cleanQuestion,
        assistantAnswer: result.answer,
        matchStatus: result.status,
        matchedFaqId: result.matchedFaqId,
      });

      const suggestedFaqs = faqs.filter((f) => result.suggestedFaqIds.includes(f.id));

      return res.json({
        interactionId,
        status: result.status,
        answer: result.answer,
        matchedFaqId: result.matchedFaqId,
        isClosestMatch: result.isClosestMatch,
        needsEscalation: result.needsEscalation,
        suggestedFaqs,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Error in /api/chat:', message);

      if (message === 'GEMINI_API_KEY_MISSING') {
        return res.status(503).json({
          error:
            'El servicio de asistente IA requiere configurar GEMINI_API_KEY en el panel de secretos del entorno.',
        });
      }

      return res.status(502).json({
        error:
          'No fue posible obtener respuesta del asistente IA en este momento. Puedes consultar la lista de preguntas frecuentes o escalar tu duda al formulario de soporte.',
      });
    }
  });

  app.post('/api/ratings', (req, res) => {
    try {
      const { targetType, targetId, rating } = req.body ?? {};
      if (targetType !== 'chat' && targetType !== 'faq') {
        return res.status(400).json({ error: 'Tipo de objetivo inválido.' });
      }
      const numericId = Number(targetId);
      const numericRating = Number(rating);
      if (
        !Number.isInteger(numericId) ||
        numericId <= 0 ||
        (numericRating !== 1 && numericRating !== 2 && numericRating !== 3)
      ) {
        return res.status(400).json({ error: 'Valoración inválida (use 1, 2 o 3).' });
      }

      const saved = recordRating({
        targetType,
        targetId: numericId,
        rating: numericRating,
      });

      return res.status(201).json({ rating: saved });
    } catch (error) {
      console.error('Error saving rating:', error);
      return res.status(500).json({ error: 'No se pudo registrar tu valoración.' });
    }
  });

  app.post('/api/tickets', (req, res) => {
    try {
      const { fullName, company, phone, email, question, source } = req.body ?? {};

      if (typeof fullName !== 'string' || fullName.trim().length < 3) {
        return res.status(400).json({ error: 'Ingresa tu nombre y apellido.' });
      }
      if (typeof phone !== 'string' || phone.replace(/\D/g, '').length < 7) {
        return res.status(400).json({ error: 'Ingresa un número de contacto válido.' });
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (typeof email !== 'string' || !emailRegex.test(email.trim())) {
        return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
      }

      const ticket = createSupportTicket({
        fullName,
        company: typeof company === 'string' ? company : null,
        phone,
        email,
        question:
          typeof question === 'string' && question.trim().length > 0
            ? question
            : 'Solicitud de contacto con soporte técnico especializado.',
        source: typeof source === 'string' ? source : 'escalation',
      });

      return res.status(201).json({ ticket });
    } catch (error) {
      console.error('Error creating support ticket:', error);
      return res.status(500).json({ error: 'No se pudo registrar la solicitud de soporte.' });
    }
  });

  app.get('/api/metrics', (_req, res) => {
    try {
      const metrics = getEvaluationMetrics();
      res.json(metrics);
    } catch (error) {
      console.error('Error loading metrics:', error);
      res.status(500).json({ error: 'No se pudieron cargar las métricas.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Protecno FAQ server running on http://127.0.0.1:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

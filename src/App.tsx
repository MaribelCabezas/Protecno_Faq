import { useCallback, useEffect, useMemo, useState } from 'react';
import { AiChatBox } from './components/AiChatBox.tsx';
import { EscalationForm } from './components/EscalationForm.tsx';
import { FaqAccordion } from './components/FaqAccordion.tsx';
import { Header } from './components/Header.tsx';
import { KnowledgeManagerModal } from './components/KnowledgeManagerModal.tsx';
import type { ChatMessage, FaqItem, SatisfactionScore } from './types/faq.ts';

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const SERVICES_CATALOG = [
  {
    index: '01',
    title: 'Conectividad Residencial y Planes Turbo',
    detail:
      'Planes Gold (3 Mbps), Platinum (5 Mbps), Diamond (10 Mbps) y línea Turbo de 20, 30, 50 y 100 Mbps en Distrito Capital y Altos Mirandinos.',
  },
  {
    index: '02',
    title: 'Internet Dedicado, Gamers y Creadores',
    detail:
      'Enlaces dedicados corporativos de 1 Mbps a 1 Gbps, baja latencia para gaming y alta velocidad de subida para streaming 4K.',
  },
  {
    index: '03',
    title: 'Ingeniería de Redes, FTTx y Seguridad',
    detail:
      'Redes LAN/WAN, fibra óptica FTTx, conexiones VPN, sistemas CCTV, respaldo energético (UPS, solar, motogeneradores) y equipos WISP.',
  },
];

export default function App() {
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [loadingFaqs, setLoadingFaqs] = useState(true);
  const [faqError, setFaqError] = useState<string | null>(null);

  const [sessionId] = useState<string>(createSessionId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftQuestion, setDraftQuestion] = useState('');
  const [sendingChat, setSendingChat] = useState(false);

  const [escalationQuestion, setEscalationQuestion] = useState('');
  const [kbModalOpen, setKbModalOpen] = useState(false);

  const loadFaqs = useCallback(async () => {
    setLoadingFaqs(true);
    setFaqError(null);
    try {
      const res = await fetch('/api/faqs');
      if (!res.ok) throw new Error('Error al cargar las preguntas frecuentes.');
      const data = (await res.json()) as { faqs: FaqItem[] };
      setFaqs(data.faqs);
    } catch {
      setFaqError('No pudimos cargar la base de conocimientos SQLite. Intenta recargar la página.');
    } finally {
      setLoadingFaqs(false);
    }
  }, []);

  useEffect(() => {
    loadFaqs();
  }, [loadFaqs]);

  const scrollToSection = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const chatHistoryPayload = useMemo(
    () =>
      messages
        .filter((m) => !m.error)
        .slice(-6)
        .map((m) => ({ role: m.role, text: m.text })),
    [messages]
  );

  async function handleSendChat(rawQuestion: string) {
    const clean = rawQuestion.trim();
    if (!clean || sendingChat) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean,
    };

    setMessages((prev) => [...prev, userMsg]);
    setDraftQuestion('');
    setSendingChat(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: clean,
          sessionId,
          history: chatHistoryPayload,
        }),
      });

      const data = (await res.json()) as {
        interactionId?: number;
        status?: 'exact' | 'ambiguous' | 'not_found';
        answer?: string;
        isClosestMatch?: boolean;
        needsEscalation?: boolean;
        suggestedFaqs?: FaqItem[];
        error?: string;
      };

      if (!res.ok || !data.answer) {
        throw new Error(
          data.error || 'No se pudo obtener respuesta del asistente IA en este momento.'
        );
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        interactionId: data.interactionId,
        status: data.status,
        isClosestMatch: data.isClosestMatch,
        needsEscalation: data.needsEscalation,
        suggestedFaqs: data.suggestedFaqs,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      const errorText =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al consultar el asistente virtual.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: errorText,
          needsEscalation: true,
          error: true,
        },
      ]);
    } finally {
      setSendingChat(false);
    }
  }

  function handleRateChatMessage(messageId: string, score: SatisfactionScore) {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, rating: score } : m))
    );
  }

  function handleEscalate(questionText: string) {
    setEscalationQuestion(questionText);
    scrollToSection('soporte-tecnico');
  }

  function handleAskAiFromFaq(questionText: string) {
    scrollToSection('asistente-ia');
    handleSendChat(questionText);
  }

  function handleSelectSuggestedFaq(faq: FaqItem) {
    setMessages((prev) => [
      ...prev,
      { id: `u-sug-${Date.now()}`, role: 'user', text: faq.question },
      {
        id: `a-sug-${Date.now() + 1}`,
        role: 'assistant',
        text: faq.answer,
        faqId: faq.id,
        status: 'exact',
        needsEscalation: false,
      },
    ]);
  }

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Header onNavigateSection={scrollToSection} />

      <main>
        {/* Encabezado Hero limpio e identificado con logo y título FAQ */}
        <section id="inicio" className="border-b border-neutral-200 bg-neutral-50/50 py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <div className="mb-4 flex items-center gap-3">
                <img
                  src="/assets/aistudio/logo_ppal_a75ab214.png"
                  alt="Protecno Networks"
                  className="h-18 w-auto object-contain sm:h-22"
                  referrerPolicy="no-referrer"
                />
              </div>

              <h1 className="font-display text-4xl font-bold tracking-tight text-balance text-neutral-950 sm:text-5xl">
                FAQ — Centro de Preguntas Frecuentes
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 sm:text-lg">
                Resuelve tus dudas sobre nuestros planes de internet, cobertura en Distrito Capital y Altos Mirandinos, soluciones corporativas e instalación. Si no encuentras tu pregunta en la lista, consulta directamente a nuestro Asistente IA.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-neutral-500">
                <span>Proveedores Tecnológicos Pk, C.A.</span>
                <span aria-hidden="true">·</span>
                <span>Distrito Capital y Altos Mirandinos</span>
                <span aria-hidden="true">·</span>
                <span>Atención a clientes y prospectos</span>
              </div>
            </div>
          </div>
        </section>

        {/* Área principal: Lista desplegable de FAQs + Cuadro de Chat Web con Gemini IA */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-start gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <FaqAccordion
                  faqs={faqs}
                  loading={loadingFaqs}
                  error={faqError}
                  onAskAiFromFaq={handleAskAiFromFaq}
                  onEscalateFromFaq={handleEscalate}
                  onOpenKbManager={() => setKbModalOpen(true)}
                />
              </div>

              <div className="lg:col-span-5">
                <AiChatBox
                  messages={messages}
                  sending={sendingChat}
                  draftQuestion={draftQuestion}
                  onDraftChange={setDraftQuestion}
                  onSendMessage={handleSendChat}
                  onResetChat={() => setMessages([])}
                  onRateMessage={handleRateChatMessage}
                  onEscalate={handleEscalate}
                  onSelectSuggestedFaq={handleSelectSuggestedFaq}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Resumen limpio de servicios basados en protecnonetworks.com */}
        <section id="servicios" className="scroll-mt-24 border-t border-neutral-200 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-neutral-950">
                Áreas de servicio de Protecno Networks
              </h2>
              <p className="mt-2 text-sm text-neutral-600">
                Soluciones tecnológicas de conectividad, ingeniería y continuidad operativa respaldadas por nuestro equipo especializado.
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {SERVICES_CATALOG.map((service) => (
                <div
                  key={service.index}
                  className="rounded-xl border border-neutral-200 bg-white p-6"
                >
                  <span className="font-mono text-xs font-semibold text-[#FF3B00]">
                    {service.index}.
                  </span>
                  <h3 className="mt-2 font-display text-base font-bold text-neutral-950">
                    {service.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-neutral-600">
                    {service.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Formulario de escalación a soporte técnico */}
        <EscalationForm
          prefilledQuestion={escalationQuestion}
          onClearPrefill={() => setEscalationQuestion('')}
        />
      </main>

      {/* Pie de página limpio */}
      <footer className="border-t border-neutral-200 bg-white py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-xs text-neutral-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/logo_ppal_a75ab214.png"
              alt="Protecno Networks"
              className="h-10 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <span>· Proveedores Tecnológicos Pk, C.A. · Caracas, Venezuela</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="https://protecnonetworks.com/site/"
              target="_blank"
              rel="noreferrer"
              className="hover:text-neutral-900 hover:underline hover:underline-offset-4"
            >
              protecnonetworks.com
            </a>
            <a
              href="https://www.instagram.com/protecnonetworks/?hl=es"
              target="_blank"
              rel="noreferrer"
              className="hover:text-neutral-900 hover:underline hover:underline-offset-4"
            >
              Instagram @protecnonetworks
            </a>
            <button
              type="button"
              onClick={() => setKbModalOpen(true)}
              className="hover:text-neutral-900 hover:underline hover:underline-offset-4"
            >
              Base de conocimientos
            </button>
          </div>
        </div>
      </footer>

      <KnowledgeManagerModal
        open={kbModalOpen}
        onClose={() => setKbModalOpen(false)}
        faqs={faqs}
        onFaqsUpdated={loadFaqs}
      />
    </div>
  );
}

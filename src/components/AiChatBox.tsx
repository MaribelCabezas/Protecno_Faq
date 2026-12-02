import { ArrowRight, RotateCcw, Send } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ChatMessage, FaqItem, SatisfactionScore } from '../types/faq.ts';
import { SatisfactionScale } from './SatisfactionScale.tsx';

interface AiChatBoxProps {
  messages: ChatMessage[];
  sending: boolean;
  draftQuestion: string;
  onDraftChange: (value: string) => void;
  onSendMessage: (question: string) => void;
  onResetChat: () => void;
  onRateMessage: (messageId: string, score: SatisfactionScore) => void;
  onEscalate: (question: string) => void;
  onSelectSuggestedFaq: (faq: FaqItem) => void;
}

const STARTER_PROMPTS = [
  '¿Qué planes de internet residencial ofrecen?',
  '¿Tienen cobertura en Altos Mirandinos?',
  '¿Cómo contrato el servicio e instalación?',
];

export function AiChatBox({
  messages,
  sending,
  draftQuestion,
  onDraftChange,
  onSendMessage,
  onResetChat,
  onRateMessage,
  onEscalate,
  onSelectSuggestedFaq,
}: AiChatBoxProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [lastUserQuestion, setLastUserQuestion] = useState('');

  useEffect(() => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (lastUser) {
      setLastUserQuestion(lastUser.text);
    }
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [messages, sending]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!draftQuestion.trim() || sending) return;
    onSendMessage(draftQuestion.trim());
  }

  return (
    <aside
      id="asistente-ia"
      className="flex flex-col rounded-2xl border border-neutral-200 bg-white shadow-sm lg:sticky lg:top-24"
      aria-label="Asistente IA de Preguntas Frecuentes"
    >
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-5 py-4">
        <div>
          <h2 className="font-display text-lg font-bold tracking-tight text-neutral-950">
            Asistente Virtual Protecno
          </h2>
          <p className="text-xs text-neutral-500">
            Respuestas basadas en nuestra base de conocimientos · Gemini IA
          </p>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={onResetChat}
            title="Reiniciar conversación"
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-200 px-2.5 py-1.5 text-xs font-medium text-neutral-600 transition-colors hover:bg-neutral-50 hover:text-neutral-950"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Nueva consulta
          </button>
        )}
      </div>

      {/* Área de diálogo y respuestas */}
      <div
        ref={scrollContainerRef}
        className="flex max-h-[540px] min-h-[360px] flex-col gap-4 overflow-y-auto px-5 py-5"
      >
        {messages.length === 0 ? (
          <div className="flex flex-1 flex-col justify-between gap-6">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
              <p className="text-sm font-medium text-neutral-950">
                ¿No encuentras tu duda en la lista desplegable?
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Escribe tu pregunta abajo. Responderé únicamente con información verificada de Protecno Networks. Si tu consulta requiere evaluación técnica o no figura en la base de conocimientos, podrás escalarla directamente con soporte especializado.
              </p>
            </div>

            <div>
              <p className="mb-2.5 text-xs font-medium text-neutral-500">
                Consultas sugeridas
              </p>
              <div className="flex flex-col gap-2">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendMessage(prompt)}
                    className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-left text-xs font-medium text-neutral-700 transition-colors hover:border-[#FF3B00]/50 hover:bg-[#FFF4F0]/50 hover:text-neutral-950"
                  >
                    <span>{prompt}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#FF3B00]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-xl bg-neutral-900 px-4 py-2.5 text-sm leading-relaxed text-white">
                    {msg.text}
                  </div>
                </div>
              );
            }

            return (
              <div
                key={msg.id}
                className={`rounded-xl border p-4 ${
                  msg.error
                    ? 'border-red-200 bg-red-50'
                    : 'border-neutral-200 bg-neutral-50/70'
                }`}
              >
                {msg.isClosestMatch && (
                  <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <strong className="font-semibold">Coincidencia aproximada:</strong> Esta es la respuesta de nuestra base de conocimientos que más se acerca a tu consulta.
                  </div>
                )}

                {msg.status === 'not_found' && !msg.error && (
                  <div className="mb-3 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-xs text-neutral-700">
                    <strong className="font-semibold text-neutral-950">Información no disponible en FAQ:</strong> Recomendamos escalar esta solicitud con soporte técnico.
                  </div>
                )}

                <p className="whitespace-pre-line text-sm leading-relaxed text-neutral-800">
                  {msg.text}
                </p>

                {msg.suggestedFaqs && msg.suggestedFaqs.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-neutral-200/80 pt-3">
                    <span className="block text-xs font-medium text-neutral-500">
                      Preguntas relacionadas
                    </span>
                    {msg.suggestedFaqs.map((faq) => (
                      <button
                        key={faq.id}
                        type="button"
                        onClick={() => onSelectSuggestedFaq(faq)}
                        className="block w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-left text-xs font-medium text-neutral-700 transition-colors hover:border-[#FF3B00]/50 hover:text-neutral-950"
                      >
                        {faq.question}
                      </button>
                    ))}
                  </div>
                )}

                {msg.needsEscalation && (
                  <div className="mt-3.5">
                    <button
                      type="button"
                      onClick={() => onEscalate(lastUserQuestion)}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-[#FF3B00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E03400] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00]"
                    >
                      Escalar con soporte técnico especializado
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}

                {(msg.interactionId || msg.faqId) && !msg.error && (
                  <div className="mt-3.5">
                    <SatisfactionScale
                      targetType={msg.interactionId ? 'chat' : 'faq'}
                      targetId={msg.interactionId ?? msg.faqId!}
                      initialRating={msg.rating}
                      onRated={(score) => onRateMessage(msg.id, score)}
                      onRequestEscalation={() => onEscalate(lastUserQuestion)}
                      compact
                    />
                  </div>
                )}
              </div>
            );
          })
        )}

        {sending && (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-500">
            Consultando base de conocimientos...
          </div>
        )}
      </div>

      {/* Cuadro de entrada de pregunta */}
      <form onSubmit={handleSubmit} className="border-t border-neutral-200 p-4">
        <label htmlFor="chat-question-input" className="sr-only">
          Escribe tu pregunta o consulta
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="chat-question-input"
            rows={2}
            value={draftQuestion}
            onChange={(e) => onDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (draftQuestion.trim() && !sending) {
                  onSendMessage(draftQuestion.trim());
                }
              }
            }}
            placeholder="Escribe tu pregunta, duda o consulta..."
            className="min-h-[44px] flex-1 resize-none rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
          />
          <button
            type="submit"
            disabled={sending || !draftQuestion.trim()}
            aria-label="Enviar consulta"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#FF3B00] px-4 py-2.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#E03400] disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00]"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </div>
      </form>
    </aside>
  );
}

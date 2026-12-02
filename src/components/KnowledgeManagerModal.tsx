import { Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { EvaluationMetrics, FaqItem } from '../types/faq.ts';

interface KnowledgeManagerModalProps {
  open: boolean;
  onClose: () => void;
  faqs: FaqItem[];
  onFaqsUpdated: () => void;
}

const DEFAULT_CATEGORIES = [
  'Planes e Internet',
  'Cobertura e Instalación',
  'Ingeniería y Redes',
  'Seguridad y Energía',
  'Soporte y Contacto',
];

export function KnowledgeManagerModal({
  open,
  onClose,
  faqs,
  onFaqsUpdated,
}: KnowledgeManagerModalProps) {
  const [activeTab, setActiveTab] = useState<'kb' | 'metrics'>('kb');
  const [category, setCategory] = useState(DEFAULT_CATEGORIES[0]);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [keywords, setKeywords] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<EvaluationMetrics | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);

  useEffect(() => {
    if (!open || activeTab !== 'metrics') return;
    setLoadingMetrics(true);
    fetch('/api/metrics')
      .then((res) => res.json())
      .then((data: EvaluationMetrics) => setMetrics(data))
      .catch(() => setMetrics(null))
      .finally(() => setLoadingMetrics(false));
  }, [open, activeTab]);

  if (!open) return null;

  async function handleAddFaq(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (question.trim().length < 5 || answer.trim().length < 10) {
      setErrorMsg('Ingresa una pregunta (mín. 5 caracteres) y una respuesta (mín. 10 caracteres).');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/faqs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, question, answer, keywords }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo agregar la pregunta frecuente.');
      }
      setQuestion('');
      setAnswer('');
      setKeywords('');
      onFaqsUpdated();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al guardar en SQLite.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteFaq(id: number) {
    try {
      const res = await fetch(`/api/faqs/${id}`, { method: 'DELETE' });
      if (res.ok) {
        onFaqsUpdated();
      }
    } catch {
      // ignore transient error
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kb-modal-title"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
          <div>
            <h2 id="kb-modal-title" className="font-display text-lg font-bold text-neutral-950">
              Administración de Base de Conocimientos (SQLite)
            </h2>
            <p className="text-xs text-neutral-500">
              Alimenta preguntas y respuestas o revisa valoraciones y tickets de evaluación.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana"
            className="min-h-[40px] min-w-[40px] rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-neutral-200 bg-neutral-50 px-6 py-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('kb')}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'kb'
                ? 'bg-white text-neutral-950 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Preguntas y respuestas ({faqs.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('metrics')}
            className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              activeTab === 'metrics'
                ? 'bg-white text-neutral-950 shadow-sm'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Valoraciones y tickets
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'kb' ? (
            <div className="space-y-6">
              <form
                onSubmit={handleAddFaq}
                className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4"
              >
                <h3 className="font-display text-sm font-bold text-neutral-950">
                  Agregar nueva pregunta a la base de conocimientos
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="kb-cat" className="block text-xs font-medium text-neutral-700">
                      Categoría
                    </label>
                    <select
                      id="kb-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-[#FF3B00] focus:outline-none"
                    >
                      {DEFAULT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="kb-keywords"
                      className="block text-xs font-medium text-neutral-700"
                    >
                      Palabras clave (opcional)
                    </label>
                    <input
                      id="kb-keywords"
                      type="text"
                      value={keywords}
                      onChange={(e) => setKeywords(e.target.value)}
                      placeholder="ej. router, instalación, factura"
                      className="mt-1 min-h-[40px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-[#FF3B00] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="kb-question" className="block text-xs font-medium text-neutral-700">
                    Pregunta frecuente
                  </label>
                  <input
                    id="kb-question"
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Escribe la pregunta que hacen los clientes..."
                    className="mt-1 min-h-[40px] w-full rounded-lg border border-neutral-200 bg-white px-3 text-sm text-neutral-900 focus:border-[#FF3B00] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="kb-answer" className="block text-xs font-medium text-neutral-700">
                    Respuesta oficial
                  </label>
                  <textarea
                    id="kb-answer"
                    rows={3}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Escribe la respuesta exacta verificada por Protecno Networks..."
                    className="mt-1 w-full rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:border-[#FF3B00] focus:outline-none"
                  />
                </div>

                {errorMsg && <p className="text-xs font-medium text-red-600">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#FF3B00] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E03400] disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  {saving ? 'Guardando...' : 'Guardar en SQLite'}
                </button>
              </form>

              <div className="space-y-2.5">
                {faqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="flex items-start justify-between gap-4 rounded-xl border border-neutral-200 bg-white p-4"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-medium text-neutral-500">{faq.category}</span>
                      <p className="mt-0.5 text-sm font-semibold text-neutral-950">{faq.question}</p>
                      <p className="mt-1 text-xs leading-relaxed text-neutral-600">{faq.answer}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaq(faq.id)}
                      aria-label={`Eliminar ${faq.question}`}
                      className="min-h-[36px] min-w-[36px] shrink-0 rounded-lg p-2 text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : loadingMetrics || !metrics ? (
            <p className="text-sm text-neutral-500">Cargando métricas desde SQLite...</p>
          ) : (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <span className="text-xs text-neutral-500">FAQs activas</span>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-neutral-950">
                    {metrics.faqCount}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <span className="text-xs text-neutral-500">Consultas al chat IA</span>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-neutral-950">
                    {metrics.chatCount}
                  </p>
                </div>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
                  <span className="text-xs text-neutral-500">Tickets escalados</span>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-neutral-950">
                    {metrics.ticketCount}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-neutral-200 bg-white p-4">
                <h3 className="font-display text-sm font-bold text-neutral-950">
                  Escala de satisfacción registrada
                </h3>
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg border border-neutral-200 bg-neutral-50 py-3">
                    <span className="block text-xs text-neutral-500">Triste</span>
                    <span className="mt-1 block font-display text-xl font-bold tabular-nums text-neutral-950">
                      {metrics.ratingsBreakdown.sad}
                    </span>
                  </div>
                  <div className="rounded-lg border border-neutral-200 bg-neutral-50 py-3">
                    <span className="block text-xs text-neutral-500">Neutral</span>
                    <span className="mt-1 block font-display text-xl font-bold tabular-nums text-neutral-950">
                      {metrics.ratingsBreakdown.neutral}
                    </span>
                  </div>
                  <div className="rounded-lg border border-neutral-200 bg-neutral-50 py-3">
                    <span className="block text-xs text-neutral-500">Feliz</span>
                    <span className="mt-1 block font-display text-xl font-bold tabular-nums text-neutral-950">
                      {metrics.ratingsBreakdown.happy}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="mb-2.5 font-display text-sm font-bold text-neutral-950">
                  Últimos tickets escalados
                </h3>
                {metrics.recentTickets.length === 0 ? (
                  <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-500">
                    Aún no se han registrado tickets de escalación.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {metrics.recentTickets.map((t) => (
                      <div
                        key={t.id}
                        className="rounded-xl border border-neutral-200 bg-white p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-[#FF3B00]">
                            {t.ticket_code}
                          </span>
                          <span className="text-neutral-500 tabular-nums">{t.created_at}</span>
                        </div>
                        <p className="mt-1 font-medium text-neutral-950">
                          {t.full_name}
                          {t.company ? ` · ${t.company}` : ''}
                        </p>
                        <p className="mt-0.5 text-neutral-600 tabular-nums">
                          {t.phone} · {t.email}
                        </p>
                        <p className="mt-1.5 text-neutral-700">{t.question}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

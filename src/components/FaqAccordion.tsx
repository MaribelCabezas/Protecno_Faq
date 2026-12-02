import { ChevronDown, MessageSquare, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FaqItem, SatisfactionScore } from '../types/faq.ts';
import { SatisfactionScale } from './SatisfactionScale.tsx';

interface FaqAccordionProps {
  faqs: FaqItem[];
  loading: boolean;
  error: string | null;
  onAskAiFromFaq: (question: string) => void;
  onEscalateFromFaq: (question: string) => void;
  onOpenKbManager: () => void;
}

export function FaqAccordion({
  faqs,
  loading,
  error,
  onAskAiFromFaq,
  onEscalateFromFaq,
  onOpenKbManager,
}: FaqAccordionProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Todas');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [ratingsMap, setRatingsMap] = useState<Record<number, SatisfactionScore>>({});

  const categories = useMemo(() => {
    const unique = Array.from(new Set(faqs.map((f) => f.category)));
    return ['Todas', ...unique];
  }, [faqs]);

  const filteredFaqs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return faqs.filter((item) => {
      const matchesCat = selectedCategory === 'Todas' || item.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const haystack = `${item.category} ${item.question} ${item.answer} ${item.keywords}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [faqs, selectedCategory, searchTerm]);

  function handleDropdownSelect(faqIdStr: string) {
    if (!faqIdStr) return;
    const id = Number(faqIdStr);
    const chosen = faqs.find((f) => f.id === id);
    if (!chosen) return;
    setSelectedCategory('Todas');
    setSearchTerm('');
    setExpandedId(chosen.id);
  }

  return (
    <section id="preguntas-frecuentes" className="scroll-mt-24">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-neutral-950">
            Preguntas Frecuentes
          </h2>
          <p className="mt-1 text-sm text-neutral-600">
            Busca por palabra clave, elige una categoría o selecciona una pregunta de la lista desplegable.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenKbManager}
          className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg border border-neutral-200 bg-white px-3.5 py-2 text-xs font-medium text-neutral-700 transition-colors duration-150 hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00]"
        >
          Gestionar base de conocimientos
        </button>
      </div>

      {/* Buscador interno y lista desplegable rápida */}
      <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-4">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar en FAQ (ej. cobertura, planes turbo, fibra óptica, VPN, CCTV)..."
            aria-label="Buscar preguntas frecuentes"
            className="min-h-[44px] w-full rounded-lg border border-neutral-200 bg-white py-2.5 pr-10 pl-10 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Limpiar búsqueda"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-12 sm:items-center">
          <label
            htmlFor="faq-quick-select"
            className="text-xs font-medium text-neutral-600 sm:col-span-4"
          >
            Selección rápida desplegable
          </label>
          <div className="relative sm:col-span-8">
            <select
              id="faq-quick-select"
              value={expandedId ?? ''}
              onChange={(e) => handleDropdownSelect(e.target.value)}
              className="min-h-[42px] w-full appearance-none rounded-lg border border-neutral-200 bg-white py-2 pr-9 pl-3 text-sm text-neutral-800 focus:border-[#FF3B00] focus:outline-none focus:ring-2 focus:ring-[#FF3B00]/15"
            >
              <option value="">Selecciona una pregunta frecuente...</option>
              {faqs.map((faq) => (
                <option key={faq.id} value={faq.id}>
                  {faq.category} — {faq.question}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-neutral-500"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      {/* Pestañas interactivas de categoría */}
      <div
        className="mt-4 flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label="Categorías de preguntas frecuentes"
      >
        {categories.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00] ${
                isActive
                  ? 'bg-[#FF3B00] text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200/70 hover:text-neutral-950'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Estados de carga, error o listado acordeón */}
      <div className="mt-5 space-y-3">
        {loading && (
          <div className="rounded-xl border border-neutral-200 bg-white p-6 text-sm text-neutral-500">
            Cargando base de conocimientos...
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && filteredFaqs.length === 0 && (
          <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-6 text-center">
            <p className="text-sm font-medium text-neutral-900">
              No encontramos preguntas frecuentes que coincidan con "{searchTerm}".
            </p>
            <p className="mt-1 text-sm text-neutral-600">
              Puedes escribir tu duda directamente al Asistente IA para obtener una respuesta o escalar con soporte técnico.
            </p>
            <button
              type="button"
              onClick={() => onAskAiFromFaq(searchTerm)}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#FF3B00] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#E03400]"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              Consultar al Asistente IA
            </button>
          </div>
        )}

        {!loading &&
          !error &&
          filteredFaqs.map((faq) => {
            const isOpen = expandedId === faq.id;
            return (
              <article
                key={faq.id}
                className={`rounded-xl border transition-colors duration-150 ${
                  isOpen
                    ? 'border-neutral-300 bg-white shadow-sm'
                    : 'border-neutral-200 bg-white hover:border-neutral-300'
                }`}
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedId(isOpen ? null : faq.id)}
                    className="flex w-full items-start justify-between gap-4 px-5 py-4 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00]"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-neutral-500">
                        {faq.category}
                      </span>
                      <span className="mt-0.5 block font-display text-base font-semibold text-neutral-950">
                        {faq.question}
                      </span>
                    </div>
                    <ChevronDown
                      className={`mt-1 h-5 w-5 shrink-0 text-neutral-400 transition-transform duration-150 ${
                        isOpen ? 'rotate-180 text-[#FF3B00]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>

                {isOpen && (
                  <div className="border-t border-neutral-100 px-5 pt-4 pb-5">
                    <p className="text-[15px] leading-relaxed text-neutral-700">{faq.answer}</p>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onAskAiFromFaq(faq.question)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-medium text-[#FF3B00] hover:text-[#CC2F00]"
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Continuar consulta en el chat IA
                      </button>
                    </div>

                    <div className="mt-4">
                      <SatisfactionScale
                        targetType="faq"
                        targetId={faq.id}
                        initialRating={ratingsMap[faq.id]}
                        onRated={(score) =>
                          setRatingsMap((prev) => ({ ...prev, [faq.id]: score }))
                        }
                        onRequestEscalation={() => onEscalateFromFaq(faq.question)}
                        compact
                      />
                    </div>
                  </div>
                )}
              </article>
            );
          })}
      </div>
    </section>
  );
}

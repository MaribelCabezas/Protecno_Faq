interface HeaderProps {
  onNavigateSection: (sectionId: string) => void;
}

export function Header({ onNavigateSection }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-2 sm:px-6 lg:px-8">
        <a
          href="#inicio"
          onClick={(e) => {
            e.preventDefault();
            onNavigateSection('inicio');
          }}
          className="flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FF3B00]"
          aria-label="Protecno Networks - Inicio FAQ"
        >
          <img
            src="/assets/aistudio/logo_ppal_a75ab214.png"
            alt="Protecno Networks"
            className="h-14 w-auto object-contain sm:h-16"
            referrerPolicy="no-referrer"
          />
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-neutral-600 md:flex">
          <a
            href="#preguntas-frecuentes"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('preguntas-frecuentes');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            Preguntas frecuentes
          </a>
          <a
            href="#asistente-ia"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('asistente-ia');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            Asistente IA
          </a>
          <a
            href="#servicios"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('servicios');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            Servicios
          </a>
          <a
            href="#soporte-tecnico"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('soporte-tecnico');
            }}
            className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            Soporte técnico
          </a>
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onNavigateSection('soporte-tecnico')}
            className="min-h-[40px] whitespace-nowrap shrink-0 rounded-lg bg-[#FF3B00] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#E03400] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF3B00]"
          >
            Contactar soporte
          </button>
        </div>
      </div>
    </header>
  );
}

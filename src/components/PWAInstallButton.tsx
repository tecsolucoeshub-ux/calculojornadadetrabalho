import {Download, Share, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[40px] sm:min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#0B132B] px-3.5 py-2 text-xs font-semibold text-[#F4F7F6] transition-colors hover:bg-[#162347] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00E5FF] dark:bg-[#00E5FF] dark:text-[#0B132B] dark:hover:bg-[#33EBFF] whitespace-nowrap shrink-0 cursor-pointer"
        aria-label="Instalar aplicativo no dispositivo"
      >
        <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">Instalar app</span>
        <span className="sm:hidden">Instalar</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B132B]/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white p-6 text-[#0B132B] shadow-2xl border border-slate-200 dark:bg-[#111B3A] dark:text-[#F4F7F6] dark:border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#00E5FF]/15 text-[#007B94] dark:text-[#00E5FF]">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 id="pwa-install-title" className="text-base font-bold leading-snug">
                    Instalar JornadaTec
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-[#9FB0C7]">
                    Acesse como aplicativo mesmo sem internet
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9FB0C7] dark:hover:bg-white/10 dark:hover:text-white cursor-pointer"
                aria-label="Fechar instruções"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-[#D1DCEB]">
              {isIOS ? (
                <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0B132B]/70">
                  <p className="font-semibold text-[#0B132B] dark:text-[#F4F7F6]">
                    No iPhone ou iPad (Safari):
                  </p>
                  <ol className="list-decimal space-y-2 pl-5 text-xs sm:text-sm">
                    <li>
                      Toque no ícone <strong>Compartilhar</strong>{' '}
                      <Share className="inline h-3.5 w-3.5 align-text-bottom text-[#0088A3] dark:text-[#00E5FF]" aria-hidden="true" />{' '}
                      na barra inferior do Safari.
                    </li>
                    <li>
                      Role as opções e toque em <strong>Adicionar à Tela de Início</strong>.
                    </li>
                    <li>
                      Confirme em <strong>Adicionar</strong> no canto superior direito.
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-[#0B132B]/70">
                  <p className="font-semibold text-[#0B132B] dark:text-[#F4F7F6]">
                    Como adicionar à tela inicial:
                  </p>
                  <ul className="space-y-2 text-xs sm:text-sm">
                    <li>
                      <strong>Android (Chrome):</strong> toque no menu (⋮) e selecione{' '}
                      <em>Instalar aplicativo</em> ou <em>Adicionar à tela inicial</em>.
                    </li>
                    <li>
                      <strong>iPhone (Safari):</strong> toque em <em>Compartilhar</em> e depois em{' '}
                      <em>Adicionar à Tela de Início</em>.
                    </li>
                    <li>
                      <strong>Computador (Chrome / Edge):</strong> clique no ícone de instalação na
                      barra de endereço do navegador.
                    </li>
                  </ul>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[44px] w-full rounded-xl bg-[#0B132B] px-4 py-2.5 text-sm font-semibold text-[#F4F7F6] transition-colors hover:bg-[#162347] dark:bg-[#00E5FF] dark:text-[#0B132B] dark:hover:bg-[#33EBFF] cursor-pointer"
            >
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}

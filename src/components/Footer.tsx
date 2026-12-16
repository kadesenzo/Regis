import type { StoreSettingsRecord } from '../types.ts';
import { buildWhatsAppLink } from '../lib/format.ts';

interface FooterProps {
  settings: StoreSettingsRecord | null;
  onNavigate: (path: string) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const whatsappUrl = buildWhatsAppLink(
    settings?.whatsappNumber ?? '',
    'Olá! Gostaria de falar com a equipe da REGIS MOBI.',
  );

  return (
    <footer className="border-t border-zinc-800 bg-zinc-950 text-zinc-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              {settings?.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt="REGIS MOBI"
                  referrerPolicy="no-referrer"
                  className="h-9 w-auto max-w-[160px] object-contain"
                />
              ) : (
                <span className="inline-flex items-center gap-2 font-display text-xl font-extrabold tracking-tight text-white">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-yellow-400 text-xs font-black text-zinc-950">
                    RM
                    <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-fuchsia-600" />
                  </span>
                  <span>REGIS MOBI</span>
                </span>
              )}
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-zinc-400">
              {settings?.slogan || 'Sua mobilidade, nossa especialidade!'} Venda de veículos
              elétricos, assistência técnica especializada, peças originais e suporte pós-venda em
              Registro e Vale do Ribeira.
            </p>
            <div className="mt-5 space-y-1.5 text-sm text-zinc-400">
              <p className="text-zinc-200 font-medium">
                {settings?.address || 'Av. Pref. Jonas Banks Leite, 170 – Centro, Registro – SP'}
              </p>
              <p>{settings?.businessHours || 'Segunda a Sexta, 08h30 às 18h00'}</p>
              <p>Instagram: {settings?.instagramHandle || '@regis.mobi'}</p>
            </div>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">Navegação</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/catalogo')}
                  className="text-zinc-400 transition-colors hover:text-yellow-400 cursor-pointer"
                >
                  Catálogo de Veículos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/assistencia')}
                  className="text-zinc-400 transition-colors hover:text-yellow-400 cursor-pointer"
                >
                  Assistência Técnica
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/pecas-pos-venda')}
                  className="text-zinc-400 transition-colors hover:text-yellow-400 cursor-pointer"
                >
                  Peças e Pós-Venda
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/sobre')}
                  className="text-zinc-400 transition-colors hover:text-yellow-400 cursor-pointer"
                >
                  Sobre a REGIS MOBI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/contato')}
                  className="text-zinc-400 transition-colors hover:text-yellow-400 cursor-pointer"
                >
                  Contato e Dúvidas
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">Atendimento</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center font-medium text-yellow-400 hover:text-yellow-300"
                  >
                    Falar no WhatsApp
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate('/assistencia')}
                    className="font-medium text-yellow-400 hover:text-yellow-300 cursor-pointer"
                  >
                    Agendar Atendimento
                  </button>
                )}
              </li>
              {settings?.contactEmail && (
                <li className="text-zinc-400 break-all">{settings.contactEmail}</li>
              )}
              <li className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/painel')}
                  className="text-xs font-medium text-zinc-400 underline decoration-zinc-700 underline-offset-4 transition-colors hover:text-white cursor-pointer"
                >
                  Acesso da Equipe (Painel)
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-zinc-800/80 pt-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} REGIS MOBI · Mobilidade Elétrica · Registro – SP</p>
          <p>Desenvolvido por AUREVON Technology</p>
        </div>
      </div>
    </footer>
  );
}

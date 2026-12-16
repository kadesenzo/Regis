import {
  ArrowLeft,
  Car,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { signInWithGooglePopup, signOutFirebase } from '../lib/firebase.ts';
import {
  buildWhatsAppLink,
  formatAvailability,
  formatDateTimeBr,
  formatPrice,
  formatRequestStatus,
} from '../lib/format.ts';
import type {
  AuthUser,
  ServiceRequestRecord,
  ServiceRequestStatus,
  StoreSettingsRecord,
  VehicleAvailability,
  VehicleRecord,
  VehicleSpec,
} from '../types.ts';

interface AdminPanelProps {
  authToken: string | null;
  authUser: AuthUser | null;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onLogout: () => void;
  onNavigate: (path: string) => void;
  onSettingsUpdated: (settings: StoreSettingsRecord) => void;
}

type AdminTab = 'overview' | 'vehicles' | 'requests' | 'settings';

interface OverviewMetrics {
  totalVehicles: number;
  activeVehicles: number;
  pendingRequests: number;
  totalRequests: number;
  storageProvider: 'r2' | 'local';
}

const CATEGORIES = [
  'Scooter Elétrica',
  'Autopropelido',
  'Bicicleta Elétrica',
  'Triciclo Elétrico',
  'Patinete Elétrico',
];

export function AdminPanel({
  authToken,
  authUser,
  onAuthenticated,
  onLogout,
  onNavigate,
  onSettingsUpdated,
}: AdminPanelProps) {
  const [ownerConfigured, setOwnerConfigured] = useState<boolean | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // Login / First-run setup form state
  const [setupName, setSetupName] = useState('Proprietário REGIS MOBI');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Admin workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [metrics, setMetrics] = useState<OverviewMetrics | null>(null);
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [requests, setRequests] = useState<ServiceRequestRecord[]>([]);
  const [settings, setSettings] = useState<StoreSettingsRecord | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Vehicle search / modal
  const [vehicleSearch, setVehicleSearch] = useState('');
  const [editingVehicle, setEditingVehicle] = useState<VehicleRecord | 'new' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<VehicleRecord | null>(null);

  // Request filter
  const [requestFilter, setRequestFilter] = useState<string>('todos');
  const [editingRequest, setEditingRequest] = useState<ServiceRequestRecord | null>(null);

  const authHeaders = useCallback(
    (extra: Record<string, string> = {}) => ({
      Authorization: `Bearer ${authToken}`,
      ...extra,
    }),
    [authToken],
  );

  useEffect(() => {
    if (authToken) return;
    fetch('/api/auth/status')
      .then((res) => res.json())
      .then((data) => setOwnerConfigured(Boolean(data?.ownerConfigured)))
      .catch(() => setOwnerConfigured(true));
  }, [authToken]);

  const loadWorkspaceData = useCallback(async () => {
    if (!authToken) return;
    setLoadingData(true);
    try {
      const [ovRes, vehRes, reqRes, setRes] = await Promise.all([
        fetch('/api/admin/overview', { headers: authHeaders() }),
        fetch('/api/admin/vehicles', { headers: authHeaders() }),
        fetch('/api/admin/service-requests', { headers: authHeaders() }),
        fetch('/api/admin/settings', { headers: authHeaders() }),
      ]);

      if (ovRes.status === 401 || vehRes.status === 401) {
        onLogout();
        return;
      }

      const [ovData, vehData, reqData, setData] = await Promise.all([
        ovRes.json(),
        vehRes.json(),
        reqRes.json(),
        setRes.json(),
      ]);

      if (ovRes.ok) setMetrics(ovData.metrics);
      if (vehRes.ok) setVehicles(vehData.vehicles || []);
      if (reqRes.ok) setRequests(reqData.requests || []);
      if (setRes.ok && setData.settings) setSettings(setData.settings);
    } catch {
      setBannerMsg({ type: 'err', text: 'Erro ao carregar dados do painel.' });
    } finally {
      setLoadingData(false);
    }
  }, [authToken, authHeaders, onLogout]);

  useEffect(() => {
    if (authToken) {
      loadWorkspaceData();
    }
  }, [authToken, loadWorkspaceData]);

  const handleBootstrapOwner = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/bootstrap-owner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: setupName, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'Não foi possível criar o acesso inicial.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setAuthError('Falha de conexão ao configurar acesso.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data?.error || 'E-mail ou senha inválidos.');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setAuthError('Erro de conexão ao autenticar.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthLoading(true);
    try {
      const idToken = await signInWithGooglePopup();
      const res = await fetch('/api/auth/firebase', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        await signOutFirebase().catch(() => undefined);
        setAuthError(data?.error || 'Conta Google não autorizada.');
        return;
      }
      onAuthenticated(data.token || idToken, data.user);
    } catch {
      setAuthError('Login com Google cancelado ou não autorizado.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDeleteVehicle = async () => {
    if (!deleteTarget || !authToken) return;
    try {
      const res = await fetch(`/api/admin/vehicles/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      const data = await res.json();
      if (!res.ok) {
        setBannerMsg({ type: 'err', text: data?.error || 'Erro ao excluir veículo.' });
      } else {
        setBannerMsg({ type: 'ok', text: `Veículo "${deleteTarget.name}" removido do catálogo.` });
        setDeleteTarget(null);
        loadWorkspaceData();
      }
    } catch {
      setBannerMsg({ type: 'err', text: 'Erro de rede ao excluir veículo.' });
    }
  };

  if (!authToken || !authUser) {
    return (
      <div className="min-h-screen bg-zinc-950 px-4 py-12 text-white">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para o site público
          </button>

          <div className="liquid-glass-dark animate-ios-in mt-8 rounded-3xl p-7 sm:p-8">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-yellow-400 text-xs font-black text-zinc-950">
                RM
                <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-fuchsia-600" />
              </span>
              <div>
                <h1 className="font-display text-lg font-bold text-white">
                  Painel Administrativo REGIS MOBI
                </h1>
                <p className="text-xs text-zinc-400">
                  {ownerConfigured === false
                    ? 'Primeiro acesso: defina o usuário e senha do dono'
                    : 'Acesso restrito à equipe autorizada'}
                </p>
              </div>
            </div>

            {authError && (
              <div className="mt-5 rounded-lg border border-red-500/40 bg-red-950/60 px-4 py-3 text-xs text-red-200">
                {authError}
              </div>
            )}

            <div className="mt-6">
              <button
                type="button"
                disabled={authLoading}
                onClick={handleGoogleSignIn}
                className="liquid-glass-yellow ios-press w-full rounded-full px-5 py-3 text-sm font-bold text-zinc-950 hover:bg-yellow-300 disabled:opacity-60 cursor-pointer"
              >
                {authLoading ? 'Conectando...' : 'Entrar em 1 clique com Google (sem digitar senha)'}
              </button>
              <p className="mt-2 text-center text-[11px] text-zinc-400">
                Acesso liberado automaticamente apenas para o e-mail autorizado do dono.
              </p>
            </div>

            {ownerConfigured === null ? (
              <div className="mt-8 flex items-center justify-center py-8 text-zinc-400">
                <Loader2 className="h-5 w-5 animate-spin" />
              </div>
            ) : ownerConfigured === false ? (
              <form onSubmit={handleBootstrapOwner} className="mt-6 space-y-4 border-t border-zinc-800 pt-5">
                <p className="text-xs font-medium text-zinc-300">
                  Ou defina um e-mail e senha próprios para o dono:
                </p>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300">
                    Nome do responsável
                  </label>
                  <input
                    type="text"
                    required
                    value={setupName}
                    onChange={(e) => setSetupName(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300">
                    E-mail do dono
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="contato@regismobi.com.br"
                    className="mt-1.5 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300">
                    Senha inicial (mínimo 8 caracteres)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="ios-press w-full rounded-full border border-zinc-700 bg-zinc-950 px-5 py-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
                >
                  {authLoading ? 'Configurando...' : 'Criar Acesso com Senha e Entrar'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleLogin} className="mt-6 space-y-4 border-t border-zinc-800 pt-5">
                <p className="text-xs font-medium text-zinc-300">Ou entre com e-mail e senha:</p>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300">E-mail</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-zinc-300">Senha</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="mt-1.5 w-full rounded-2xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-yellow-400"
                  />
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="ios-press w-full rounded-full border border-zinc-700 bg-zinc-950 px-5 py-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-60 cursor-pointer"
                >
                  {authLoading ? 'Entrando...' : 'Entrar com E-mail e Senha'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  const filteredVehicles = vehicles.filter((v) => {
    const q = vehicleSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      v.name.toLowerCase().includes(q) ||
      v.brand.toLowerCase().includes(q) ||
      v.model.toLowerCase().includes(q) ||
      v.category.toLowerCase().includes(q)
    );
  });

  const filteredRequests = requests.filter((r) =>
    requestFilter === 'todos' ? true : r.status === requestFilter,
  );

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Visão Geral',
    vehicles: 'Catálogo de Veículos',
    requests: 'Agendamentos do Site',
    settings: 'Configurações da Loja',
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-950 lg:flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-800 bg-zinc-950 text-zinc-200 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-zinc-800 px-5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-yellow-400 text-xs font-black text-zinc-950">
              RM
              <span className="ml-0.5 inline-block h-1.5 w-1.5 rounded-full bg-fuchsia-600" />
            </span>
            <span className="font-display text-sm font-bold text-white">REGIS MOBI</span>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-zinc-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {(
            [
              { id: 'overview', label: 'Visão Geral', icon: LayoutDashboard },
              { id: 'vehicles', label: 'Catálogo de Veículos', icon: Car },
              { id: 'requests', label: 'Agendamentos do Site', icon: ClipboardList },
              { id: 'settings', label: 'Configurações da Loja', icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-yellow-400 text-zinc-950'
                    : 'text-zinc-300 hover:bg-zinc-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800 p-4 text-xs">
          <p className="font-semibold text-white truncate">{authUser.name}</p>
          <p className="text-zinc-400 truncate">{authUser.email}</p>
          <button
            type="button"
            onClick={onLogout}
            className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair do painel
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-zinc-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 lg:hidden"
              aria-label="Abrir menu do painel"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs text-zinc-500">
              <span>Painel REGIS MOBI</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-zinc-950">{tabTitles[activeTab]}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ver Site Público
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {bannerMsg && (
            <div
              className={`mb-6 flex items-center justify-between rounded-lg border px-4 py-3 text-sm ${
                bannerMsg.type === 'ok'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-red-200 bg-red-50 text-red-900'
              }`}
            >
              <span>{bannerMsg.text}</span>
              <button
                type="button"
                onClick={() => setBannerMsg(null)}
                className="text-xs font-semibold underline cursor-pointer"
              >
                Fechar
              </button>
            </div>
          )}

          {loadingData && !metrics ? (
            <div className="flex items-center justify-center py-20 text-zinc-500">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          ) : (
            <>
              {/* TAB: OVERVIEW */}
              {activeTab === 'overview' && (
                <div className="animate-ios-in space-y-6">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-zinc-950">
                      Resumo da Fase 1
                    </h1>
                    <p className="mt-1 text-sm text-zinc-600">
                      Dados em tempo real do banco PostgreSQL da REGIS MOBI.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="liquid-glass-card rounded-3xl p-5">
                      <span className="text-xs text-zinc-500">Veículos ativos no site</span>
                      <p className="mt-2 font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                        {metrics?.activeVehicles ?? 0}
                      </p>
                    </div>
                    <div className="liquid-glass-card rounded-3xl p-5">
                      <span className="text-xs text-zinc-500">Total cadastrado</span>
                      <p className="mt-2 font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                        {metrics?.totalVehicles ?? 0}
                      </p>
                    </div>
                    <div className="liquid-glass-card rounded-3xl p-5">
                      <span className="text-xs text-zinc-500">Agendamentos novos</span>
                      <p className="mt-2 font-display text-3xl font-extrabold text-zinc-950 tabular-nums">
                        {metrics?.pendingRequests ?? 0}
                      </p>
                    </div>
                    <div className="liquid-glass-card rounded-3xl p-5">
                      <span className="text-xs text-zinc-500">Armazenamento de imagens</span>
                      <p className="mt-2 font-display text-base font-bold text-zinc-950">
                        {metrics?.storageProvider === 'r2'
                          ? 'Cloudflare R2 ativo'
                          : 'Servidor local (pronto p/ R2)'}
                      </p>
                    </div>
                  </div>

                  {/* Pending Store Checklist */}
                  <div className="rounded-xl border border-zinc-200 bg-white p-6">
                    <h2 className="font-display text-base font-bold text-zinc-950">
                      Checklist de publicação da loja
                    </h2>
                    <div className="mt-4 divide-y divide-zinc-100 text-sm">
                      <div className="flex items-center justify-between py-3">
                        <span className="text-zinc-700">
                          Endereço oficial: {settings?.address || 'Não definido'}
                        </span>
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <span className="text-zinc-700">
                          WhatsApp comercial:{' '}
                          {settings?.whatsappNumber
                            ? settings.whatsappNumber
                            : 'Ainda não informado'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="text-xs font-semibold text-zinc-950 underline cursor-pointer"
                        >
                          {settings?.whatsappNumber ? 'Alterar' : 'Configurar agora'}
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-3">
                        <span className="text-zinc-700">
                          Logotipo oficial REGIS MOBI:{' '}
                          {settings?.logoUrl ? 'Enviado' : 'Usando marca provisória'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveTab('settings')}
                          className="text-xs font-semibold text-zinc-950 underline cursor-pointer"
                        >
                          {settings?.logoUrl ? 'Trocar logo' : 'Enviar logo'}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB: VEHICLES */}
              {activeTab === 'vehicles' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="font-display text-2xl font-bold text-zinc-950">
                        Catálogo de veículos
                      </h1>
                      <p className="text-sm text-zinc-600">
                        Tudo o que você salvar aqui atualiza imediatamente o site público.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditingVehicle('new')}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-yellow-400 px-4 py-2.5 text-xs font-bold text-zinc-950 hover:bg-yellow-300 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" />
                      Novo Veículo
                    </button>
                  </div>

                  <div className="relative max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
                    <input
                      type="search"
                      value={vehicleSearch}
                      onChange={(e) => setVehicleSearch(e.target.value)}
                      placeholder="Buscar veículo..."
                      className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-zinc-950"
                    />
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-zinc-200 bg-white">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-zinc-200 bg-zinc-50 text-zinc-600">
                          <th className="px-4 py-3 font-semibold">Veículo</th>
                          <th className="px-4 py-3 font-semibold">Categoria</th>
                          <th className="px-4 py-3 font-semibold">Valor</th>
                          <th className="px-4 py-3 font-semibold">Disponibilidade</th>
                          <th className="px-4 py-3 font-semibold">Visível</th>
                          <th className="px-4 py-3 text-right font-semibold">Ações</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-100">
                        {filteredVehicles.map((v) => (
                          <tr key={v.id} className="hover:bg-zinc-50/70">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                {v.images[0] ? (
                                  <img
                                    src={v.images[0]}
                                    alt={v.name}
                                    className="h-10 w-12 rounded object-cover border border-zinc-200"
                                  />
                                ) : (
                                  <div className="flex h-10 w-12 items-center justify-center rounded bg-zinc-100 text-zinc-400">
                                    <Car className="h-4 w-4" />
                                  </div>
                                )}
                                <div>
                                  <p className="font-semibold text-zinc-950">{v.name}</p>
                                  <p className="text-zinc-500">
                                    {v.brand} · {v.model}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-zinc-700">{v.category}</td>
                            <td className="px-4 py-3 font-semibold text-zinc-950 tabular-nums">
                              {formatPrice(v.priceCents)}
                            </td>
                            <td className="px-4 py-3 text-zinc-700">
                              {formatAvailability(v.availability)}
                            </td>
                            <td className="px-4 py-3 text-zinc-700">
                              {v.active ? 'Ativo no site' : 'Oculto'}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingVehicle(v)}
                                  className="inline-flex items-center gap-1 rounded border border-zinc-200 px-2.5 py-1.5 font-medium text-zinc-800 hover:bg-zinc-100 cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(v)}
                                  className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1.5 font-medium text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  Excluir
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                        {filteredVehicles.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-4 py-10 text-center text-zinc-500">
                              Nenhum veículo encontrado.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB: SERVICE REQUESTS */}
              {activeTab === 'requests' && (
                <div className="space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h1 className="font-display text-2xl font-bold text-zinc-950">
                        Agendamentos e contatos do site
                      </h1>
                      <p className="text-sm text-zinc-600">
                        Pedidos enviados pelos formulários de Assistência Técnica e Contato.
                      </p>
                    </div>
                    <select
                      value={requestFilter}
                      onChange={(e) => setRequestFilter(e.target.value)}
                      className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium outline-none"
                    >
                      <option value="todos">Todos os status</option>
                      <option value="novo">Novos pedidos</option>
                      <option value="em_contato">Em contato</option>
                      <option value="agendado">Agendados</option>
                      <option value="concluido">Concluídos</option>
                    </select>
                  </div>

                  {filteredRequests.length === 0 ? (
                    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
                      Nenhuma solicitação recebida neste filtro ainda.
                    </div>
                  ) : (
                    <div className="grid gap-4">
                      {filteredRequests.map((reqItem) => {
                        const customerWa = buildWhatsAppLink(
                          reqItem.whatsapp,
                          `Olá ${reqItem.customerName}, aqui é da equipe REGIS MOBI sobre seu atendimento (${reqItem.vehicleModel}).`,
                        );
                        return (
                          <div
                            key={reqItem.id}
                            className="rounded-xl border border-zinc-200 bg-white p-5"
                          >
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 tabular-nums">
                                  <span>Protocolo #{reqItem.id}</span>
                                  <span>·</span>
                                  <span>{reqItem.serviceType}</span>
                                  <span>·</span>
                                  <span>{formatDateTimeBr(reqItem.createdAt)}</span>
                                </div>
                                <h3 className="mt-1 font-display text-base font-bold text-zinc-950">
                                  {reqItem.customerName} — {reqItem.vehicleModel}
                                </h3>
                                <p className="mt-1 text-xs font-medium text-zinc-700">
                                  WhatsApp: {reqItem.whatsapp}
                                  {reqItem.preferredDate
                                    ? ` · Preferência: ${reqItem.preferredDate}`
                                    : ''}
                                </p>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-zinc-800">
                                  {formatRequestStatus(reqItem.status)}
                                </span>
                                {customerWa && (
                                  <a
                                    href={customerWa}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg bg-yellow-400 px-3 py-1.5 text-xs font-bold text-zinc-950 hover:bg-yellow-300"
                                  >
                                    Responder no WhatsApp
                                  </a>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingRequest(reqItem)}
                                  className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer"
                                >
                                  Atualizar
                                </button>
                              </div>
                            </div>

                            <p className="mt-3 rounded-lg bg-zinc-50 p-3 text-xs leading-relaxed text-zinc-700">
                              {reqItem.problemDescription}
                            </p>

                            {reqItem.internalNotes && (
                              <p className="mt-2 text-xs text-zinc-500">
                                Observação interna: {reqItem.internalNotes}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: STORE SETTINGS */}
              {activeTab === 'settings' && settings && (
                <StoreSettingsForm
                  settings={settings}
                  storageProvider={metrics?.storageProvider ?? 'local'}
                  authToken={authToken}
                  onSaved={(updated) => {
                    setSettings(updated);
                    onSettingsUpdated(updated);
                    setBannerMsg({
                      type: 'ok',
                      text: 'Configurações da loja atualizadas e publicadas no site.',
                    });
                  }}
                  onError={(msg) => setBannerMsg({ type: 'err', text: msg })}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Vehicle Editor Modal */}
      {editingVehicle && (
        <VehicleModal
          initial={editingVehicle === 'new' ? null : editingVehicle}
          authToken={authToken}
          onClose={() => setEditingVehicle(null)}
          onSaved={() => {
            setEditingVehicle(null);
            setBannerMsg({ type: 'ok', text: 'Veículo salvo no catálogo com sucesso.' });
            loadWorkspaceData();
          }}
        />
      )}

      {/* Delete Confirm Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
          <div className="liquid-glass-light animate-ios-sheet w-full max-w-md rounded-3xl p-6">
            <h3 className="font-display text-lg font-bold text-zinc-950">Excluir veículo?</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Tem certeza que deseja remover <strong>{deleteTarget.name}</strong> do catálogo? Esta
              ação não pode ser desfeita.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteVehicle}
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 cursor-pointer"
              >
                Confirmar Exclusão
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Service Request Update Modal */}
      {editingRequest && (
        <ServiceRequestUpdateModal
          request={editingRequest}
          authToken={authToken}
          onClose={() => setEditingRequest(null)}
          onSaved={() => {
            setEditingRequest(null);
            setBannerMsg({ type: 'ok', text: 'Atendimento atualizado com sucesso.' });
            loadWorkspaceData();
          }}
        />
      )}
    </div>
  );
}

function StoreSettingsForm({
  settings,
  storageProvider,
  authToken,
  onSaved,
  onError,
}: {
  settings: StoreSettingsRecord;
  storageProvider: 'r2' | 'local';
  authToken: string;
  onSaved: (s: StoreSettingsRecord) => void;
  onError: (msg: string) => void;
}) {
  const [brandName, setBrandName] = useState(settings.brandName);
  const [slogan, setSlogan] = useState(settings.slogan);
  const [address, setAddress] = useState(settings.address);
  const [city, setCity] = useState(settings.city);
  const [whatsappNumber, setWhatsappNumber] = useState(settings.whatsappNumber);
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [instagramHandle, setInstagramHandle] = useState(settings.instagramHandle);
  const [businessHours, setBusinessHours] = useState(settings.businessHours);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  const handleLogoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', 'branding');
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Erro ao enviar logo.');
      setLogoUrl(data.url);
    } catch (err) {
      onError((err as Error).message || 'Falha no envio do logotipo.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          brandName,
          slogan,
          address,
          city,
          whatsappNumber,
          contactEmail,
          instagramHandle,
          businessHours,
          logoUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onError(data?.error || 'Erro ao salvar configurações.');
        return;
      }
      onSaved(data.settings);
    } catch {
      onError('Erro de conexão ao salvar configurações.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-zinc-950">Configurações da Loja</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Edite o endereço oficial (170 ou 180), WhatsApp comercial, horários e logotipo exibidos em
          todo o site.
        </p>
      </div>

      <div className="rounded-xl border border-zinc-200 bg-white p-6 space-y-4">
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs text-zinc-700">
          Armazenamento de imagens ativo:{' '}
          <strong>
            {storageProvider === 'r2'
              ? 'Cloudflare R2 (conectado)'
              : 'Pasta protegida no servidor (adicione as variáveis R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY e R2_BUCKET_NAME quando quiser ativar o Cloudflare R2)'}
          </strong>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-zinc-800">Nome comercial</label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">Instagram</label>
            <input
              type="text"
              value={instagramHandle}
              onChange={(e) => setInstagramHandle(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-800">Frase da marca</label>
            <input
              type="text"
              required
              value={slogan}
              onChange={(e) => setSlogan(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-800">
              Endereço oficial exibido no site
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              WhatsApp comercial (com DDD)
            </label>
            <input
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="Ex.: 13999999999"
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">E-mail de contato</label>
            <input
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">Cidade</label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">
              Horário de funcionamento
            </label>
            <input
              type="text"
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-zinc-300 px-3.5 py-2.5 text-sm outline-none focus:border-zinc-950"
            />
          </div>

          <div className="sm:col-span-2 border-t border-zinc-100 pt-4">
            <label className="block text-xs font-semibold text-zinc-800">
              Logotipo oficial REGIS MOBI (PNG, JPG ou WebP)
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt="Logo atual"
                  className="h-12 w-auto rounded border border-zinc-200 bg-zinc-50 p-1 object-contain"
                />
              ) : (
                <span className="text-xs text-zinc-500">Nenhum logotipo enviado ainda.</span>
              )}

              <label className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 cursor-pointer">
                <Upload className="h-3.5 w-3.5" />
                {uploadingLogo ? 'Enviando...' : 'Enviar arquivo de logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>

              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl('')}
                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                >
                  Remover logo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-6 py-3 text-sm font-bold text-zinc-950 hover:bg-yellow-300 disabled:opacity-60 cursor-pointer"
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        {saving ? 'Salvando...' : 'Salvar Configurações'}
      </button>
    </form>
  );
}

function VehicleModal({
  initial,
  authToken,
  onClose,
  onSaved,
}: {
  initial: VehicleRecord | null;
  authToken: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [brand, setBrand] = useState(initial?.brand ?? '');
  const [model, setModel] = useState(initial?.model ?? '');
  const [category, setCategory] = useState(initial?.category ?? CATEGORIES[0]);
  const [description, setDescription] = useState(initial?.description ?? '');
  const [autonomy, setAutonomy] = useState(initial?.autonomy ?? '');
  const [topSpeed, setTopSpeed] = useState(initial?.topSpeed ?? '');
  const [chargeTime, setChargeTime] = useState(initial?.chargeTime ?? '');
  const [powerSpec, setPowerSpec] = useState(initial?.powerSpec ?? '');
  const [priceReais, setPriceReais] = useState(
    initial?.priceCents ? (initial.priceCents / 100).toFixed(2).replace('.', ',') : '',
  );
  const [availability, setAvailability] = useState<VehicleAvailability>(
    initial?.availability ?? 'disponivel',
  );
  const [featured, setFeatured] = useState(initial?.featured ?? true);
  const [active, setActive] = useState(initial?.active ?? true);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [specs, setSpecs] = useState<VehicleSpec[]>(initial?.specs ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'vehicles');
      const res = await fetch('/api/admin/upload', {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Erro ao enviar foto.');
      setImages((prev) => [...prev, data.url]);
    } catch (err) {
      setError((err as Error).message || 'Erro no upload da foto.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    let priceCents: number | null = null;
    const normalizedPrice = priceReais.replace(/\./g, '').replace(',', '.').trim();
    if (normalizedPrice) {
      const num = Number(normalizedPrice);
      if (Number.isNaN(num) || num < 0) {
        setError('Informe um preço válido ou deixe vazio para exibir "Consulte".');
        setSaving(false);
        return;
      }
      priceCents = num > 0 ? Math.round(num * 100) : null;
    }

    try {
      const endpoint = initial ? `/api/admin/vehicles/${initial.id}` : '/api/admin/vehicles';
      const method = initial ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          name,
          brand,
          model,
          category,
          description,
          autonomy,
          topSpeed,
          chargeTime,
          powerSpec,
          priceCents,
          availability,
          featured,
          active,
          images,
          specs: specs.filter((s) => s.label.trim() && s.value.trim()),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Não foi possível salvar o veículo.');
        return;
      }
      onSaved();
    } catch {
      setError('Falha de rede ao salvar veículo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="liquid-glass-light animate-ios-sheet max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl p-6 sm:p-8">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
          <h2 className="font-display text-xl font-bold text-zinc-950">
            {initial ? `Editar ${initial.name}` : 'Cadastrar Novo Veículo'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-zinc-800">Nome do anúncio</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">Categoria</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-950"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">Marca</label>
              <input
                type="text"
                required
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">Modelo</label>
              <input
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                Preço em R$ (vazio = &ldquo;Consulte&rdquo;)
              </label>
              <input
                type="text"
                value={priceReais}
                onChange={(e) => setPriceReais(e.target.value)}
                placeholder="Ex.: 8900,00 ou deixe vazio"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">Disponibilidade</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as VehicleAvailability)}
                className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-zinc-950"
              >
                <option value="disponivel">Disponível</option>
                <option value="sob_encomenda">Sob encomenda</option>
                <option value="indisponivel">Indisponível</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                Autonomia (opcional)
              </label>
              <input
                type="text"
                value={autonomy}
                onChange={(e) => setAutonomy(e.target.value)}
                placeholder="Ex.: Até 45 km"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                Velocidade máxima (opcional)
              </label>
              <input
                type="text"
                value={topSpeed}
                onChange={(e) => setTopSpeed(e.target.value)}
                placeholder="Ex.: 32 km/h"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                Tempo de recarga (opcional)
              </label>
              <input
                type="text"
                value={chargeTime}
                onChange={(e) => setChargeTime(e.target.value)}
                placeholder="Ex.: 5h a 6h"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-800">
                Motor / Bateria (opcional)
              </label>
              <input
                type="text"
                value={powerSpec}
                onChange={(e) => setPowerSpec(e.target.value)}
                placeholder="Ex.: 1000W · Lítio 48V"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-800">Descrição comercial</label>
            <textarea
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-950"
            />
          </div>

          {/* Images */}
          <div>
            <label className="block text-xs font-semibold text-zinc-800">Fotos do veículo</label>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              {images.map((url, idx) => (
                <div key={url + idx} className="relative h-20 w-24 overflow-hidden rounded-lg border">
                  <img src={url} alt="" className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                    className="absolute right-1 top-1 rounded bg-black/70 p-0.5 text-white cursor-pointer"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              <label className="flex h-20 w-28 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-zinc-300 bg-zinc-50 text-[11px] font-medium text-zinc-600 hover:bg-zinc-100 cursor-pointer">
                <Upload className="h-4 w-4" />
                <span>{uploading ? 'Enviando...' : 'Subir foto'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {/* Custom Specs */}
          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-zinc-800">
                Características adicionais
              </label>
              <button
                type="button"
                onClick={() => setSpecs((prev) => [...prev, { label: '', value: '' }])}
                className="text-xs font-semibold text-zinc-950 underline cursor-pointer"
              >
                + Adicionar linha
              </button>
            </div>
            <div className="mt-2 space-y-2">
              {specs.map((spec, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Item (ex.: Freio)"
                    value={spec.label}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, label: e.target.value } : item)),
                      )
                    }
                    className="w-1/2 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Valor (ex.: Disco hidráulico)"
                    value={spec.value}
                    onChange={(e) =>
                      setSpecs((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, value: e.target.value } : item)),
                      )
                    }
                    className="w-1/2 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setSpecs((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-zinc-500 hover:text-red-600 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-6 border-t border-zinc-100 pt-4 text-xs font-medium text-zinc-800">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              Destacar na página inicial
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
              />
              Exibir no catálogo público
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-zinc-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2.5 text-xs font-semibold text-zinc-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-yellow-400 px-5 py-2.5 text-xs font-bold text-zinc-950 hover:bg-yellow-300 disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Salvando...' : 'Salvar Veículo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ServiceRequestUpdateModal({
  request,
  authToken,
  onClose,
  onSaved,
}: {
  request: ServiceRequestRecord;
  authToken: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [status, setStatus] = useState<ServiceRequestStatus>(request.status);
  const [internalNotes, setInternalNotes] = useState(request.internalNotes);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/service-requests/${request.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status, internalNotes }),
      });
      if (res.ok) {
        onSaved();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6">
        <h3 className="font-display text-lg font-bold text-zinc-950">
          Atendimento #{request.id} — {request.customerName}
        </h3>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-800">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ServiceRequestStatus)}
              className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm"
            >
              <option value="novo">Novo pedido</option>
              <option value="em_contato">Em contato</option>
              <option value="agendado">Agendado</option>
              <option value="concluido">Concluído</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-800">Observação interna</label>
            <textarea
              rows={3}
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-yellow-400 px-4 py-2 text-xs font-bold text-zinc-950 cursor-pointer"
            >
              {saving ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

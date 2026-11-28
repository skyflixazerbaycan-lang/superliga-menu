// SUPER LIGA GAME CENTER — Admin panel (superligaclub.com/#admin)
// Masalar və kabinetlər üzrə vaxt sayğacı, sifarişlər, menyu idarəsi, hesabat.
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { Session as AuthSession } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { categories } from './menu';
import type { CategoryId } from './menu';

// ═════════ Tiplər ═════════
type Console = 'PS3' | 'PS4' | 'PS5';
const CONSOLES: Console[] = ['PS3', 'PS4', 'PS5'];

type Station = { id: string; name: string; kind: 'kabinet' | 'zal'; console: Console; color1: string; color2: string; sort: number };
type GameSession = {
  id: string;
  station_id: string;
  console: Console;
  rate: number;
  customer: string | null;
  started_at: string;
  ended_at: string | null;
  minutes: number | null;
  time_amount: number | null;
  items_amount: number | null;
  items_cost: number | null;
  discount: number;
  total: number | null;
  status: 'active' | 'closed';
  set_minutes: number;
  set_name: string | null;
};
type SaleItem = { id: string; session_id: string | null; product_id: string | null; name: string; price: number; cost: number; qty: number; created_at: string };
type DbProduct = {
  id: string;
  category: CategoryId;
  name: string;
  price: number;
  cost: number;
  description: string | null;
  image_url: string | null;
  badge: string | null;
  available: boolean;
  sort: number;
  set_minutes: number | null;
  set_console: Console | null;
};
type Tab = 'masalar' | 'menyu' | 'hesabat' | 'ayarlar';

// ═════════ Köməkçilər ═════════
const num = (v: unknown) => Number(v) || 0;
const round2 = (n: number) => Math.round(n * 100) / 100;
const azn = (n: number) => round2(num(n)).toFixed(2) + ' ₼';
const pad = (n: number) => String(n).padStart(2, '0');
const fmtDur = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return pad(Math.floor(s / 3600)) + ':' + pad(Math.floor((s % 3600) / 60)) + ':' + pad(s % 60);
};
const fmtHours = (min: number) => Math.floor(min / 60) + ' saat ' + pad(min % 60) + ' dəq';
const billMinutes = (sec: number) => Math.max(1, Math.ceil(sec / 60));
const timeCost = (sec: number, rate: number) => round2((billMinutes(sec) * rate) / 60);
const sessionTimeCost = (s: { rate: number; set_minutes?: number | null }, sec: number) =>
  s.set_minutes && s.set_minutes > 0 ? round2((Math.max(0, Math.ceil(sec / 60) - s.set_minutes) * s.rate) / 60) : timeCost(sec, s.rate);
const fmtSetLen = (min: number) => (min % 60 ? Math.floor(min / 60) + ' saat ' + (min % 60) + ' dəq' : min / 60 + ' saat');
const fmtClock = (iso: string) => new Date(iso).toLocaleTimeString('az-AZ', { hour: '2-digit', minute: '2-digit' });
const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('az-AZ', { day: '2-digit', month: '2-digit' });
const catTitle = (id: string) => categories.find((c) => c.id === id)?.title ?? id;
const toLocalInput = (d: Date) =>
  d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
const minutesAgo = (m: number) => toLocalInput(new Date(Date.now() - m * 60000));

function errText(message: string) {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Email və ya şifrə yanlışdır';
  if (m.includes('already registered')) return 'Bu email artıq qeydiyyatdadır';
  if (m.includes('sessions_one_active_per_station') || m.includes('duplicate key')) return 'Bu masada artıq aktiv seans var';
  if (m.includes('icaz')) return 'Bu əməliyyat üçün icazəniz yoxdur';
  if (m.includes('could not find the function') || m.includes('schema cache') || m.includes('set_minutes')) return 'Baza hələ yenilənməyib: yeni SQL faylını Supabase-də işə salın';
  if (m.includes('failed to fetch') || m.includes('network')) return 'İnternet bağlantısını yoxlayın';
  return message;
}

function useNow(offset: number) {
  const [now, setNow] = useState(() => Date.now() + offset);
  useEffect(() => {
    setNow(Date.now() + offset);
    const t = window.setInterval(() => setNow(Date.now() + offset), 1000);
    return () => window.clearInterval(t);
  }, [offset]);
  return now;
}

// ═════════ Ümumi UI parçaları ═════════
const btn = 'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-semibold transition active:scale-[.97] disabled:opacity-50';
const btnPrimary = btn + ' bg-gradient-to-r from-neon-cyan to-neon-violet text-ink shadow-[0_0_20px_rgba(61,232,255,.35)]';
const btnGhost = btn + ' border border-white/15 bg-white/5 text-white hover:border-neon-cyan/60';
const btnDanger = btn + ' border border-neon-red/60 bg-neon-red/15 text-white hover:bg-neon-red/25';
const input = 'min-h-[44px] w-full rounded-xl border border-white/15 bg-white/5 px-3 text-[16px] text-white placeholder:text-white/35 focus:border-neon-cyan focus:outline-none';
const label = 'mb-1 block text-[13px] font-semibold text-white/60';

function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);
  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/75 backdrop-blur-sm sm:items-center sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <motion.div
        className={'glass-dark flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-white/10 sm:rounded-3xl ' + (wide ? 'max-w-3xl' : 'max-w-lg')}
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 280, damping: 28 }}
      >
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-full bg-white/5 text-2xl leading-none" aria-label="Bağla">
            ×
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
      </motion.div>
    </motion.div>
  );
}

function Spinner({ text = 'Yüklənir…' }: { text?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-white/60">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-neon-cyan" />
      {text}
    </div>
  );
}

function Stat({ title, value, sub, accent }: { title: string; value: string; sub?: string; accent: string }) {
  return (
    <div className="glass relative overflow-hidden rounded-2xl p-4">
      <span className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full" style={{ background: 'radial-gradient(circle,' + accent + '55,transparent 70%)' }} />
      <div className="text-[13px] font-semibold text-white/60">{title}</div>
      <div className="mt-1 whitespace-nowrap text-[clamp(20px,3vw,26px)] font-bold" style={{ textShadow: '0 0 14px ' + accent + '88' }}>
        {value}
      </div>
      {sub && <div className="mt-0.5 text-[13px] text-white/50">{sub}</div>}
    </div>
  );
}

// ═════════ Giriş ═════════
export default function Admin() {
  const [auth, setAuth] = useState<AuthSession | null | undefined>(undefined);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setAuth(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setAuth(s));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <div className="relative min-h-screen bg-ink text-white">
      <div
        className="pointer-events-none fixed inset-0"
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 70% 50% at 85% 0%, rgba(124,58,237,.35), transparent 60%), radial-gradient(ellipse 60% 50% at 0% 100%, rgba(61,232,255,.12), transparent 60%)',
        }}
      />
      <div className="relative">{auth === undefined ? <Spinner /> : auth ? <Gate email={auth.user.email ?? ''} /> : <Login />}</div>
    </div>
  );
}

function Login() {
  const [exists, setExists] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    supabase.rpc('admin_exists').then(({ data, error }) => setExists(error ? true : !!data));
  }, []);

  const firstRun = exists === false;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setMsg('');
    if (firstRun) {
      if (pw.length < 8) return setMsg('Şifrə ən azı 8 simvol olmalıdır');
      if (pw !== pw2) return setMsg('Şifrələr eyni deyil');
    }
    setBusy(true);
    const res = firstRun
      ? await supabase.auth.signUp({ email: email.trim(), password: pw })
      : await supabase.auth.signInWithPassword({ email: email.trim(), password: pw });
    setBusy(false);
    if (res.error) setMsg(errText(res.error.message));
    else if (firstRun && !res.data.session) setMsg('Hesab yaradıldı. Emailinizə gələn təsdiq linkinə basın, sonra burada daxil olun.');
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <form onSubmit={submit} className="glass-dark neon-border w-full max-w-sm rounded-3xl p-6">
        <div className="font-brand text-2xl font-black neon-white">SUPER LIGA</div>
        <div className="mt-1 text-[13px] font-semibold tracking-[0.3em] text-neon-cyan">ADMIN PANEL</div>
        {exists === null ? (
          <Spinner />
        ) : (
          <>
            <p className="mt-5 text-[15px] text-white/70">
              {firstRun ? 'İlk dəfədir: admin hesabını yaradın. Bu hesab panelin yeganə sahibi olacaq.' : 'Admin hesabınızla daxil olun.'}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className={label} htmlFor="adm-email">
                  Email
                </label>
                <input id="adm-email" className={input} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="adm-pw">
                  Şifrə
                </label>
                <input
                  id="adm-pw"
                  className={input}
                  type="password"
                  autoComplete={firstRun ? 'new-password' : 'current-password'}
                  required
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                />
              </div>
              {firstRun && (
                <div>
                  <label className={label} htmlFor="adm-pw2">
                    Şifrəni təkrarlayın
                  </label>
                  <input id="adm-pw2" className={input} type="password" autoComplete="new-password" required value={pw2} onChange={(e) => setPw2(e.target.value)} />
                </div>
              )}
            </div>
            {msg && <p className="mt-3 rounded-xl bg-white/5 px-3 py-2 text-[14px] text-neon-cyan">{msg}</p>}
            <button type="submit" disabled={busy} className={btnPrimary + ' mt-5 w-full'}>
              {busy ? 'Gözləyin…' : firstRun ? 'Admin hesabını yarat' : 'Daxil ol'}
            </button>
            <a href="#" className="mt-4 block text-center text-[14px] text-white/50 hover:text-white">
              ← Menyuya qayıt
            </a>
          </>
        )}
      </form>
    </div>
  );
}

function Gate({ email }: { email: string }) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.rpc('is_admin').then(({ data }) => setOk(!!data));
  }, []);
  if (ok === null) return <Spinner />;
  if (!ok)
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="max-w-sm text-white/70">{email} hesabının admin icazəsi yoxdur.</p>
        <button type="button" className={btnGhost} onClick={() => supabase.auth.signOut()}>
          Çıxış
        </button>
      </div>
    );
  return <Panel email={email} />;
}

// ═════════ Panel ═════════
function Panel({ email }: { email: string }) {
  const [tab, setTab] = useState<Tab>('masalar');
  const [stations, setStations] = useState<Station[]>([]);
  const [rates, setRates] = useState<Record<Console, number>>({ PS3: 2, PS4: 3, PS5: 5 });
  const [products, setProducts] = useState<DbProduct[]>([]);
  const [active, setActive] = useState<GameSession[]>([]);
  const [items, setItems] = useState<SaleItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState('');

  const notify = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast((t) => (t === m ? '' : t)), 2800);
  }, []);

  const load = useCallback(async () => {
    const [st, rt, pr, se] = await Promise.all([
      supabase.from('stations').select('*').order('sort'),
      supabase.from('rates').select('*'),
      supabase.from('products').select('*').order('sort').order('created_at'),
      supabase.from('sessions').select('*').eq('status', 'active'),
    ]);
    if (st.error || rt.error || pr.error || se.error) {
      notify(errText((st.error || rt.error || pr.error || se.error)!.message));
      return;
    }
    setStations((st.data ?? []) as Station[]);
    const r: Record<Console, number> = { PS3: 2, PS4: 3, PS5: 5 };
    for (const row of rt.data ?? []) r[row.console as Console] = num(row.price_per_hour);
    setRates(r);
    setProducts(((pr.data ?? []) as DbProduct[]).map((p) => ({ ...p, price: num(p.price), cost: num(p.cost) })));
    const sessions = ((se.data ?? []) as GameSession[]).map((s) => ({ ...s, rate: num(s.rate), set_minutes: num(s.set_minutes) }));
    setActive(sessions);
    if (sessions.length) {
      const it = await supabase.from('sale_items').select('*').in('session_id', sessions.map((s) => s.id)).order('created_at');
      setItems(((it.data ?? []) as SaleItem[]).map((i) => ({ ...i, price: num(i.price), cost: num(i.cost) })));
    } else setItems([]);
    setLoaded(true);
  }, [notify]);

  useEffect(() => {
    load();
    supabase.rpc('server_now').then(({ data }) => {
      if (data) setOffset(new Date(data as string).getTime() - Date.now());
    });
    const t = window.setInterval(load, 20000);
    return () => window.clearInterval(t);
  }, [load]);

  const tabs: { id: Tab; title: string }[] = [
    { id: 'masalar', title: 'Masalar' },
    { id: 'menyu', title: 'Menyu' },
    { id: 'hesabat', title: 'Hesabat' },
    { id: 'ayarlar', title: 'Ayarlar' },
  ];

  return (
    <div className="min-h-screen">
      <header className="glass-dark sticky top-0 z-30 border-b border-white/10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 pt-3">
          <div className="leading-none">
            <div className="font-brand text-[17px] font-black neon-white">SUPER LIGA</div>
            <div className="mt-1 text-[12px] font-semibold tracking-[0.25em] text-neon-cyan">ADMIN PANEL</div>
          </div>
          <div className="flex items-center gap-2">
            <a href="#" className="hidden text-[14px] text-white/60 hover:text-white sm:inline">
              Menyuya bax
            </a>
            <span className="hidden max-w-[180px] truncate text-[13px] text-white/40 md:inline">{email}</span>
          </div>
        </div>
        <nav className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3" aria-label="Bölmələr">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id}
              className={'relative min-h-[44px] flex-none rounded-xl px-4 text-[15px] font-bold ' + (tab === t.id ? 'text-ink' : 'text-white/70 hover:text-white')}
            >
              {tab === t.id && (
                <motion.span
                  layoutId="admin-tab"
                  className="absolute inset-0 rounded-xl bg-gradient-to-r from-neon-cyan to-neon-violet"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <span className="relative">{t.title}</span>
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-24 pt-5">
        {!loaded ? (
          <Spinner />
        ) : tab === 'masalar' ? (
          <StationsBoard stations={stations} rates={rates} active={active} items={items} products={products} offset={offset} reload={load} notify={notify} />
        ) : tab === 'menyu' ? (
          <ProductsAdmin products={products} reload={load} notify={notify} />
        ) : tab === 'hesabat' ? (
          <Reports stations={stations} products={products} notify={notify} />
        ) : (
          <Settings stations={stations} rates={rates} reload={load} notify={notify} />
        )}
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            className="glass-dark fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-[60] -translate-x-1/2 rounded-xl border border-neon-cyan/40 px-4 py-3 text-[15px] shadow-[0_0_24px_rgba(61,232,255,.3)]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ═════════ Masalar və kabinetlər ═════════
type BoardProps = {
  stations: Station[];
  rates: Record<Console, number>;
  active: GameSession[];
  items: SaleItem[];
  products: DbProduct[];
  offset: number;
  reload: () => Promise<void>;
  notify: (m: string) => void;
};

function StationsBoard({ stations, rates, active, items, products, offset, reload, notify }: BoardProps) {
  const now = useNow(offset);
  const [orderTarget, setOrderTarget] = useState<string | null>(null);
  const [closing, setClosing] = useState<GameSession | null>(null);
  const [pastOpen, setPastOpen] = useState(false);

  const sessionBy = useMemo(() => Object.fromEntries(active.map((s) => [s.station_id, s])), [active]);
  const itemsBy = useMemo(() => {
    const m: Record<string, SaleItem[]> = {};
    for (const i of items) if (i.session_id) (m[i.session_id] ??= []).push(i);
    return m;
  }, [items]);

  const liveTotal = (s: GameSession) => {
    const sec = (now - new Date(s.started_at).getTime()) / 1000;
    const its = itemsBy[s.id] ?? [];
    return sessionTimeCost(s, sec) + its.reduce((a, i) => a + i.price * i.qty, 0);
  };
  const openSum = active.reduce((a, s) => a + liveTotal(s), 0);

  const sets = products.filter((p) => p.category === 'setler' && p.available && num(p.set_minutes) > 0);

  const start = async (st: Station, consoleType: Console, customer: string, startedAt: string | null, setId: string | null) => {
    const args: Record<string, string> = { p_station: st.id, p_console: consoleType, p_customer: customer };
    if (startedAt) args.p_started_at = new Date(startedAt).toISOString();
    if (setId) args.p_set = setId;
    const { error } = await supabase.rpc('start_session', args);
    if (error) notify(errText(error.message));
    else notify(st.name + ': vaxt başladı');
    await reload();
  };

  const removeItem = async (it: SaleItem) => {
    if (!window.confirm(it.name + ' sifarişdən silinsin?')) return;
    const { error } = await supabase.from('sale_items').delete().eq('id', it.id);
    if (error) notify(errText(error.message));
    await reload();
  };

  const targets = [
    ...active.map((s) => ({ id: s.id, label: stations.find((x) => x.id === s.station_id)?.name ?? s.station_id })),
    { id: 'kassa', label: 'Masasız satış (kassa)' },
  ];

  const groups: { title: string; list: Station[] }[] = [
    { title: 'Kabinetlər', list: stations.filter((s) => s.kind === 'kabinet') },
    { title: 'Zal', list: stations.filter((s) => s.kind === 'zal') },
  ];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat title="Aktiv masalar" value={active.length + ' / ' + stations.length} accent="#3de8ff" />
        <Stat title="Açıq hesablar" value={azn(openSum)} sub="hazırkı vəziyyət" accent="#9d5cff" />
        <div className="col-span-2 flex flex-wrap items-stretch gap-3">
          <button type="button" className={btnPrimary + ' min-w-[140px] flex-1'} onClick={() => setOrderTarget(active[0]?.id ?? 'kassa')}>
            + Sifariş yaz
          </button>
          <button type="button" className={btnGhost + ' min-w-[140px] flex-1'} onClick={() => setOrderTarget('kassa')}>
            Masasız satış
          </button>
          <button type="button" className={btnGhost + ' min-w-[140px] flex-1'} onClick={() => setPastOpen(true)}>
            ⏱ Unudulmuş seans
          </button>
        </div>
      </div>

      {groups.map((g) => (
        <section key={g.title} className="mt-7">
          <h2 className="mb-3 text-[22px] font-bold">{g.title}</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.list.map((st) => (
              <StationCard
                key={st.id}
                station={st}
                session={sessionBy[st.id]}
                items={sessionBy[st.id] ? itemsBy[sessionBy[st.id].id] ?? [] : []}
                rates={rates}
                now={now}
                sets={sets}
                onStart={(c, cust, at, setId) => start(st, c, cust, at, setId)}
                onOrder={() => setOrderTarget(sessionBy[st.id].id)}
                onStop={() => setClosing(sessionBy[st.id])}
                onRemoveItem={removeItem}
              />
            ))}
          </div>
        </section>
      ))}

      <AnimatePresence>
        {orderTarget && (
          <OrderModal
            key="order"
            products={products}
            targets={targets}
            initial={orderTarget}
            onClose={() => setOrderTarget(null)}
            onDone={async (msg) => {
              setOrderTarget(null);
              notify(msg);
              await reload();
            }}
          />
        )}
        {pastOpen && (
          <PastSessionModal
            key="past"
            stations={stations}
            rates={rates}
            products={products}
            onClose={() => setPastOpen(false)}
            onDone={async (msg) => {
              setPastOpen(false);
              notify(msg);
              await reload();
            }}
          />
        )}
        {closing && (
          <StopModal
            key="stop"
            session={closing}
            station={stations.find((s) => s.id === closing.station_id)}
            items={itemsBy[closing.id] ?? []}
            now={now}
            onClose={() => setClosing(null)}
            onDone={async (msg) => {
              notify(msg);
              await reload();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

type CardProps = {
  station: Station;
  session?: GameSession;
  items: SaleItem[];
  rates: Record<Console, number>;
  now: number;
  sets: DbProduct[];
  onStart: (c: Console, customer: string, startedAt: string | null, setId: string | null) => Promise<void>;
  onOrder: () => void;
  onStop: () => void;
  onRemoveItem: (i: SaleItem) => void;
};

function StationCard({ station, session, items, rates, now, sets, onStart, onOrder, onStop, onRemoveItem }: CardProps) {
  const [consoleType, setConsoleType] = useState<Console>(station.console);
  const [customer, setCustomer] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [late, setLate] = useState(false);
  const [lateAt, setLateAt] = useState(() => minutesAgo(30));
  const [mode, setMode] = useState<'saat' | 'set'>('saat');
  const [setId, setSetId] = useState<string | null>(null);

  useEffect(() => setConsoleType(station.console), [station.console]);

  const sec = session ? (now - new Date(session.started_at).getTime()) / 1000 : 0;
  const tCost = session ? sessionTimeCost(session, sec) : 0;
  const iSum = items.reduce((a, i) => a + i.price * i.qty, 0);
  const setLeft = session && session.set_minutes > 0 ? session.set_minutes * 60 - sec : null;

  return (
    <div className={'glass relative overflow-hidden rounded-2xl ' + (session ? 'neon-border' : '')}>
      <div className="flex items-center justify-between gap-3 px-4 py-3" style={{ background: 'linear-gradient(100deg,' + station.color1 + '40,' + station.color2 + '30)' }}>
        <div className="flex min-w-0 items-center gap-3">
          <span
            className="h-9 w-9 flex-none rounded-full border-2 border-white/40"
            style={{ background: 'linear-gradient(135deg,' + station.color1 + ' 50%,' + station.color2 + ' 50%)' }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <div className="truncate text-[17px] font-bold">{station.name}</div>
            <div className="text-[13px] text-white/60">{station.kind === 'kabinet' ? 'Kabinet' : 'Zal'}</div>
          </div>
        </div>
        <span className={'rounded-lg px-2.5 py-1 text-[13px] font-bold ' + (session ? 'bg-neon-cyan text-ink' : 'bg-white/10 text-white/70')}>
          {session ? 'AKTİV' : 'BOŞ'}
        </span>
      </div>

      {session ? (
        <div className="px-4 pb-4 pt-3">
          <div className="flex items-end justify-between gap-3">
            <div>
              <div className="font-brand text-[30px] font-black tabular-nums leading-none neon-cyan">{fmtDur(sec)}</div>
              <div className="mt-1.5 text-[13px] text-white/55">
                {session.console} · {azn(session.rate)}/saat · {fmtClock(session.started_at)}-dən
                {session.customer ? ' · ' + session.customer : ''}
              </div>
            </div>
          </div>
          {setLeft !== null && (
            <div
              className={
                'mt-3 rounded-xl px-3 py-2 text-[14px] font-semibold ' +
                (setLeft > 0 ? 'border border-neon-violet/40 bg-neon-violet/10' : 'border border-neon-red/60 bg-neon-red/15 text-white')
              }
            >
              {session.set_name ?? 'Set'} ·{' '}
              {setLeft > 0 ? 'qalıb ' + fmtDur(setLeft) : 'set vaxtı bitib, əlavə vaxt +' + fmtDur(-setLeft)}
            </div>
          )}
          <div className="mt-3 space-y-1 text-[15px]">
            <div className="flex justify-between gap-3">
              <span className="text-white/60">
                {session.set_minutes > 0 ? 'Əlavə vaxt (' + Math.max(0, Math.ceil(sec / 60) - session.set_minutes) + ' dəq)' : 'Oyun (' + billMinutes(sec) + ' dəq)'}
              </span>
              <span className="whitespace-nowrap tabular-nums">{azn(tCost)}</span>
            </div>
            <button type="button" className="flex w-full justify-between gap-3 text-left" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
              <span className="text-white/60 underline decoration-white/20 underline-offset-4">Sifarişlər ({items.length})</span>
              <span className="whitespace-nowrap tabular-nums">{azn(iSum)}</span>
            </button>
            {open && items.length > 0 && (
              <ul className="space-y-1 rounded-xl bg-white/5 p-2 text-[14px]">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate">
                      {i.qty} × {i.name}
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="whitespace-nowrap tabular-nums text-white/70">{azn(i.price * i.qty)}</span>
                      <button type="button" onClick={() => onRemoveItem(i)} className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/5 text-white/60 hover:text-neon-red" aria-label={i.name + ' sil'}>
                        ×
                      </button>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex justify-between gap-3 border-t border-white/10 pt-2 text-[17px] font-bold">
              <span>Cəmi</span>
              <span className="whitespace-nowrap tabular-nums">{azn(tCost + iSum)}</span>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" className={btnGhost} onClick={onOrder}>
              + Sifariş
            </button>
            <button type="button" className={btnDanger} onClick={onStop}>
              ■ Dayandır
            </button>
          </div>
        </div>
      ) : (
        <div className="px-4 pb-4 pt-3">
          <div className="mb-2 grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1" role="tablist" aria-label="Başlatma növü">
            {(['saat', 'set'] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => setMode(m)}
                className={'min-h-[40px] rounded-lg text-[14px] font-bold ' + (mode === m ? 'bg-white text-ink' : 'text-white/60')}
              >
                {m === 'saat' ? 'Saatlıq' : 'Set (' + sets.length + ')'}
              </button>
            ))}
          </div>
          {mode === 'set' ? (
            sets.length === 0 ? (
              <p className="rounded-xl bg-white/5 p-3 text-[13px] text-white/60">
                Hələ set yoxdur. Menyu → SETLƏR bölməsində məhsul yaradın və "Set vaxtı" ilə konsolu yazın.
              </p>
            ) : (
              <div className="grid gap-2">
                {sets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSetId(p.id)}
                    aria-pressed={setId === p.id}
                    className={
                      'flex min-h-[48px] items-center justify-between gap-3 rounded-xl border px-3 text-left transition ' +
                      (setId === p.id ? 'border-neon-violet bg-neon-violet/15 shadow-[0_0_14px_rgba(157,92,255,.4)]' : 'border-white/10 bg-white/5')
                    }
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[15px] font-bold">{p.name}</span>
                      <span className="block text-[12px] text-white/55">
                        {(p.set_console ?? station.console) + ' · ' + fmtSetLen(num(p.set_minutes))}
                      </span>
                    </span>
                    <span className="whitespace-nowrap font-bold tabular-nums">{azn(p.price)}</span>
                  </button>
                ))}
              </div>
            )
          ) : (
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Konsol">
            {CONSOLES.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={consoleType === c}
                onClick={() => setConsoleType(c)}
                className={
                  'min-h-[48px] rounded-xl border text-center leading-tight transition ' +
                  (consoleType === c ? 'border-neon-cyan bg-neon-cyan/15 text-white shadow-[0_0_14px_rgba(61,232,255,.35)]' : 'border-white/10 bg-white/5 text-white/60')
                }
              >
                <span className="block text-[15px] font-bold">{c}</span>
                <span className="block text-[12px]">{azn(rates[c])}/saat</span>
              </button>
            ))}
          </div>
          )}
          <input className={input + ' mt-2'} placeholder="Müştəri adı (istəyə bağlı)" value={customer} onChange={(e) => setCustomer(e.target.value)} aria-label={station.name + ' müştəri adı'} />
          <button
            type="button"
            className="mt-2 text-[13px] text-white/55 underline decoration-white/20 underline-offset-4 hover:text-white"
            onClick={() => {
              setLate((v) => !v);
              setLateAt(minutesAgo(30));
            }}
            aria-expanded={late}
          >
            {late ? '× Vaxt indidən başlasın' : '⏱ Başlatmağı unutmusunuz? Əvvəlki vaxtı seçin'}
          </button>
          {late && (
            <div className="mt-2 rounded-xl border border-neon-violet/40 bg-neon-violet/10 p-3">
              <div className="flex flex-wrap gap-2">
                {[15, 30, 60, 90, 120].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLateAt(minutesAgo(m))}
                    className="min-h-[36px] rounded-lg bg-white/10 px-3 text-[13px] font-semibold hover:bg-white/20"
                  >
                    {m < 60 ? m + ' dəq' : m / 60 + ' saat'} əvvəl
                  </button>
                ))}
              </div>
              <label className={label + ' mt-2'} htmlFor={'late-' + station.id}>
                Əslində nə vaxt başlayıb?
              </label>
              <input id={'late-' + station.id} type="datetime-local" className={input} value={lateAt} max={toLocalInput(new Date())} onChange={(e) => setLateAt(e.target.value)} />
            </div>
          )}
          <button
            type="button"
            disabled={busy || (mode === 'set' && !setId)}
            className={btnPrimary + ' mt-2 w-full'}
            onClick={async () => {
              if (late && (!lateAt || new Date(lateAt).getTime() > Date.now())) return;
              if (mode === 'set' && !setId) return;
              setBusy(true);
              await onStart(consoleType, customer, late ? lateAt : null, mode === 'set' ? setId : null);
              setCustomer('');
              setLate(false);
              setSetId(null);
              setBusy(false);
            }}
          >
            {mode === 'set' ? (setId ? '▶ Setlə başlat' : 'Set seçin') : late ? '▶ Seçilən vaxtdan başlat' : '▶ Başlat'}
          </button>
        </div>
      )}
    </div>
  );
}

// ═════════ Sifariş yazmaq ═════════
type OrderProps = {
  products: DbProduct[];
  targets: { id: string; label: string }[];
  initial: string;
  onClose: () => void;
  onDone: (msg: string) => Promise<void>;
};

function OrderModal({ products, targets, initial, onClose, onDone }: OrderProps) {
  const [target, setTarget] = useState(initial);
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const list = products.filter((p) => p.available && (cat === 'all' || p.category === cat) && p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const chosen = products.filter((p) => cart[p.id]);
  const sum = chosen.reduce((a, p) => a + p.price * cart[p.id], 0);
  const setQty = (id: string, d: number) =>
    setCart((c) => {
      const n = Math.max(0, (c[id] ?? 0) + d);
      const next = { ...c };
      if (n) next[id] = n;
      else delete next[id];
      return next;
    });

  const save = async () => {
    if (!chosen.length) return;
    setBusy(true);
    setErr('');
    const rows = chosen.map((p) => ({
      session_id: target === 'kassa' ? null : target,
      product_id: p.id,
      name: p.name,
      price: p.price,
      cost: p.cost,
      qty: cart[p.id],
    }));
    const { error } = await supabase.from('sale_items').insert(rows);
    setBusy(false);
    if (error) return setErr(errText(error.message));
    const t = targets.find((x) => x.id === target);
    await onDone((t?.label ?? '') + ': ' + azn(sum) + ' sifariş əlavə olundu');
  };

  return (
    <Modal title="Sifariş yaz" onClose={onClose} wide>
      <div className={label}>Hara yazılsın?</div>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {targets.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTarget(t.id)}
            className={'min-h-[44px] flex-none rounded-xl border px-3 text-[14px] font-semibold ' + (target === t.id ? 'border-neon-cyan bg-neon-cyan/15' : 'border-white/10 bg-white/5 text-white/70')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {products.length === 0 ? (
        <p className="mt-6 rounded-xl bg-white/5 p-4 text-white/70">Əvvəlcə "Menyu" bölməsində məhsul əlavə edin.</p>
      ) : (
        <>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <input className={input} placeholder="Məhsul axtar…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Məhsul axtar" />
          </div>
          <div className="no-scrollbar -mx-1 mt-2 flex gap-2 overflow-x-auto px-1 pb-1">
            {[{ id: 'all' as const, title: 'Hamısı' }, ...categories].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCat(c.id)}
                className={'min-h-[40px] flex-none rounded-lg px-3 text-[13px] font-bold ' + (cat === c.id ? 'bg-white text-ink' : 'bg-white/5 text-white/60')}
              >
                {c.title}
              </button>
            ))}
          </div>
          <ul className="mt-3 divide-y divide-white/10">
            {list.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <div className="truncate font-semibold">{p.name}</div>
                  <div className="text-[13px] text-white/50">{catTitle(p.category)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="whitespace-nowrap tabular-nums text-white/80">{azn(p.price)}</span>
                  <button type="button" className="h-10 w-10 rounded-lg bg-white/5 text-xl" onClick={() => setQty(p.id, -1)} aria-label={p.name + ' azalt'}>
                    −
                  </button>
                  <span className="w-6 text-center font-bold tabular-nums">{cart[p.id] ?? 0}</span>
                  <button type="button" className="h-10 w-10 rounded-lg bg-neon-cyan/20 text-xl text-neon-cyan" onClick={() => setQty(p.id, 1)} aria-label={p.name + ' artır'}>
                    +
                  </button>
                </div>
              </li>
            ))}
            {list.length === 0 && <li className="py-6 text-center text-white/50">Heç nə tapılmadı</li>}
          </ul>
        </>
      )}

      {err && <p className="mt-3 text-[14px] text-neon-red">{err}</p>}
      <div className="sticky bottom-0 mt-4 flex items-center justify-between gap-3 border-t border-white/10 bg-night/90 py-3">
        <div>
          <div className="text-[13px] text-white/50">{chosen.reduce((a, p) => a + cart[p.id], 0)} məhsul</div>
          <div className="text-xl font-bold tabular-nums">{azn(sum)}</div>
        </div>
        <button type="button" disabled={busy || !chosen.length} className={btnPrimary} onClick={save}>
          {busy ? 'Yazılır…' : 'Sifarişi əlavə et'}
        </button>
      </div>
    </Modal>
  );
}

// ═════════ Unudulmuş (artıq bitmiş) seansı sonradan yazmaq ═════════
type PastProps = {
  stations: Station[];
  rates: Record<Console, number>;
  products: DbProduct[];
  onClose: () => void;
  onDone: (msg: string) => Promise<void>;
};

function PastSessionModal({ stations, rates, products, onClose, onDone }: PastProps) {
  const [stationId, setStationId] = useState(stations[0]?.id ?? '');
  const st = stations.find((s) => s.id === stationId);
  const [consoleType, setConsoleType] = useState<Console>(st?.console ?? 'PS4');
  const [startAt, setStartAt] = useState(() => minutesAgo(90));
  const [endAt, setEndAt] = useState(() => minutesAgo(30));
  const [customer, setCustomer] = useState('');
  const [discount, setDiscount] = useState('');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const sec = (new Date(endAt).getTime() - new Date(startAt).getTime()) / 1000;
  const valid = startAt && endAt && sec > 0 && new Date(endAt).getTime() <= Date.now() + 60000;
  const tCost = valid ? timeCost(sec, rates[consoleType]) : 0;
  const chosen = products.filter((p) => cart[p.id]);
  const iSum = chosen.reduce((a, p) => a + p.price * cart[p.id], 0);
  const disc = Math.max(0, num(discount.replace(',', '.')));
  const list = products.filter((p) => p.available && p.name.toLowerCase().includes(q.trim().toLowerCase()));
  const setQty = (id: string, d: number) =>
    setCart((c) => {
      const n = Math.max(0, (c[id] ?? 0) + d);
      const next = { ...c };
      if (n) next[id] = n;
      else delete next[id];
      return next;
    });

  const save = async () => {
    if (!valid) return setErr('Bitmə vaxtı başlanğıcdan sonra olmalı və gələcəkdə olmamalıdır');
    setBusy(true);
    setErr('');
    const { data, error } = await supabase.rpc('add_past_session', {
      p_station: stationId,
      p_console: consoleType,
      p_started_at: new Date(startAt).toISOString(),
      p_ended_at: new Date(endAt).toISOString(),
      p_customer: customer,
      p_discount: disc,
      p_items: chosen.map((p) => ({ product_id: p.id, qty: cart[p.id] })),
    });
    setBusy(false);
    if (error) return setErr(errText(error.message));
    await onDone((st?.name ?? '') + ': unudulmuş seans yazıldı, ' + azn(num((data as GameSession).total)));
  };

  return (
    <Modal title="Unudulmuş seansı yaz" onClose={onClose} wide>
      <p className="text-[14px] text-white/60">Vaxtı başlatmağı unutduğunuz və artıq bitmiş oyunu buradan yazın. Hesab seçdiyiniz vaxtlara görə hesablanır və hesabata düşür.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="past-st">
            Masa / kabinet
          </label>
          <select
            id="past-st"
            className={input}
            value={stationId}
            onChange={(e) => {
              setStationId(e.target.value);
              const s = stations.find((x) => x.id === e.target.value);
              if (s) setConsoleType(s.console);
            }}
          >
            {stations.map((s) => (
              <option key={s.id} value={s.id} className="bg-night">
                {s.name} ({s.kind === 'kabinet' ? 'kabinet' : 'zal'})
              </option>
            ))}
          </select>
        </div>
        <div>
          <span className={label}>Konsol</span>
          <div className="grid grid-cols-3 gap-2">
            {CONSOLES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setConsoleType(c)}
                className={'min-h-[44px] rounded-xl border text-[14px] font-bold ' + (consoleType === c ? 'border-neon-cyan bg-neon-cyan/15' : 'border-white/10 bg-white/5 text-white/60')}
              >
                {c} · {azn(rates[c])}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className={label} htmlFor="past-start">
            Başladı
          </label>
          <input id="past-start" type="datetime-local" className={input} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="past-end">
            Bitdi
          </label>
          <input id="past-end" type="datetime-local" className={input} value={endAt} onChange={(e) => setEndAt(e.target.value)} />
        </div>
        <div className="sm:col-span-2">
          <input className={input} placeholder="Müştəri adı (istəyə bağlı)" value={customer} onChange={(e) => setCustomer(e.target.value)} aria-label="Müştəri adı" />
        </div>
      </div>

      <div className="mt-5">
        <div className={label}>Sifarişlər (istəyə bağlı)</div>
        {products.length === 0 ? (
          <p className="rounded-xl bg-white/5 p-3 text-[14px] text-white/60">Menyuda hələ məhsul yoxdur.</p>
        ) : (
          <>
            <input className={input} placeholder="Məhsul axtar…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Məhsul axtar" />
            <ul className="mt-2 max-h-64 divide-y divide-white/10 overflow-y-auto">
              {list.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold">{p.name}</div>
                    <div className="text-[13px] text-white/50">{azn(p.price)}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button type="button" className="h-10 w-10 rounded-lg bg-white/5 text-xl" onClick={() => setQty(p.id, -1)} aria-label={p.name + ' azalt'}>
                      −
                    </button>
                    <span className="w-6 text-center font-bold tabular-nums">{cart[p.id] ?? 0}</span>
                    <button type="button" className="h-10 w-10 rounded-lg bg-neon-cyan/20 text-xl text-neon-cyan" onClick={() => setQty(p.id, 1)} aria-label={p.name + ' artır'}>
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mt-4 space-y-2 text-[16px]">
        <Row k={'Oyun (' + (valid ? fmtHours(billMinutes(sec)) : '—') + ')'} v={azn(tCost)} />
        <Row k="Sifarişlər" v={azn(iSum)} />
        <div>
          <label className={label} htmlFor="past-disc">
            Endirim (₼, istəyə bağlı)
          </label>
          <input id="past-disc" className={input} inputMode="decimal" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </div>
        <div className="flex justify-between border-t border-white/15 pt-3 text-2xl font-bold">
          <span>Cəmi</span>
          <span className="tabular-nums">{azn(Math.max(0, tCost + iSum - disc))}</span>
        </div>
      </div>
      {err && <p className="mt-3 text-[14px] text-neon-red">{err}</p>}
      <button type="button" disabled={busy || !valid || !stationId} className={btnPrimary + ' mt-4 w-full'} onClick={save}>
        {busy ? 'Yazılır…' : 'Seansı yaz və hesabla'}
      </button>
    </Modal>
  );
}

// ═════════ Vaxtı dayandırmaq və hesabı bağlamaq ═════════
type StopProps = {
  session: GameSession;
  station?: Station;
  items: SaleItem[];
  now: number;
  onClose: () => void;
  onDone: (msg: string) => Promise<void>;
};

function StopModal({ session, station, items, now, onClose, onDone }: StopProps) {
  const [discount, setDiscount] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState<GameSession | null>(null);

  const sec = (now - new Date(session.started_at).getTime()) / 1000;
  const tCost = sessionTimeCost(session, sec);
  const iSum = items.reduce((a, i) => a + i.price * i.qty, 0);
  const disc = Math.max(0, num(discount.replace(',', '.')));
  const name = station?.name ?? session.station_id;

  const close = async () => {
    setBusy(true);
    setErr('');
    const { data, error } = await supabase.rpc('close_session', { p_id: session.id, p_discount: disc });
    setBusy(false);
    if (error) return setErr(errText(error.message));
    const r = data as GameSession;
    setResult(r);
    await onDone(name + ': hesab bağlandı, ' + azn(num(r.total)));
  };

  const cancel = async () => {
    if (!window.confirm(name + ' seansı tamamilə silinsin? Bu, hesabata düşməyəcək.')) return;
    setBusy(true);
    const { error } = await supabase.from('sessions').delete().eq('id', session.id);
    setBusy(false);
    if (error) return setErr(errText(error.message));
    await onDone(name + ': seans silindi');
    onClose();
  };

  if (result) {
    return (
      <Modal title={name + ' — çek'} onClose={onClose}>
        <div className="space-y-2 text-[16px]">
          <Row k="Başladı" v={fmtClock(result.started_at)} />
          <Row k="Bitdi" v={result.ended_at ? fmtClock(result.ended_at) : '—'} />
          <Row k="Müddət" v={fmtHours(num(result.minutes))} />
          <Row k={num(result.set_minutes) > 0 ? 'Əlavə vaxt' : 'Oyun (' + result.console + ', ' + azn(result.rate) + '/saat)'} v={azn(num(result.time_amount))} />
          <Row k="Sifarişlər" v={azn(num(result.items_amount))} />
          {num(result.discount) > 0 && <Row k="Endirim" v={'−' + azn(num(result.discount))} />}
          <div className="flex justify-between border-t border-white/15 pt-3 text-2xl font-bold">
            <span>Ödəniləcək</span>
            <span className="tabular-nums neon-cyan">{azn(num(result.total))}</span>
          </div>
        </div>
        <button type="button" className={btnPrimary + ' mt-5 w-full'} onClick={onClose}>
          Hazırdır
        </button>
      </Modal>
    );
  }

  return (
    <Modal title={name + ' — vaxtı dayandır'} onClose={onClose}>
      <div className="text-center">
        <div className="font-brand text-[40px] font-black tabular-nums neon-cyan">{fmtDur(sec)}</div>
        <div className="text-[14px] text-white/55">
          {fmtClock(session.started_at)}-dən · {session.console} · {azn(session.rate)}/saat
        </div>
      </div>
      <div className="mt-4 space-y-2 text-[16px]">
        <Row
          k={session.set_minutes > 0 ? 'Əlavə vaxt (set ' + fmtSetLen(session.set_minutes) + '-dan sonra)' : 'Oyun (' + billMinutes(sec) + ' dəq)'}
          v={azn(tCost)}
        />
        {items.map((i) => (
          <Row key={i.id} k={i.qty + ' × ' + i.name} v={azn(i.price * i.qty)} muted />
        ))}
        <Row k="Sifarişlər cəmi" v={azn(iSum)} />
        <div>
          <label className={label} htmlFor="stop-discount">
            Endirim (₼, istəyə bağlı)
          </label>
          <input id="stop-discount" className={input} inputMode="decimal" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </div>
        <div className="flex justify-between border-t border-white/15 pt-3 text-2xl font-bold">
          <span>Cəmi</span>
          <span className="tabular-nums">{azn(Math.max(0, tCost + iSum - disc))}</span>
        </div>
        <p className="text-[13px] text-white/45">Yekun məbləğ bağlananda serverin saatı ilə dəqiq hesablanır (hər başlanmış dəqiqə).</p>
      </div>
      {err && <p className="mt-3 text-[14px] text-neon-red">{err}</p>}
      <button type="button" disabled={busy} className={btnDanger + ' mt-4 w-full min-h-[52px] text-[17px]'} onClick={close}>
        {busy ? 'Hesablanır…' : '■ Dayandır və hesabı bağla'}
      </button>
      <button type="button" disabled={busy} className="mt-3 w-full py-2 text-[14px] text-white/45 underline-offset-4 hover:text-white hover:underline" onClick={cancel}>
        Səhvən başladılıb? Seansı sil
      </button>
    </Modal>
  );
}

function Row({ k, v, muted = false }: { k: string; v: string; muted?: boolean }) {
  return (
    <div className={'flex justify-between gap-3 ' + (muted ? 'text-[14px] text-white/55' : '')}>
      <span className="min-w-0">{k}</span>
      <span className="whitespace-nowrap tabular-nums">{v}</span>
    </div>
  );
}

// ═════════ Menyu idarəsi ═════════
function ProductsAdmin({ products, reload, notify }: { products: DbProduct[]; reload: () => Promise<void>; notify: (m: string) => void }) {
  const [cat, setCat] = useState<CategoryId | 'all'>('all');
  const [editing, setEditing] = useState<DbProduct | 'new' | null>(null);
  const list = products.filter((p) => cat === 'all' || p.category === cat);

  const toggle = async (p: DbProduct) => {
    const { error } = await supabase.from('products').update({ available: !p.available }).eq('id', p.id);
    if (error) notify(errText(error.message));
    await reload();
  };
  const remove = async (p: DbProduct) => {
    if (!window.confirm(p.name + ' menyudan silinsin?')) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) notify(errText(error.message));
    else notify(p.name + ' silindi');
    await reload();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold">Menyu məhsulları</h2>
        <button type="button" className={btnPrimary} onClick={() => setEditing('new')}>
          + Yeni məhsul
        </button>
      </div>
      <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {[{ id: 'all' as const, title: 'Hamısı' }, ...categories].map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={'min-h-[40px] flex-none rounded-lg px-3 text-[13px] font-bold ' + (cat === c.id ? 'bg-white text-ink' : 'bg-white/5 text-white/60')}
          >
            {c.title} ({c.id === 'all' ? products.length : products.filter((p) => p.category === c.id).length})
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="glass mt-4 rounded-2xl p-8 text-center text-white/60">Bu bölmədə hələ məhsul yoxdur. "+ Yeni məhsul" ilə əlavə edin.</div>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {list.map((p) => {
            const profit = p.price - p.cost;
            return (
              <li key={p.id} className={'glass flex gap-3 rounded-2xl p-3 ' + (p.available ? '' : 'opacity-60')}>
                <div className="h-20 w-20 flex-none overflow-hidden rounded-xl bg-white/5">
                  {p.image_url ? <img src={p.image_url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[12px] text-white/30">şəkil yox</div>}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate font-bold">{p.name}</div>
                      <div className="text-[13px] text-white/50">
                        {catTitle(p.category)}
                        {num(p.set_minutes) > 0 ? ' · ' + (p.set_console ?? '') + ' ' + fmtSetLen(num(p.set_minutes)) : ''}
                      </div>
                    </div>
                    <div className="whitespace-nowrap text-right font-bold tabular-nums">{azn(p.price)}</div>
                  </div>
                  <div className="mt-1 text-[13px] text-white/55">
                    Maya {azn(p.cost)} · Qazanc <span className={profit >= 0 ? 'text-neon-cyan' : 'text-neon-red'}>{azn(profit)}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button type="button" className="min-h-[36px] rounded-lg bg-white/5 px-3 text-[13px] font-semibold" onClick={() => setEditing(p)}>
                      Redaktə
                    </button>
                    <button type="button" className="min-h-[36px] rounded-lg bg-white/5 px-3 text-[13px] font-semibold" onClick={() => toggle(p)}>
                      {p.available ? 'Bitib et' : 'Satışa qaytar'}
                    </button>
                    <button type="button" className="min-h-[36px] rounded-lg bg-neon-red/15 px-3 text-[13px] font-semibold text-white" onClick={() => remove(p)}>
                      Sil
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AnimatePresence>
        {editing && (
          <ProductForm
            key="form"
            product={editing === 'new' ? null : editing}
            defaultCategory={cat === 'all' ? 'atisdirmaliqlar' : cat}
            onClose={() => setEditing(null)}
            onSaved={async (msg) => {
              setEditing(null);
              notify(msg);
              await reload();
            }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

type FormProps = {
  product: DbProduct | null;
  defaultCategory: CategoryId;
  onClose: () => void;
  onSaved: (msg: string) => Promise<void>;
};

function ProductForm({ product, defaultCategory, onClose, onSaved }: FormProps) {
  const [f, setF] = useState({
    category: product?.category ?? defaultCategory,
    name: product?.name ?? '',
    price: product ? String(product.price) : '',
    cost: product ? String(product.cost) : '',
    description: product?.description ?? '',
    badge: product?.badge ?? '',
    available: product?.available ?? true,
    sort: product ? String(product.sort) : '0',
    image_url: product?.image_url ?? '',
    set_hours: product?.set_minutes ? String(product.set_minutes / 60) : '',
    set_console: (product?.set_console ?? 'PS5') as Console,
  });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState('');
  const set = (k: keyof typeof f, v: string | boolean) => setF((s) => ({ ...s, [k]: v }));
  const price = num(f.price.replace(',', '.'));
  const cost = num(f.cost.replace(',', '.'));

  const upload = async (file: File) => {
    setUploading(true);
    setErr('');
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = crypto.randomUUID() + '.' + ext;
    const { error } = await supabase.storage.from('menu').upload(path, file, { cacheControl: '31536000', upsert: false, contentType: file.type });
    setUploading(false);
    if (error) return setErr('Şəkil yüklənmədi: ' + errText(error.message));
    set('image_url', supabase.storage.from('menu').getPublicUrl(path).data.publicUrl);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Məhsulun adını yazın');
    if (price <= 0) return setErr('Satış qiymətini yazın');
    setBusy(true);
    setErr('');
    const row = {
      category: f.category,
      name: f.name.trim(),
      price,
      cost,
      description: f.description.trim() || null,
      badge: f.badge.trim() || null,
      available: f.available,
      sort: Math.round(num(f.sort)),
      image_url: f.image_url || null,
      set_minutes: f.category === 'setler' && num(f.set_hours.replace(',', '.')) > 0 ? Math.round(num(f.set_hours.replace(',', '.')) * 60) : null,
      set_console: f.category === 'setler' && num(f.set_hours.replace(',', '.')) > 0 ? f.set_console : null,
    };
    const { error } = product ? await supabase.from('products').update(row).eq('id', product.id) : await supabase.from('products').insert(row);
    setBusy(false);
    if (error) return setErr(errText(error.message));
    await onSaved(row.name + (product ? ' yeniləndi' : ' menyuya əlavə olundu'));
  };

  return (
    <Modal title={product ? 'Məhsulu redaktə et' : 'Yeni məhsul'} onClose={onClose}>
      <form onSubmit={save} className="space-y-3">
        <div>
          <label className={label} htmlFor="pf-cat">
            Kateqoriya
          </label>
          <select id="pf-cat" className={input} value={f.category} onChange={(e) => set('category', e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id} className="bg-night">
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="pf-name">
            Ad
          </label>
          <input id="pf-name" className={input} value={f.name} onChange={(e) => set('name', e.target.value)} required />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="pf-price">
              Satış qiyməti (₼)
            </label>
            <input id="pf-price" className={input} inputMode="decimal" value={f.price} onChange={(e) => set('price', e.target.value)} placeholder="0.00" />
          </div>
          <div>
            <label className={label} htmlFor="pf-cost">
              Maya dəyəri (₼)
            </label>
            <input id="pf-cost" className={input} inputMode="decimal" value={f.cost} onChange={(e) => set('cost', e.target.value)} placeholder="0.00" />
          </div>
        </div>
        {f.category === 'setler' && (
          <div className="rounded-xl border border-neon-violet/40 bg-neon-violet/10 p-3">
            <div className="text-[14px] font-bold">Set ayarı</div>
            <p className="mt-0.5 text-[13px] text-white/60">Set vaxtı yazsanız, masada bu seti seçəndə sayğac avtomatik başlayır. Vaxt bitəndən sonrası seçilən konsolun saatlıq tarifi ilə hesablanır.</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <label className={label} htmlFor="pf-seth">
                  Set vaxtı (saat)
                </label>
                <input id="pf-seth" className={input} inputMode="decimal" placeholder="məs. 2 və ya 1.5" value={f.set_hours} onChange={(e) => set('set_hours', e.target.value)} />
              </div>
              <div>
                <label className={label} htmlFor="pf-setc">
                  Konsol
                </label>
                <select id="pf-setc" className={input} value={f.set_console} onChange={(e) => set('set_console', e.target.value)}>
                  {CONSOLES.map((c) => (
                    <option key={c} value={c} className="bg-night">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
        <p className="text-[13px] text-white/50">
          Bir ədəddən qazanc: <span className={price - cost >= 0 ? 'text-neon-cyan' : 'text-neon-red'}>{azn(price - cost)}</span>. Maya müştərilərə göstərilmir.
        </p>
        <div>
          <label className={label} htmlFor="pf-desc">
            Qısa açıqlama (istəyə bağlı)
          </label>
          <input id="pf-desc" className={input} value={f.description} onChange={(e) => set('description', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="pf-badge">
              Nişan (məs. Yeni)
            </label>
            <input id="pf-badge" className={input} value={f.badge} onChange={(e) => set('badge', e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="pf-sort">
              Sıra nömrəsi
            </label>
            <input id="pf-sort" className={input} inputMode="numeric" value={f.sort} onChange={(e) => set('sort', e.target.value)} />
          </div>
        </div>
        <div>
          <span className={label}>Şəkil</span>
          <div className="flex items-center gap-3">
            <div className="h-20 w-20 flex-none overflow-hidden rounded-xl bg-white/5">
              {f.image_url ? <img src={f.image_url} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[12px] text-white/30">yoxdur</div>}
            </div>
            <div className="flex flex-col gap-2">
              <label className={btnGhost + ' cursor-pointer'}>
                {uploading ? 'Yüklənir…' : 'Şəkil seç'}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
              </label>
              {f.image_url && (
                <button type="button" className="text-left text-[13px] text-white/50 hover:text-white" onClick={() => set('image_url', '')}>
                  Şəkli sil
                </button>
              )}
            </div>
          </div>
        </div>
        <label className="flex min-h-[44px] items-center gap-3">
          <input type="checkbox" className="h-5 w-5 accent-[#3de8ff]" checked={f.available} onChange={(e) => set('available', e.target.checked)} />
          <span>Satışdadır (söndürsəniz menyuda "BİTİB" görünür)</span>
        </label>
        {err && <p className="text-[14px] text-neon-red">{err}</p>}
        <button type="submit" disabled={busy || uploading} className={btnPrimary + ' w-full'}>
          {busy ? 'Yadda saxlanır…' : 'Yadda saxla'}
        </button>
      </form>
    </Modal>
  );
}

// ═════════ Hesabat: dövriyyə, maya, qazanc ═════════
type RangeId = 'today' | 'yesterday' | 'week' | 'month' | 'lastmonth' | 'custom';

function rangeOf(id: RangeId, fromStr: string, toStr: string): [Date, Date] {
  const d0 = new Date();
  d0.setHours(0, 0, 0, 0);
  const add = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
  if (id === 'today') return [d0, add(d0, 1)];
  if (id === 'yesterday') return [add(d0, -1), d0];
  if (id === 'week') return [add(d0, -6), add(d0, 1)];
  if (id === 'month') return [new Date(d0.getFullYear(), d0.getMonth(), 1), add(d0, 1)];
  if (id === 'lastmonth') return [new Date(d0.getFullYear(), d0.getMonth() - 1, 1), new Date(d0.getFullYear(), d0.getMonth(), 1)];
  const f = fromStr ? new Date(fromStr + 'T00:00') : d0;
  const t = toStr ? add(new Date(toStr + 'T00:00'), 1) : add(d0, 1);
  return [f, t];
}

const isoDay = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());

function Reports({ stations, products, notify }: { stations: Station[]; products: DbProduct[]; notify: (m: string) => void }) {
  const [range, setRange] = useState<RangeId>('today');
  const [from, setFrom] = useState(isoDay(new Date()));
  const [to, setTo] = useState(isoDay(new Date()));
  const [data, setData] = useState<{ sessions: GameSession[]; items: SaleItem[] } | null>(null);
  const [err, setErr] = useState('');
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState<GameSession | null>(null);

  useEffect(() => {
    let alive = true;
    const [f, t] = rangeOf(range, from, to);
    setData(null);
    setErr('');
    (async () => {
      const se = await supabase.from('sessions').select('*').eq('status', 'closed').gte('ended_at', f.toISOString()).lt('ended_at', t.toISOString()).order('ended_at', { ascending: false });
      if (se.error) return alive && setErr(errText(se.error.message));
      const sessions = ((se.data ?? []) as GameSession[]).map((x) => ({ ...x, rate: num(x.rate), set_minutes: num(x.set_minutes) }));
      const items: SaleItem[] = [];
      const ids = sessions.map((s) => s.id);
      for (let i = 0; i < ids.length; i += 100) {
        const r = await supabase.from('sale_items').select('*').in('session_id', ids.slice(i, i + 100));
        items.push(...((r.data ?? []) as SaleItem[]));
      }
      const k = await supabase.from('sale_items').select('*').is('session_id', null).gte('created_at', f.toISOString()).lt('created_at', t.toISOString());
      items.push(...((k.data ?? []) as SaleItem[]));
      if (alive) setData({ sessions, items });
    })();
    return () => {
      alive = false;
    };
  }, [range, from, to, version]);

  const r = useMemo(() => {
    if (!data) return null;
    const { sessions, items } = data;
    const game = sessions.reduce((a, s) => a + num(s.time_amount), 0);
    const goods = items.reduce((a, i) => a + num(i.price) * i.qty, 0);
    const cost = items.reduce((a, i) => a + num(i.cost) * i.qty, 0);
    const discounts = sessions.reduce((a, s) => a + num(s.discount), 0);
    const turnover = game + goods - discounts;
    const minutes = sessions.reduce((a, s) => a + num(s.minutes), 0);
    const byStation = stations
      .map((st) => {
        const ss = sessions.filter((s) => s.station_id === st.id);
        return {
          st,
          count: ss.length,
          minutes: ss.reduce((a, s) => a + num(s.minutes), 0),
          game: ss.reduce((a, s) => a + num(s.time_amount), 0),
          total: ss.reduce((a, s) => a + num(s.total), 0),
        };
      })
      .filter((x) => x.count > 0)
      .sort((a, b) => b.total - a.total);
    const pm: Record<string, { name: string; qty: number; revenue: number; cost: number }> = {};
    for (const i of items) {
      const key = i.product_id ?? i.name;
      const e = (pm[key] ??= { name: i.name, qty: 0, revenue: 0, cost: 0 });
      e.qty += i.qty;
      e.revenue += num(i.price) * i.qty;
      e.cost += num(i.cost) * i.qty;
    }
    const byProduct = Object.values(pm).sort((a, b) => b.revenue - a.revenue);
    return { game, goods, cost, discounts, turnover, profit: turnover - cost, minutes, byStation, byProduct, count: sessions.length };
  }, [data, stations]);

  const presets: { id: RangeId; title: string }[] = [
    { id: 'today', title: 'Bu gün' },
    { id: 'yesterday', title: 'Dünən' },
    { id: 'week', title: 'Son 7 gün' },
    { id: 'month', title: 'Bu ay' },
    { id: 'lastmonth', title: 'Keçən ay' },
    { id: 'custom', title: 'Tarix seç' },
  ];
  const stName = (id: string) => stations.find((s) => s.id === id)?.name ?? id;

  return (
    <div>
      <h2 className="text-[22px] font-bold">Hesabat</h2>
      <div className="no-scrollbar -mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
        {presets.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setRange(p.id)}
            className={'min-h-[40px] flex-none rounded-lg px-3 text-[14px] font-bold ' + (range === p.id ? 'bg-white text-ink' : 'bg-white/5 text-white/60')}
          >
            {p.title}
          </button>
        ))}
      </div>
      {range === 'custom' && (
        <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="rep-from">
              Başlanğıc
            </label>
            <input id="rep-from" type="date" className={input} value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="rep-to">
              Son
            </label>
            <input id="rep-to" type="date" className={input} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
        </div>
      )}

      {err ? (
        <p className="mt-4 text-neon-red">{err}</p>
      ) : !r ? (
        <Spinner />
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat title="Ümumi dövriyyə" value={azn(r.turnover)} sub={r.count + ' seans · ' + fmtHours(r.minutes)} accent="#3de8ff" />
            <Stat title="Xalis qazanc" value={azn(r.profit)} sub="dövriyyə − maya" accent="#39d98a" />
            <Stat title="Maya dəyəri" value={azn(r.cost)} sub="satılan məhsulların" accent="#ff2d55" />
            <Stat title="Oyun gəliri" value={azn(r.game)} sub="PS saatları" accent="#9d5cff" />
            <Stat title="Məhsul satışı" value={azn(r.goods)} sub="bar və mətbəx" accent="#ff3ecf" />
            <Stat title="Endirimlər" value={azn(r.discounts)} accent="#4d7cff" />
          </div>

          <section className="mt-7">
            <h3 className="mb-3 text-lg font-bold">Masalar üzrə</h3>
            {r.byStation.length === 0 ? (
              <p className="text-white/50">Bu dövrdə bağlanmış seans yoxdur.</p>
            ) : (
              <div className="glass overflow-x-auto rounded-2xl">
                <table className="w-full min-w-[460px] text-[14px]">
                  <thead>
                    <tr className="text-left text-white/50">
                      <th className="px-4 py-3 font-semibold">Masa</th>
                      <th className="px-3 py-3 text-right font-semibold">Seans</th>
                      <th className="px-3 py-3 text-right font-semibold">Vaxt</th>
                      <th className="px-3 py-3 text-right font-semibold">Oyun</th>
                      <th className="px-4 py-3 text-right font-semibold">Cəmi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.byStation.map((x) => (
                      <tr key={x.st.id} className="border-t border-white/10">
                        <td className="px-4 py-2.5 font-semibold">{x.st.name}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{x.count}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{fmtHours(x.minutes)}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{azn(x.game)}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold tabular-nums">{azn(x.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="mt-7">
            <h3 className="mb-3 text-lg font-bold">Məhsullar üzrə</h3>
            {r.byProduct.length === 0 ? (
              <p className="text-white/50">Bu dövrdə məhsul satılmayıb.</p>
            ) : (
              <div className="glass overflow-x-auto rounded-2xl">
                <table className="w-full min-w-[460px] text-[14px]">
                  <thead>
                    <tr className="text-left text-white/50">
                      <th className="px-4 py-3 font-semibold">Məhsul</th>
                      <th className="px-3 py-3 text-right font-semibold">Say</th>
                      <th className="px-3 py-3 text-right font-semibold">Satış</th>
                      <th className="px-3 py-3 text-right font-semibold">Maya</th>
                      <th className="px-4 py-3 text-right font-semibold">Qazanc</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.byProduct.map((x) => (
                      <tr key={x.name} className="border-t border-white/10">
                        <td className="px-4 py-2.5 font-semibold">{x.name}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{x.qty}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{azn(x.revenue)}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{azn(x.cost)}</td>
                        <td className="whitespace-nowrap px-4 py-2.5 text-right font-bold tabular-nums">{azn(x.revenue - x.cost)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {data && data.sessions.length > 0 && (
            <section className="mt-7">
              <h3 className="mb-1 text-lg font-bold">Bağlanmış seanslar</h3>
              <p className="mb-3 text-[13px] text-white/50">Seansa basın: vaxtı, endirimi və sifarişləri dəyişin və ya seansı silin.</p>
              <ul className="glass divide-y divide-white/10 rounded-2xl">
                {data.sessions.slice(0, 200).map((s) => (
                  <li key={s.id}>
                    <button type="button" onClick={() => setEditing(s)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[14px] hover:bg-white/5">
                    <div className="min-w-0">
                      <div className="truncate font-semibold">
                        {stName(s.station_id)} · {s.console}
                        {s.customer ? ' · ' + s.customer : ''}
                      </div>
                      <div className="text-white/50">
                        {fmtDay(s.started_at)} {fmtClock(s.started_at)}–{s.ended_at ? fmtClock(s.ended_at) : ''} · {fmtHours(num(s.minutes))}
                      </div>
                    </div>
                    <span className="flex items-center gap-2 whitespace-nowrap font-bold tabular-nums">
                      {azn(num(s.total))} <span className="text-white/40">›</span>
                    </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data && data.items.some((i) => !i.session_id) && (
            <section className="mt-7">
              <h3 className="mb-1 text-lg font-bold">Masasız satışlar</h3>
              <p className="mb-3 text-[13px] text-white/50">Sayını, qiymətini dəyişin və ya silin.</p>
              <ul className="glass divide-y divide-white/10 rounded-2xl px-3">
                {data.items
                  .filter((i) => !i.session_id)
                  .map((i) => (
                    <ItemEditRow key={i.id} item={i} notify={notify} onChanged={() => setVersion((v) => v + 1)} showTime />
                  ))}
              </ul>
            </section>
          )}
        </>
      )}

      <AnimatePresence>
        {editing && (
          <SessionEditor
            key="edit"
            session={editing}
            station={stations.find((x) => x.id === editing.station_id)}
            products={products}
            notify={notify}
            onClose={() => setEditing(null)}
            onChanged={() => setVersion((v) => v + 1)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ═════════ Hesabatda satılmış məhsulu dəyişmək ═════════
function ItemEditRow({ item, notify, onChanged, showTime = false }: { item: SaleItem; notify: (m: string) => void; onChanged: () => void; showTime?: boolean }) {
  const [price, setPrice] = useState(String(num(item.price)));
  const [busy, setBusy] = useState(false);
  useEffect(() => setPrice(String(num(item.price))), [item.price]);

  const after = async () => {
    if (item.session_id) await supabase.rpc('recalc_session', { p_id: item.session_id });
    onChanged();
  };
  const setQty = async (q: number) => {
    if (q < 1) return remove();
    setBusy(true);
    const { error } = await supabase.from('sale_items').update({ qty: q }).eq('id', item.id);
    setBusy(false);
    if (error) return notify(errText(error.message));
    await after();
  };
  const savePrice = async () => {
    const v = num(price.replace(',', '.'));
    if (v < 0 || v === num(item.price)) return setPrice(String(num(item.price)));
    setBusy(true);
    const { error } = await supabase.from('sale_items').update({ price: v }).eq('id', item.id);
    setBusy(false);
    if (error) return notify(errText(error.message));
    await after();
  };
  const remove = async () => {
    if (!window.confirm(item.name + ' silinsin?')) return;
    setBusy(true);
    const { error } = await supabase.from('sale_items').delete().eq('id', item.id);
    setBusy(false);
    if (error) return notify(errText(error.message));
    notify(item.name + ' silindi');
    await after();
  };

  return (
    <li className={'flex flex-wrap items-center justify-between gap-2 py-2.5 ' + (busy ? 'opacity-50' : '')}>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{item.name}</div>
        {showTime && (
          <div className="text-[13px] text-white/45">
            {fmtDay(item.created_at)} {fmtClock(item.created_at)}
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <button type="button" disabled={busy} className="h-9 w-9 rounded-lg bg-white/5 text-lg" onClick={() => setQty(item.qty - 1)} aria-label={item.name + ' azalt'}>
          −
        </button>
        <span className="w-6 text-center font-bold tabular-nums">{item.qty}</span>
        <button type="button" disabled={busy} className="h-9 w-9 rounded-lg bg-white/5 text-lg" onClick={() => setQty(item.qty + 1)} aria-label={item.name + ' artır'}>
          +
        </button>
        <input
          className="ml-1 h-9 w-20 rounded-lg border border-white/15 bg-white/5 px-2 text-right text-[15px] tabular-nums focus:border-neon-cyan focus:outline-none"
          inputMode="decimal"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          onBlur={savePrice}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          aria-label={item.name + ' qiyməti'}
        />
        <span className="text-white/50">₼</span>
        <button type="button" disabled={busy} className="ml-1 h-9 w-9 rounded-lg bg-neon-red/15 text-white" onClick={remove} aria-label={item.name + ' sil'}>
          ×
        </button>
      </div>
    </li>
  );
}

// ═════════ Bağlanmış seansı redaktə etmək ═════════
type EditorProps = {
  session: GameSession;
  station?: Station;
  products: DbProduct[];
  notify: (m: string) => void;
  onClose: () => void;
  onChanged: () => void;
};

function SessionEditor({ session, station, products, notify, onClose, onChanged }: EditorProps) {
  const [s, setS] = useState<GameSession>(session);
  const [items, setItems] = useState<SaleItem[] | null>(null);
  const [startAt, setStartAt] = useState(toLocalInput(new Date(session.started_at)));
  const [endAt, setEndAt] = useState(session.ended_at ? toLocalInput(new Date(session.ended_at)) : toLocalInput(new Date()));
  const [discount, setDiscount] = useState(String(num(session.discount)));
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const name = station?.name ?? s.station_id;

  const loadItems = useCallback(async () => {
    const { data } = await supabase.from('sale_items').select('*').eq('session_id', session.id).order('created_at');
    setItems(((data ?? []) as SaleItem[]).map((i) => ({ ...i, price: num(i.price), cost: num(i.cost) })));
  }, [session.id]);

  const refresh = useCallback(async () => {
    const { data } = await supabase.from('sessions').select('*').eq('id', session.id).single();
    if (data) setS({ ...(data as GameSession), rate: num(data.rate), set_minutes: num(data.set_minutes) });
    await loadItems();
    onChanged();
  }, [session.id, loadItems, onChanged]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const saveTimes = async () => {
    setErr('');
    if (new Date(endAt).getTime() <= new Date(startAt).getTime()) return setErr('Bitmə vaxtı başlanğıcdan sonra olmalıdır');
    setBusy(true);
    const { error } = await supabase.rpc('update_closed_session', {
      p_id: s.id,
      p_started_at: new Date(startAt).toISOString(),
      p_ended_at: new Date(endAt).toISOString(),
      p_discount: Math.max(0, num(discount.replace(',', '.'))),
    });
    setBusy(false);
    if (error) return setErr(errText(error.message));
    notify(name + ': seans yeniləndi');
    await refresh();
  };

  const addProduct = async (p: DbProduct) => {
    setBusy(true);
    const { error } = await supabase.from('sale_items').insert({ session_id: s.id, product_id: p.id, name: p.name, price: p.price, cost: p.cost, qty: 1, created_at: s.ended_at ?? undefined });
    if (!error) await supabase.rpc('recalc_session', { p_id: s.id });
    setBusy(false);
    if (error) return notify(errText(error.message));
    notify(p.name + ' əlavə olundu');
    setQ('');
    await refresh();
  };

  const removeSession = async () => {
    if (!window.confirm(name + ' seansı və onun bütün sifarişləri silinsin? Bu, hesabatdan da çıxacaq.')) return;
    setBusy(true);
    const { error } = await supabase.from('sessions').delete().eq('id', s.id);
    setBusy(false);
    if (error) return setErr(errText(error.message));
    notify(name + ': seans silindi');
    onChanged();
    onClose();
  };

  const found = q.trim() ? products.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8) : [];

  return (
    <Modal title={name + ' — seansı redaktə et'} onClose={onClose} wide>
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className={label} htmlFor="ed-start">
            Başladı
          </label>
          <input id="ed-start" type="datetime-local" className={input} value={startAt} onChange={(e) => setStartAt(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="ed-end">
            Bitdi
          </label>
          <input id="ed-end" type="datetime-local" className={input} value={endAt} onChange={(e) => setEndAt(e.target.value)} />
        </div>
        <div>
          <label className={label} htmlFor="ed-disc">
            Endirim (₼)
          </label>
          <input id="ed-disc" className={input} inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </div>
      </div>
      <button type="button" disabled={busy} className={btnGhost + ' mt-3'} onClick={saveTimes}>
        Vaxtı və endirimi yadda saxla
      </button>

      <h3 className="mt-6 text-[16px] font-bold">Sifarişlər</h3>
      {items === null ? (
        <Spinner />
      ) : items.length === 0 ? (
        <p className="mt-2 text-[14px] text-white/50">Bu seansda sifariş yoxdur.</p>
      ) : (
        <ul className="mt-1 divide-y divide-white/10">
          {items.map((i) => (
            <ItemEditRow key={i.id} item={i} notify={notify} onChanged={refresh} />
          ))}
        </ul>
      )}
      <div className="mt-3">
        <input className={input} placeholder="Məhsul əlavə et: adını yazın…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Məhsul əlavə et" />
        {found.length > 0 && (
          <ul className="mt-1 divide-y divide-white/10 rounded-xl bg-white/5">
            {found.map((p) => (
              <li key={p.id}>
                <button type="button" disabled={busy} className="flex w-full justify-between gap-3 px-3 py-2.5 text-left hover:bg-white/5" onClick={() => addProduct(p)}>
                  <span className="truncate">+ {p.name}</span>
                  <span className="whitespace-nowrap tabular-nums text-white/70">{azn(p.price)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 space-y-2 rounded-2xl bg-white/5 p-4 text-[15px]">
        <Row k="Müddət" v={fmtHours(num(s.minutes))} />
        <Row k={s.set_minutes > 0 ? 'Əlavə vaxt' : 'Oyun (' + s.console + ')'} v={azn(num(s.time_amount))} />
        <Row k="Sifarişlər" v={azn(num(s.items_amount))} />
        {num(s.discount) > 0 && <Row k="Endirim" v={'−' + azn(num(s.discount))} />}
        <div className="flex justify-between border-t border-white/15 pt-2 text-xl font-bold">
          <span>Cəmi</span>
          <span className="tabular-nums">{azn(num(s.total))}</span>
        </div>
      </div>
      {err && <p className="mt-3 text-[14px] text-neon-red">{err}</p>}
      <button type="button" disabled={busy} className={btnDanger + ' mt-4 w-full'} onClick={removeSession}>
        Seansı tamamilə sil
      </button>
    </Modal>
  );
}

// ═════════ Ayarlar ═════════
function Settings({ stations, rates, reload, notify }: { stations: Station[]; rates: Record<Console, number>; reload: () => Promise<void>; notify: (m: string) => void }) {
  const [vals, setVals] = useState<Record<Console, string>>({ PS3: String(rates.PS3), PS4: String(rates.PS4), PS5: String(rates.PS5) });
  const [busy, setBusy] = useState(false);

  const saveRates = async () => {
    setBusy(true);
    for (const c of CONSOLES) {
      const v = num(vals[c].replace(',', '.'));
      if (v > 0 && v !== rates[c]) {
        const { error } = await supabase.from('rates').update({ price_per_hour: v }).eq('console', c);
        if (error) notify(errText(error.message));
      }
    }
    setBusy(false);
    notify('Tariflər yadda saxlandı');
    await reload();
  };

  const setConsole = async (st: Station, c: Console) => {
    const { error } = await supabase.from('stations').update({ console: c }).eq('id', st.id);
    if (error) notify(errText(error.message));
    else notify(st.name + ': ' + c);
    await reload();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="glass rounded-2xl p-5">
        <h2 className="text-lg font-bold">Saatlıq tariflər</h2>
        <p className="mt-1 text-[14px] text-white/55">Yeni tarif yalnız bundan sonra başlayan seanslara tətbiq olunur. Vaxt hər başlanmış dəqiqəyə görə hesablanır.</p>
        <div className="mt-4 grid grid-cols-3 gap-3">
          {CONSOLES.map((c) => (
            <div key={c}>
              <label className={label} htmlFor={'rate-' + c}>
                {c} (₼/saat)
              </label>
              <input id={'rate-' + c} className={input} inputMode="decimal" value={vals[c]} onChange={(e) => setVals((v) => ({ ...v, [c]: e.target.value }))} />
            </div>
          ))}
        </div>
        <button type="button" disabled={busy} className={btnPrimary + ' mt-4'} onClick={saveRates}>
          Yadda saxla
        </button>
      </section>

      <section className="glass rounded-2xl p-5">
        <h2 className="text-lg font-bold">Masalardakı konsollar</h2>
        <p className="mt-1 text-[14px] text-white/55">Başlatanda hər dəfə dəyişmək olar; burada hər masanın əsas konsolunu seçin.</p>
        <ul className="mt-3 divide-y divide-white/10">
          {stations.map((st) => (
            <li key={st.id} className="flex items-center justify-between gap-3 py-2">
              <span className="font-semibold">
                {st.name} <span className="text-[13px] font-normal text-white/45">{st.kind === 'kabinet' ? 'kabinet' : 'zal'}</span>
              </span>
              <select className={input + ' w-28'} value={st.console} onChange={(e) => setConsole(st, e.target.value as Console)} aria-label={st.name + ' konsolu'}>
                {CONSOLES.map((c) => (
                  <option key={c} value={c} className="bg-night">
                    {c}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </section>

      <section className="glass rounded-2xl p-5 lg:col-span-2">
        <h2 className="text-lg font-bold">Hesab</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <a href="#" className={btnGhost}>
            Menyuya bax
          </a>
          <button type="button" className={btnDanger} onClick={() => supabase.auth.signOut()}>
            Çıxış
          </button>
        </div>
      </section>
    </div>
  );
}

import { React, T, createRoot } from '../shared/runtime.js';
import { DialRoot, useDialKitController } from 'dialkit';
import 'dialkit/styles.css';
import './proto.css';
import { Home } from '../shared/home.js';
import { Landing } from './landing.js';
import { Tool } from './tool.js';
import { AllTools } from '../shared/alltools.js';
import { Checkout, Success, checkoutLegal } from './checkout.js';

const h = React.createElement;

/* Прототип воронки подключения MPSTATS.
   Вся воронка — один полноэкранный Dialog, экраны сменяются как шаги (prop step):
   по гайду ориджинейшена текущий шаг уходит на 16 влево, следующий приезжает с 32 справа.
   Открытие и закрытие самого диалога — шторкой снизу с затемнением главной (screens/proto.css).
   Экран воронки — запись в стеке: { name, ...параметры }. «Назад» снимает верхнюю запись,
   «Закрыть» закрывает диалог. Состояние connected живёт в памяти и сбрасывается перезагрузкой. */
function App() {
  /* Одна плоская панель DialKit без аккордеонов. Недоступные при текущих значениях опции скрыты:
     — «Режим»: демо / реальный магазин;
     — «Магазин»: в демо — «Добавьте магазин» и «Подключаем магазин», в реальном — ошибка или «Магазин добавлен»;
     — «Себестоимость» и «Токен устарел» — только когда магазин добавлен (реальный магазин);
     — «Тариф подключен» — всегда; он же источник состояния «подключено» для всей главной. */
  const MODES = [{ value: 'demo', label: 'Демо' }, { value: 'real', label: 'Реальный магазин' }];
  const SHOP_DEMO = [{ value: 'add', label: 'Добавьте магазин' }, { value: 'connecting', label: 'Подключаем магазин' }];
  const SHOP_REAL = [{ value: 'added', label: 'Магазин добавлен' }, { value: 'error', label: 'Ошибка добавления' }];
  const COST = [{ value: 'cost', label: 'Добавьте себестоимость' }, { value: 'errorAll', label: 'Ошибка: все товары' }, { value: 'errorSome', label: 'Ошибка: часть товаров' }, { value: 'done', label: 'Добавлена' }];
  const [cfg, setCfg] = React.useState({ real: false, shopOk: false });
  const dial = useDialKitController('Настройки', {
    'Режим': { type: 'select', options: MODES, default: 'demo' },
    'Магазин': { type: 'select', options: cfg.real ? SHOP_REAL : SHOP_DEMO, default: cfg.real ? 'added' : 'add' },
    ...(cfg.shopOk ? { 'Себестоимость': { type: 'select', options: COST, default: 'cost' }, 'Токен устарел': false } : {}),
    'Тариф подключен': false
  }, { id: 'seller-settings-v3', defaultCollapsed: false });
  const settings = dial.values;
  const demo = settings['Режим'] !== 'real';
  const shopValues = (demo ? SHOP_DEMO : SHOP_REAL).map(o => o.value);
  const shop = shopValues.includes(settings['Магазин']) ? settings['Магазин'] : shopValues[0];
  const shopOk = !demo && shop === 'added';
  /* Варианты опций зависят от режима и магазина: подтягиваем конфиг панели после смены */
  React.useEffect(() => { if (cfg.real !== !demo || cfg.shopOk !== shopOk) setCfg({ real: !demo, shopOk }); }, [demo, shopOk, cfg.real, cfg.shopOk]);
  const costStep = shopOk ? (COST.some(o => o.value === settings['Себестоимость']) ? settings['Себестоимость'] : 'cost') : null;
  /* Шаг чеклиста «Начало работы»; null — блок скрыт (себестоимость добавлена) */
  const onboarding = demo ? shop : shop === 'error' ? 'shopError' : costStep === 'done' ? null : costStep === 'cost' ? 'cost' : costStep === 'errorAll' ? 'costErrorAll' : 'costErrorSome';
  const tokenExpired = shopOk && settings['Токен устарел'] === true;
  const connected = settings['Тариф подключен'] === true;
  const [stack, setStack] = React.useState([]);
  const [session, setSession] = React.useState(0);
  const [busy, setBusy] = React.useState(false);
  /* Тултип у бейджа «mpstats подключен»: показывается после закрытия результирующего экрана */
  const [tipOpen, setTipOpen] = React.useState(false);
  const justConnected = React.useRef(false);
  const direction = React.useRef('forward');
  const lastTop = React.useRef(null);

  /* Dialog сам сбрасывает прокрутку при смене шага; запоминаем позицию и возвращаем при «Назад» */
  const scrolls = React.useRef([]);
  const restore = React.useRef(null);
  const scroller = () => document.querySelector('.proto-funnel');
  const push = s => {
    direction.current = 'forward';
    const el = scroller();
    scrolls.current.push(el ? el.scrollTop : 0);
    if (el) el.style.setProperty('--proto-from', el.scrollTop + 'px');
    setStack(st => [...st, s]);
  };
  const back = () => {
    direction.current = 'back';
    restore.current = scrolls.current.pop() || 0;
    /* Уходящий шаг остаётся на глазах: сдвиг = прокрутка до перехода минус прокрутка после */
    const el = scroller();
    if (el) el.style.setProperty('--proto-from', (el.scrollTop - restore.current) + 'px');
    setStack(st => st.slice(0, -1));
  };
  const close = () => {
    scrolls.current = []; setStack([]); setBusy(false);
    /* Закрыли результирующий экран нового Селлера — показываем тултип у бейджа */
    if (justConnected.current) { justConnected.current = false; setTipOpen(true); }
  };
  const open = ctx => { scrolls.current = []; setSession(n => n + 1); direction.current = 'forward'; setStack([{ name: 'landing', ctx: typeof ctx === 'string' ? ctx : undefined }]); };
  const connect = () => {
    setBusy(true);
    setTimeout(() => { setBusy(false); dial.setValue('Тариф подключен', true); justConnected.current = true; push({ name: 'success' }); }, 700);
  };

  React.useLayoutEffect(() => {
    if (restore.current == null) return;
    const el = scroller();
    if (el) el.scrollTop = restore.current;
    restore.current = null;
  }, [stack]);

  const top = stack[stack.length - 1];
  if (top) lastTop.current = top;
  /* При закрытии диалог доигрывает выезд вниз с тем же содержимым */
  const shown = top || lastTop.current;

  let body = null;
  let extra = {};
  if (shown && shown.name === 'landing') {
    body = h(Landing, { variant: 'new', ctx: shown.ctx, onOpenTool: id => push({ name: 'tool', id }), onConnect: () => push({ name: 'checkout' }) });
  } else if (shown && shown.name === 'alltools') {
    body = h(AllTools);
    extra = { closePosition: 'right' };
  } else if (shown && shown.name === 'tool') {
    body = h(Tool, { id: shown.id, onDone: back });
    extra = { onBack: back };
  } else if (shown && shown.name === 'checkout') {
    const cta = 'Подключить';
    body = h(Checkout, { variant: 'new' });
    extra = { onBack: back, actions: [{ label: cta, onClick: connect, loading: busy }], legalPosition: 'right', legal: checkoutLegal(cta) };
  } else if (shown && shown.name === 'success') {
    const toTop = () => { window.scrollTo(0, 0); document.scrollingElement && (document.scrollingElement.scrollTop = 0); };
    body = h(Success, { variant: 'new', onHome: () => { close(); toTop(); } });
  }

  return h(React.Fragment, null,
    h(Home, { demo, tokenExpired, onboarding, connected, onTariffs: () => { window.location.href = '../tariffs/'; }, open, tipOpen, onTipClose: () => setTipOpen(false), onAllTools: () => { setSession(n => n + 1); direction.current = 'forward'; setStack([{ name: 'alltools' }]); } }),
    shown && h(T.Dialog, Object.assign({
      key: session, open: stack.length > 0, fullscreen: true, closePosition: 'right', dismissible: false,
      className: `proto-funnel${shown && shown.name === 'tool' ? ' proto-funnel--tool' : ''}${shown && shown.name === 'alltools' ? ' proto-funnel--alltools' : ''}`, onClose: close,
      step: shown.name + (shown.id || ''), stepDirection: direction.current
    }, extra), body),
    h(DialRoot, { position: 'bottom-right', theme: 'dark', defaultOpen: true, productionEnabled: true }));
}

/* Вход по паролю: после верного ввода на 15 минут запоминаем время в localStorage и пароль не спрашиваем.
   Это защита от случайного просмотра, а не настоящая авторизация: пароль лежит в коде страницы. */
const PASSWORD = '777';
const PASS_KEY = 'seller-proto-unlocked-at';  /* общий ключ: пароль, введённый на одной странице, действует на обеих */
const PASS_TTL = 15 * 60 * 1000;
const isUnlocked = () => {
  try { return Date.now() - Number(localStorage.getItem(PASS_KEY)) < PASS_TTL; } catch (e) { return false; }
};

function PasswordGate({ children }) {
  const [ok, setOk] = React.useState(isUnlocked);
  const [value, setValue] = React.useState('');
  const [error, setError] = React.useState(false);
  if (ok) return children;
  const submit = e => {
    e.preventDefault();
    if (value === PASSWORD) {
      try { localStorage.setItem(PASS_KEY, String(Date.now())); } catch (err) { /* без хранилища спросим снова при перезагрузке */ }
      setOk(true);
    } else setError(true);
  };
  return h('form', { onSubmit: submit, style: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, boxSizing: 'border-box' } },
    h('div', { style: { width: 320, display: 'flex', flexDirection: 'column', gap: 16 } },
      h('h1', { className: 'tui-heading-5', style: { margin: 0 } }, 'Введите пароль'),
      h(T.InputPassword, { size: 'l', value, error: error ? 'Неверный пароль' : undefined, onChange: v => { setValue(v); setError(false); }, inputProps: { autoFocus: true } }),
      h(T.Button, { type: 'submit', size: 'l', block: true }, 'Войти')));
}

createRoot(document.getElementById('root')).render(h(PasswordGate, null, h(App)));

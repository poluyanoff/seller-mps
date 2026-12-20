import { React, ReactDOM, createRoot, T } from './runtime.js';
import { DialRoot, useDialKitController } from 'dialkit';
import 'dialkit/styles.css';
const h = React.createElement;

const MONTHS = [
  { months: 1, discount: 0, label: '1 месяц' },
  { months: 3, discount: 10, label: '3 месяца' },
  { months: 6, discount: 15, label: '6 месяцев' },
  { months: 12, discount: 20, label: '12 месяцев' },
];

const IU_DISCOUNT = 20;

const PLANS = [
  {
    title: 'Базовый',
    subtitle: 'Старт продаж и тестирование гипотез',
    base: 12990,
    offerAvailable: true,
    benefits: [
      { text: 'Доступны все модули' },
      { text: 'Доступ к API', hint: 'API для выгрузки данных и интеграций' },
      { text: 'Кабинеты: 1 WB и 1 Ozon.', rest: 'До 5 — за дополнительную плату' },
      { text: 'До 3 сотрудников —', rest: 'за дополнительную плату' },
      { text: 'Персональный менеджер', off: true },
      { text: 'Увеличение лимитов —', rest: 'за дополнительную плату', off: true },
    ],
  },
  {
    title: 'Бизнес',
    subtitle: 'Прогнозируемый рост продаж',
    base: 29990,
    benefits: [
      { text: 'Доступны все модули' },
      { text: 'Доступ к API', hint: 'API для выгрузки данных и интеграций' },
      { text: 'Кабинеты: до 5 WB и 5 Ozon.', rest: 'До 8 — за дополнительную плату' },
      { text: 'До 3 сотрудников — бесплатно.', rest: 'Больше — за дополнительную плату' },
      { text: 'Персональный менеджер' },
      { text: 'Увеличение лимитов —', rest: 'за дополнительную плату' },
    ],
  },
  {
    title: 'Корпоративный',
    subtitle: 'Работа в команде',
    base: 69990,
    benefits: [
      { text: 'Доступны все модули' },
      { text: 'Доступ к API', hint: 'API для выгрузки данных и интеграций' },
      { text: 'Кабинеты: до 10 WB и 10 Ozon.', rest: 'Больше — за дополнительную плату' },
      { text: 'До 10 сотрудников — бесплатно.', rest: 'Больше — за дополнительную плату' },
      { text: 'Персональный менеджер' },
      { text: 'Увеличение лимитов —', rest: 'за дополнительную плату' },
    ],
  },
];

const money = (value) => `${value.toLocaleString('ru-RU')} ₽`;
const monthsLabel = (months) => (months === 3 ? 'месяца' : 'месяцев');
const params = new URLSearchParams(window.location.search);

const OFFER_OPTIONS = [
  { value: 'off', label: 'Выкл' },
  { value: 'trial', label: '14 дней' },
  { value: 'half', label: '50%' },
];
const HALF_DISCOUNT = 50;
const HALF_TEXT = `−${HALF_DISCOUNT}% на первую покупку`;
const IU_TEXT = `−${IU_DISCOUNT}% клиентам Т-Бизнеса`;
// Тексты тултипов бейджей в комбо — те же названия скидок, но без процента
const HALF_TIP = 'Скидка на первую покупку';
const IU_TIP = 'Скидка клиентам Т-Бизнеса';
// Бейджи скидок на карточке: зелёный — оффер 50% и триал, оранжевый — ИУ (макет 10766:92765)
const GREEN_BADGE = { appearance: 'accent-2', size: 'medium', background: 'var(--tui-status-positive)', color: 'var(--tui-text-primary-on-accent-2)' };
const ORANGE_BADGE = { appearance: 'accent-2', size: 'medium', background: 'var(--tui-chart-categorical-09)', color: 'var(--tui-text-primary-on-accent-2)' };

// Сегментед для вида оффера внутри панели DialKit. У DialKit сегментед есть только у тумблеров,
// а у списка вариантов — выпадашка (её прячет CSS в index.html), поэтому рисуем свой на его классах.
function OfferSegmented({ value, options, onChange }) {
  const [host, setHost] = React.useState(null);
  const [pill, setPill] = React.useState(null);
  const groupRef = React.useRef(null);

  React.useEffect(() => {
    const attach = () => {
      const row = document.querySelector('.dialkit-select-row');
      if (!row) return;
      let el = document.getElementById('offer-seg-host');
      if (!el) {
        el = document.createElement('div');
        el.id = 'offer-seg-host';
        el.className = 'dialkit-labeled-control';
      }
      if (el.nextElementSibling !== row) row.parentElement.insertBefore(el, row);
      setHost((prev) => (prev === el ? prev : el));
    };
    attach();
    const observer = new MutationObserver(attach);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const active = groupRef.current && groupRef.current.querySelector('[data-active="true"]');
    if (active) setPill({ left: active.offsetLeft, width: active.offsetWidth });
  }, [value, host]);

  if (!host) return null;
  return ReactDOM.createPortal(
    h(React.Fragment, null,
      h('span', { className: 'dialkit-labeled-control-label' }, 'Offer'),
      h('div', { className: 'dialkit-segmented', ref: groupRef, role: 'radiogroup', 'aria-label': 'Offer' },
        pill && h('div', {
          className: 'dialkit-segmented-pill',
          style: { left: pill.left, width: pill.width, transition: 'left 0.2s cubic-bezier(0.25, 1, 0.5, 1), width 0.2s cubic-bezier(0.25, 1, 0.5, 1)' },
        }),
        options.map((option) => h('button', {
          key: option.value,
          type: 'button',
          role: 'radio',
          className: 'dialkit-segmented-button',
          'data-active': String(value === option.value),
          'aria-checked': value === option.value,
          onClick: () => onChange(option.value),
        }, option.label)))),
    host);
}

function priceFor(plan, period, iu, offer) {
  const monthly = Math.round(plan.base * (1 - period.discount / 100));
  const withIu = iu ? Math.floor(monthly * (1 - IU_DISCOUNT / 100)) : monthly;
  const total = withIu * period.months;
  // Порядок скидок: цена тарифа → скидка за период → ИУ 20% → 50% на весь первый отрезок периода
  const firstTotal = Math.round(total * (1 - HALF_DISCOUNT / 100));
  return {
    monthly,
    withIu,
    total,
    firstTotal,
  };
}

function Benefit({ text, rest, hint, off }) {
  return h('div', {
    style: {
      display: 'flex',
      gap: 8,
      alignItems: 'flex-start',
      width: '100%',
    },
  },
    h('div', { style: { display: 'flex', paddingTop: 2, flex: '0 0 auto' } },
      h(T.Icon, {
        name: off ? 'cross-circle' : 'check-circle',
        set: 'small',
        size: 16,
        color: off ? 'var(--tui-background-neutral-4)' : 'var(--tui-background-accent-2)',
      })),
    h('div', {
      className: 'tui-ui-m',
      style: {
        flex: hint ? '0 1 auto' : '1 1 auto',
        minWidth: 0,
        color: off ? 'var(--tui-text-tertiary)' : 'var(--tui-text-primary)',
      },
    }, text, rest ? h(React.Fragment, null, h('br'), rest) : null),
    hint && h('div', { style: { flex: '0 0 auto', display: 'flex', paddingTop: 2 } },
      h(T.ButtonTooltip, { content: hint, size: 's' })));
}

function PlanCard({ plan, period, iu, offer, rko, highlight }) {
  const price = priceFor(plan, period, iu, offer);
  // Триал — только «Базовый» на 1 месяце; −50% на первую покупку — любой тариф и любой период
  const trialApplies = offer === 'trial' && plan.offerAvailable && period.months === 1;
  const badge = trialApplies ? '14 дней бесплатно от Т-Банка' : null;
  const half = offer === 'half';
  const { months } = period;
  // С оффером 50% крупная цена — сумма за первый отрезок периода (а не за месяц), зачёркнута сумма за период до скидок 50% и ИУ
  const bigPrice = half ? price.firstTotal : price.withIu;
  const bigLabel = half ? (months === 1 ? 'за первый месяц' : `за первые ${months} ${monthsLabel(months)}`) : 'в месяц';
  const strikePrice = half ? price.monthly * months : price.monthly;
  const caption = !half && months > 1 ? `Всего ${money(price.total)} за ${months} ${monthsLabel(months)}` : null;
  // Экономия: цена тарифа за период без скидок минус то, что платим за первый отрезок (с оффером 50% — уже со скидкой 50%)
  const saving = plan.base * months - (half ? price.firstTotal : price.total);

  return h('div', {
    style: {
      boxSizing: 'border-box',
      display: 'flex',
      flexDirection: 'column',
      flex: '1 1 0',
      minWidth: 0,
      background: 'var(--tui-background-base)',
      border: '1px solid var(--tui-border-normal-opaque)',
      borderRadius: 24,
      padding: '20px 24px 24px',
    },
  },
    h('div', { style: { display: 'flex', flexDirection: 'column', gap: 24, width: '100%' } },
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4, width: '100%' } },
        h('div', { style: { display: 'flex', alignItems: 'center', gap: 6 } },
          h('div', { className: 'tui-ui-l-bold', style: { color: 'var(--tui-text-primary)' } }, plan.title),
          badge && h(T.Badge, { appearance: 'accent-2', size: 'medium' }, badge)),
        h('div', { className: 'tui-body-m', style: { color: 'var(--tui-text-secondary)' } }, plan.subtitle)),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, width: '100%' } },
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: 0, width: '100%' } },
          (half || iu) && h('div', { className: 'tui-body-m', style: { display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' } },
            h('span', { style: { color: 'var(--tui-text-primary)', textDecoration: 'line-through' } }, money(strikePrice)),
            half && iu
              ? h('span', { style: { display: 'inline-flex', gap: 4 } },
                h(T.TooltipHost, { content: HALF_TIP }, h(T.Badge, GREEN_BADGE, `−${HALF_DISCOUNT}%`)),
                h(T.TooltipHost, { content: IU_TIP }, h(T.Badge, ORANGE_BADGE, `−${IU_DISCOUNT}%`)))
              : h('span', { style: { color: half ? 'var(--tui-text-positive)' : 'var(--tui-text-warning)' } }, half ? HALF_TEXT : IU_TEXT)),
          h('div', { style: { display: 'flex', flexWrap: 'wrap', columnGap: 4, alignItems: 'baseline' } },
            h('span', { className: 'tui-heading-3', style: { color: 'var(--tui-text-primary)', whiteSpace: 'nowrap' } }, money(bigPrice)),
            h('span', { className: 'tui-body-m', style: { color: 'var(--tui-text-secondary)', whiteSpace: 'nowrap' } }, bigLabel))),
        caption && h('div', { className: 'tui-body-m', style: { color: 'var(--tui-text-secondary)' } }, caption),
        saving > 0 && h('div', { style: { display: 'flex' } },
          h(T.Badge, { appearance: 'dark-text', size: 'medium' }, `Экономия ${money(saving)}`))),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, width: '100%' } },
        h(T.Button, {
          appearance: highlight ? 'primary' : 'secondary',
          size: 'm',
          style: { width: '100%' },
          onClick: () => {},
        }, 'Подключить бесплатно на 5 дней'),
        !rko && h('div', { style: { display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 8 } },
          h('span', { className: 'tui-ui-m', style: { color: 'var(--tui-text-primary)' } },
            'Нужен расчетный счет Т‑Бизнеса'),
          h(T.ButtonTooltip, {
            size: 's',
            content: h(React.Fragment, null, 'Сначала откроем счет для бизнеса.', h('br'), 'Это бесплатно'),
          }))),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: 16, width: '100%' } },
        plan.benefits.map((benefit, index) => h(Benefit, { key: index, ...benefit })),
        h('div', { style: { display: 'flex', height: 24, alignItems: 'center' } },
          h(T.Link, { onClick: () => {}, size: 'large' }, 'Подробности о тарифах и лимитах')))));
}

function App() {
  const [periodIndex, setPeriodIndex] = React.useState(Number(params.get('p') || 0));
  const period = MONTHS[periodIndex];
  const offerParam = params.get('offer');
  // «Есть РКО»: без расчётного счёта под кнопкой появляется подсказка про счёт, а ИУ −20% недоступно (переключатель скрыт)
  const [rkoCfg, setRkoCfg] = React.useState(params.get('rko') !== '0');
  const dial = useDialKitController('Тарифы', {
    offer: {
      type: 'select',
      options: OFFER_OPTIONS,
      default: offerParam === 'half' ? 'half' : (offerParam === 'trial' || offerParam === '1' ? 'trial' : 'off'),
    },
    ...(rkoCfg ? { 'ИУ': params.get('iu') === '1' } : {}),
    'Есть РКО': params.get('rko') !== '0',
  });
  const controls = dial.values;
  const offer = controls.offer;
  const rko = controls['Есть РКО'] !== false;
  const iu = rko && controls['ИУ'] === true;
  React.useEffect(() => { if (rko !== rkoCfg) setRkoCfg(rko); }, [rko, rkoCfg]);

  React.useEffect(() => {
    // Панель DialKit — служебный слой вне макета: не участвует в проверке ДС.
    let tries = 0;
    const timer = setInterval(() => {
      const panel = document.querySelector('.dialkit-root');
      if (panel) {
        panel.setAttribute('data-tui-check-ignore', '');
        clearInterval(timer);
      }
      if (++tries > 40) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, []);

  return h(React.Fragment, null,
    h(T.PageLayout, {
      layout: 'single',
      header: {
        brand: 'business',
        products: ['Селлер', 'Кассы и эквайринг', 'Бухгалтерия', 'Интернет-эквайринг', { label: 'Все сервисы', dropdown: true }],
        sections: false,
        activeProduct: 'Селлер',
        search: true,
        user: { name: 'Зеленоглазое такси' },
        back: true,
        backHref: '../main/',
        title: 'Тарифы MPSTATS',
        header: { action: { label: 'Подробности о сервисе', onClick: () => {} } },
      },
    },
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: 24, width: '100%', paddingTop: 7 } },
        h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
          h(T.Segmented, {
            size: 'm',
            shape: 'rounded',
            separators: false,
            items: MONTHS.map((item) => ({
              label: item.discount
                ? h(React.Fragment, null,
                    item.label,
                    h('span', { style: { display: 'inline-flex', marginLeft: 8, transform: 'translateY(-1.5px)' } },
                      h(T.Badge, { appearance: 'light-text', size: 'medium' }, `−${item.discount}%`)))
                : item.label,
            })),
            activeIndex: periodIndex,
            onChange: setPeriodIndex,
          })),
        /* вне ДС: карточка тарифа (plan-master) — у CardLarge нет обводки 1px и её набор отступов другой */
        h('div', { 'data-tui-check-ignore': true, style: { display: 'flex', gap: 24, width: '100%', alignItems: 'stretch' } },
          PLANS.map((plan, index) => h(PlanCard, {
            key: index,
            plan,
            period,
            iu,
            offer,
            rko,
            highlight: period.months === 1 && plan.title === 'Базовый',
          }))),
        h('div', { style: { display: 'flex', justifyContent: 'center', width: '100%' } },
          h('div', {
            className: 'tui-body-m',
            style: { color: 'var(--tui-text-tertiary)', textAlign: 'center' },
          },
            'Продолжая, вы соглашаетесь с условиями ',
            h(T.Link, { inline: true, onClick: () => {} }, 'оферты'),
            ' и ',
            h(T.Link, { inline: true, onClick: () => {} }, 'акции'))))),
    h(DialRoot, { position: 'bottom-right' }),
    h(OfferSegmented, {
      value: offer,
      options: OFFER_OPTIONS,
      onChange: (value) => dial.setValue('offer', value),
    }));
}

createRoot(document.getElementById('root')).render(h(App));

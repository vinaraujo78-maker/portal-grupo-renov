const one = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
function setOpen(button, open) {
  button.setAttribute('aria-expanded', String(open));
  const panel = document.getElementById(button.getAttribute('aria-controls'));
  if (panel.id === 'menu') panel.classList.toggle('open', open);
  else panel.hidden = !open;
}
for (const button of all('[aria-expanded]')) {
  button.addEventListener('click', () => setOpen(button, button.getAttribute('aria-expanded') !== 'true'));
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') for (const button of all('[aria-expanded="true"]')) {
    setOpen(button, false);
    button.focus();
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.chat')) setOpen(one('.fab'), false);
});
for (const button of all('[data-filter]')) button.addEventListener('click', () => {
  for (const item of all('[data-category]')) item.hidden = button.dataset.filter !== 'Todos' && item.dataset.category !== button.dataset.filter;
  for (const item of all('[data-filter]')) item.setAttribute('aria-pressed', String(item === button));
});
const lead = one('#lead');
if (lead) {
  const checks = all('[name="servico"]');
  const selected = new URLSearchParams(location.search).get('servico');
  for (const input of checks) {
    input.checked = input.value === selected;
    input.addEventListener('change', () => checks[0].setCustomValidity(''));
  }
  lead.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(lead);
    if (!data.has('servico')) {
      checks[0].setCustomValidity('Escolha ao menos um serviço.');
      checks[0].reportValidity();
      return;
    }
    const services = checks.filter(c => c.checked).map(c => c.parentElement.textContent.trim()).join(', ');
    const message = ['Olá! Gostaria de uma avaliação pelo portal Renov.', 'Serviços: ' + services, 'Nome: '+data.get('nome'), 'Perfil: '+data.get('perfil'), 'Condomínio: '+data.get('condominio'), 'Bairro e cidade: '+data.get('cidade'), 'Unidades: '+data.get('unidades'), 'Telefone: '+data.get('telefone'), 'E-mail: '+data.get('email')].join('\n');
    location.assign('https://wa.me/551143178402?text=' + encodeURIComponent(message));
  });
}
const banner = one('.cookie-banner');
const preferences = one('#cookies');
const map = one('[data-map]');
let consent;
try { consent = localStorage.getItem('renov-map-consent'); } catch {}
function applyConsent() {
  if (consent && banner.open) banner.close();
  if (!consent && !banner.open && !preferences.open) banner.showModal();
  if (!map) return;
  const allowed = consent === 'allow';
  one('[data-enable-map]').hidden = allowed;
  const frame = map.querySelector('iframe');
  if (!allowed) {
    frame?.remove();
  } else if (!frame) {
    const iframe = document.createElement('iframe');
    iframe.title = 'Endereço do Grupo Renov no Google Maps';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.src = map.dataset.map;
    map.append(iframe);
  }
}
function saveConsent(allowed) {
  consent = allowed ? 'allow' : 'essential';
  try { localStorage.setItem('renov-map-consent', consent); } catch {}
  applyConsent();
}
for (const button of all('[data-cookie]')) button.addEventListener('click', () => {
  one('#analytics').checked = consent === 'allow';
  if (banner.open) banner.close();
  preferences.showModal();
});
banner.addEventListener('cancel', event => event.preventDefault());
preferences.addEventListener('close', applyConsent);
one('#save').addEventListener('click', () => {
  saveConsent(one('#analytics').checked);
  preferences.close();
});
one('[data-reject]').addEventListener('click', () => saveConsent(false));
one('[data-accept]').addEventListener('click', () => saveConsent(true));
one('[data-enable-map]')?.addEventListener('click', () => saveConsent(true));
applyConsent();

if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.08});
  for (const element of all('.band, .card, .post, .split > *, .faq-list details, .reading .long > *, .form > *, .foot > *, .filters, .contact .band')) {
    if (element.getBoundingClientRect().top >= innerHeight) {
      element.classList.add('reveal');
      observer.observe(element);
    }
  }
}

one('[data-share]')?.addEventListener('click', async () => {
  const local = location.protocol === 'file:';
  const info = {title:document.title,text:document.title};
  if (!local) info.url = location.href;
  try {
    if (navigator.share) await navigator.share(info);
    else { await navigator.clipboard.writeText(local ? document.title : location.href); one('[data-status]').textContent = local ? 'Título copiado para compartilhar.' : 'Link copiado para compartilhar.'; }
  } catch (error) { if (error.name !== 'AbortError') one('[data-status]').textContent = 'Selecione o título do artigo para copiá-lo.'; }
});


one('[data-instagram]')?.addEventListener('click', event => {
  const frame = document.createElement('iframe');
  frame.title = 'Publicações do Grupo Renov no Instagram';
  frame.className = 'social-frame';
  frame.loading = 'lazy';
  frame.src = 'https://www.instagram.com/gruporenov.adm/embed/';
  one('[data-social]').append(frame);
  event.currentTarget.remove();
});

const mobileCards = matchMedia('(max-width: 600px)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const tracks = all('main .grid, main .editorial-cards:not(.content-grid)').filter(track =>
  track.classList.contains('editorial-cards') || track.querySelector('a[href="administracao.html"]')
);
for (const track of tracks) {
  track.classList.add('mobile-carousel');
  const slides = () => [...track.children].filter(card => !card.hidden);
  let timer;
  let visible = false;
  const offset = (card, first) => card.offsetLeft - first.offsetLeft;
  function current(cards) {
    return cards.reduce((best, card, i) =>
      Math.abs(offset(card, cards[0]) - track.scrollLeft) <
      Math.abs(offset(cards[best], cards[0]) - track.scrollLeft) ? i : best, 0);
  }
  function schedule() {
    clearInterval(timer);
    if (!mobileCards.matches || reducedMotion.matches || track.matches(':focus-within') || !visible || document.hidden || slides().length < 2) return;
    timer = setInterval(() => {
      const cards = slides();
      if (cards.length < 2) return;
      const next = (current(cards) + 1) % cards.length;
      track.scrollTo({left:offset(cards[next], cards[0]),behavior:next ? 'smooth' : 'instant'});
    }, 2700);
  }
  track.addEventListener('focusin', schedule);
  track.addEventListener('focusout', () => requestAnimationFrame(schedule));
  track.addEventListener('pointerdown', () => clearInterval(timer));
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    track.addEventListener(event, schedule);
  }
  for (const filter of all('[data-filter]')) filter.addEventListener('click', () => {
    track.scrollLeft = 0;
    schedule();
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, {threshold:.4}).observe(track);
  mobileCards.addEventListener('change', schedule);
  reducedMotion.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', schedule);
}


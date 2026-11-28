const projectList = document.getElementById('project-list');
const filters = document.querySelectorAll('.filters button');
const localFile = location.protocol === 'file:';
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const imagePath = image => image.dataset.src || image.getAttribute('src');

if (reducedMotion.matches) {
  const video = document.querySelector('.hero-media video');
  video.autoplay = false;
  video.pause();
}

// Галерея загружает дополнительные кадры по мере просмотра.
function loadImage(image) {
  if (!image.dataset.src) return;
  image.src = image.dataset.src;
  delete image.dataset.src;
}

function setupGallery(card) {
  const gallery = card.querySelector('.project-gallery');
  const counter = card.querySelector('.gallery-counter');
  const previous = card.querySelector('.gallery-prev');
  const next = card.querySelector('.gallery-next');
  const lastIndex = () => gallery.children.length - 1;
  const clampIndex = index => Math.max(0, Math.min(lastIndex(), index));
  const currentIndex = () => clampIndex(Math.round(gallery.scrollLeft / gallery.clientWidth));

  function sync() {
    if (!gallery.clientWidth) return;
    const index = currentIndex();
    loadImage(gallery.children[index]);
    const count = `${index + 1} / ${gallery.children.length}`;
    if (counter.textContent === count) return;
    counter.textContent = count;
    previous.disabled = index === 0;
    next.disabled = index === lastIndex();
  }

  function move(direction) {
    const index = clampIndex(currentIndex() + direction);
    loadImage(gallery.children[index]);
    gallery.scrollTo({
      left: index * gallery.clientWidth,
      behavior: reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  gallery.addEventListener('scroll', sync, { passive: true });
  if (typeof ResizeObserver === 'function') new ResizeObserver(sync).observe(gallery);
  else window.addEventListener('resize', sync);
  sync();
  return { card, gallery, sync };
}

const projectsById = new Map(Array.from(projectList.children, card => [
  Number(card.dataset.projectId), setupGallery(card),
]));

// Фильтр сохраняет текущий кадр каждой карточки.
let selectedCategory = 'all';
function applyFilter() {
  for (const { card } of projectsById.values()) {
    card.hidden = selectedCategory !== 'all' && card.dataset.category !== selectedCategory;
  }
}
for (const filter of filters) {
  filter.addEventListener('click', () => {
    selectedCategory = filter.dataset.category;
    for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
    applyFilter();
  });
}

// API обновляет карточки на месте, а локальные данные служат запасным вариантом.
function validProject(project) {
  return projectsById.has(project?.id) && ['residential', 'commercial'].includes(project.category)
    && Number.isFinite(project.area) && project.area > 0
    && [project.title, project.location, project.description].every(value => typeof value === 'string' && value.trim())
    && Array.isArray(project.images) && project.images.length > 0
    && project.images.every(path => typeof path === 'string' && /^images\/[\w-]+\.jpg$/.test(path));
}

async function loadProjects() {
  if (localFile) return;
  try {
    const response = await fetch('/api/projects');
    if (!response.ok) return;
    const projects = await response.json();
    if (!Array.isArray(projects) || projects.length !== projectsById.size || !projects.every(validProject)
        || new Set(projects.map(project => project.id)).size !== projectsById.size) return;

    for (const { id, title, location: place, area, category, description, images } of projects) {
      const { card, gallery, sync } = projectsById.get(id);
      const categoryLabel = category === 'residential' ? 'Жилой интерьер' : 'Коммерческий интерьер';
      card.dataset.category = category;
      card.querySelector('h3').textContent = title;
      card.querySelector('.project-meta').textContent = `${categoryLabel} · ≈ ${area} м²`;
      card.querySelector('.project-location').textContent = place;
      card.lastElementChild.textContent = description;
      gallery.setAttribute('aria-label', `Фотографии проекта «${title}»`);

      const currentPaths = Array.from(gallery.children, imagePath);
      if (images.length === currentPaths.length && images.every((path, i) => path === currentPaths[i])) continue;
      const placeholder = gallery.querySelector('img[data-src]')?.getAttribute('src');
      gallery.replaceChildren(...images.map((path, index) => {
        const original = gallery.children[currentPaths.indexOf(path)];
        const image = original?.cloneNode(false) || document.createElement('img');
        image.alt ||= title;
        image.loading = 'lazy';
        image.decoding = 'async';
        image.src = index === 0 || !placeholder ? path : placeholder;
        if (index > 0 && placeholder) image.dataset.src = path;
        else delete image.dataset.src;
        return image;
      }));
      gallery.scrollLeft = 0;
      sync();
    }
    applyFilter();
  } catch {
    // Если API недоступен, остаются статические карточки.
  }
}

// Калькулятор и перенос параметров в заявку.
const rates = { layout: 3500, full: 10000, turnkey: 18000 };
const formatter = new Intl.NumberFormat('ru-KZ');
const slider = document.getElementById('area-slider');
const areaInput = document.getElementById('calculator-area');
const packageInput = document.getElementById('calculator-package');
const amount = document.getElementById('calculator-amount');
const label = document.getElementById('calculator-label');
const form = document.getElementById('contact-form');

function updateEstimate() {
  amount.textContent = formatter.format(slider.value * rates[packageInput.value]);
  label.textContent = `Пример расчёта для ${slider.value} м²`;
}
function commitArea() {
  // Ползунок ограничивает число диапазоном 30–250 м².
  if (Number.isFinite(areaInput.valueAsNumber)) slider.value = areaInput.valueAsNumber;
  areaInput.value = slider.value;
  updateEstimate();
}
slider.addEventListener('input', () => {
  areaInput.value = slider.value;
  updateEstimate();
});
areaInput.addEventListener('input', () => {
  if (!areaInput.value || !areaInput.validity.valid) return;
  slider.value = areaInput.value;
  updateEstimate();
});
areaInput.addEventListener('change', commitArea);
packageInput.addEventListener('change', updateEstimate);
document.querySelector('.calculator-result a').addEventListener('click', () => {
  commitArea();
  form.elements.area.value = slider.value;
  form.elements.package.value = packageInput.value;
});

// Форма различает ожидание, подтверждение и ошибки.
const contactStatus = document.getElementById('contact-status');
const submit = form.querySelector('[type="submit"]');
function setStatus(state, message) {
  contactStatus.dataset.state = state;
  contactStatus.textContent = message;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  if (localFile) {
    setStatus('error', 'Для отправки заявки откройте сайт через Vercel.');
    return;
  }
  submit.disabled = true;
  setStatus('pending', 'Отправляем заявку…');
  const fallback = 'Не удалось отправить заявку. Попробуйте ещё раз.';
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json().catch(() => null);
    if (response.ok && result?.success === true && typeof result.requestId === 'string'
        && typeof result.message === 'string') {
      setStatus('success', `${result.message} Номер заявки: ${result.requestId}.`);
      form.reset();
    } else {
      const errors = Array.isArray(result?.errors) ? result.errors.filter(error => typeof error === 'string').join(' ') : '';
      setStatus('error', errors || fallback);
    }
  } catch {
    setStatus('error', fallback);
  } finally {
    submit.disabled = false;
  }
});
commitArea();
loadProjects();

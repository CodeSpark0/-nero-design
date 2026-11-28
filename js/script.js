const projectList = document.getElementById('project-list');
const filters = document.querySelectorAll('.filters button');
const localFile = location.protocol === 'file:';

// Карточки API используют ту же разметку, что и локальные карточки.
async function loadProjects() {
  if (localFile) return;
  try {
    const response = await fetch('/api/projects');
    if (!response.ok) return;
    const projects = await response.json();
    if (!Array.isArray(projects) || !projects.length) return;
    const template = projectList.firstElementChild;
    const imageAlts = new Map([...projectList.querySelectorAll('img')]
      .map(image => [image.getAttribute('src'), image.alt]));
    const cards = projects.map(({ title, location, area, category, description, images }) => {
      const card = template.cloneNode(true);
      const categoryLabel = category === 'residential' ? 'Жилой интерьер' : 'Коммерческий интерьер';
      card.dataset.category = category;
      card.querySelector('h3').textContent = title;
      card.querySelector('.project-meta').textContent = `${categoryLabel} · ≈ ${area} м²`;
      card.querySelector('.project-location').textContent = location;
      card.lastElementChild.textContent = description;
      card.querySelector('.gallery-counter').textContent = `1 / ${images.length}`;
      const gallery = card.querySelector('.project-gallery');
      gallery.setAttribute('aria-label', `Фотографии проекта «${title}»`);
      gallery.replaceChildren(...images.map(src => {
        const image = document.createElement('img');
        image.loading = 'lazy';
        image.alt = imageAlts.get(src) || title;
        image.src = src;
        return image;
      }));
      return card;
    });
    projectList.replaceChildren(...cards);
    applyFilter();
  } catch {
    // Если API недоступен, остаются статические карточки.
  }
}

// Фильтр сохраняет текущую фотографию каждой карточки.
function applyFilter() {
  const category = document.querySelector('.filters [aria-pressed="true"]').dataset.category;
  for (const card of projectList.children) {
    card.hidden = category !== 'all' && card.dataset.category !== category;
  }
}
for (const filter of filters) {
  filter.addEventListener('click', () => {
    for (const button of filters) button.setAttribute('aria-pressed', String(button === filter));
    applyFilter();
  });
}

// Стрелки прокручивают галерею на ширину одного кадра.
projectList.addEventListener('click', event => {
  const arrow = event.target.closest('.gallery-prev, .gallery-next');
  if (!arrow) return;
  const gallery = arrow.closest('article').querySelector('.project-gallery');
  const direction = arrow.matches('.gallery-next') ? 1 : -1;
  gallery.scrollBy({ left: direction * gallery.clientWidth, behavior: 'smooth' });
});
projectList.addEventListener('scroll', ({ target: gallery }) => {
  if (!gallery.matches('.project-gallery') || !gallery.clientWidth) return;
  const count = gallery.children.length;
  const index = Math.round(gallery.scrollLeft / gallery.clientWidth);
  const position = Math.max(1, Math.min(count, index + 1));
  gallery.nextElementSibling.querySelector('.gallery-counter').textContent = `${position} / ${count}`;
}, true);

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
slider.addEventListener('input', () => {
  areaInput.value = slider.value;
  updateEstimate();
});
areaInput.addEventListener('input', () => {
  if (!areaInput.value || !areaInput.validity.valid) return;
  slider.value = areaInput.value;
  updateEstimate();
});
function commitArea() {
  // Ползунок ограничивает число диапазоном 30–250 м².
  if (Number.isFinite(areaInput.valueAsNumber)) slider.value = areaInput.valueAsNumber;
  areaInput.value = slider.value;
  updateEstimate();
}
areaInput.addEventListener('change', commitArea);
packageInput.addEventListener('change', updateEstimate);
document.querySelector('.calculator-result a').addEventListener('click', () => {
  commitArea();
  form.elements.area.value = slider.value;
  form.elements.package.value = packageInput.value;
});

// Отправка формы и ответ сервера.
const contactStatus = document.getElementById('contact-status');
const submit = form.querySelector('[type="submit"]');
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  if (localFile) {
    contactStatus.textContent = 'Для отправки заявки откройте сайт через Vercel.';
    return;
  }
  submit.disabled = true;
  contactStatus.textContent = 'Отправляем заявку…';
  try {
    const response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const result = await response.json();
    if (response.ok && result.success) {
      contactStatus.textContent = `${result.message} Номер заявки: ${result.requestId}.`;
      form.reset();
    } else {
      contactStatus.textContent = result.errors.join(' ');
    }
  } catch {
    contactStatus.textContent = 'Не удалось отправить заявку. Попробуйте ещё раз.';
  } finally {
    submit.disabled = false;
  }
});
loadProjects();

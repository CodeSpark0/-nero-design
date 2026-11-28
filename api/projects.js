// У каждого проекта фотографии пронумерованы с единицы.
function photos(prefix, count) {
  return Array.from({ length: count }, (_, index) => `images/${prefix}_${index + 1}.jpg`);
}

const projects = [
  {
    id: 1,
    title: 'Квартира',
    location: 'Астана',
    area: 110,
    category: 'residential',
    description: 'Кухня и гостиная образуют общее пространство. Круглый стол у окна выделяет обеденную зону.',
    images: photos('Appartement', 5),
  },
  {
    id: 2,
    title: 'Спальня с гардеробной',
    location: 'Астана',
    area: 32,
    category: 'residential',
    description: 'У кровати расположены два подвесных светильника. Гардеробную отделяют стеклянные двери, а полки подсвечены изнутри.',
    images: photos('Bedroom', 3),
  },
  {
    id: 3,
    title: 'Спальня с рабочей зоной',
    location: 'Астана',
    area: 26,
    category: 'residential',
    description: 'Письменный стол встроен в нишу у окна. У изножья кровати стоит пара кресел.',
    images: photos('Bedroom2', 4),
  },
  {
    id: 4,
    title: 'Детская игровая комната',
    location: 'ЖК Akbulak Riviera, Астана',
    area: 95,
    category: 'commercial',
    description: 'Деревянная скамья огибает декоративное дерево. В комнате есть сухой бассейн и столик для занятий у окна.',
    images: photos('playroom', 5),
  },
  {
    id: 5,
    title: 'Лаунж',
    location: 'Шымкент',
    area: 180,
    category: 'commercial',
    description: 'Часть столиков расположена вдоль стены с росписью. В основном зале подвесные светильники чередуются с тканевыми полотнами.',
    images: photos('LOUNGE', 4),
  },
  {
    id: 6,
    title: 'Офис',
    location: 'Астана',
    area: 70,
    category: 'commercial',
    description: 'За стойкой ресепшена установлена панель из тёмного камня. Вдоль прохода к окну расположена зона ожидания с креслами.',
    images: photos('office', 3),
  },
];

module.exports = function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.setHeader('Cache-Control', 'no-store');
    return res.status(405).json({ error: 'Допустим только метод GET.' });
  }
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300');
  return res.status(200).json(projects);
};

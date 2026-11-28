const { randomBytes } = require('node:crypto');
const packages = ['', 'layout', 'full', 'turnkey'];
const decimal = /^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

module.exports = function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, errors: ['Допустим только метод POST.'] });
  }

  // Vercel может передать уже разобранное тело запроса.
  let body;
  try {
    body = req.body;
    if (Buffer.isBuffer(body)) body = body.toString('utf8');
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    return res.status(400).json({ success: false, errors: ['Некорректный JSON.'] });
  }
  if (!body || typeof body !== 'object' || ![Object.prototype, null].includes(Object.getPrototypeOf(body))) {
    return res.status(400).json({ success: false, errors: ['Ожидаются поля заявки в объекте JSON.'] });
  }

  const { name, phone, area, package: selectedPackage = '' } = body;
  const errors = [];
  const nameLength = typeof name === 'string' ? name.trim().length : 0;
  if (nameLength < 2 || nameLength > 80) {
    errors.push('Введите имя длиной от 2 до 80 символов.');
  }
  if (typeof phone !== 'string' || !/^\+?[\d\p{Zs}().-]+$/u.test(phone.trim()) || phone.replace(/\D/g, '').length < 10) {
    errors.push('Укажите телефон с минимум 10 цифрами, например +7 700 000 00 00.');
  }
  if (area !== undefined && area !== '') {
    const number = typeof area === 'string' && decimal.test(area.trim()) ? Number(area) : area;
    if (!Number.isFinite(number) || number <= 0) errors.push('Площадь должна быть больше нуля.');
  }
  if (!packages.includes(selectedPackage)) errors.push('Выберите тариф из списка.');
  if (errors.length) return res.status(400).json({ success: false, errors });

  // Подтверждаем приём запроса без хранения контактных данных.
  return res.status(200).json({
    success: true,
    requestId: `NERO-${randomBytes(6).toString('hex').toUpperCase()}`,
    message: 'Заявка принята. Спасибо за обращение!',
    receivedAt: new Date().toISOString(),
  });
};

const { randomBytes } = require('node:crypto');
const packages = ['', 'layout', 'full', 'turnkey'];

module.exports = function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, errors: ['Допустим только метод POST.'] });
  }

  // Vercel может передать уже разобранное тело запроса.
  let body;
  try {
    body = req.body;
    if (typeof body === 'string') body = JSON.parse(body);
  } catch {
    return res.status(400).json({ success: false, errors: ['Некорректный JSON.'] });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ success: false, errors: ['Ожидаются поля заявки в объекте JSON.'] });
  }

  const { name, phone, area, package: selectedPackage = '' } = body;
  const errors = [];
  if (typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Введите имя из двух или более символов.');
  }
  if (typeof phone !== 'string' || phone.replace(/\D/g, '').length < 10) {
    errors.push('Укажите телефон с минимум 10 цифрами.');
  }
  if (area !== undefined && area !== '') {
    const number = typeof area === 'number' || typeof area === 'string' ? Number(area) : NaN;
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

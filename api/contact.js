const { randomBytes } = require('node:crypto');
const packages = ['', 'layout', 'full', 'turnkey'];
const decimal = /^\+?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

module.exports = async function handler(req, res) {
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
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const trimmedPhone = typeof phone === 'string' ? phone.trim() : '';
  let parsedArea = null;

  if (trimmedName.length < 2 || trimmedName.length > 80) {
    errors.push('Введите имя длиной от 2 до 80 символов.');
  }
  if (!trimmedPhone || !/^\+?[\d\p{Zs}().-]+$/u.test(trimmedPhone) || trimmedPhone.replace(/\D/g, '').length < 10) {
    errors.push('Укажите телефон с минимум 10 цифрами, например +7 700 000 00 00.');
  }
  if (area !== undefined && area !== '') {
    const number = typeof area === 'string' && decimal.test(area.trim()) ? Number(area) : area;
    if (!Number.isFinite(number) || number <= 0) {
      errors.push('Площадь должна быть больше нуля.');
    } else {
      parsedArea = number;
    }
  }
  if (!packages.includes(selectedPackage)) errors.push('Выберите тариф из списка.');
  if (errors.length) return res.status(400).json({ success: false, errors });

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !supabaseKey) {
    console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
    return res.status(500).json({ success: false, errors: ['Не удалось сохранить заявку. Попробуйте позже.'] });
  }

  const requestId = `NERO-${randomBytes(6).toString('hex').toUpperCase()}`;
  const receivedAt = new Date().toISOString();

  // Поддержка как новых sb_secret_ ключей, так и legacy JWT service_role ключей.
  const headers = {
    'Content-Type': 'application/json',
    Prefer: 'return=minimal',
    apikey: supabaseKey,
  };
  if (supabaseKey.split('.').length === 3) {
    headers.Authorization = `Bearer ${supabaseKey}`;
  }

  try {
    const dbResponse = await fetch(`${supabaseUrl.replace(/\/$/, '')}/rest/v1/leads`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        request_id: requestId,
        name: trimmedName,
        phone: trimmedPhone,
        area: parsedArea,
        package: selectedPackage,
        created_at: receivedAt,
      }),
    });

    if (!dbResponse.ok) {
      console.error('Supabase insert error:', dbResponse.status, await dbResponse.text());
      return res.status(500).json({ success: false, errors: ['Не удалось сохранить заявку. Попробуйте позже.'] });
    }
  } catch (error) {
    console.error('Supabase request failed:', error);
    return res.status(500).json({ success: false, errors: ['Не удалось сохранить заявку. Попробуйте позже.'] });
  }

  return res.status(200).json({
    success: true,
    requestId,
    message: 'Заявка принята. Спасибо за обращение!',
    receivedAt,
  });
};

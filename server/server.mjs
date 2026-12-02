import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 3001);
const DATA_DIR = process.env.DATA_DIR || '/data';
const TELEGRAM_BOT_TOKEN = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
const TELEGRAM_CHAT_ID = (process.env.TELEGRAM_CHAT_ID || '').trim();
const ADMIN_API_TOKEN = (process.env.ADMIN_API_TOKEN || '').trim();

fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.join(DATA_DIR, 'leads.db');
const JSONL_PATH = path.join(DATA_DIR, 'leads.jsonl');

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_code TEXT NOT NULL UNIQUE,
    source TEXT NOT NULL,
    created_at TEXT NOT NULL,
    name TEXT NOT NULL,
    contact TEXT NOT NULL,
    format TEXT,
    message TEXT,
    estimate_json TEXT,
    consent_pdn INTEGER NOT NULL,
    consent_pdn_version TEXT NOT NULL,
    consent_marketing INTEGER NOT NULL DEFAULT 0,
    consent_marketing_version TEXT,
    consent_accepted_at TEXT NOT NULL,
    client_ip TEXT,
    user_agent TEXT,
    page_url TEXT,
    telegram_sent INTEGER NOT NULL DEFAULT 0,
    telegram_error TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);
`);

const insertLeadStmt = db.prepare(`
  INSERT INTO leads (
    lead_code, source, created_at, name, contact, format, message, estimate_json,
    consent_pdn, consent_pdn_version, consent_marketing, consent_marketing_version,
    consent_accepted_at, client_ip, user_agent, page_url, telegram_sent, telegram_error
  ) VALUES (
    ?, ?, ?, ?, ?, ?, ?, ?,
    ?, ?, ?, ?,
    ?, ?, ?, ?, ?, ?
  )
`);

const updateTelegramStmt = db.prepare(`
  UPDATE leads SET telegram_sent = ?, telegram_error = ? WHERE lead_code = ?
`);

const listLeadsStmt = db.prepare(`
  SELECT * FROM leads ORDER BY id DESC LIMIT ?
`);

// Simple in-memory rate limiter (max 10 submissions per IP per 15 min)
const rateMap = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX = 10;

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateMap.get(ip) || [];
  const recent = entry.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX) {
    rateMap.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateMap.set(ip, recent);
  if (rateMap.size > 2000) {
    for (const [k, v] of rateMap.entries()) {
      if (v.every((ts) => now - ts >= RATE_WINDOW_MS)) rateMap.delete(k);
    }
  }
  return true;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanStr(val, maxLen = 1000) {
  return String(val ?? '').trim().slice(0, maxLen);
}

function getClientIp(req) {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim().slice(0, 64);
  }
  const xri = req.headers['x-real-ip'];
  if (typeof xri === 'string' && xri.trim()) {
    return xri.trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress || 'unknown').slice(0, 64);
}

function generateLeadCode() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `OV-${y}${m}${day}-${rand}`;
}

function formatMoscowTime(iso) {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      timeZone: 'Europe/Moscow',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function buildTelegramMessage(lead) {
  const isCalc = lead.source === 'calculator';
  const lines = [
    isCalc
      ? `🟣 <b>Новый расчёт сметы · omegavision.ru</b>`
      : `🟣 <b>Новая заявка с сайта · omegavision.ru</b>`,
    `<code>${escapeHtml(lead.lead_code)}</code> · ${escapeHtml(formatMoscowTime(lead.created_at))} МСК`,
    '',
    `👤 <b>Имя / компания:</b> ${escapeHtml(lead.name)}`,
    `📱 <b>Контакт:</b> ${escapeHtml(lead.contact)}`,
  ];

  if (lead.format) {
    lines.push(`🎯 <b>Формат:</b> ${escapeHtml(lead.format)}`);
  }

  if (lead.message) {
    lines.push(`💬 <b>Комментарий:</b>\n${escapeHtml(lead.message)}`);
  }

  if (lead.estimate) {
    const est = lead.estimate;
    lines.push('', '📊 <b>Конфигурация калькулятора:</b>');
    if (est.city) lines.push(`• Город: ${escapeHtml(est.city)}`);
    if (est.venue) lines.push(`• Площадка: ${escapeHtml(est.venue)}`);
    if (est.days) lines.push(`• Срок аренды: ${escapeHtml(est.days)}`);
    if (est.install) lines.push(`• Монтаж: ${escapeHtml(est.install)}`);
    if (Array.isArray(est.modules) && est.modules.length > 0) {
      lines.push(`• Модули: ${escapeHtml(est.modules.join(', '))}`);
    }
    if (est.headline) lines.push(`💰 <b>Предварительно:</b> ${escapeHtml(est.headline)}`);
  }

  lines.push(
    '',
    `🛡 <b>152-ФЗ:</b> Согласие ПДн получено (${escapeHtml(lead.consent_pdn_version)})`,
    `📣 <b>Рассылка (38-ФЗ):</b> ${lead.consent_marketing ? 'Да' : 'Нет'}`
  );

  return lines.join('\n');
}

async function sendTelegramNotification(lead) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    return { ok: false, error: 'TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID not configured' };
  }

  const chatIds = TELEGRAM_CHAT_ID.split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const text = buildTelegramMessage(lead);
  const errors = [];

  for (const chatId of chatIds) {
    try {
      const resp = await fetch(`https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(12000),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.ok) {
        errors.push(`chat ${chatId}: HTTP ${resp.status} ${data.description || ''}`.trim());
      }
    } catch (err) {
      errors.push(`chat ${chatId}: ${err?.message || String(err)}`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, error: errors.join('; ').slice(0, 500) };
  }
  return { ok: true, error: null };
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 32768) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/health') {
    const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM leads').get();
    return sendJson(res, 200, {
      ok: true,
      leadsCount: countRow?.cnt ?? 0,
      telegramConfigured: Boolean(TELEGRAM_BOT_TOKEN && TELEGRAM_CHAT_ID),
    });
  }

  // Protected admin export endpoint (Bearer token from .env)
  if (req.method === 'GET' && url.pathname === '/api/leads') {
    const auth = req.headers.authorization || '';
    if (!ADMIN_API_TOKEN || auth !== `Bearer ${ADMIN_API_TOKEN}`) {
      return sendJson(res, 401, { ok: false, error: 'Unauthorized' });
    }
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit') || 50), 1), 500);
    const rows = listLeadsStmt.all(limit);
    return sendJson(res, 200, { ok: true, count: rows.length, leads: rows });
  }

  if (req.method === 'POST' && url.pathname === '/api/leads') {
    const ip = getClientIp(req);
    if (!checkRateLimit(ip)) {
      return sendJson(res, 429, {
        ok: false,
        error: 'Слишком много запросов. Пожалуйста, попробуйте через несколько минут.',
      });
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }

    // Honeypot anti-spam trap
    if (body.website && String(body.website).trim() !== '') {
      return sendJson(res, 200, { ok: true, leadCode: 'OV-IGNORED' });
    }

    const name = cleanStr(body.name, 200);
    const contact = cleanStr(body.contact, 200);
    const format = cleanStr(body.format, 300);
    const message = cleanStr(body.message, 3000);
    const source = body.source === 'calculator' ? 'calculator' : 'brief_form';
    const consentPdn = body.consentPdn === true;
    const consentMarketing = body.consentMarketing === true;
    const consentPdnVersion = cleanStr(body.consentPdnVersion || '1.0 (02.12.2026)', 60);
    const consentMarketingVersion = consentMarketing
      ? cleanStr(body.consentMarketingVersion || '1.0 (02.12.2026)', 60)
      : null;
    const consentAcceptedAt = cleanStr(body.acceptedAt || new Date().toISOString(), 40);
    const pageUrl = cleanStr(body.pageUrl || req.headers.referer || '', 500);
    const userAgent = cleanStr(req.headers['user-agent'] || '', 300);

    if (!name || !contact) {
      return sendJson(res, 400, { ok: false, error: 'Укажите имя и контакт для связи.' });
    }
    if (!consentPdn) {
      return sendJson(res, 400, {
        ok: false,
        error: 'Необходимо согласие на обработку персональных данных (152-ФЗ).',
      });
    }

    const estimate = body.estimate && typeof body.estimate === 'object' ? body.estimate : null;
    const estimateJson = estimate ? JSON.stringify(estimate).slice(0, 4000) : null;
    const createdAt = new Date().toISOString();
    const leadCode = generateLeadCode();

    insertLeadStmt.run(
      leadCode,
      source,
      createdAt,
      name,
      contact,
      format || null,
      message || null,
      estimateJson,
      1,
      consentPdnVersion,
      consentMarketing ? 1 : 0,
      consentMarketingVersion,
      consentAcceptedAt,
      ip,
      userAgent,
      pageUrl || null,
      0,
      null
    );

    const leadRecord = {
      lead_code: leadCode,
      source,
      created_at: createdAt,
      name,
      contact,
      format,
      message,
      estimate,
      consent_pdn: true,
      consent_pdn_version: consentPdnVersion,
      consent_marketing: consentMarketing,
      consent_marketing_version: consentMarketingVersion,
      consent_accepted_at: consentAcceptedAt,
      client_ip: ip,
      user_agent: userAgent,
      page_url: pageUrl,
    };

    try {
      fs.appendFileSync(JSONL_PATH, JSON.stringify(leadRecord) + '\n', 'utf8');
    } catch (err) {
      console.error('[leads] JSONL append failed:', err?.message);
    }

    const tgResult = await sendTelegramNotification(leadRecord);
    updateTelegramStmt.run(tgResult.ok ? 1 : 0, tgResult.error, leadCode);

    if (!tgResult.ok) {
      console.error(`[leads] Saved ${leadCode}, Telegram delivery failed:`, tgResult.error);
    } else {
      console.log(`[leads] Saved ${leadCode} and delivered to Telegram.`);
    }

    return sendJson(res, 200, {
      ok: true,
      leadCode,
      delivered: tgResult.ok,
    });
  }

  return sendJson(res, 404, { ok: false, error: 'Not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[omega-vision-api] Listening on :${PORT}, DB: ${DB_PATH}`);
});

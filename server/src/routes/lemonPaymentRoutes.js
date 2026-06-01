const crypto = require('crypto');
const express = require('express');
const { prisma } = require('../db/prisma');
const {
  getAuthUserFromToken,
  ensureUserAndWallet
} = require('../services/premiumWallet');

const router = express.Router();

const LEMON_API_BASE = 'https://api.lemonsqueezy.com/v1';
const LEMON_API_KEY = String(process.env.LEMON_SQUEEZY_API_KEY || '').trim();
const LEMON_STORE_ID = String(process.env.LEMON_SQUEEZY_STORE_ID || '388329').trim();
const LEMON_WEBHOOK_SECRET = String(process.env.LEMON_WEBHOOK_SECRET || '').trim();
const PUBLIC_APP_URL = String(
  process.env.PUBLIC_APP_URL ||
  process.env.EXPO_PUBLIC_APP_URL ||
  process.env.CLIENT_ORIGIN ||
  'https://www.tarafalkhayt.com'
).replace(/\/$/, '');

const LEMON_PACKAGES = {
  premium_1: {
    productId: 'premium_1',
    variantId: String(process.env.LEMON_VARIANT_PREMIUM_1 || '1728027').trim(),
    credits: 1,
    title: 'لعبة Premium واحدة',
    priceLabel: '2 دينار'
  },
  premium_3: {
    productId: 'premium_3',
    variantId: String(process.env.LEMON_VARIANT_PREMIUM_3 || '1728050').trim(),
    credits: 3,
    title: '3 ألعاب Premium',
    priceLabel: '5 دنانير'
  },
  premium_10: {
    productId: 'premium_10',
    variantId: String(process.env.LEMON_VARIANT_PREMIUM_10 || '1728075').trim(),
    credits: 10,
    title: '10 ألعاب Premium',
    priceLabel: '15 دينار'
  }
};

function getBearerToken(req) {
  const header = String(req.headers.authorization || '');
  if (!header.toLowerCase().startsWith('bearer ')) return '';
  return header.slice(7).trim();
}

function createPublicError(message, statusCode = 400) {
  const error = new Error(message);
  error.publicMessage = message;
  error.statusCode = statusCode;
  return error;
}

function getPackage(productId) {
  const clean = String(productId || '').trim();
  return LEMON_PACKAGES[clean] || null;
}

function normalizeDiscountCode(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 64);
}

function timingSafeEqualHex(a, b) {
  const left = Buffer.from(String(a || ''), 'hex');
  const right = Buffer.from(String(b || ''), 'hex');

  if (!left.length || !right.length || left.length !== right.length) {
    return false;
  }

  return crypto.timingSafeEqual(left, right);
}

function verifyLemonSignature(req) {
  if (!LEMON_WEBHOOK_SECRET) {
    throw createPublicError('LEMON_WEBHOOK_SECRET غير مضبوط في السيرفر.', 500);
  }

  const signature = String(req.get('X-Signature') || req.get('x-signature') || '').trim();
  const rawBody = req.rawBody || JSON.stringify(req.body || {});
  const digest = crypto
    .createHmac('sha256', LEMON_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');

  if (!timingSafeEqualHex(signature, digest)) {
    throw createPublicError('توقيع Lemon Squeezy غير صحيح.', 401);
  }
}

function readCustomData(payload) {
  return payload?.meta?.custom_data || payload?.meta?.custom || {};
}

function readOrderId(payload) {
  return String(payload?.data?.id || '').trim();
}

function readOrderStatus(payload) {
  return String(payload?.data?.attributes?.status || payload?.data?.attributes?.status_formatted || '').trim();
}

async function createLemonCheckout({ user, pack, discountCode = '' }) {
  if (!LEMON_API_KEY) {
    throw createPublicError('LEMON_SQUEEZY_API_KEY غير مضبوط في السيرفر.', 500);
  }

  if (!LEMON_STORE_ID) {
    throw createPublicError('LEMON_SQUEEZY_STORE_ID غير مضبوط في السيرفر.', 500);
  }

  if (!pack?.variantId) {
    throw createPublicError('Variant ID غير مضبوط لهذه الباقة.', 500);
  }

  if (typeof fetch !== 'function') {
    throw createPublicError('إصدار Node على السيرفر لا يدعم fetch. حدّث Node إلى 18 أو أحدث.', 500);
  }

  const displayName =
    user?.displayName ||
    user?.user_metadata?.displayName ||
    user?.user_metadata?.fullName ||
    user?.user_metadata?.name ||
    user?.email?.split('@')?.[0] ||
    '';

  const response = await fetch(`${LEMON_API_BASE}/checkouts`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.api+json',
      'Content-Type': 'application/vnd.api+json',
      Authorization: `Bearer ${LEMON_API_KEY}`
    },
    body: JSON.stringify({
      data: {
        type: 'checkouts',
        attributes: {
          product_options: {
            redirect_url: `${PUBLIC_APP_URL}/?payment=success`
          },
          checkout_options: {
            embed: false,
            media: false,
            logo: true
          },
          checkout_data: {
            email: user.email || undefined,
            name: displayName || undefined,
            discount_code: discountCode || undefined,
            custom: {
              userId: String(user.id),
              email: user.email || '',
              productId: String(pack.productId),
              credits: String(pack.credits),
              source: 'tarafalkhayt_premium'
            }
          }
        },
        relationships: {
          store: {
            data: {
              type: 'stores',
              id: LEMON_STORE_ID
            }
          },
          variant: {
            data: {
              type: 'variants',
              id: pack.variantId
            }
          }
        }
      }
    })
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      payload?.errors?.[0]?.detail ||
      payload?.errors?.[0]?.title ||
      payload?.message ||
      'تعذر إنشاء رابط الدفع من Lemon Squeezy.';
    throw createPublicError(message, response.status);
  }

  const checkoutUrl = payload?.data?.attributes?.url;

  if (!checkoutUrl) {
    throw createPublicError('Lemon Squeezy لم يرجع رابط دفع صالح.', 500);
  }

  return {
    checkoutId: payload?.data?.id || null,
    checkoutUrl
  };
}

router.post('/create-checkout', async (req, res) => {
  try {
    const token = getBearerToken(req);
    const productId = String(req.body?.productId || req.body?.packageId || '').trim();
    const discountCode = normalizeDiscountCode(req.body?.discountCode || req.body?.discount || '');
    const pack = getPackage(productId);

    if (!pack) {
      return res.status(400).json({
        ok: false,
        message: 'باقة Premium غير صحيحة.'
      });
    }

    const authUser = await getAuthUserFromToken(token);
    const { user } = await ensureUserAndWallet(authUser);
    const checkout = await createLemonCheckout({
      user: {
        ...authUser,
        displayName: user.displayName || ''
      },
      pack,
      discountCode
    });

    res.json({
      ok: true,
      message: 'تم إنشاء رابط الدفع.',
      package: {
        productId: pack.productId,
        credits: pack.credits,
        title: pack.title,
        priceLabel: pack.priceLabel
      },
      checkoutUrl: checkout.checkoutUrl,
      checkoutId: checkout.checkoutId
    });
  } catch (error) {
    res.status(error.statusCode || (error.publicMessage ? 400 : 500)).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر إنشاء رابط الدفع.'
    });
  }
});

router.post('/webhook', async (req, res) => {
  try {
    verifyLemonSignature(req);

    const payload = req.body || {};
    const eventName = String(req.get('X-Event-Name') || payload?.meta?.event_name || '').trim();

    if (eventName !== 'order_created') {
      return res.json({
        ok: true,
        ignored: true,
        eventName
      });
    }

    const customData = readCustomData(payload);
    const userId = String(customData.userId || customData.user_id || '').trim();
    const productId = String(customData.productId || customData.product_id || '').trim();
    const pack = getPackage(productId);
    const orderId = readOrderId(payload);
    const orderStatus = readOrderStatus(payload);

    if (!userId || !pack || !orderId) {
      return res.status(400).json({
        ok: false,
        message: 'بيانات الدفع ناقصة.'
      });
    }

    const transactionId = `lemon_order_${orderId}`;

    const result = await prisma.$transaction(async (tx) => {
      const existingPurchase = await tx.purchase.findUnique({
        where: { transactionId }
      });

      if (existingPurchase) {
        return {
          alreadyProcessed: true,
          purchase: existingPurchase,
          wallet: null
        };
      }

      await tx.user.upsert({
        where: { id: userId },
        update: {
          email: customData.email ? String(customData.email).toLowerCase() : undefined
        },
        create: {
          id: userId,
          email: customData.email ? String(customData.email).toLowerCase() : null,
          displayName: ''
        }
      });

      await tx.premiumWallet.upsert({
        where: { userId },
        update: {},
        create: {
          userId,
          premiumGameCredits: 0,
          totalPurchasedCredits: 0,
          totalConsumedCredits: 0
        }
      });

      const purchase = await tx.purchase.create({
        data: {
          userId,
          platform: 'LEMON_SQUEEZY',
          productId: pack.productId,
          transactionId,
          status: orderStatus || 'PAID',
          rawPayload: payload
        }
      });

      const wallet = await tx.premiumWallet.update({
        where: { userId },
        data: {
          premiumGameCredits: { increment: pack.credits },
          totalPurchasedCredits: { increment: pack.credits }
        }
      });

      return {
        alreadyProcessed: false,
        purchase,
        wallet
      };
    });

    return res.json({
      ok: true,
      eventName,
      alreadyProcessed: result.alreadyProcessed,
      creditsAdded: result.alreadyProcessed ? 0 : pack.credits
    });
  } catch (error) {
    return res.status(error.statusCode || (error.publicMessage ? 400 : 500)).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر معالجة Webhook.'
    });
  }
});

module.exports = router;

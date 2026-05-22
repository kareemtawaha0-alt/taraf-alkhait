const express = require('express');
const {
  getPremiumWalletFromToken,
  purchaseTestPremiumPackage
} = require('../services/premiumWallet');

const router = express.Router();

function getBearerToken(req) {
  const header = String(req.headers.authorization || '');
  if (!header.toLowerCase().startsWith('bearer ')) return '';
  return header.slice(7).trim();
}

router.get('/me/wallet', async (req, res) => {
  try {
    const token = getBearerToken(req);
    const { user, wallet } = await getPremiumWalletFromToken(token);

    res.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName
      },
      wallet: {
        premiumGameCredits: wallet.premiumGameCredits,
        totalPurchasedCredits: wallet.totalPurchasedCredits,
        totalConsumedCredits: wallet.totalConsumedCredits
      }
    });
  } catch (error) {
    res.status(error.publicMessage ? 401 : 500).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر تحميل رصيد Premium.'
    });
  }
});

router.post('/premium/test-purchase', async (req, res) => {
  try {
    const token = getBearerToken(req);
    const productId = String(req.body?.productId || req.body?.packageId || '').trim();

    const { user, wallet, purchase, pack } = await purchaseTestPremiumPackage(token, productId);

    res.json({
      ok: true,
      message: `تم شحن ${pack.credits} ألعاب Premium تجريبياً.`,
      user: {
        id: user.id,
        email: user.email,
        displayName: user.displayName
      },
      wallet: {
        premiumGameCredits: wallet.premiumGameCredits,
        totalPurchasedCredits: wallet.totalPurchasedCredits,
        totalConsumedCredits: wallet.totalConsumedCredits
      },
      purchase: {
        id: purchase.id,
        productId: purchase.productId,
        transactionId: purchase.transactionId,
        status: purchase.status,
        platform: purchase.platform,
        credits: pack.credits,
        priceLabel: pack.priceLabel
      }
    });
  } catch (error) {
    res.status(error.publicMessage ? 400 : 500).json({
      ok: false,
      message: error.publicMessage || error.message || 'تعذر شحن Premium التجريبي.'
    });
  }
});

module.exports = router;

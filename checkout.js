// Crée un paiement HelloAsso (don) et renvoie l'adresse de la page de paiement.
// Les identifiants HelloAsso restent ici, côté serveur (variables d'environnement Netlify).

const MIN_EUR = 1;
const MAX_EUR = 5000;

const json = (statusCode, body) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body)
});

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Méthode non autorisée.' });

  const { HELLOASSO_CLIENT_ID, HELLOASSO_CLIENT_SECRET, HELLOASSO_ORG_SLUG } = process.env;
  if (!HELLOASSO_CLIENT_ID || !HELLOASSO_CLIENT_SECRET || !HELLOASSO_ORG_SLUG) {
    return json(500, { error: 'Paiement non configuré.' });
  }
  // Production par défaut ; mettre HELLOASSO_ENV=sandbox pour tester sur le bac à sable
  const base = process.env.HELLOASSO_ENV === 'sandbox'
    ? 'https://api.helloasso-sandbox.com'
    : 'https://api.helloasso.com';

  let amount;
  try {
    amount = Number(JSON.parse(event.body || '{}').amount);
  } catch (e) {
    return json(400, { error: 'Requête invalide.' });
  }
  if (!Number.isFinite(amount) || amount < MIN_EUR || amount > MAX_EUR) {
    return json(400, { error: `Le montant doit être compris entre ${MIN_EUR} € et ${MAX_EUR} €.` });
  }
  const cents = Math.round(amount * 100);

  const site = (process.env.SITE_URL || event.headers.origin || `https://${event.headers.host}`).replace(/\/$/, '');

  try {
    // 1) Jeton d'accès (valable 30 min)
    const tokenRes = await fetch(`${base}/oauth2/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: HELLOASSO_CLIENT_ID,
        client_secret: HELLOASSO_CLIENT_SECRET
      })
    });
    const token = await tokenRes.json();
    if (!tokenRes.ok || !token.access_token) {
      console.error('HelloAsso token error', tokenRes.status);
      return json(502, { error: 'Authentification au service de paiement impossible.' });
    }

    // 2) Création du paiement (don)
    const res = await fetch(`${base}/v5/organizations/${encodeURIComponent(HELLOASSO_ORG_SLUG)}/checkout-intents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token.access_token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        totalAmount: cents,
        initialAmount: cents,
        itemName: "Don à Un Pas Vers l'Espoir",
        containsDonation: true,
        backUrl: `${site}/?don=annule#don`,
        errorUrl: `${site}/?don=erreur#don`,
        returnUrl: `${site}/?don=merci#don`
      })
    });
    const data = await res.json();
    if (!res.ok || !data.redirectUrl) {
      console.error('HelloAsso checkout error', res.status, JSON.stringify(data));
      return json(502, { error: 'Impossible de créer le paiement.' });
    }
    return json(200, { url: data.redirectUrl });
  } catch (e) {
    console.error(e);
    return json(502, { error: 'Impossible de contacter le service de paiement.' });
  }
};
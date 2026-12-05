/* ===========================
   JAVASCRIPT — UN PAS VERS L'ESPOIR
   =========================== */

// --- ADRESSE QUI REÇOIT LES MESSAGES DU FORMULAIRE ---
// Remplacez par l'adresse email de l'association
const CONTACT_EMAIL = 'upve77@gmail.com';

// --- NAVBAR SCROLL ---
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  if (window.scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// --- HAMBURGER MENU ---
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('nav-links');

hamburger.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

// Close menu when a link is clicked
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
  });
});

// --- SCROLL REVEAL ---
const revealElements = document.querySelectorAll('.reveal');
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      setTimeout(() => {
        entry.target.classList.add('visible');
      }, 100);
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12, rootMargin: '0px 0px -50px 0px' });

revealElements.forEach(el => revealObserver.observe(el));

// --- COUNTER ANIMATION ---
function animateCounter(el, target, suffix = '') {
  const duration = 2000;
  const start = performance.now();
  const update = (time) => {
    const elapsed = time - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.floor(eased * target) + suffix;
    if (progress < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

const statNumbers = document.querySelectorAll('.stat-number');
const statObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      const target = parseInt(entry.target.dataset.target);
      const suffix = target >= 500 ? '+' : (target >= 30 ? '+' : '');
      animateCounter(entry.target, target, suffix);
      statObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

statNumbers.forEach(el => statObserver.observe(el));

// --- DON AMOUNT SELECTION ---
let selectedAmount = 20;

function selectAmount(btn, amount) {
  document.querySelectorAll('.don-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  selectedAmount = amount;
  document.getElementById('don-input').value = '';
}

document.getElementById('don-input')?.addEventListener('input', function() {
  document.querySelectorAll('.don-btn').forEach(b => b.classList.remove('active'));
  selectedAmount = parseInt(this.value) || 0;
});

async function donate() {
  const customInput = document.getElementById('don-input');
  const errorEl = document.getElementById('don-error');
  const btn = document.getElementById('donate-btn');
  const amount = Number(customInput.value) || selectedAmount;

  errorEl.style.display = 'none';
  if (!amount || amount < 1) {
    errorEl.textContent = 'Veuillez choisir ou saisir un montant (minimum 1 €).';
    errorEl.style.display = 'block';
    return;
  }

  btn.textContent = 'Redirection vers le paiement sécurisé…';
  btn.disabled = true;
  try {
    const response = await fetch('/.netlify/functions/create-checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount })
    });
    const data = await response.json();
    if (response.ok && data.url) {
      window.location.href = data.url; // page de paiement HelloAsso
      return;
    }
    throw new Error(data.error || 'Erreur');
  } catch (e) {
    errorEl.textContent = 'Le paiement est momentanément indisponible. Merci de réessayer plus tard.';
    errorEl.style.display = 'block';
    btn.textContent = 'Je fais un don';
    btn.disabled = false;
  }
}

// Retour depuis HelloAsso (?don=merci, ?don=annule ou ?don=erreur)
(function () {
  const status = new URLSearchParams(window.location.search).get('don');
  if (status === 'merci') {
    const ok = document.getElementById('don-thanks');
    if (ok) ok.style.display = 'block';
  } else if (status === 'annule' || status === 'erreur') {
    const err = document.getElementById('don-error');
    if (err) {
      err.textContent = status === 'annule'
        ? 'Le paiement a été annulé. Vous pouvez réessayer quand vous voulez.'
        : "Le paiement n'a pas abouti. Vous pouvez réessayer.";
      err.style.display = 'block';
    }
  }
})();

// --- CONTACT FORM (envoi par email via FormSubmit) ---
async function submitForm(event) {
  event.preventDefault();
  const btn = document.getElementById('contact-submit-btn');
  const form = document.getElementById('contact-form');
  const success = document.getElementById('form-success');
  const error = document.getElementById('form-error');

  success.style.display = 'none';
  error.style.display = 'none';
  btn.textContent = 'Envoi en cours…';
  btn.disabled = true;

  const sujetSelect = document.getElementById('sujet');
  const sujetLabel = sujetSelect.options[sujetSelect.selectedIndex].text;

  const payload = {
    Nom: document.getElementById('nom').value,
    Prénom: document.getElementById('prenom').value,
    email: document.getElementById('email').value,
    Sujet: sujetSelect.value ? sujetLabel : 'Non précisé',
    Message: document.getElementById('message').value,
    _subject: 'Nouveau message depuis le site Un Pas Vers l\'Espoir',
    _template: 'table',
    _captcha: 'false'
  };

  try {
    const response = await fetch(`https://formsubmit.co/ajax/${CONTACT_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();

    if (response.ok && (result.success === true || result.success === 'true')) {
      form.reset();
      success.style.display = 'block';
      setTimeout(() => { success.style.display = 'none'; }, 6000);
    } else {
      error.style.display = 'block';
    }
  } catch (e) {
    error.style.display = 'block';
  } finally {
    btn.textContent = 'Envoyer le message';
    btn.disabled = false;
  }
}

// --- GALERIE : FILTRES ---
const filterBtns = document.querySelectorAll('.filter-btn');
const galerieItems = document.querySelectorAll('.galerie-item');

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    galerieItems.forEach(item => {
      const categories = item.dataset.category.split(' ');
      item.classList.toggle('hidden', filter !== 'all' && !categories.includes(filter));
    });
  });
});

// --- GALERIE : AGRANDIR UNE PHOTO ---
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');

galerieItems.forEach(item => {
  const img = item.querySelector('img');
  if (!img || item.classList.contains('is-video')) return;
  item.addEventListener('click', () => {
    if (item.classList.contains('no-photo')) return;
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCaption.textContent = item.querySelector('figcaption')?.textContent || '';
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
  });
});

function closeLightbox() {
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
}

lightbox.addEventListener('click', (e) => {
  if (e.target !== lightboxImg) closeLightbox();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

// --- ACTIVE NAV LINK ON SCROLL ---
const sections = document.querySelectorAll('section[id]');
const navLinkEls = document.querySelectorAll('.nav-link');

window.addEventListener('scroll', () => {
  let current = '';
  sections.forEach(section => {
    const sectionTop = section.offsetTop - 120;
    if (window.scrollY >= sectionTop) {
      current = section.getAttribute('id');
    }
  });

  navLinkEls.forEach(link => {
    link.style.color = '';
    if (link.getAttribute('href') === `#${current}`) {
      link.style.color = 'var(--yellow)';
    }
  });
});

// --- TILT EFFECT ON CARDS ---
document.querySelectorAll('.impact-card, .mission-card').forEach(card => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -6;
    const rotateY = ((x - centerX) / centerX) * 6;
    card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-6px)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = '';
  });
});

// --- PAGE LOAD ANIMATION ---
document.addEventListener('DOMContentLoaded', () => {
  document.body.style.opacity = '0';
  setTimeout(() => {
    document.body.style.transition = 'opacity 0.6s ease';
    document.body.style.opacity = '1';
  }, 50);
});
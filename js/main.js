/* ==========================================================================
   HOMEBEL — Shared Vanilla JS (ES6+)
   No external dependencies, no secrets in repository.
   ========================================================================== */

(() => {
  'use strict';

  /**
   * Конфигурация контактов и опциональной отправки в Telegram Bot API.
   * Для подключения бота задайте botToken и chatId и переключите enabled: true.
   */
  const HOMEBEL_CONFIG = {
    companyName: 'Homebel',
    primaryPhoneDisplay: '+7 (918) 433-98-52',
    primaryPhoneTel: '+79184339852',
    whatsappBaseUrl: 'https://wa.me/79184339852',
    telegramUrl: 'https://t.me/+79184339852',
    maxUrl: 'https://max.ru/u/f9LHodD0cOIKQjgenmfCjYMeeDegmozE8n4ilnsjHGIGFMFK1wWaoGp7osE',
    telegramBot: {
      enabled: false,
      botToken: '',
      chatId: ''
    }
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function extractDigits(value) {
    return String(value || '').replace(/\D/g, '');
  }

  function isValidPhone(value) {
    const digits = extractDigits(value);
    return digits.length >= 10 && digits.length <= 15;
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Fallback below
      }
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(textarea);
      return ok;
    } catch (_) {
      return false;
    }
  }

  async function sendToTelegramBotIfConfigured(text) {
    const { enabled, botToken, chatId } = HOMEBEL_CONFIG.telegramBot;
    if (!enabled || !botToken || !chatId) return;

    try {
      await fetch(`https://api.telegram.org/bot${encodeURIComponent(botToken)}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, text })
      });
    } catch (_) {
      // Never block messenger flow
    }
  }

  function buildLeadMessage({ source, name, phone, comment, channel, quizAnswers }) {
    const lines = [`Заявка с сайта HOMEBEL (${source})`];

    if (quizAnswers && Object.keys(quizAnswers).length > 0) {
      lines.push('');
      lines.push('Параметры кухни из квиза:');
      const labels = {
        shape: 'Форма',
        length: 'Длина по стенам',
        facades: 'Фасады',
        budget: 'Бюджет',
        timeline: 'Сроки'
      };
      Object.entries(labels).forEach(([key, label]) => {
        if (quizAnswers[key]) {
          lines.push(`- ${label}: ${quizAnswers[key]}`);
        }
      });
    }

    lines.push('');
    if (name) lines.push(`Имя: ${name}`);
    lines.push(`Телефон: ${phone}`);
    if (comment) lines.push(`Комментарий: ${comment}`);
    lines.push(`Удобный способ связи: ${channel}`);

    return lines.join('\n');
  }

  function setFieldError(input, message) {
    if (!input) return;
    input.classList.add('is-invalid');
    const container = input.closest('.field, .checkbox-field');
    const errorEl = container ? container.querySelector('.field__error') : null;
    if (errorEl) {
      if (message) errorEl.textContent = message;
      errorEl.classList.add('is-visible');
    }
  }

  function clearFieldError(input) {
    if (!input) return;
    input.classList.remove('is-invalid');
    const container = input.closest('.field, .checkbox-field');
    const errorEl = container ? container.querySelector('.field__error') : null;
    if (errorEl) {
      errorEl.classList.remove('is-visible');
    }
  }

  async function dispatchLeadForm(form, options = {}) {
    const phoneInput = form.querySelector('input[name="phone"]');
    const nameInput = form.querySelector('input[name="name"]');
    const commentInput = form.querySelector('[name="comment"]');
    const privacyInput = form.querySelector('input[name="privacy"]');
    const channelChecked = form.querySelector('input[name="channel"]:checked');
    const feedbackEl = form.querySelector('[data-form-feedback]');

    clearFieldError(phoneInput);
    clearFieldError(privacyInput);

    let firstInvalid = null;

    if (!phoneInput || !isValidPhone(phoneInput.value)) {
      setFieldError(phoneInput, 'Укажите корректный номер телефона (минимум 10 цифр).');
      firstInvalid = firstInvalid || phoneInput;
    }

    if (!privacyInput || !privacyInput.checked) {
      setFieldError(privacyInput, 'Подтвердите согласие на обработку персональных данных.');
      firstInvalid = firstInvalid || privacyInput;
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const name = nameInput ? nameInput.value.trim() : '';
    const phone = phoneInput.value.trim();
    const comment = commentInput ? commentInput.value.trim() : '';
    const channel = channelChecked ? channelChecked.value : 'WhatsApp';
    const source = form.dataset.formSource || options.source || 'Форма на сайте';

    const message = buildLeadMessage({
      source,
      name,
      phone,
      comment,
      channel,
      quizAnswers: options.quizAnswers || null
    });

    const waUrl = `${HOMEBEL_CONFIG.whatsappBaseUrl}?text=${encodeURIComponent(message)}`;
    const copied = await copyToClipboard(message);
    sendToTelegramBotIfConfigured(message);

    let title = 'Заявка сформирована';
    let description = '';

    if (channel === 'WhatsApp') {
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      title = 'Открываем WhatsApp с готовым текстом заявки';
      description = 'Если окно WhatsApp не открылось автоматически, нажмите кнопку ниже — текст расчёта уже подставлен.';
    } else if (channel === 'Telegram') {
      window.open(HOMEBEL_CONFIG.telegramUrl, '_blank', 'noopener,noreferrer');
      title = 'Открываем Telegram для отправки расчёта';
      description = copied
        ? 'Текст заявки скопирован в буфер обмена — просто вставьте его в чат Telegram и отправьте.'
        : 'Скопируйте текст заявки кнопкой ниже и вставьте его в чат Telegram.';
    } else if (channel === 'MAX') {
      title = 'Заявка готова к отправке в MAX';
      description = copied
        ? 'Текст заявки скопирован в буфер обмена. Откройте чат MAX по кнопке ниже и вставьте сообщение.'
        : 'Скопируйте текст заявки кнопкой ниже, откройте чат MAX и вставьте сообщение.';
    } else {
      title = 'Спасибо! Мы готовы перезвонить';
      description = copied
        ? `Текст заявки скопирован в буфер обмена. Вы также можете сразу позвонить нам на ${HOMEBEL_CONFIG.primaryPhoneDisplay} или отправить заявку в мессенджер.`
        : `Вы можете сразу позвонить нам на ${HOMEBEL_CONFIG.primaryPhoneDisplay} или отправить заявку в удобный мессенджер.`;
    }

    if (feedbackEl) {
      feedbackEl.innerHTML = `
        <div class="form-feedback__title">${escapeHtml(title)}</div>
        <div class="form-feedback__text">${escapeHtml(description)}</div>
        <div class="form-feedback__actions">
          <a class="msg-link" href="${escapeHtml(waUrl)}" target="_blank" rel="noopener noreferrer">Открыть WhatsApp</a>
          <a class="msg-link" href="${escapeHtml(HOMEBEL_CONFIG.telegramUrl)}" target="_blank" rel="noopener noreferrer">Открыть Telegram</a>
          <a class="msg-link" href="${escapeHtml(HOMEBEL_CONFIG.maxUrl)}" target="_blank" rel="noopener noreferrer">Открыть MAX</a>
          <a class="msg-link" href="tel:${escapeHtml(HOMEBEL_CONFIG.primaryPhoneTel)}">${escapeHtml(HOMEBEL_CONFIG.primaryPhoneDisplay)}</a>
          <button type="button" class="msg-link" data-copy-message>Скопировать текст заявки</button>
        </div>
      `;
      feedbackEl.classList.add('is-visible');

      const copyBtn = feedbackEl.querySelector('[data-copy-message]');
      if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
          const ok = await copyToClipboard(message);
          copyBtn.textContent = ok ? 'Текст скопирован ✓' : 'Не удалось скопировать';
        });
      }
    }
  }

  /* ------------------------------------------------------------------------
     0. Intro Curtain Preloader (0 -> 100 -> Slide Up)
     ------------------------------------------------------------------------ */
  function initPreloader() {
    if (!document.body) return;

    function markReady() {
      document.body.classList.add('is-ready');
      document.querySelectorAll('.hero__content [data-reveal]').forEach((el) => {
        el.classList.add('is-visible');
      });
    }

    if (!document.body.hasAttribute('data-preloader')) {
      markReady();
      return;
    }

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      markReady();
      return;
    }

    try {
      if (sessionStorage.getItem('sfAtLoaded')) {
        markReady();
        return;
      }
      sessionStorage.setItem('sfAtLoaded', '1');
    } catch (_) {}

    const curtain = document.createElement('div');
    curtain.className = 'preloader';
    curtain.setAttribute('aria-hidden', 'true');
    curtain.innerHTML = `
      <div></div>
      <div class="preloader__center">
        <div class="preloader__wordmark">HOMEBEL</div>
      </div>
      <div class="preloader__bottom">
        <div class="preloader__bar"><div class="preloader__fill" data-preloader-fill></div></div>
        <div class="preloader__percent" data-preloader-percent>0</div>
      </div>
    `;
    document.body.appendChild(curtain);

    const fillEl = curtain.querySelector('[data-preloader-fill]');
    const percentEl = curtain.querySelector('[data-preloader-percent]');
    const duration = 820;
    const startTime = performance.now();

    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 2.2);
      const value = Math.round(eased * 100);
      if (fillEl) fillEl.style.width = `${value}%`;
      if (percentEl) percentEl.textContent = String(value);

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        window.setTimeout(() => {
          markReady();
          curtain.classList.add('is-done');
          curtain.addEventListener('transitionend', () => curtain.remove(), { once: true });
          window.setTimeout(() => {
            if (curtain.parentNode) curtain.remove();
          }, 850);
        }, 120);
      }
    }

    requestAnimationFrame(step);
  }

  /* ------------------------------------------------------------------------
     1. Header Scroll State (Transparent -> Cream)
     ------------------------------------------------------------------------ */
  function initHeaderScroll() {
    const header = document.querySelector('[data-header]');
    if (!header) return;

    let lastY = window.scrollY;

    function update() {
      const y = window.scrollY;
      if (header.classList.contains('site-header--solid')) {
        header.classList.add('is-scrolled');
      } else {
        header.classList.toggle('is-scrolled', y > 40);
      }

      if (document.body.classList.contains('menu-open') || y <= 40) {
        header.classList.remove('is-hidden');
      } else if (y > 120 && y - lastY > 6) {
        header.classList.add('is-hidden');
      } else if (lastY - y > 4) {
        header.classList.remove('is-hidden');
      }
      lastY = y;
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     2. Mobile Burger Menu
     ------------------------------------------------------------------------ */
  function initBurgerMenu() {
    const burger = document.querySelector('[data-burger]');
    const drawer = document.querySelector('[data-mobile-menu]');
    const backdrop = document.querySelector('[data-mobile-backdrop]');
    if (!burger || !drawer) return;

    function setOpen(isOpen) {
      burger.setAttribute('aria-expanded', String(isOpen));
      drawer.classList.toggle('is-open', isOpen);
      drawer.setAttribute('aria-hidden', String(!isOpen));
      if ('inert' in drawer) drawer.inert = !isOpen;
      if (backdrop) backdrop.classList.toggle('is-open', isOpen);
      document.body.classList.toggle('menu-open', isOpen);
    }

    burger.addEventListener('click', () => {
      const currentlyOpen = burger.getAttribute('aria-expanded') === 'true';
      setOpen(!currentlyOpen);
    });

    if (backdrop) {
      backdrop.addEventListener('click', () => setOpen(false));
    }

    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => setOpen(false));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
        setOpen(false);
        burger.focus();
      }
    });

    setOpen(false);
  }

  /* ------------------------------------------------------------------------
     3. Scroll Reveal (IntersectionObserver — always active)
     ------------------------------------------------------------------------ */
  function initScrollReveal() {
    const elements = Array.from(document.querySelectorAll('[data-reveal]')).filter((el) => !el.closest('.hero__content'));
    if (elements.length === 0) return;

    if (!('IntersectionObserver' in window)) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const peekObserver = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-peeking');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0, rootMargin: '0px 0px 20% 0px' });

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          peekObserver.unobserve(entry.target);
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -10% 0px' });

    elements.forEach((el) => {
      peekObserver.observe(el);
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     4. Animated Trust Counters (IntersectionObserver — always active)
     ------------------------------------------------------------------------ */
  function initCounters() {
    const counters = document.querySelectorAll('[data-count-to]');
    if (counters.length === 0) return;

    function formatNumber(el, num) {
      const decimals = Number(el.dataset.countDecimals || 0);
      if (decimals > 0) {
        return num.toFixed(decimals).replace('.', ',');
      }
      const rounded = Math.round(num);
      if (el.dataset.countFormat === 'space') {
        return String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
      }
      return String(rounded);
    }

    function formatValue(el, num) {
      const prefix = el.dataset.countPrefix || '';
      const suffix = el.dataset.countSuffix || '';
      return `${prefix}${formatNumber(el, num)}${suffix}`;
    }

    function animate(el) {
      const target = Number(el.dataset.countTo);
      if (!Number.isFinite(target)) return;

      const duration = 1600;
      const startTime = performance.now();

      function tick(now) {
        const elapsed = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - elapsed, 3);
        const current = eased * target;
        el.textContent = formatValue(el, current);
        if (elapsed < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = formatValue(el, target);
        }
      }

      requestAnimationFrame(tick);
    }

    if (!('IntersectionObserver' in window)) {
      counters.forEach((el) => animate(el));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animate(entry.target);
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4, rootMargin: '0px 0px -8% 0px' });

    counters.forEach((el) => observer.observe(el));
  }

  /* ------------------------------------------------------------------------
     5. Catalog Desktop Hover Floating Photo Preview
     ------------------------------------------------------------------------ */
  function initCatalogPreview() {
    const list = document.querySelector('[data-catalog-list]');
    const preview = document.querySelector('[data-catalog-preview]');
    if (!list || !preview) return;

    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!canHover) return;

    const previewImg = preview.querySelector('img');
    const rows = list.querySelectorAll('[data-preview-src]');

    function positionPreview(clientX, clientY) {
      const offsetX = 150;
      const offsetY = -20;
      const maxX = window.innerWidth - 90;
      preview.style.left = `${Math.min(clientX + offsetX, maxX)}px`;
      preview.style.top = `${clientY + offsetY}px`;
    }

    rows.forEach((row) => {
      row.addEventListener('mouseenter', (event) => {
        const src = row.dataset.previewSrc;
        const alt = row.dataset.previewAlt || '';
        if (previewImg && src) {
          previewImg.src = src;
          previewImg.alt = alt;
        }
        positionPreview(event.clientX, event.clientY);
        preview.classList.add('is-visible');
      });

      row.addEventListener('mousemove', (event) => {
        positionPreview(event.clientX, event.clientY);
      });

      row.addEventListener('mouseleave', () => {
        preview.classList.remove('is-visible');
      });
    });

    list.addEventListener('mouseleave', () => {
      preview.classList.remove('is-visible');
    });
  }

  /* ------------------------------------------------------------------------
     6. 6-Step Interactive Kitchen Quiz
     ------------------------------------------------------------------------ */
  function initQuiz() {
    const quizEl = document.querySelector('[data-quiz]');
    if (!quizEl) return;

    const steps = Array.from(quizEl.querySelectorAll('[data-quiz-step]'));
    const totalSteps = steps.length;
    const progressFill = quizEl.querySelector('[data-quiz-progress-fill]');
    const stepLabel = quizEl.querySelector('[data-quiz-step-label]');
    const backBtn = quizEl.querySelector('[data-quiz-back]');
    const summaryEl = quizEl.querySelector('[data-quiz-summary]');
    const quizForm = quizEl.querySelector('[data-quiz-form]');

    let currentStep = 1;
    const answers = {};

    function renderSummaryTags() {
      if (!summaryEl) return;
      const values = Object.values(answers).filter(Boolean);
      summaryEl.innerHTML = values
        .map((val) => `<span class="quiz-tag">${escapeHtml(val)}</span>`)
        .join('');
    }

    function goToStep(stepNumber) {
      currentStep = Math.max(1, Math.min(totalSteps, stepNumber));

      steps.forEach((stepEl) => {
        const num = Number(stepEl.dataset.quizStep);
        stepEl.classList.toggle('is-active', num === currentStep);
      });

      if (stepLabel) {
        stepLabel.textContent = `Шаг ${currentStep} из ${totalSteps}`;
      }

      if (progressFill) {
        progressFill.style.width = `${(currentStep / totalSteps) * 100}%`;
      }

      if (backBtn) {
        backBtn.hidden = currentStep <= 1;
      }

      if (currentStep === totalSteps) {
        renderSummaryTags();
      }
    }

    quizEl.querySelectorAll('[data-quiz-option]').forEach((optionBtn) => {
      optionBtn.addEventListener('click', () => {
        const stepEl = optionBtn.closest('[data-quiz-step]');
        const key = stepEl ? stepEl.dataset.quizKey : '';
        const value = optionBtn.dataset.quizValue || optionBtn.textContent.trim();

        if (key) {
          answers[key] = value;
        }

        if (stepEl) {
          stepEl.querySelectorAll('[data-quiz-option]').forEach((btn) => {
            btn.classList.toggle('is-selected', btn === optionBtn);
          });
        }

        if (currentStep < totalSteps) {
          window.setTimeout(() => goToStep(currentStep + 1), 130);
        }
      });
    });

    if (backBtn) {
      backBtn.addEventListener('click', () => {
        if (currentStep > 1) goToStep(currentStep - 1);
      });
    }

    if (quizForm) {
      quizForm.addEventListener('submit', (event) => {
        event.preventDefault();
        dispatchLeadForm(quizForm, {
          source: 'Квиз расчёта кухни',
          quizAnswers: answers
        });
      });

      const phoneInput = quizForm.querySelector('input[name="phone"]');
      const privacyInput = quizForm.querySelector('input[name="privacy"]');
      if (phoneInput) phoneInput.addEventListener('input', () => clearFieldError(phoneInput));
      if (privacyInput) privacyInput.addEventListener('change', () => clearFieldError(privacyInput));
    }

    goToStep(1);
  }

  /* ------------------------------------------------------------------------
     7. Standard Lead Forms & Catalog Prefill
     ------------------------------------------------------------------------ */
  function initLeadForms() {
    document.querySelectorAll('[data-lead-form]').forEach((form) => {
      const phoneInput = form.querySelector('input[name="phone"]');
      const privacyInput = form.querySelector('input[name="privacy"]');

      if (phoneInput) phoneInput.addEventListener('input', () => clearFieldError(phoneInput));
      if (privacyInput) privacyInput.addEventListener('change', () => clearFieldError(privacyInput));

      form.addEventListener('submit', (event) => {
        event.preventDefault();
        dispatchLeadForm(form);
      });
    });
  }

  function initCatalogPrefill() {
    const ctaForm = document.querySelector('#cta-form');
    if (!ctaForm) return;
    const commentInput = ctaForm.querySelector('[name="comment"]');
    const phoneInput = ctaForm.querySelector('input[name="phone"]');

    document.querySelectorAll('[data-prefill-item]').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        const item = btn.dataset.prefillItem;
        if (commentInput && item) {
          commentInput.value = `Интересует: ${item}. Подскажите стоимость под мои размеры.`;
        }
        ctaForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (phoneInput) {
          window.setTimeout(() => phoneInput.focus({ preventScroll: true }), 420);
        }
        event.preventDefault();
      });
    });
  }

  /* ------------------------------------------------------------------------
     8. Lightbox Gallery
     ------------------------------------------------------------------------ */
  function initLightbox() {
    const triggers = Array.from(document.querySelectorAll('[data-lightbox]'));
    if (triggers.length === 0) return;

    const modal = document.createElement('div');
    modal.className = 'lightbox';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Просмотр фотографии работы');
    modal.innerHTML = `
      <button type="button" class="lightbox__close" aria-label="Закрыть просмотр">&times;</button>
      <div class="lightbox__dialog">
        <div class="lightbox__stage">
          <button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="Предыдущее фото">&#8249;</button>
          <img class="lightbox__img" src="" alt="">
          <button type="button" class="lightbox__nav lightbox__nav--next" aria-label="Следующее фото">&#8250;</button>
        </div>
        <div class="lightbox__bar">
          <div class="lightbox__caption" data-lightbox-caption></div>
          <div class="lightbox__counter" data-lightbox-counter></div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    const imgEl = modal.querySelector('.lightbox__img');
    const captionEl = modal.querySelector('[data-lightbox-caption]');
    const counterEl = modal.querySelector('[data-lightbox-counter]');
    const closeBtn = modal.querySelector('.lightbox__close');
    const prevBtn = modal.querySelector('.lightbox__nav--prev');
    const nextBtn = modal.querySelector('.lightbox__nav--next');

    let currentIndex = 0;
    let lastFocused = null;
    let touchStartX = 0;

    function showSlide(index) {
      currentIndex = (index + triggers.length) % triggers.length;
      const trigger = triggers[currentIndex];
      const thumb = trigger.querySelector('img');
      const src = trigger.dataset.lightboxSrc || (thumb ? thumb.getAttribute('src') : '');
      const caption = trigger.dataset.lightboxCaption || (thumb ? thumb.getAttribute('alt') : '') || '';

      imgEl.classList.remove('is-loaded');
      imgEl.onload = () => imgEl.classList.add('is-loaded');
      imgEl.onerror = () => imgEl.classList.add('is-loaded');
      imgEl.src = src;
      imgEl.alt = caption;
      captionEl.textContent = caption;
      counterEl.textContent = `${currentIndex + 1} / ${triggers.length}`;

      if (imgEl.complete) {
        requestAnimationFrame(() => imgEl.classList.add('is-loaded'));
      }
    }

    function openLightbox(index) {
      lastFocused = document.activeElement;
      showSlide(index);
      modal.classList.add('is-open');
      document.body.classList.add('lightbox-open');
      closeBtn.focus();
    }

    function closeLightbox() {
      modal.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    triggers.forEach((trigger, index) => {
      trigger.addEventListener('click', () => openLightbox(index));
    });

    closeBtn.addEventListener('click', closeLightbox);
    prevBtn.addEventListener('click', () => showSlide(currentIndex - 1));
    nextBtn.addEventListener('click', () => showSlide(currentIndex + 1));

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeLightbox();
    });

    modal.addEventListener('touchstart', (event) => {
      if (event.changedTouches && event.changedTouches[0]) {
        touchStartX = event.changedTouches[0].screenX;
      }
    }, { passive: true });

    modal.addEventListener('touchend', (event) => {
      if (!event.changedTouches || !event.changedTouches[0]) return;
      const deltaX = event.changedTouches[0].screenX - touchStartX;
      if (Math.abs(deltaX) > 45) {
        showSlide(deltaX < 0 ? currentIndex + 1 : currentIndex - 1);
      }
    }, { passive: true });

    document.addEventListener('keydown', (event) => {
      if (!modal.classList.contains('is-open')) return;
      if (event.key === 'Escape') closeLightbox();
      if (event.key === 'ArrowLeft') showSlide(currentIndex - 1);
      if (event.key === 'ArrowRight') showSlide(currentIndex + 1);
    });
  }

  /* ------------------------------------------------------------------------
     9. FAQ Accordions
     ------------------------------------------------------------------------ */
  function initAccordions() {
    document.querySelectorAll('[data-accordion]').forEach((accordion) => {
      accordion.querySelectorAll('.faq-item__trigger').forEach((trigger) => {
        trigger.addEventListener('click', () => {
          const item = trigger.closest('.faq-item');
          if (!item) return;
          const isOpen = trigger.getAttribute('aria-expanded') === 'true';
          accordion.querySelectorAll('.faq-item').forEach((otherItem) => {
            if (otherItem !== item) {
              otherItem.classList.remove('is-open');
              const otherTrigger = otherItem.querySelector('.faq-item__trigger');
              if (otherTrigger) otherTrigger.setAttribute('aria-expanded', 'false');
            }
          });
          trigger.setAttribute('aria-expanded', String(!isOpen));
          item.classList.toggle('is-open', !isOpen);
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     10. Mobile Bottom Action Dock & Measurement Modal
     ------------------------------------------------------------------------ */
  function initMobileDockAndModal() {
    if (!document.querySelector('.mobile-dock')) {
      const dock = document.createElement('nav');
      dock.className = 'mobile-dock';
      dock.setAttribute('aria-label', 'Быстрая связь');
      dock.innerHTML = `
        <a class="mobile-dock__item" href="tel:${escapeHtml(HOMEBEL_CONFIG.primaryPhoneTel)}">
          <span class="mobile-dock__icon" aria-hidden="true">
            <svg viewBox="30 30 120 120" fill="currentColor" aria-hidden="true"><path d="M68.344 111.632c28.638 28.637 61.164 42.072 72.125 31.112 5.498-5.499 7.434-10.57 8.133-13.883.307-1.45-.428-2.88-1.678-3.676l-.608-.388c-5.472-3.487-14.826-9.446-23.879-15.64-2.239-1.532-4.384-1.697-9.192 1.414-6.01 3.889-8.839 4.596-11.667 4.596-2.829 0-8.486-3.535-20.86-15.91s-15.91-18.031-15.91-20.86c0-2.828.707-5.656 4.596-11.667 3.112-4.808 2.947-6.953 1.415-9.192-6.194-9.053-12.154-18.406-15.64-23.878l-.389-.61c-.796-1.249-2.226-1.983-3.675-1.677-3.314.7-8.385 2.635-13.884 8.134-10.96 10.96 2.475 43.487 31.113 72.125"/></svg>
          </span>
          <span>Позвонить</span>
        </a>
        <a class="mobile-dock__item" href="${escapeHtml(HOMEBEL_CONFIG.whatsappBaseUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="mobile-dock__icon mobile-dock__icon--wa" aria-hidden="true">
            <svg viewBox="60 60 128 128" fill="currentColor" aria-hidden="true"><path d="M141.048 131.75c1.55 0 9.3 3.875 10.85 4.65.237.119.475.219.709.318l.012.005c1.293.546 2.5 1.055 3.154 4.327.775 0 .775 3.1-.775 6.975-.775 3.1-6.975 6.975-10.075 6.975-.519 0-1.016.044-1.546.09l-.019.002c-2.634.233-6.092.539-17.035-3.967-13.582-5.432-22.998-18.601-25.642-22.298-.374-.523-.612-.856-.708-.952-.132-.264-.398-.685-.75-1.241-1.715-2.707-5.45-8.603-5.45-15.034 0-7.75 3.875-11.625 5.425-13.175s3.1-1.55 3.875-1.55h3.1c.775 0 2.325 0 3.1 2.325 1.55 3.1 4.65 10.85 4.65 11.625 0 .259.086.516.173.775.172.516.344 1.034-.173 1.55-.387.388-.581.775-.775 1.162-.193.388-.387.775-.775 1.163l-2.325 2.325c-.775.775-1.55 1.55-.775 3.1s3.875 6.975 8.525 10.85c5.232 4.578 9.36 6.397 11.453 7.318.387.171.705.311.947.432 1.55 0 2.325 0 3.1-.775.387-.773 1.352-1.932 2.318-3.091l.007-.009.007-.009c.966-1.159 1.932-2.318 2.318-3.091.775-1.55 1.55-1.55 3.1-.775"/><path fill-rule="evenodd" d="M124 62c16.275 0 31.775 6.2 43.4 17.825s18.6 27.125 18.6 43.4c0 34.1-27.9 62-62 62-10.075 0-20.15-3.1-29.45-7.75L62 186l8.525-31C65.1 145.7 62 134.85 62 124c0-34.1 27.9-62 62-62m-.002 113.15c-9.3 0-18.6-2.325-26.35-6.975l-1.55-.775-19.375 5.425 5.425-18.6-1.55-2.325c-5.425-8.525-7.75-17.825-7.75-27.125 0-27.9 23.25-51.15 51.15-51.15 13.95 0 26.35 5.425 36.425 14.725 10.075 10.075 14.725 22.475 14.725 36.425 0 27.125-22.475 50.375-51.15 50.375" clip-rule="evenodd"/></svg>
          </span>
          <span>WhatsApp</span>
        </a>
        <a class="mobile-dock__item" href="${escapeHtml(HOMEBEL_CONFIG.telegramUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="mobile-dock__icon mobile-dock__icon--tg" aria-hidden="true">
            <svg viewBox="50 75 135 110" fill="currentColor" aria-hidden="true"><path d="M129.362 93.057q-16.659 6.93-66.588 28.682-8.107 3.225-8.494 6.308c-.436 3.475 3.916 4.844 9.842 6.707l.12.038q1.155.361 2.377.756c5.83 1.895 13.672 4.113 17.749 4.201q5.547.12 12.382-4.574 46.65-31.491 48.162-31.833c.711-.162 1.696-.365 2.364.228.668.594.602 1.718.531 2.019-.431 1.838-17.512 17.718-26.351 25.936l-.074.068c-2.717 2.526-4.64 4.315-5.037 4.726-.894.93-1.807 1.81-2.684 2.655-5.415 5.221-9.477 9.136.226 15.53 4.649 3.064 8.373 5.6 12.085 8.128l.031.02c4.064 2.768 8.119 5.53 13.365 8.968 1.336.876 2.613 1.787 3.856 2.673 4.731 3.372 8.981 6.402 14.232 5.919 3.051-.281 6.202-3.149 7.803-11.706 3.782-20.221 11.218-64.035 12.936-82.09.15-1.582-.039-3.606-.191-4.495-.152-.888-.47-2.155-1.625-3.092-1.368-1.11-3.48-1.344-4.424-1.328-4.295.076-10.884 2.367-42.593 15.556"/></svg>
          </span>
          <span>Telegram</span>
        </a>
        <a class="mobile-dock__item" href="${escapeHtml(HOMEBEL_CONFIG.maxUrl)}" target="_blank" rel="noopener noreferrer">
          <span class="mobile-dock__icon mobile-dock__icon--max" aria-hidden="true">
            <svg viewBox="95 96 310 310" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M253.223 398.85c-29.441 0-43.123-4.298-66.905-21.49-15.043 19.341-62.679 34.456-64.756 8.596 0-19.412-4.298-35.816-9.17-53.725C106.59 310.168 100 285.598 100 249.997 100 164.968 169.771 101 252.435 101c82.736 0 147.564 67.12 147.564 149.784.278 81.386-65.391 147.632-146.776 148.066m1.218-224.355c-40.258-2.077-71.633 25.788-78.582 69.484-5.73 36.175 4.442 80.229 13.109 82.522 4.155 1.002 14.613-7.45 21.132-13.969a74.5 74.5 0 0 0 36.39 12.966c41.713 2.006 77.356-29.75 80.157-71.418 1.63-41.756-30.487-77.123-72.206-79.513z" clip-rule="evenodd"/></svg>
          </span>
          <span>MAX</span>
        </a>
        <button type="button" class="mobile-dock__btn-zamer" data-open-modal="zamer">
          <span aria-hidden="true">→</span>
          <span>Заявка</span>
        </button>
      `;
      document.body.appendChild(dock);
    }

    let modal = document.querySelector('#zamer-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'zamer-modal';
      modal.className = 'modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'zamer-modal-title');
      modal.innerHTML = `
        <div class="modal__box">
          <button type="button" class="modal__close" data-close-modal aria-label="Закрыть">&times;</button>
          <h2 class="modal__title" id="zamer-modal-title">Вызвать замерщика</h2>
          <p class="modal__subtitle">Оставьте телефон — договоримся о замере в удобный день. Стоимость замера входит в стоимость мебели.</p>
          <form class="form-grid" data-modal-lead-form data-form-source="Вызов замерщика" novalidate>
            <div class="field">
              <label class="field__label" for="zamer-name">Ваше имя</label>
              <input class="field__underline" id="zamer-name" name="name" type="text" placeholder="Имя" autocomplete="name">
            </div>
            <div class="field">
              <label class="field__label" for="zamer-phone">Телефон *</label>
              <input class="field__underline" id="zamer-phone" name="phone" type="tel" placeholder="+7 (___) ___-__-__" autocomplete="tel" required>
              <span class="field__error">Укажите корректный номер телефона.</span>
            </div>
            <div class="field">
              <label class="field__label" for="zamer-comment">Что нужно замерить и когда удобно</label>
              <input class="field__underline" id="zamer-comment" name="comment" type="text" placeholder="Например: кухня 3 м, удобно в субботу">
            </div>
            <div class="field">
              <span class="field__label">Как удобнее связаться</span>
              <div class="channel-picker">
                <label class="channel-option"><input type="radio" name="channel" value="WhatsApp" checked><span>WhatsApp</span></label>
                <label class="channel-option"><input type="radio" name="channel" value="Telegram"><span>Telegram</span></label>
                <label class="channel-option"><input type="radio" name="channel" value="MAX"><span>MAX</span></label>
                <label class="channel-option"><input type="radio" name="channel" value="Звонок"><span>Звонок</span></label>
              </div>
            </div>
            <div class="checkbox-field">
              <label class="checkbox-label">
                <input type="checkbox" name="privacy">
                <span>Даю согласие на обработку персональных данных согласно <a href="privacy.html">политике конфиденциальности</a></span>
              </label>
              <span class="field__error">Подтвердите согласие с политикой конфиденциальности.</span>
            </div>
            <div>
              <button class="btn btn--accent btn--full" type="submit">Записаться на замер</button>
            </div>
            <div class="form-feedback" data-form-feedback role="status" aria-live="polite"></div>
          </form>
        </div>
      `;
      document.body.appendChild(modal);
    }

    const modalForm = modal.querySelector('[data-modal-lead-form]');
    if (modalForm) {
      const phoneInput = modalForm.querySelector('input[name="phone"]');
      const privacyInput = modalForm.querySelector('input[name="privacy"]');
      if (phoneInput) phoneInput.addEventListener('input', () => clearFieldError(phoneInput));
      if (privacyInput) privacyInput.addEventListener('change', () => clearFieldError(privacyInput));

      modalForm.addEventListener('submit', (event) => {
        event.preventDefault();
        dispatchLeadForm(modalForm);
      });
    }

    let lastFocused = null;
    function openModal() {
      lastFocused = document.activeElement;
      modal.classList.add('is-open');
      document.body.classList.add('lightbox-open');
      const nameField = modal.querySelector('#zamer-name');
      if (nameField) nameField.focus();
    }

    function closeModal() {
      modal.classList.remove('is-open');
      document.body.classList.remove('lightbox-open');
      if (lastFocused && typeof lastFocused.focus === 'function') {
        lastFocused.focus();
      }
    }

    document.querySelectorAll('[data-open-modal="zamer"]').forEach((trigger) => {
      trigger.addEventListener('click', (event) => {
        event.preventDefault();
        openModal();
      });
    });

    modal.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', closeModal);
    });

    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && modal.classList.contains('is-open')) {
        closeModal();
      }
    });
  }

  /* ------------------------------------------------------------------------
     11. Scroll-Fill Word-by-Word Text Reveal ([data-scroll-fill])
     ------------------------------------------------------------------------ */
  function initScrollFillText() {
    const blocks = Array.from(document.querySelectorAll('[data-scroll-fill]'));
    if (blocks.length === 0) return;

    const vh = window.innerHeight || 800;
    const prepared = blocks.map((el) => {
      const rawText = el.textContent.trim();
      const words = rawText.split(/\s+/).filter(Boolean);
      el.innerHTML = words
        .map((word) => `<span class="sf-at-w">${escapeHtml(word)}</span>`)
        .join(' ');
      const initialTop = el.getBoundingClientRect().top + window.scrollY;
      // If block starts above the fold on load, anchor fill start near its initial position
      // so the text begins muted and fills word-by-word as the user scrolls.
      const aboveFold = initialTop < vh * 0.78;
      return {
        el,
        spans: Array.from(el.querySelectorAll('.sf-at-w')),
        aboveFold,
        initialRectTop: initialTop - window.scrollY
      };
    });

    let rafId = null;

    function update() {
      rafId = null;
      const curVh = window.innerHeight || 800;

      prepared.forEach(({ el, spans, aboveFold, initialRectTop }) => {
        if (spans.length === 0) return;
        const rect = el.getBoundingClientRect();
        const startY = aboveFold ? Math.min(curVh * 0.9, initialRectTop - 10) : curVh * 0.9;
        const endY = aboveFold ? Math.max(curVh * 0.04, startY - 380) : curVh * 0.16;
        const rawProgress = (startY - rect.top) / Math.max(1, startY - endY);
        const progress = Math.max(0, Math.min(1, rawProgress));
        const filledCount = Math.round(progress * spans.length);

        spans.forEach((span, idx) => {
          span.classList.toggle('is-filled', idx < filledCount);
        });

        const container = el.parentElement;
        if (container) {
          const threshold = window.innerWidth <= 767 ? 0.35 : 0.55;
          container.querySelectorAll('[data-reveal-after-fill]').forEach((followEl) => {
            followEl.classList.toggle('is-visible', progress >= threshold);
          });
        }
      });
    }

    function requestUpdate() {
      if (rafId !== null) return;
      rafId = requestAnimationFrame(update);
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate, { passive: true });
    update();
  }

  /* ------------------------------------------------------------------------
     Bootstrap
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', () => {
    initPreloader();
    initHeaderScroll();
    initBurgerMenu();
    initScrollReveal();
    initScrollFillText();
    initCounters();
    initCatalogPreview();
    initQuiz();
    initLeadForms();
    initCatalogPrefill();
    initLightbox();
    initAccordions();
    initMobileDockAndModal();
  });
})();

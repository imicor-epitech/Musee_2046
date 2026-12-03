// Le Guide : discussion simple avec réponses locales de secours si l'IA est indisponible.
'use strict';
(() => {
  const form = document.getElementById('copilot-form');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const input = $('q'), messagesEl = $('answer'), state = $('ai-state'), sendBtn = $('ask');
  const panel = $('copilote'), closeBtn = $('copilot-close');
  let iaDispo = false;
  let lastOpener = null;
  const history = [];

  function closePanel() {
    if (panel.hidden) return;
    panel.hidden = true;
    document.querySelectorAll('[data-copilot-open]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    lastOpener?.focus();
  }

  document.querySelectorAll('[data-copilot-open]').forEach(button => button.addEventListener('click', () => {
    lastOpener = button;
    panel.hidden = false;
    document.querySelectorAll('[data-copilot-open]').forEach(opener => opener.setAttribute('aria-expanded', 'true'));
    input.focus();
  }));
  closeBtn.addEventListener('click', closePanel);
  panel.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePanel();
    }
  });

  function setState(on, text) {
    iaDispo = on;
    state.querySelector('.dot').className = `dot ${on ? 'on' : 'off'}`;
    state.lastChild.textContent = ` ${text}`;
  }

  const statusReady = fetch('/api/status')
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(s => s.ia
      ? setState(true, 'En ligne')
      : setState(false, 'Hors ligne : réponses limitées'))
    .catch(() => setState(false, 'Hors ligne : réponses limitées'));

  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const SYN = {
    espace: ['espace', 'cosmos', 'astronomie', 'planete', 'lune', 'etoile', 'fusee', 'comete'],
    sante: ['sante', 'medecine', 'vaccin', 'maladie', 'biologie', 'genetique', 'organe'],
    climat: ['climat', 'environnement', 'ecologie', 'ocean', 'eau', 'plastique', 'recyclage', 'energie', 'biodiversite'],
    numerique: ['numerique', 'informatique', 'ia', 'intelligence', 'code', 'internet', 'smartphone', 'logiciel'],
    societe: ['inclusion', 'accessibilite', 'savoir', 'education', 'collectif', 'signes', 'sourd']
  };

  function localGuide(question, data) {
    const q = norm(question);
    if (/^(bonjour|salut|coucou|hello|bonsoir)\b/.test(q)) {
      return 'Bonjour ! Je suis en mode hors ligne, donc mes réponses sont limitées. Tu peux me demander des informations sur les œuvres du musée.';
    }

    const words = q.split(/[^a-z0-9]+/).filter(word => word.length > 3);
    const themes = Object.values(SYN).filter(terms => terms.some(term => q.includes(term))).flat();
    const related = data.oeuvres.map(oeuvre => {
      const text = norm([oeuvre.titre, oeuvre.resume, oeuvre.tags.join(' '), oeuvre.salle].join(' '));
      const score = words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0)
        + themes.reduce((total, term) => total + (text.includes(term) ? 2 : 0), 0);
      return { oeuvre, score };
    }).filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);

    if (!related.length) {
      return 'Je suis en mode hors ligne, alors je ne peux pas répondre à cette question. Essaie de me parler d’une œuvre, de l’espace, de la santé ou du climat.';
    }
    const oeuvre = related[0].oeuvre;
    return `En mode hors ligne, je peux seulement m’appuyer sur le catalogue. ${oeuvre.titre} (${oeuvre.annee}) : ${oeuvre.resume} Tu veux en savoir plus ?`;
  }

  function addMessage(role, text) {
    const item = document.createElement('article');
    item.className = `chat-message ${role}`;
    const speaker = document.createElement('span');
    speaker.className = 'chat-speaker';
    speaker.textContent = role === 'user' ? 'Toi' : 'Le Guide';
    const content = document.createElement('p');
    content.textContent = text;
    item.append(speaker, content);
    messagesEl.append(item);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const question = input.value.trim();
    if (!question || sendBtn.disabled) return;

    input.value = '';
    addMessage('user', question);
    history.push({ role: 'user', content: question });
    sendBtn.disabled = true;
    sendBtn.textContent = '…';
    messagesEl.setAttribute('aria-busy', 'true');

    try {
      await statusReady;
      const data = await Musee.load();
      let reply = '';
      if (iaDispo) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 15000);
        try {
          const response = await fetch('/api/copilot', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: history.slice(-9) }),
            signal: ctrl.signal
          });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          const result = await response.json();
          if (typeof result.reply !== 'string' || !result.reply.trim()) throw new Error('Réponse vide');
          reply = result.reply.trim();
        } catch (error) {
          setState(false, 'Hors ligne : réponses limitées');
        } finally {
          clearTimeout(timer);
        }
      }

      if (!reply) reply = localGuide(question, data);
      history.push({ role: 'assistant', content: reply });
      addMessage('assistant', reply);
    } catch (error) {
      console.error('[copilote] impossible de charger le musée :', error);
      const reply = 'Désolé, je ne peux pas répondre pour le moment. Réessaie dans un instant.';
      history.push({ role: 'assistant', content: reply });
      addMessage('assistant', reply);
    } finally {
      messagesEl.removeAttribute('aria-busy');
      sendBtn.disabled = false;
      sendBtn.textContent = 'Envoyer';
      input.focus();
    }
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
  });
})();

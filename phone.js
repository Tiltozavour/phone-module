var _ = Object.defineProperty;
var S = (g, n, t) => n in g ? _(g, n, { enumerable: !0, configurable: !0, writable: !0, value: t }) : g[n] = t;
var b = (g, n, t) => S(g, typeof n != "symbol" ? n + "" : n, t);
class l {
  static registerSettings() {
    game.settings.register("phone-module", this.SETTING_KEY, {
      name: "Phone Data Store",
      scope: "world",
      config: !1,
      type: Object,
      default: {}
      // Формат: { [actorId]: { contacts: [...], messages: {...} } }
    });
  }
  /** Получить данные смартфона для конкретного персонажа */
  static getActorData(n) {
    const t = game.settings.get("phone-module", this.SETTING_KEY) || {};
    return t[n] ? t[n] : {
      contacts: [
        {
          id: "jack-toreador",
          name: "Джек (Тореадор)",
          avatar: "icons/svg/mystery-man.svg",
          lastMessage: "Жду тебя возле Клуб Жаннет."
        }
      ],
      messages: {
        "jack-toreador": [
          {
            id: "m1",
            senderId: "jack-toreador",
            senderName: "Джек",
            text: "Привет! Есть разговор не для чужих ушей.",
            timestamp: "22:15",
            isIncoming: !0
          }
        ]
      }
    };
  }
  /** Отправить сообщение от текущего актера конкретному контакту */
  static async sendMessage(n, t, o, s = !1) {
    const e = structuredClone(game.settings.get("phone-module", this.SETTING_KEY) || {});
    e[n] || (e[n] = this.getActorData(n));
    const a = e[n];
    a.messages[t] || (a.messages[t] = []);
    const c = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), r = {
      id: `msg-${Date.now()}`,
      senderId: s ? t : n,
      senderName: s ? "Собеседник" : "Вы",
      text: o.trim(),
      timestamp: c,
      isIncoming: s
    };
    a.messages[t].push(r);
    const m = a.contacts.find((u) => u.id === t);
    m && (m.lastMessage = o.trim()), await game.settings.set("phone-module", this.SETTING_KEY, e);
  }
  /**
   * Отправить сообщение от GM (НПС) конкретному игроку/актеру
   */
  static async sendNPCMessage(n, t, o, s, e = "icons/svg/mystery-man.svg") {
    var h, f, v, y;
    const a = (h = game.actors) == null ? void 0 : h.get(n), i = (f = game.actors) == null ? void 0 : f.get(t);
    if (i && i.hasPlayerOwner) {
      (v = ui.notifications) == null || v.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
      return;
    }
    const c = structuredClone(game.settings.get("phone-module", this.SETTING_KEY) || {});
    c[n] || (c[n] = this.getActorData(n));
    const r = c[n];
    let m = r.contacts.find((T) => T.id === t);
    m ? m.lastMessage = s : (m = {
      id: t,
      name: o,
      avatar: e,
      lastMessage: s
    }, r.contacts.push(m)), r.messages[t] || (r.messages[t] = []);
    const d = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    r.messages[t].push({
      id: `msg-${Date.now()}`,
      senderId: t,
      senderName: o,
      text: s.trim(),
      timestamp: d,
      isIncoming: !0
    }), await game.settings.set("phone-module", this.SETTING_KEY, c), (y = ui.notifications) == null || y.info(`📱 [SMS] Сообщение отправлено для ${(a == null ? void 0 : a.name) || n}`);
  }
  /**
   * Добавить новый контакт вручную персонажу
   */
  /**
    * Добавить новый контакт вручную персонажу
    */
  static async addContact(n, t, o = "icons/svg/mystery-man.svg", s, e) {
    var u, d;
    const a = structuredClone(game.settings.get("phone-module", this.SETTING_KEY) || {});
    a[n] || (a[n] = this.getActorData(n));
    const i = a[n], c = `contact-${Date.now()}`;
    if (i.contacts.find((h) => h.name.toLowerCase() === t.toLowerCase())) {
      (u = ui.notifications) == null || u.warn("Контакт с таким именем уже существует!");
      return;
    }
    const m = s && s.trim() ? s.trim() : `555-${Math.floor(1e3 + Math.random() * 9e3)}`;
    i.contacts.push({
      id: c,
      name: t.trim(),
      avatar: o.trim() || "icons/svg/mystery-man.svg",
      phone: m,
      note: e ? e.trim() : "",
      lastMessage: ""
    }), await game.settings.set("phone-module", this.SETTING_KEY, a), (d = ui.notifications) == null || d.info(`📇 Контакт "${t}" сохранён!`);
  }
  /**
   * Удалить контакт и переписку с ним
   */
  static async removeContact(n, t) {
    var i;
    const o = structuredClone(game.settings.get("phone-module", this.SETTING_KEY) || {});
    if (!o[n])
      return;
    const s = o[n], e = s.contacts.find((c) => c.id === t), a = e ? e.name : "Контакт";
    s.contacts = s.contacts.filter((c) => c.id !== t), s.messages && s.messages[t] && delete s.messages[t], await game.settings.set("phone-module", this.SETTING_KEY, o), (i = ui.notifications) == null || i.info(`🗑️ Контакт "${a}" удалён.`);
  }
}
b(l, "SETTING_KEY", "chat-history-v2");
Hooks.once("init", () => {
  l.registerSettings();
});
class p {
  /** Получить текущий выбранный шрифт (с безопасной проверкой) */
  static getFont() {
    var n;
    try {
      return (((n = game.settings) == null ? void 0 : n.get("phone-module", l.SETTING_KEY)) || {})._globalFont || "system-ui, sans-serif";
    } catch {
      return "system-ui, sans-serif";
    }
  }
  /** Установить новый шрифт и сохранить его */
  static async setFont(n) {
    try {
      const t = structuredClone(game.settings.get("phone-module", l.SETTING_KEY) || {});
      t._globalFont = n, await game.settings.set("phone-module", l.SETTING_KEY, t);
      const o = document.querySelector(".phone-wrapper");
      o && o.style.setProperty("--phone-font", n);
    } catch (t) {
      console.error("Phone Module | Ошибка при сохранении шрифта:", t);
    }
  }
  /** Установить выбранного ГМом персонажа для просмотра */
  static setGMSelectedActor(n) {
    var o;
    if (!n || n === "gm-admin") {
      this.selectedByGM = null;
      return;
    }
    const t = (o = game.actors) == null ? void 0 : o.get(n);
    t && (this.selectedByGM = {
      actorId: t.id,
      name: t.name,
      avatar: t.img || "icons/svg/mystery-man.svg",
      isGM: !0
    });
  }
  /** Получить текущего выбранного ГМом персонажа (если есть) */
  static getGMSelectedActorId() {
    var n;
    return ((n = this.selectedByGM) == null ? void 0 : n.actorId) || "";
  }
  /** Получить текущего владельца открываемого смартфона */
  static getCurrentOwner() {
    var s, e;
    const n = game.user, t = n.isGM;
    if (t && this.selectedByGM)
      return this.selectedByGM;
    const o = (e = (s = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : s.controlled) == null ? void 0 : e[0];
    if (o && o.actor) {
      const a = o.actor;
      return {
        actorId: a.id,
        name: a.name,
        avatar: a.img || "icons/svg/mystery-man.svg",
        isGM: t
      };
    }
    if (n.character) {
      const a = n.character;
      return {
        actorId: a.id,
        name: a.name,
        avatar: a.img || "icons/svg/mystery-man.svg",
        isGM: t
      };
    }
    return t ? {
      actorId: "gm-admin",
      name: "Режим Мастера (GM)",
      avatar: "icons/svg/crown.svg",
      isGM: !0
    } : null;
  }
  /** Список всех персонажей игроков */
  static getPlayerActors() {
    return (game.actors || []).filter((t) => t.hasPlayerOwner).map((t) => ({ id: t.id, name: t.name }));
  }
  /** Получить список всех доступных шрифтов из реестра Foundry */
  static getAvailableFonts() {
    const n = (CONFIG == null ? void 0 : CONFIG.fontDefinitions) || {}, t = [];
    for (const o of Object.keys(n))
      t.push({
        name: o,
        font: o
      });
    return t.length === 0 && t.push({ name: "System Default", font: "system-ui, sans-serif" }, { name: "Courier New", font: "Courier New, monospace" }), t;
  }
  /** Получить список актеров/токенов с текущей сцены для импорта */
  static getSceneActors(n) {
    var e;
    if (!(canvas == null ? void 0 : canvas.scene))
      return [];
    const o = ((e = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : e.placeables) || [], s = /* @__PURE__ */ new Map();
    for (const a of o) {
      const i = a.actor;
      i && i.id !== n && (s.has(i.id) || s.set(i.id, {
        id: i.id,
        name: i.name,
        avatar: i.img || "icons/svg/mystery-man.svg"
      }));
    }
    return Array.from(s.values());
  }
}
b(p, "selectedByGM", null), b(p, "currentFont", "system-ui, -apple-system, sans-serif");
class M extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    b(this, "currentContactId", null);
  }
  async _renderHTML(t, o) {
    const s = p.getCurrentOwner(), e = document.createElement("div");
    return e.className = "phone-wrapper", e.style.setProperty("--phone-font", p.getFont()), s ? (e.innerHTML = `
            <div class="phone-status-bar">
                <span class="phone-time">${this._getCurrentTime()}</span>
                <div class="phone-icons">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full"></i>
                </div>
            </div>

            <div class="phone-screen" id="phone-screen">
                ${this._getHomeScreenHTML(s)}
            </div>

            <div class="phone-nav-bar">
                <button class="phone-home-btn" id="phone-home-btn" title="Home"></button>
            </div>
        `, this._attachEventListeners(e), e) : (e.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `, e);
  }
  _replaceHTML(t, o, s) {
    o.replaceChildren(t);
  }
  _getHomeScreenHTML(t) {
    return `
            <div class="phone-home-screen">
                <div class="phone-clock-widget">
                    <h1 class="phone-big-time">${this._getCurrentTime()}</h1>
                    <p class="phone-date">${t.name}</p>
                </div>

                <div class="phone-app-grid">
                    <button class="phone-app-icon" data-app="messenger">
                        <div class="icon-bg messenger-bg">
                            <i class="fa-solid fa-comment-dots"></i>
                        </div>
                        <span>Чат</span>
                    </button>

                    <button class="phone-app-icon" data-app="contacts">
                        <div class="icon-bg contacts-bg">
                            <i class="fa-solid fa-address-book"></i>
                        </div>
                        <span>Контакты</span>
                    </button>

                    <button class="phone-app-icon" data-app="gallery">
                        <div class="icon-bg gallery-bg">
                            <i class="fa-solid fa-images"></i>
                        </div>
                        <span>Галерея</span>
                    </button>

                    <button class="phone-app-icon" data-app="settings">
                        <div class="icon-bg settings-bg">
                            <i class="fa-solid fa-gear"></i>
                        </div>
                        <span>Настройки</span>
                    </button>
                </div>
            </div>
        `;
  }
  _getSettingsHTML(t) {
    const o = game.user.isGM, s = o ? p.getPlayerActors() : [], e = p.getGMSelectedActorId(), a = p.getFont(), i = p.getAvailableFonts(), c = o ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${s.map((r) => `<option value="${r.id}" ${r.id === e ? "selected" : ""}>${r.name}</option>`).join("")}
                </select>
            </div>
        ` : "";
    return `
            <div class="settings-app" style="color: #fff;">
                <div class="app-header" style="margin-bottom: 20px;">
                    <h2>Настройки</h2>
                </div>
                <div class="settings-group" style="background: rgb(255,255,255,0.05); padding: 12px; border-radius: 10px; margin: 8px;">
                    <div style="font-size: 11px; color: #aaa;">Текущий владелец устройства:</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 4px; color: #fff;">${t.name}</div>
                </div>


              <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
              <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Шрифт интерфейса </label>
            
              <select id="phone-font-select" 
                style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                      ${i.map((r) => `<option value="${r.font}" ${r.font === a ? "selected" : ""}>${r.name}</option>`).join("")}
                </select>
            </div>

                ${c}
            </div>
        `;
  }
  _getMessengerListHTML(t) {
    return `
            <div class="messenger-app">
                <div class="app-header">
                    <h2>Чаты</h2>
                </div>
                <div class="chat-list">
                    ${l.getActorData(t.actorId).contacts.map((e) => `

            <div class="chat-item" data-contact-id="${e.id}">
                <img class="chat-avatar" src="${e.avatar}" alt="${e.name}">
                <div class="chat-info">
                    <div class="chat-header">
                        <span class="chat-name">${e.name}</span>
                    </div>
                    <p class="chat-last-msg">${e.lastMessage || "Нет сообщений"}</p>
                </div>
            </div>

        `).join("")}
                </div>
            </div>
        `;
  }
  _getChatConversationHTML(t, o) {
    const e = l.getActorData(t.actorId).messages[o.id] || [], a = game.user.isGM && t.actorId !== "gm-admin", i = e.map((r) => `

            <div class="message-bubble ${r.isIncoming ? "incoming" : "outgoing"}">
                <p class="message-text">${r.text}</p>
                <span class="message-time">${r.timestamp}</span>
            </div>
        `).join(""), c = a ? `
            <div class="chat-input-bar readonly-bar">
                <div class="gm-readonly-note">
                    <i class="fa-solid fa-eye"></i> Режим просмотра ГМа
                </div>
            </div>
        ` : `

            <div class="chat-input-bar">
                <input type="text" id="chat-message-input" placeholder="Сообщение..." autocomplete="off">
                <button id="send-msg-btn"><i class="fa-solid fa-paper-plane"></i></button>
            </div>
        `;
    return `

            <div class="chat-conversation">
                <div class="app-header chat-header-nav">
                    <button id="back-to-chats-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3>${o.name}</h3>
                </div>
                <div class="messages-container" id="messages-container">
                    ${i}
                </div>
                ${c}
            </div>
        `;
  }
  _attachEventListeners(t) {
    var o;
    (o = t.querySelector("#phone-home-btn")) == null || o.addEventListener("click", () => {
      this.currentContactId = null;
      const s = p.getCurrentOwner();
      s && this._updateScreen(this._getHomeScreenHTML(s));
    }), t.addEventListener("click", async (s) => {
      const e = s.target, a = p.getCurrentOwner();
      if (!a)
        return;
      const i = e.closest(".phone-app-icon");
      if (i) {
        const d = i.dataset.app;
        d === "messenger" ? this._updateScreen(this._getMessengerListHTML(a)) : d === "contacts" ? this._updateScreen(this._getContactsListHTML(a)) : d === "settings" && this._updateScreen(this._getSettingsHTML(a));
        return;
      }
      if (e.closest("#open-import-contact-btn")) {
        this._updateScreen(this._getImportContactHTML(a));
        return;
      }
      const c = e.closest(".import-actor-item");
      if (c && (e.closest(".add-imported-btn") || e.classList.contains("import-actor-item"))) {
        const d = c.dataset.actorName, h = c.dataset.actorAvatar;
        d && h && (await l.addContact(a.actorId, d, h), this._updateScreen(this._getContactsListHTML(a)));
        return;
      }
      if (e.closest("#open-add-contact-btn")) {
        this._updateScreen(this._getAddContactFormHTML());
        return;
      }
      if (e.closest("#back-to-contacts-btn")) {
        this._updateScreen(this._getContactsListHTML(a));
        return;
      }
      if (e.closest("#save-contact-btn")) {
        await this._handleAddContactSave(a);
        return;
      }
      const r = e.closest(".start-chat-btn");
      if (r) {
        const d = r.dataset.contactId;
        if (d) {
          this.currentContactId = d;
          const f = l.getActorData(a.actorId).contacts.find((v) => v.id === d);
          f && (this._updateScreen(this._getChatConversationHTML(a, f)), this._scrollToBottom());
        }
        return;
      }
      const m = e.closest(".chat-item");
      if (m) {
        const d = m.dataset.contactId;
        if (d) {
          this.currentContactId = d;
          const f = l.getActorData(a.actorId).contacts.find((v) => v.id === d);
          f && (this._updateScreen(this._getChatConversationHTML(a, f)), this._scrollToBottom());
        }
        return;
      }
      if (e.closest("#back-to-chats-btn")) {
        this.currentContactId = null, this._updateScreen(this._getMessengerListHTML(a));
        return;
      }
      e.closest("#send-msg-btn") && await this._handleSendMessage();
      const u = e.closest(".delete-contact-btn");
      if (u) {
        s.stopPropagation();
        const d = u.dataset.contactId, h = u.dataset.contactName || "контакт";
        d && await Dialog.confirm({
          title: "Удаление контакта",
          content: `<p>Вы уверены, что хотите удалить <b>${h}</b> из записной книжки?</p>`,
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        }) && (await l.removeContact(a.actorId, d), this._updateScreen(this._getContactsListHTML(a)));
        return;
      }
    }), t.addEventListener("keydown", async (s) => {
      s.key === "Enter" && s.target.id === "chat-message-input" && await this._handleSendMessage();
    }), t.addEventListener("change", (s) => {
      const e = s.target;
      if (e.id === "phone-font-select") {
        const a = e.value;
        p.setFont(a);
        return;
      }
      if (e.id === "gm-switch-actor-select") {
        const a = e;
        p.setGMSelectedActor(a.value || null);
        const i = p.getCurrentOwner();
        i && this._updateScreen(this._getSettingsHTML(i));
      }
    });
  }
  async _handleSendMessage() {
    const t = p.getCurrentOwner();
    if (!this.currentContactId || !t)
      return;
    const o = document.getElementById("chat-message-input");
    if (!o || !o.value.trim())
      return;
    const s = o.value;
    o.value = "", await l.sendMessage(t.actorId, this.currentContactId, s, !1);
    const a = l.getActorData(t.actorId).contacts.find((i) => i.id === this.currentContactId);
    a && (this._updateScreen(this._getChatConversationHTML(t, a)), this._scrollToBottom());
  }
  _scrollToBottom() {
    setTimeout(() => {
      const t = document.getElementById("messages-container");
      t && (t.scrollTop = t.scrollHeight);
    }, 50);
  }
  _updateScreen(t) {
    const o = document.getElementById("phone-screen");
    o && (o.innerHTML = t);
  }
  _getCurrentTime() {
    return (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  _getContactsListHTML(t) {
    const s = l.getActorData(t.actorId).contacts, e = game.user.isGM && t.actorId !== "gm-admin", a = s.map((c) => `
            <div class="contact-item" data-contact-id="${c.id}">
                <img class="contact-avatar" src="${c.avatar}" alt="${c.name}">
                <div class="contact-info">
                    <span class="contact-name">${c.name}</span>
                    <span class="contact-phone" style="display:block; font-size:11px; color:#888;">${c.phone || ""}</span>
                </div>

                <div class="contact-actions" style="display: flex; gap: 6px;">
                    <button class="start-chat-btn" data-contact-id="${c.id}" title="Написать">
                        <i class="fa-solid fa-comment-dots"></i>
                    </button>

                    ${e ? "" : `
                        <button class="delete-contact-btn" data-contact-id="${c.id}" data-contact-name="${c.name}" title="Удалить" style="background: rgba(255, 50, 50, 0.2); color: #ff5555; border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer;">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    `}
                </div>
            </div>
        `).join("");
    return `

            <div class="contacts-app">
                <div class="app-header contacts-header">
                    <h2>Контакты</h2>
                    ${e ? "" : `

            <div class="contacts-header-actions">
                <button id="open-import-contact-btn" class="add-contact-header-btn" title="Добавить со сцены">
                    <i class="fa-solid fa-users"></i>
                </button>

                <button id="open-add-contact-btn" class="add-contact-header-btn" title="Новый контакт">
                    <i class="fa-solid fa-user-plus"></i>
                </button>
            </div>
        `}
                </div>

                <div class="contacts-list">
                    ${a.length > 0 ? a : '<p class="empty-contacts">Записная книжка пуста</p>'}
                </div>
            </div>
        `;
  }
  _getAddContactFormHTML() {
    return `
            <div class="add-contact-screen">
                <div class="app-header chat-header-nav">
                    <button id="back-to-contacts-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3>Новый контакт</h3>
                </div>
                <div class="add-contact-form">
                    <div class="form-group">
                        <label><i class="fa-solid fa-user"></i> Имя / Псевдоним</label>
                        <input type="text" id="new-contact-name" placeholder="Например: Детектив Миллер" autocomplete="off">
                    </div>

                    <div class="form-group">
                        <label><i class="fa-solid fa-phone"></i> Номер телефона</label>
                        <input type="text" id="new-contact-phone" placeholder="Необязательно (например: 555-0199)" autocomplete="off">
                    </div>

                    <div class="form-group">
                        <label><i class="fa-solid fa-image"></i> Путь к аватарке</label>
                        <input type="text" id="new-contact-avatar" placeholder="icons/svg/mystery-man.svg" autocomplete="off">
                    </div>

                    <div class="form-group">
                        <label><i class="fa-solid fa-sticky-note"></i> Заметка</label>
                        <textarea id="new-contact-note" rows="3" placeholder="Задолжал 500$, связной из 13 участка..." style="resize:none;"></textarea>
                    </div>

                    <button id="save-contact-btn" class="save-btn">
                        <i class="fa-solid fa-check"></i> Сохранить контакт
                    </button>
                </div>
            </div>
        `;
  }
  async _handleAddContactSave(t) {
    var u;
    const o = document.getElementById("new-contact-name"), s = document.getElementById("new-contact-phone"), e = document.getElementById("new-contact-avatar"), a = document.getElementById("new-contact-note");
    if (!o || !o.value.trim()) {
      (u = ui.notifications) == null || u.warn("Введите имя контакта!");
      return;
    }
    const i = o.value.trim(), c = s == null ? void 0 : s.value.trim(), r = (e == null ? void 0 : e.value.trim()) || "icons/svg/mystery-man.svg", m = a == null ? void 0 : a.value.trim();
    await l.addContact(t.actorId, i, r, c, m), this._updateScreen(this._getContactsListHTML(t));
  }
  _getImportContactHTML(t) {
    const s = p.getSceneActors(t.actorId).map((e) => `
            <div class="import-actor-item" data-actor-id="${e.id}" data-actor-name="${e.name}" data-actor-avatar="${e.avatar}">
                <img class="contact-avatar" src="${e.avatar}" alt="${e.name}">
                <div class="contact-info">
                    <span class="contact-name">${e.name}</span>
                </div>
                <button class="add-imported-btn">
                    <i class="fa-solid fa-plus"></i>
                </button>
            </div>
        `).join("");
    return `

            <div class="import-contact-screen">
                <div class="app-header chat-header-nav">
                    <button id="back-to-contacts-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3>Персонажи сцены</h3>
                </div>
                <div class="contacts-list import-list" style="padding: 10px;">
                    ${s.length > 0 ? s : '<p class="empty-contacts">На текущей сцене нет других персонажей</p>'}
                </div>
            </div>
        `;
  }
}
b(M, "DEFAULT_OPTIONS", {
  id: "phone-app",
  window: {
    title: "Phone",
    icon: "fa-solid fa-mobile-screen-button",
    resizable: !1
  },
  position: {
    width: 360,
    height: 700
  }
});
Hooks.once("init", () => {
  console.log("Phone Module | Initializing Smartphone Module"), l.registerSettings();
  const g = new M();
  window.phone = {
    app: g,
    open: () => g.render(!0),
    // Метод отправки SMS от НПС
    sendSMS: async (n, t, o, s, e) => {
      var a;
      if (!game.user.isGM) {
        (a = ui.notifications) == null || a.error("Только Мастер может отправлять SMS от НПС!");
        return;
      }
      await l.sendNPCMessage(n, t, o, s, e), g.render(!1);
    }
  };
});

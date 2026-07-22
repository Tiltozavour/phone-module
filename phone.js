var _ = Object.defineProperty;
var $ = (m, o, t) => o in m ? _(m, o, { enumerable: !0, configurable: !0, writable: !0, value: t }) : m[o] = t;
var v = (m, o, t) => $(m, typeof o != "symbol" ? o + "" : o, t);
class u {
  /** Получить текущий выбранный шрифт */
  static getFont() {
    var o;
    try {
      return ((o = game.user) == null ? void 0 : o.getFlag("phone-module", "globalFont")) || "system-ui, sans-serif";
    } catch {
      return "system-ui, sans-serif";
    }
  }
  /** Установить новый шрифт и сохранить его */
  static async setFont(o) {
    try {
      const t = game.user;
      t && await t.setFlag("phone-module", "globalFont", o);
      const a = document.querySelector(".phone-wrapper");
      a && a.style.setProperty("--phone-font", o);
    } catch (t) {
      console.error("Phone Module | Ошибка при сохранении шрифта:", t);
    }
  }
  /** Установить выбранного ГМом персонажа для просмотра */
  static setGMSelectedActor(o) {
    var a;
    if (!o || o === "gm-admin") {
      this.selectedByGM = null;
      return;
    }
    const t = (a = game.actors) == null ? void 0 : a.get(o);
    t && (this.selectedByGM = {
      actorId: t.id,
      name: t.name,
      avatar: t.img || "icons/svg/mystery-man.svg",
      isGM: !0,
      phone: this.getPhoneNumber(t)
    });
  }
  /** Получить текущего выбранного ГМом персонажа (если есть) */
  static getGMSelectedActorId() {
    var o;
    return ((o = this.selectedByGM) == null ? void 0 : o.actorId) || "";
  }
  /** Получить текущего владельца открываемого смартфона */
  static getCurrentOwner() {
    var s, n;
    const o = game.user, t = (o == null ? void 0 : o.isGM) || !1;
    if (t && this.selectedByGM)
      return this.selectedByGM;
    const a = (n = (s = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : s.controlled) == null ? void 0 : n[0];
    if (a && a.actor) {
      const e = a.actor;
      return {
        actorId: e.id,
        name: e.name,
        avatar: e.img || "icons/svg/mystery-man.svg",
        isGM: t,
        phone: this.getPhoneNumber(e)
      };
    }
    if (o != null && o.character) {
      const e = o.character;
      return {
        actorId: e.id,
        name: e.name,
        avatar: e.img || "icons/svg/mystery-man.svg",
        isGM: t,
        phone: this.getPhoneNumber(e)
      };
    }
    return t ? {
      actorId: "gm-admin",
      name: "Режим Мастера (GM)",
      avatar: "icons/svg/crown.svg",
      isGM: !0,
      phone: "+1 (0-0-0) 0000-000"
    } : null;
  }
  /** Список всех персонажей игроков (исключая системных NPC) */
  static getPlayerActors() {
    var t;
    return (((t = game.actors) == null ? void 0 : t.contents) || []).filter((a) => a.hasPlayerOwner && !a.isToken).map((a) => ({ id: a.id, name: a.name }));
  }
  /** Получить список всех доступных шрифтов из реестра Foundry */
  static getAvailableFonts() {
    const o = (CONFIG == null ? void 0 : CONFIG.fontDefinitions) || {}, t = [];
    for (const a of Object.keys(o))
      t.push({
        name: a,
        font: a
      });
    return t.length === 0 && t.push({ name: "System Default", font: "system-ui, sans-serif" }, { name: "Courier New", font: "Courier New, monospace" }), t;
  }
  /** Получить список актеров/токенов с текущей сцены для импорта */
  static getSceneActors(o) {
    var n;
    if (!(canvas == null ? void 0 : canvas.scene))
      return [];
    const a = ((n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.placeables) || [], s = /* @__PURE__ */ new Map();
    for (const e of a) {
      const i = e.actor;
      i && i.id !== o && (s.has(i.id) || s.set(i.id, {
        id: i.id,
        name: i.name,
        avatar: i.img || "icons/svg/mystery-man.svg",
        phone: this.getPhoneNumber(i)
      }));
    }
    return Array.from(s.values());
  }
  /** Генерирует случайный номер по шаблону: +1 (x-x-x) xxxx-xxx */
  static generateFormattedPhone() {
    const o = () => Math.floor(Math.random() * 10);
    return `+1 (${o()}-${o()}-${o()}) ${o()}${o()}${o()}${o()}-${o()}${o()}${o()}`;
  }
  /** Получает или генерирует уникальный номер телефона для актера */
  static getPhoneNumber(o) {
    var a;
    if (!o || o.id === "gm-admin" || typeof o.getFlag != "function")
      return "+1 (0-0-0) 0000-000";
    let t = o.getFlag("phone-module", "phoneNumber");
    return t || (t = this.generateFormattedPhone(), (o.isOwner || (a = game.user) != null && a.isGM) && o.setFlag("phone-module", "phoneNumber", t).catch((n) => {
      console.error(`Phone Module | Не удалось сохранить номер для ${o.name}:`, n);
    })), t;
  }
  /** Поиск Актера в Foundry по его номеру телефона (включая токены на сцене) */
  static findActorByPhone(o) {
    var s, n;
    if (!o)
      return;
    const t = (s = game.actors) == null ? void 0 : s.contents.find((e) => typeof e.getFlag == "function" && e.getFlag("phone-module", "phoneNumber") === o);
    if (t)
      return t;
    const a = ((n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.placeables) || [];
    for (const e of a) {
      const i = e.actor;
      if (i && typeof i.getFlag == "function" && i.getFlag("phone-module", "phoneNumber") === o)
        return i;
    }
  }
}
v(u, "selectedByGM", null);
class l {
  /** Данные по умолчанию для новых актеров */
  static get defaultData() {
    return {
      contacts: [
        {
          id: "jack-toreador",
          name: "Джек (Тореадор)",
          phone: "555-0192",
          avatar: "icons/svg/mystery-man.svg",
          isNPC: !0,
          lastMessage: "Жду тебя возле Клуб Жаннет.",
          lastLocation: {
            latitude: 45.5017,
            longitude: -73.5673,
            label: "Клуб Жаннет"
          }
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
          },
          {
            id: "m2",
            senderId: "jack-toreador",
            senderName: "Джек",
            text: "Скидываю метку, жду тебя.",
            timestamp: "22:16",
            isIncoming: !0,
            location: {
              latitude: 45.5017,
              longitude: -73.5673,
              label: "Клуб Жаннет"
            }
          }
        ]
      }
    };
  }
  /** Пустые данные для нового "виртуального" телефона (например, gm-admin без сохранений) */
  static get emptyData() {
    return { contacts: [], messages: {} };
  }
  /** Универсальный поиск Актера (работает с вкладкой Actors и токенами на сцене) */
  static getActorInstance(o) {
    var a;
    if (!o || o === "gm-admin")
      return null;
    let t = (a = game.actors) == null ? void 0 : a.get(o);
    if (!t && (canvas != null && canvas.tokens)) {
      const n = (canvas.tokens.placeables || []).find((e) => {
        var i;
        return ((i = e.actor) == null ? void 0 : i.id) === o || e.id === o;
      });
      n && (t = n.actor);
    }
    return t || null;
  }
  /** Внутренний поиск настоящего Актёра по флагу с номером телефона */
  static findActorByPhoneNumber(o) {
    var s, n;
    const t = (s = game.actors) == null ? void 0 : s.contents.find((e) => typeof e.getFlag == "function" && e.getFlag(this.MODULE_ID, "phoneNumber") === o);
    if (t)
      return t;
    const a = ((n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.placeables) || [];
    for (const e of a) {
      const i = e.actor;
      if (i && typeof i.getFlag == "function" && i.getFlag(this.MODULE_ID, "phoneNumber") === o)
        return i;
    }
  }
  /**
   * Главный "справочник" — кто скрывается за номером телефона.
   * Порядок поиска: сначала зарегистрированные НПС Мастера (у них может не быть Актёра вообще),
   * затем настоящие Актёры (игроки и НПС-документы Foundry).
   */
  static resolveIdentityByPhone(o) {
    if (!o)
      return null;
    const t = this.getGlobalNPCList().find((s) => s.phone === o);
    if (t)
      return { phone: t.phone, name: t.name, avatar: t.avatar, npcId: t.id };
    const a = this.findActorByPhoneNumber(o);
    return a ? { phone: o, name: a.name, avatar: a.img || "icons/svg/mystery-man.svg", actorId: a.id } : null;
  }
  /**
   * Доставляет входящее сообщение настоящему владельцу номера телефона.
   * - Если за номером стоит настоящий Актёр — сообщение падает прямо в его телефон.
   * - Если это "виртуальный" НПС Мастера без Актёра — сообщение падает в личный инбокс
   *   Мастера (режим "gm-admin"), в отдельную ветку переписки для пары "отправитель + этот НПС",
   *   чтобы диалоги с разными НПС не перемешивались между собой.
   * Возвращает targetId — это либо actorId настоящего актёра, либо "gm-admin" — его нужно
   * передать дальше в сокет-уведомление, чтобы у получателя обновился экран телефона.
   */
  static async deliverMessage(o, t, a, s) {
    const n = this.resolveIdentityByPhone(t);
    if (!n)
      return { delivered: !1 };
    if (n.actorId) {
      const e = this.getActorData(n.actorId);
      let i = e.contacts.find((g) => g.phone === o.phone);
      i || (i = {
        id: `contact-${o.phone}`,
        name: o.name,
        phone: o.phone,
        avatar: o.avatar,
        isNPC: !!o.npcId,
        lastMessage: ""
      }, e.contacts.push(i)), e.messages[i.id] || (e.messages[i.id] = []);
      const c = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), r = s ? `📍 [Геопозиция] ${a.trim()}` : a.trim();
      return e.messages[i.id].push({
        id: `msg-${Date.now()}`,
        senderId: o.actorId || o.npcId || o.phone,
        senderName: o.name,
        text: a.trim(),
        timestamp: c,
        isIncoming: !0,
        location: s
      }), i.lastMessage = r, s && (i.lastLocation = s), i.unreadCount = (i.unreadCount || 0) + 1, await this.saveActorData(n.actorId, e), { delivered: !0, targetId: n.actorId };
    }
    return n.npcId ? (game.socket.emit(`module.${this.MODULE_ID}`, {
      type: "NPC_INBOX_NOTIFY",
      payload: { npcName: n.name, playerName: o.name, text: a }
    }), { delivered: !0 }) : { delivered: !1 };
  }
  /** Получить данные смартфона прямо из флагов Актера (или из флага ГМа для режима "gm-admin") */
  static getActorData(o) {
    var s;
    if (o === "gm-admin") {
      const n = (s = game.users) == null ? void 0 : s.find((i) => i.isGM), e = n == null ? void 0 : n.getFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY);
      return e ? foundry.utils.deepClone(e) : this.emptyData;
    }
    const t = this.getActorInstance(o);
    if (!t)
      return this.emptyData;
    const a = t.getFlag(this.MODULE_ID, this.FLAG_KEY);
    return a ? foundry.utils.deepClone(a) : this.defaultData;
  }
  /** Сохранить данные смартфона в флаг Актера (или в флаг ГМа для режима "gm-admin") */
  static async saveActorData(o, t) {
    var s;
    if (o === "gm-admin") {
      const n = game.user;
      n != null && n.isGM && await n.setFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY, t);
      return;
    }
    const a = this.getActorInstance(o);
    if (!a) {
      console.error(`Phone Module | Актер не найден для сохранения ID: ${o}`);
      return;
    }
    if (!a.isOwner && !((s = game.user) != null && s.isGM)) {
      game.socket.emit(`module.${this.MODULE_ID}`, {
        type: "UPDATE_PHONE_DATA",
        payload: { targetActorId: a.id, data: t }
      });
      return;
    }
    await a.setFlag(this.MODULE_ID, this.FLAG_KEY, t);
  }
  /** Отправить сообщение от текущего актера конкретному контакту */
  static async sendMessage(o, t, a, s = !1, n) {
    const e = this.getActorData(o);
    e.messages[t] || (e.messages[t] = []);
    const d = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), c = {
      id: `msg-${Date.now()}`,
      senderId: s ? t : o,
      senderName: s ? "Собеседник" : "Вы",
      text: a.trim(),
      timestamp: d,
      isIncoming: s,
      location: n
    };
    e.messages[t].push(c);
    const r = e.contacts.find((g) => g.id === t);
    r && (r.lastMessage = n ? `📍 [Геопозиция] ${a.trim()}` : a.trim(), n && (r.lastLocation = n)), await this.saveActorData(o, e);
  }
  /** Удобный метод для делиться геопозицией */
  static async shareLocation(o, t, a, s = "Моя геопозиция") {
    await this.sendMessage(o, t, s, !1, a);
  }
  /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
  static async sendNPCMessage(o, t, a, s, n = "icons/svg/mystery-man.svg", e, i) {
    var h, x;
    const d = this.getActorInstance(o), c = this.getActorInstance(t);
    if (c && c.hasPlayerOwner) {
      (h = ui.notifications) == null || h.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
      return;
    }
    const r = this.getActorData(o);
    let g = r.contacts.find((w) => w.id === t || e && w.phone === e);
    const f = i ? `📍 [Геопозиция] ${s.trim()}` : s.trim();
    g ? (g.lastMessage = f, i && (g.lastLocation = i), g.unreadCount = (g.unreadCount || 0) + 1) : (g = {
      id: t,
      name: a,
      phone: e || `555-${Math.floor(1e3 + Math.random() * 9e3)}`,
      avatar: n,
      isNPC: !0,
      lastMessage: f,
      lastLocation: i,
      unreadCount: 1
    }, r.contacts.push(g)), r.messages[g.id] || (r.messages[g.id] = []);
    const b = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    r.messages[g.id].push({
      id: `msg-${Date.now()}`,
      senderId: t,
      senderName: a,
      text: s.trim(),
      timestamp: b,
      isIncoming: !0,
      location: i
    }), await this.saveActorData(o, r), (x = ui.notifications) == null || x.info(`📱 [SMS] Сообщение отправлено для ${(d == null ? void 0 : d.name) || o}`);
  }
  /** Добавить новый контакт вручную */
  static async addContact(o, t, a = "icons/svg/mystery-man.svg", s, n = !1, e) {
    var r, g, f;
    if (!o) {
      (r = ui.notifications) == null || r.warn("Не удалось определить владельца телефона!");
      return;
    }
    const i = this.getActorData(o);
    if (i.contacts.find((p) => p.name.toLowerCase() === t.trim().toLowerCase())) {
      (g = ui.notifications) == null || g.warn("Контакт с таким именем уже существует!");
      return;
    }
    const c = s && s.trim() ? s.trim() : `555-${Math.floor(1e3 + Math.random() * 9e3)}`;
    i.contacts.push({
      id: `contact-${Date.now()}`,
      name: t.trim(),
      avatar: a.trim() || "icons/svg/mystery-man.svg",
      phone: c,
      isNPC: n,
      note: e ? e.trim() : "",
      lastMessage: ""
    }), await this.saveActorData(o, i), (f = ui.notifications) == null || f.info(`📇 Контакт "${t}" сохранён!`);
  }
  /** Удалить контакт и переписку */
  static async removeContact(o, t) {
    var e;
    const a = this.getActorData(o), s = a.contacts.find((i) => i.id === t), n = s ? s.name : "Контакт";
    a.contacts = a.contacts.filter((i) => i.id !== t), a.messages && a.messages[t] && delete a.messages[t], await this.saveActorData(o, a), (e = ui.notifications) == null || e.info(`🗑️ Контакт "${n}" удалён.`);
  }
  /** Собирает список всех уникальных NPC из всех доступных актеров мира */
  static getGlobalNPCList() {
    var t;
    const o = (t = game.users) == null ? void 0 : t.find((a) => a.isGM);
    return (o == null ? void 0 : o.getFlag(this.MODULE_ID, "globalNPCs")) || [];
  }
  /** Зарегистрировать нового NPC в базе Мастера */
  static async registerNPC(o, t, a) {
    var e;
    const s = (e = game.users) == null ? void 0 : e.find((i) => i.isGM);
    if (!s)
      return;
    const n = this.getGlobalNPCList();
    n.push({
      id: `npc-${Date.now()}`,
      name: o,
      avatar: t,
      phone: a || `555-${Math.floor(1e3 + Math.random() * 9e3)}`,
      isNPC: !0
    }), await s.setFlag(this.MODULE_ID, "globalNPCs", n);
  }
}
v(l, "MODULE_ID", "phone-module"), v(l, "FLAG_KEY", "phoneData"), /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
v(l, "GM_ADMIN_FLAG_KEY", "gmAdminPhoneData");
Hooks.once("ready", () => {
  game.socket.on(`module.${l.MODULE_ID}`, async (m) => {
    var o;
    if ((o = game.user) != null && o.isGM && m.type === "UPDATE_PHONE_DATA") {
      const { targetActorId: t, data: a } = m.payload, s = l.getActorInstance(t);
      s && await s.setFlag(l.MODULE_ID, l.FLAG_KEY, a);
    }
  });
});
class y extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    v(this, "currentContactId", null);
    v(this, "npcInboxContext", null);
  }
  async _renderHTML(t, a) {
    const s = u.getCurrentOwner(), n = document.createElement("div");
    if (n.className = "phone-wrapper", n.style.setProperty("--phone-font", u.getFont()), !s)
      return n.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `, n;
    let e;
    if (this.currentContactId) {
      const i = l.getActorData(s.actorId), d = i.contacts.find((c) => c.id === this.currentContactId);
      d ? (d.unreadCount && (d.unreadCount = 0, await l.saveActorData(s.actorId, i)), e = this._getChatConversationHTML(s, d)) : e = this._getHomeScreenHTML(s);
    } else
      e = this._getHomeScreenHTML(s);
    return n.innerHTML = `
            <div class="phone-status-bar">
                <span class="phone-time">${this._getCurrentTime()}</span>
                <div class="phone-icons">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full"></i>
                </div>
            </div>

            <div class="phone-screen" id="phone-screen">
                ${e}
            </div>

            <div class="phone-nav-bar">
                <button class="phone-home-btn" id="phone-home-btn" title="Home"></button>
            </div>
        `, this._attachEventListeners(n), n;
  }
  _onRender(t, a) {
    this.currentContactId && this._scrollToBottom();
  }
  _replaceHTML(t, a, s) {
    a.replaceChildren(t);
  }
  _getCurrentTime() {
    const t = /* @__PURE__ */ new Date(), a = String(t.getHours()).padStart(2, "0"), s = String(t.getMinutes()).padStart(2, "0");
    return `${a}:${s}`;
  }
  _updateScreen(t) {
    const a = document.getElementById("phone-screen");
    a && (a.innerHTML = t);
  }
  _scrollToBottom() {
    const t = document.getElementById("messages-container");
    t && (t.scrollTop = t.scrollHeight);
  }
  _getHomeScreenHTML(t) {
    var n;
    const s = l.getActorData(t.actorId).contacts.reduce((e, i) => e + (i.unreadCount || 0), 0);
    return `
            <div class="phone-home-screen">
                <div class="phone-clock-widget">
                    <h1 class="phone-big-time">${this._getCurrentTime()}</h1>
                    <p class="phone-date">${t.name}</p>
                </div>

                <div class="phone-app-grid">
                    <button class="phone-app-icon" data-app="messenger" style="position: relative;">
                        <div class="icon-bg messenger-bg">
                            <i class="fa-solid fa-comment-dots"></i>
                            ${s ? `<span class="unread-badge" style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px;">${s}</span>` : ""}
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

                    ${(n = game.user) != null && n.isGM ? `
                    <button class="phone-app-icon" data-app="gm-compose">
                        <div class="icon-bg" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
                            <i class="fa-solid fa-mask"></i>
                        </div>
                        <span>От НПС</span>
                    </button>
                    <button class="phone-app-icon" data-app="npc-inbox">
                        <div class="icon-bg" style="background: linear-gradient(135deg, #10b981, #059669);">
                            <i class="fa-solid fa-inbox"></i>
                        </div>
                        <span>Ответы НПС</span>
                    </button>
                    ` : ""}
                </div>
            </div>
        `;
  }
  /**
   * Экран "Отправить от НПС" — явный выбор НПС + явный выбор игрока-получателя.
   * В отличие от строки "Отправить от" внутри чата, здесь не нужно переключать
   * Панель Мастера на телефон игрока — получатель выбирается напрямую из списка,
   * поэтому спутать/промахнуться мимо адресата невозможно.
   */
  _getGmComposeHTML(t) {
    const a = l.getGlobalNPCList(), s = u.getPlayerActors();
    return a.length === 0 ? `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Пока нет ни одного зарегистрированного НПС. Добавьте контакт с галочкой "Это НПС" в Контактах — он появится здесь.</p>
                </div>
            ` : s.length === 0 ? `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Не найдено ни одного персонажа игрока (hasPlayerOwner). Проверьте, что персонажи назначены игрокам.</p>
                </div>
            ` : `
            <div class="gm-compose-screen" style="padding: 16px; display: flex; flex-direction: column; gap: 10px;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px;">
                    <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                </div>

                <label style="font-size: 11px; color: #aaa;">От лица кого:</label>
                <select id="gm-compose-npc" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${a.map((n) => `<option value="${n.id}">${n.name} (${n.phone || "без №"})</option>`).join("")}
                </select>

                <label style="font-size: 11px; color: #aaa;">Кому (игрок):</label>
                <select id="gm-compose-target" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${s.map((n) => `<option value="${n.id}">${n.name}</option>`).join("")}
                </select>

                <label style="font-size: 11px; color: #aaa;">Сообщение:</label>
                <textarea id="gm-compose-text" rows="4" placeholder="Текст сообщения..." style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px; resize: none; font-family: inherit;"></textarea>

                <button id="gm-compose-send-btn" style="background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 10px; font-size: 13px; cursor: pointer;">
                    <i class="fa-solid fa-paper-plane"></i> Отправить
                </button>
            </div>
        `;
  }
  /**
   * Экран "Ответы НПС" — собирает переписки всех игроков с безактёрными НПС Мастера.
   * Для этого не нужно никаких особых прав: Мастер и так может прочитать данные
   * любого актёра, поэтому это просто чтение "напрямую", без пересылок и общих флагов.
   */
  _getNpcInboxListHTML() {
    const t = u.getPlayerActors(), a = l.getGlobalNPCList(), s = [];
    for (const e of t) {
      const i = l.getActorData(e.id);
      for (const d of a) {
        const c = i.contacts.find((r) => r.phone === d.phone);
        c && s.push({ playerActorId: e.id, playerName: e.name, npc: d, contact: c });
      }
    }
    return `
            <div class="npc-inbox-screen">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">Ответы НПС</h3>
                </div>
                <div class="npc-inbox-list">
                    ${s.map((e) => `
            <div class="npc-inbox-item" data-player-id="${e.playerActorId}" data-npc-id="${e.npc.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <img src="${e.npc.avatar}" alt="${e.npc.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div style="flex: 1; overflow: hidden;">
                    <span style="font-weight: 600; color: #fff; font-size: 13px;">${e.playerName} ↔ ${e.npc.name}</span>
                    <p style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${e.contact.lastMessage || "Нет сообщений"}</p>
                </div>
            </div>
        `).join("") || '<p style="color: #888; font-size: 12px; padding: 16px;">Пока никто из игроков не писал вашим НПС.</p>'}
                </div>
            </div>
        `;
  }
  /** Конкретная переписка "игрок ↔ НПС", открытая из "Ответы НПС" */
  _getNpcInboxThreadHTML(t, a) {
    const s = l.getGlobalNPCList().find((r) => r.id === a), n = u.getPlayerActors().find((r) => r.id === t), e = l.getActorData(t), i = s ? e.contacts.find((r) => r.phone === s.phone) : void 0, c = (i ? e.messages[i.id] || [] : []).map((r) => `
            <div class="message-bubble ${r.isIncoming ? "outgoing" : "incoming"}" style="max-width: 75%; margin: 4px 8px; padding: 6px 10px; border-radius: 12px; font-size: 12px; ${r.isIncoming ? "align-self: flex-end; background: #2563eb; color: #fff;" : "align-self: flex-start; background: #27272a; color: #fff;"}">
                ${r.text}
                <div style="font-size: 9px; opacity: 0.6; margin-top: 2px;">${r.timestamp}</div>
            </div>
        `).join("");
    return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-npc-inbox-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">${(n == null ? void 0 : n.name) || "?"} ↔ ${(s == null ? void 0 : s.name) || "?"}</h3>
                </div>
                <div class="messages-container" id="messages-container" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 8px 0;">
                    ${c}
                </div>
                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px;">
                    <input type="text" id="npc-inbox-input" placeholder="Ответить как ${(s == null ? void 0 : s.name) || "НПС"}..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="npc-inbox-send-btn" style="background: #2563eb; border: none; color: #fff; border-radius: 50%; width: 32px; height: 32px;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  async _handleNpcInboxSend(t, a) {
    const s = l.getGlobalNPCList().find((i) => i.id === a), n = document.getElementById("npc-inbox-input");
    if (!s || !n || !n.value.trim())
      return;
    const e = n.value.trim();
    n.value = "", await l.sendNPCMessage(t, s.id, s.name, e, s.avatar, s.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: t, senderName: s.name, text: e }
    }), this._updateScreen(this._getNpcInboxThreadHTML(t, a));
  }
  _getSettingsHTML(t) {
    var c;
    const a = (c = game.user) == null ? void 0 : c.isGM, s = a ? u.getPlayerActors() : [], n = u.getGMSelectedActorId(), e = u.getFont(), i = u.getAvailableFonts(), d = a ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px;">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${s.map((r) => `<option value="${r.id}" ${r.id === n ? "selected" : ""}>${r.name}</option>`).join("")}
                </select>
            </div>
        ` : "";
    return `
            <div class="settings-app" style="color: #fff;">
                <div class="app-header" style="margin-bottom: 20px;">
                    <h2>Настройки</h2>
                </div>
                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 10px; margin: 8px;">
                    <div style="font-size: 11px; color: #aaa;">Текущий владелец устройства:</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 4px; color: #fff;">${t.name}</div>
                    <div style="font-size: 11px; color: #aaa; margin-top: 6px;">Ваш номер телефона:</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 4px; color: #4ade80; letter-spacing: 0.5px;">${t.phone}</div>
                </div>

                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
                    <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Шрифт интерфейса</label>
                    <select id="phone-font-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                        ${i.map((r) => `<option value="${r.font}" ${r.font === e ? "selected" : ""}>${r.name}</option>`).join("")}
                    </select>
                </div>

                ${d}
            </div>
        `;
  }
  _getMessengerListHTML(t) {
    const s = l.getActorData(t.actorId).contacts.map((n) => `
            <div class="chat-item" data-contact-id="${n.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <img class="chat-avatar" src="${n.avatar}" alt="${n.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div class="chat-info" style="flex: 1; overflow: hidden;">
                    <div class="chat-header">
                        <span class="chat-name" style="font-weight: 600; color: #fff; font-size: 13px;">${n.name}</span>
                    </div>
                    <p class="chat-last-msg" style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${n.lastMessage || "Нет сообщений"}</p>
                </div>
                ${n.unreadCount ? `<span class="unread-badge" style="background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 5px;">${n.unreadCount}</span>` : ""}
            </div>
        `).join("");
    return `
            <div class="messenger-app">
                <div class="app-header" style="padding: 10px 15px;">
                    <h2 style="margin: 0;">Чаты</h2>
                </div>
                <div class="chat-list" style="padding: 10px;">
                    ${s.length > 0 ? s : '<p style="color:#777; text-align:center; padding: 20px;">Нет активных диалогов</p>'}
                </div>
            </div>
        `;
  }
  _getContactsListHTML(t) {
    var e;
    const s = l.getActorData(t.actorId).contacts || [], n = `
            <div style="display: flex; gap: 6px;">
                <button id="open-import-contact-btn" class="add-btn" title="Импорт со сцены" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-users"></i></button>
                <button id="open-add-contact-btn" class="add-btn" title="Добавить контакт" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-plus"></i></button>
            </div>
        `;
    if ((e = game.user) != null && e.isGM) {
      const i = s.filter((c) => !c.isNPC), d = s.filter((c) => c.isNPC);
      return `
                <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                    <h2 style="margin: 0;">Контакты</h2>
                    ${n}
                </div>
                
                <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                    <div class="contacts-group-title" style="font-size: 10px; color: #888; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-user"></i> Игроки
                    </div>
                    ${i.map((c) => this._renderContactItem(c)).join("")}

                    <div class="contacts-divider" style="height: 1px; background: rgba(255, 255, 255, 0.12); margin: 12px 8px;"></div>

                    <div class="contacts-group-title" style="font-size: 10px; color: #ffcc00; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> NPC / Организации
                    </div>
                    ${d.map((c) => this._renderContactItem(c)).join("")}
                </div>
            `;
    }
    return `
            <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                <h2 style="margin: 0;">Контакты</h2>
                ${n}
            </div>
            <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                ${s.map((i) => this._renderContactItem(i)).join("")}
            </div>
        `;
  }
  _renderContactItem(t) {
    return `
            <div class="contact-item" data-contact-id="${t.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer; justify-content: space-between;">
                <div style="display: flex; align-items: center; flex: 1; overflow: hidden;">
                    <img src="${t.avatar}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                    <div class="contact-info" style="flex: 1; overflow: hidden;">
                        <div class="contact-name" style="font-weight: 600; color: #fff; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${t.name}</div>
                        <div class="contact-phone" style="font-size: 11px; color: #888;">${t.phone || "Без номера"}</div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="start-chat-btn" data-contact-id="${t.id}" style="background: none; border: none; color: #2563eb; cursor: pointer;"><i class="fa-solid fa-comment"></i></button>
                    <button class="delete-contact-btn" data-contact-id="${t.id}" data-contact-name="${t.name}" style="background: none; border: none; color: #ef4444; cursor: pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
  }
  _getAddContactFormHTML() {
    var a;
    return `
            <div class="add-contact-screen">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-contacts-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0;">Новый контакт</h3>
                </div>
                <div class="add-contact-form" style="padding: 15px; display: flex; flex-direction: column; gap: 12px;">
                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-user"></i> Имя / Псевдоним</label>
                        <input type="text" id="new-contact-name" placeholder="Например: Детектив Миллер" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-phone"></i> Номер телефона</label>
                        <input type="text" id="new-contact-phone" placeholder="Необязательно (например: 555-0199)" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-image"></i> Путь к аватарке</label>
                        <input type="text" id="new-contact-avatar" placeholder="icons/svg/mystery-man.svg" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-sticky-note"></i> Заметка</label>
                        <textarea id="new-contact-note" rows="3" placeholder="Связной из участка..." style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px; resize:none;"></textarea>
                    </div>

                    ${((a = game.user) == null ? void 0 : a.isGM) ? `
                    <div class="form-group" style="display: flex; align-items: center; gap: 8px;">
                        <input type="checkbox" id="new-contact-is-npc" style="cursor: pointer;">
                        <label for="new-contact-is-npc" style="font-size: 12px; color: #ffcc00; cursor: pointer;"><i class="fa-solid fa-mask"></i> Это NPC / Организация</label>
                    </div>
                    ` : ""}

                    <button id="save-contact-btn" class="save-btn" style="background: #2563eb; color: #fff; border: none; padding: 8px; border-radius: 6px; cursor: pointer; margin-top: 10px;">
                        <i class="fa-solid fa-check"></i> Сохранить контакт
                    </button>
                </div>
            </div>
        `;
  }
  _getChatConversationHTML(t, a) {
    var c;
    const n = l.getActorData(t.actorId).messages[a.id] || [];
    let e = "";
    const i = u.getGMSelectedActorId() === t.actorId;
    if ((c = game.user) != null && c.isGM && i) {
      const r = l.getGlobalNPCList();
      e = `
                <div class="gm-sender-bar" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #111; border-top: 1px solid rgba(255,255,255,0.1);">
                    <label style="font-size: 10px; color: #ffcc00; white-space: nowrap; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> Отправить от:
                    </label>
                    <select id="gm-sender-select" style="flex: 1; background: #222; color: #fff; border: 1px solid #444; font-size: 11px; border-radius: 4px; padding: 3px 6px;">
                        <option value="owner">${t.name} (Владелец)</option>
                        ${r.map((g) => `<option value="${g.id}">${g.name} (${g.phone || "без №"})</option>`).join("")}
                    </select>
                </div>
            `;
    }
    const d = n.map((r) => `
            <div class="message-bubble ${r.isIncoming ? "incoming" : "outgoing"}" style="align-self: ${r.isIncoming ? "flex-start" : "flex-end"}; max-width: 75%; background: ${r.isIncoming ? "#27272a" : "#2563eb"}; color: #fff; padding: 8px 12px; border-radius: 12px; font-size: 12px; margin-bottom: 6px;">
                <p class="message-text" style="margin: 0;">${r.text}</p>
                <span class="message-time" style="font-size: 9px; color: rgba(255,255,255,0.6); text-align: right; display: block; margin-top: 4px;">${r.timestamp}</span>
            </div>
        `).join("");
    return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-chats-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <img src="${a.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                    <h3 style="margin: 0; font-size: 14px;">${a.name}</h3>
                </div>
                
                <div class="messages-container" id="messages-container" style="flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column;">
                    ${d}
                </div>

                ${e}

                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px; background: #18181b; border-top: 1px solid rgba(255,255,255,0.05);">
                    <input type="text" id="chat-message-input" placeholder="Сообщение..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="send-msg-btn" style="background: #2563eb; color: #fff; border: none; border-radius: 50%; width: 32px; height: 32px; cursor: pointer;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  _getImportContactHTML(t) {
    const s = u.getSceneActors(t.actorId).map((n) => `
            <div class="import-actor-item" data-actor-id="${n.id}" data-actor-name="${n.name}" data-actor-avatar="${n.avatar}" data-actor-phone="${n.phone}" style="display: flex; align-items: center; justify-content: space-between; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <img src="${n.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                    <span style="font-size: 13px; color: #fff;">${n.name}</span>
                </div>
                <button class="add-imported-btn" style="background: #2563eb; color: #fff; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-user-plus"></i> Добавить
                </button>
            </div>
        `).join("");
    return `
            <div class="import-contacts-screen">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-contacts-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0;">Импорт со сцены</h3>
                </div>
                <div class="import-list" style="padding: 10px; overflow-y: auto;">
                    ${s.length > 0 ? s : '<p style="color:#777; text-align:center; padding: 20px;">На сцене нет других персонажей</p>'}
                </div>
            </div>
        `;
  }
  _attachEventListeners(t) {
    var a;
    (a = t.querySelector("#phone-home-btn")) == null || a.addEventListener("click", () => {
      this.currentContactId = null;
      const s = u.getCurrentOwner();
      s && this._updateScreen(this._getHomeScreenHTML(s));
    }), t.addEventListener("click", async (s) => {
      const n = s.target, e = u.getCurrentOwner();
      if (!e)
        return;
      const i = n.closest(".phone-app-icon");
      if (i) {
        const p = i.dataset.app;
        p === "messenger" ? this._updateScreen(this._getMessengerListHTML(e)) : p === "contacts" ? this._updateScreen(this._getContactsListHTML(e)) : p === "settings" ? this._updateScreen(this._getSettingsHTML(e)) : p === "gm-compose" ? this._updateScreen(this._getGmComposeHTML(e)) : p === "npc-inbox" && this._updateScreen(this._getNpcInboxListHTML());
        return;
      }
      if (n.closest("#back-to-home-btn")) {
        this.npcInboxContext = null, this._updateScreen(this._getHomeScreenHTML(e));
        return;
      }
      if (n.closest("#back-to-npc-inbox-btn")) {
        this.npcInboxContext = null, this._updateScreen(this._getNpcInboxListHTML());
        return;
      }
      const d = n.closest(".npc-inbox-item");
      if (d) {
        const p = d.dataset.playerId, b = d.dataset.npcId;
        p && b && (this.npcInboxContext = { playerActorId: p, npcId: b }, this._updateScreen(this._getNpcInboxThreadHTML(p, b)));
        return;
      }
      if (n.closest("#npc-inbox-send-btn") && this.npcInboxContext) {
        await this._handleNpcInboxSend(this.npcInboxContext.playerActorId, this.npcInboxContext.npcId);
        return;
      }
      if (n.closest("#gm-compose-send-btn")) {
        await this._handleGmComposeSend(e);
        return;
      }
      if (n.closest("#open-import-contact-btn")) {
        this._updateScreen(this._getImportContactHTML(e));
        return;
      }
      const c = n.closest(".import-actor-item");
      if (c && (n.closest(".add-imported-btn") || n.classList.contains("import-actor-item"))) {
        const p = c.dataset.actorName, b = c.dataset.actorAvatar, h = c.dataset.actorPhone;
        p && b && (await l.addContact(e.actorId, p, b, h), this._updateScreen(this._getContactsListHTML(e)));
        return;
      }
      if (n.closest("#open-add-contact-btn")) {
        this._updateScreen(this._getAddContactFormHTML());
        return;
      }
      if (n.closest("#back-to-contacts-btn")) {
        this._updateScreen(this._getContactsListHTML(e));
        return;
      }
      if (n.closest("#save-contact-btn")) {
        await this._handleAddContactSave(e);
        return;
      }
      const r = n.closest(".start-chat-btn");
      if (r) {
        const p = r.dataset.contactId;
        if (p) {
          this.currentContactId = p;
          const b = l.getActorData(e.actorId), h = b.contacts.find((x) => x.id === p);
          h && (h.unreadCount && (h.unreadCount = 0, await l.saveActorData(e.actorId, b)), this._updateScreen(this._getChatConversationHTML(e, h)), this._scrollToBottom());
        }
        return;
      }
      const g = n.closest(".chat-item");
      if (g) {
        const p = g.dataset.contactId;
        if (p) {
          this.currentContactId = p;
          const b = l.getActorData(e.actorId), h = b.contacts.find((x) => x.id === p);
          h && (h.unreadCount && (h.unreadCount = 0, await l.saveActorData(e.actorId, b)), this._updateScreen(this._getChatConversationHTML(e, h)), this._scrollToBottom());
        }
        return;
      }
      if (n.closest("#back-to-chats-btn")) {
        this.currentContactId = null, this._updateScreen(this._getMessengerListHTML(e));
        return;
      }
      if (n.closest("#send-msg-btn")) {
        await this._handleSendMessage();
        return;
      }
      const f = n.closest(".delete-contact-btn");
      if (f) {
        s.stopPropagation();
        const p = f.dataset.contactId, b = f.dataset.contactName || "контакт";
        p && await Dialog.confirm({
          title: "Удаление контакта",
          content: `<p>Вы уверены, что хотите удалить <b>${b}</b> из записной книжки?</p>`,
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        }) && (await l.removeContact(e.actorId, p), this._updateScreen(this._getContactsListHTML(e)));
        return;
      }
    }), t.addEventListener("keydown", async (s) => {
      s.key === "Enter" && s.target.id === "chat-message-input" && await this._handleSendMessage();
    }), t.addEventListener("change", (s) => {
      const n = s.target;
      if (n.id === "phone-font-select") {
        const e = n.value;
        u.setFont(e);
        return;
      }
      if (n.id === "gm-switch-actor-select") {
        const e = n;
        u.setGMSelectedActor(e.value || null);
        const i = u.getCurrentOwner();
        i && this._updateScreen(this._getSettingsHTML(i));
      }
    });
  }
  async _handleGmComposeSend(t) {
    var c, r;
    const a = document.getElementById("gm-compose-npc"), s = document.getElementById("gm-compose-target"), n = document.getElementById("gm-compose-text");
    if (!a || !s || !n || !n.value.trim()) {
      (c = ui.notifications) == null || c.warn("Заполните сообщение перед отправкой!");
      return;
    }
    const e = l.getGlobalNPCList().find((g) => g.id === a.value), i = s.value, d = n.value.trim();
    !e || !i || (await l.sendNPCMessage(i, e.id, e.name, d, e.avatar, e.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: i, senderName: e.name, text: d }
    }), (r = ui.notifications) == null || r.info(`📱 Сообщение от "${e.name}" отправлено!`), n.value = "");
  }
  async _handleAddContactSave(t) {
    var h, x, w;
    const a = document.getElementById("new-contact-name"), s = document.getElementById("new-contact-phone"), n = document.getElementById("new-contact-avatar"), e = document.getElementById("new-contact-note"), i = document.getElementById("new-contact-is-npc");
    if (!a || !a.value.trim()) {
      (h = ui.notifications) == null || h.warn("Введите имя контакта!");
      return;
    }
    const d = a.value.trim();
    let c = s == null ? void 0 : s.value.trim();
    const r = (n == null ? void 0 : n.value.trim()) || "icons/svg/mystery-man.svg", g = e == null ? void 0 : e.value.trim(), f = i ? i.checked : !1;
    if (l.getActorData(t.actorId).contacts.find((M) => M.name.toLowerCase() === d.toLowerCase())) {
      (x = ui.notifications) == null || x.info(`Контакт "${d}" уже есть в списке!`), this._updateScreen(this._getContactsListHTML(t));
      return;
    }
    f && !c && (c = `555-${Math.floor(1e3 + Math.random() * 9e3)}`), await l.addContact(t.actorId, d, r, c, f, g), (w = game.user) != null && w.isGM && f && (l.getGlobalNPCList().find((C) => C.name.toLowerCase() === d.toLowerCase()) || await l.registerNPC(d, r, c)), this._updateScreen(this._getContactsListHTML(t));
  }
  async _handleSendMessage() {
    var c, r, g;
    const t = u.getCurrentOwner();
    if (!this.currentContactId || !t)
      return;
    const a = document.getElementById("chat-message-input");
    if (!a || !a.value.trim())
      return;
    const s = a.value.trim();
    a.value = "";
    const e = l.getActorData(t.actorId).contacts.find((f) => f.id === this.currentContactId);
    if (!e)
      return;
    const i = document.getElementById("gm-sender-select"), d = i ? i.value : "owner";
    if ((c = game.user) != null && c.isGM && d !== "owner") {
      const f = l.getGlobalNPCList().find((p) => p.id === d);
      if (!f)
        return;
      await l.sendNPCMessage(t.actorId, f.id, f.name, s, f.avatar, f.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: t.actorId, senderName: f.name, text: s }
      });
    } else if (await l.sendMessage(t.actorId, e.id, s, !1), e.phone) {
      const f = { phone: t.phone, name: t.name, avatar: t.avatar }, p = await l.deliverMessage(f, e.phone, s);
      p.delivered && p.targetId ? game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: p.targetId, senderName: t.name, text: s }
      }) : p.delivered || (r = ui.notifications) == null || r.warn(`Сообщение отправлено локально, но получатель (${e.phone}) не найден или недоступен. Проверьте, что у вас есть право видеть персонажа получателя (Настроить владение → минимум "Ограниченный").`);
    } else
      (g = ui.notifications) == null || g.warn("У этого контакта не указан номер телефона — сообщение сохранено только у вас.");
    this._updateScreen(this._getChatConversationHTML(t, e)), this._scrollToBottom();
  }
}
v(y, "DEFAULT_OPTIONS", {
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
  console.log("Phone Module | Initializing Smartphone Module"), window.phone = {
    open: (m) => {
      var t;
      m && ((t = game.user) != null && t.isGM) && u.setGMSelectedActor(m);
      const o = Object.values(ui.windows).find((a) => a instanceof y);
      o ? o.render(!0) : new y().render(!0);
    },
    // Публичный метод отправки SMS от НПС для ГМа
    sendSMS: async (m, o, t, a, s, n) => {
      var i, d;
      if (!((i = game.user) != null && i.isGM)) {
        (d = ui.notifications) == null || d.error("Только Мастер может отправлять SMS от НПС!");
        return;
      }
      await l.sendNPCMessage(m, o, t, a, s, void 0, n), game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: {
          targetActorId: m,
          senderName: t,
          text: a
        }
      });
      const e = Object.values(ui.windows).find((c) => c instanceof y);
      e && e.render(!1);
    }
  };
});
Hooks.once("ready", () => {
  var m, o;
  if ((m = game.user) != null && m.isGM) {
    const t = ((o = game.actors) == null ? void 0 : o.contents) || [];
    for (const a of t)
      a != null && a.hasPlayerOwner && typeof a.getFlag == "function" && (a.getFlag(l.MODULE_ID, "phoneNumber") || u.getPhoneNumber(a));
  }
  game.socket.on(`module.${l.MODULE_ID}`, async (t) => {
    var a, s, n;
    if (t.type === "NEW_MESSAGE") {
      const { targetActorId: e, senderName: i } = t.payload, d = u.getCurrentOwner();
      if (d && d.actorId === e) {
        const c = i ? `от ${i}` : "";
        (a = ui.notifications) == null || a.info(`📱 Новое сообщение ${c}!`);
        const r = Object.values(ui.windows).find((g) => g instanceof y);
        r && r.render(!1);
      }
    }
    if (t.type === "NPC_INBOX_NOTIFY" && ((s = game.user) != null && s.isGM)) {
      const { npcName: e, playerName: i, text: d } = t.payload;
      (n = ui.notifications) == null || n.info(`📱 ${i} → ${e}: ${d}`);
      const c = Object.values(ui.windows).find((r) => r instanceof y);
      c && c.render(!1);
    }
  });
});

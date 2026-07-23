var _ = Object.defineProperty;
var $ = (m, o, t) => o in m ? _(m, o, { enumerable: !0, configurable: !0, writable: !0, value: t }) : m[o] = t;
var y = (m, o, t) => $(m, typeof o != "symbol" ? o + "" : o, t);
class h {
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
      const e = document.querySelector(".phone-wrapper");
      e && e.style.setProperty("--phone-font", o);
    } catch (t) {
      console.error("Phone Module | Ошибка при сохранении шрифта:", t);
    }
  }
  /**
   * Узнать, привязан ли к этому актёру отдельный актёр-"прокладка", на котором физически
   * хранится номер телефона и переписка (вместо боевого листа персонажа).
   */
  static getPhoneProxyActorId(o) {
    return !o || typeof o.getFlag != "function" ? null : o.getFlag("phone-module", "phoneProxyActorId") || null;
  }
  /** Привязать (или отвязать, если proxyActorId === null) актёра-прокладку к реальному персонажу */
  static async setPhoneProxyActorId(o, t) {
    var n;
    const e = (n = game.actors) == null ? void 0 : n.get(o);
    e && (t ? await e.setFlag("phone-module", "phoneProxyActorId", t) : await e.unsetFlag("phone-module", "phoneProxyActorId"));
  }
  /**
   * Строит "личность владельца телефона" по реальному актёру. Если у актёра есть
   * привязанная "прокладка" — все данные телефона (номер, контакты, переписка) читаются
   * и пишутся именно на неё, а не на боевой лист. Имя и портрет при этом берутся с
   * настоящего персонажа — в интерфейсе телефона игрок по-прежнему видит себя как обычно.
   */
  static resolveOwnerFromActor(o, t) {
    var s;
    const e = this.getPhoneProxyActorId(o), a = (e ? (s = game.actors) == null ? void 0 : s.get(e) : null) || o;
    return {
      actorId: a.id,
      name: o.name,
      avatar: o.img || "icons/svg/mystery-man.svg",
      isGM: t,
      phone: this.getPhoneNumber(a)
    };
  }
  /** Установить выбранного ГМом персонажа для просмотра */
  static setGMSelectedActor(o) {
    var e;
    if (!o || o === "gm-admin") {
      this.selectedByGM = null, this.selectedRealActorId = null;
      return;
    }
    const t = (e = game.actors) == null ? void 0 : e.get(o);
    t && (this.selectedRealActorId = t.id, this.selectedByGM = this.resolveOwnerFromActor(t, !0));
  }
  /** Получить ID реального персонажа, выбранного ГМом (для сверки в выпадающем списке) */
  static getGMSelectedActorId() {
    return this.selectedRealActorId || "";
  }
  /** Действительно ли текущий владелец получен через явный выбор ГМа в Панели Мастера */
  static isCurrentOwnerFromDeliberateSelection() {
    return !!this.selectedByGM;
  }
  /** Получить текущего владельца открываемого смартфона */
  static getCurrentOwner() {
    var n, a;
    const o = game.user, t = (o == null ? void 0 : o.isGM) || !1;
    if (t && this.selectedByGM)
      return this.selectedByGM;
    const e = (a = (n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.controlled) == null ? void 0 : a[0];
    return e && e.actor ? this.resolveOwnerFromActor(e.actor, t) : o != null && o.character ? this.resolveOwnerFromActor(o.character, t) : t ? {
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
    return (((t = game.actors) == null ? void 0 : t.contents) || []).filter((e) => e.hasPlayerOwner && !e.isToken).map((e) => ({ id: e.id, name: e.name }));
  }
  /** Список ВСЕХ актёров в мире — используется для выбора актёра-прокладки */
  static getAllActors() {
    var t;
    return (((t = game.actors) == null ? void 0 : t.contents) || []).map((e) => ({ id: e.id, name: e.name }));
  }
  /** Получить список всех доступных шрифтов из реестра Foundry */
  static getAvailableFonts() {
    const o = (CONFIG == null ? void 0 : CONFIG.fontDefinitions) || {}, t = [];
    for (const e of Object.keys(o))
      t.push({
        name: e,
        font: e
      });
    return t.length === 0 && t.push({ name: "System Default", font: "system-ui, sans-serif" }, { name: "Courier New", font: "Courier New, monospace" }), t;
  }
  /** Получить список актеров/токенов с текущей сцены для импорта */
  static getSceneActors(o) {
    var a, s;
    if (!(canvas == null ? void 0 : canvas.scene))
      return [];
    const e = ((a = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : a.placeables) || [], n = /* @__PURE__ */ new Map();
    for (const i of e) {
      const c = i.actor;
      if (!c)
        continue;
      const l = this.getPhoneProxyActorId(c), p = (l ? (s = game.actors) == null ? void 0 : s.get(l) : null) || c;
      p.id !== o && (n.has(c.id) || n.set(c.id, {
        id: c.id,
        name: c.name,
        avatar: c.img || "icons/svg/mystery-man.svg",
        phone: this.getPhoneNumber(p)
      }));
    }
    return Array.from(n.values());
  }
  /** Генерирует случайный номер по шаблону: +1 (x-x-x) xxxx-xxx */
  static generateFormattedPhone() {
    const o = () => Math.floor(Math.random() * 10);
    return `+1 (${o()}-${o()}-${o()}) ${o()}${o()}${o()}${o()}-${o()}${o()}${o()}`;
  }
  /** Получает или генерирует уникальный номер телефона для актера */
  static getPhoneNumber(o) {
    var e;
    if (!o || o.id === "gm-admin" || typeof o.getFlag != "function")
      return "+1 (0-0-0) 0000-000";
    let t = o.getFlag("phone-module", "phoneNumber");
    return t || (t = this.generateFormattedPhone(), (o.isOwner || (e = game.user) != null && e.isGM) && o.setFlag("phone-module", "phoneNumber", t).catch((a) => {
      console.error(`Phone Module | Не удалось сохранить номер для ${o.name}:`, a);
    })), t;
  }
  /** Поиск Актера в Foundry по его номеру телефона (включая токены на сцене) */
  static findActorByPhone(o) {
    var n, a;
    if (!o)
      return;
    const t = (n = game.actors) == null ? void 0 : n.contents.find((s) => typeof s.getFlag == "function" && s.getFlag("phone-module", "phoneNumber") === o);
    if (t)
      return t;
    const e = ((a = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : a.placeables) || [];
    for (const s of e) {
      const i = s.actor;
      if (i && typeof i.getFlag == "function" && i.getFlag("phone-module", "phoneNumber") === o)
        return i;
    }
  }
}
y(h, "selectedByGM", null), // Отдельно храним ID именно РЕАЛЬНОГО актёра, который ГМ выбрал в списке (для сверки
// в выпадающем списке в Настройках — там перечислены реальные персонажи, а не "прокладки")
y(h, "selectedRealActorId", null);
class d {
  /** Генерирует номер в том же формате, что и у настоящих актёров: +1 (x-x-x) xxxx-xxx */
  static generateFormattedPhone() {
    const o = () => Math.floor(Math.random() * 10);
    return `+1 (${o()}-${o()}-${o()}) ${o()}${o()}${o()}${o()}-${o()}${o()}${o()}`;
  }
  /**
   * Приводит номер телефона к "голым цифрам" для сравнения — так "+1 (2-3-4) 5678-901"
   * и "12345678901" считаются одним и тем же номером. Без этого игрок, введший номер
   * вручную не в том формате, что был показан, просто не найдётся при доставке.
   */
  static normalizePhone(o) {
    return (o || "").replace(/\D/g, "");
  }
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
    var e;
    if (!o || o === "gm-admin")
      return null;
    let t = (e = game.actors) == null ? void 0 : e.get(o);
    if (!t && (canvas != null && canvas.tokens)) {
      const a = (canvas.tokens.placeables || []).find((s) => {
        var i;
        return ((i = s.actor) == null ? void 0 : i.id) === o || s.id === o;
      });
      a && (t = a.actor);
    }
    return t || null;
  }
  /** Внутренний поиск настоящего Актёра по флагу с номером телефона */
  static findActorByPhoneNumber(o) {
    var a, s;
    const t = this.normalizePhone(o), e = (a = game.actors) == null ? void 0 : a.contents.find((i) => typeof i.getFlag == "function" && this.normalizePhone(i.getFlag(this.MODULE_ID, "phoneNumber")) === t);
    if (e)
      return e;
    const n = ((s = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : s.placeables) || [];
    for (const i of n) {
      const c = i.actor;
      if (c && typeof c.getFlag == "function" && this.normalizePhone(c.getFlag(this.MODULE_ID, "phoneNumber")) === t)
        return c;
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
    const t = this.normalizePhone(o), e = this.getGlobalNPCList().find((a) => this.normalizePhone(a.phone) === t);
    if (e)
      return { phone: e.phone, name: e.name, avatar: e.avatar, npcId: e.id };
    const n = this.findActorByPhoneNumber(o);
    return n ? { phone: o, name: n.name, avatar: n.img || "icons/svg/mystery-man.svg", actorId: n.id } : null;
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
  static async deliverMessage(o, t, e, n) {
    const a = this.resolveIdentityByPhone(t);
    if (!a)
      return { delivered: !1 };
    if (a.actorId) {
      const s = this.getActorData(a.actorId);
      let i = s.contacts.find((p) => this.normalizePhone(p.phone) === this.normalizePhone(o.phone));
      i || (i = {
        id: `contact-${o.phone}`,
        name: o.name,
        phone: o.phone,
        avatar: o.avatar,
        isNPC: !!o.npcId,
        lastMessage: ""
      }, s.contacts.push(i)), s.messages[i.id] || (s.messages[i.id] = []);
      const l = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), r = n ? `📍 [Геопозиция] ${e.trim()}` : e.trim();
      return s.messages[i.id].push({
        id: `msg-${Date.now()}`,
        senderId: o.actorId || o.npcId || o.phone,
        senderName: o.name,
        text: e.trim(),
        timestamp: l,
        isIncoming: !0,
        location: n
      }), i.lastMessage = r, n && (i.lastLocation = n), i.unreadCount = (i.unreadCount || 0) + 1, await this.saveActorData(a.actorId, s), { delivered: !0, targetId: a.actorId };
    }
    return a.npcId ? (game.socket.emit(`module.${this.MODULE_ID}`, {
      type: "NPC_INBOX_NOTIFY",
      payload: { npcName: a.name, playerName: o.name, text: e }
    }), { delivered: !0 }) : { delivered: !1 };
  }
  /** Получить данные смартфона прямо из флагов Актера (или из флага ГМа для режима "gm-admin") */
  static getActorData(o) {
    var n;
    if (o === "gm-admin") {
      const a = (n = game.users) == null ? void 0 : n.find((i) => i.isGM), s = a == null ? void 0 : a.getFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY);
      return s ? foundry.utils.deepClone(s) : this.emptyData;
    }
    const t = this.getActorInstance(o);
    if (!t)
      return this.emptyData;
    const e = t.getFlag(this.MODULE_ID, this.FLAG_KEY);
    return e ? foundry.utils.deepClone(e) : this.defaultData;
  }
  /** Сохранить данные смартфона в флаг Актера (или в флаг ГМа для режима "gm-admin") */
  static async saveActorData(o, t) {
    var n;
    if (o === "gm-admin") {
      const a = game.user;
      a != null && a.isGM && await a.setFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY, t);
      return;
    }
    const e = this.getActorInstance(o);
    if (!e) {
      console.error(`Phone Module | Актер не найден для сохранения ID: ${o}`);
      return;
    }
    if (!e.isOwner && !((n = game.user) != null && n.isGM)) {
      game.socket.emit(`module.${this.MODULE_ID}`, {
        type: "UPDATE_PHONE_DATA",
        payload: { targetActorId: e.id, data: t }
      });
      return;
    }
    await e.setFlag(this.MODULE_ID, this.FLAG_KEY, t);
  }
  /** Отправить сообщение от текущего актера конкретному контакту */
  static async sendMessage(o, t, e, n = !1, a) {
    const s = this.getActorData(o);
    s.messages[t] || (s.messages[t] = []);
    const c = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), l = {
      id: `msg-${Date.now()}`,
      senderId: n ? t : o,
      senderName: n ? "Собеседник" : "Вы",
      text: e.trim(),
      timestamp: c,
      isIncoming: n,
      location: a
    };
    s.messages[t].push(l);
    const r = s.contacts.find((p) => p.id === t);
    r && (r.lastMessage = a ? `📍 [Геопозиция] ${e.trim()}` : e.trim(), a && (r.lastLocation = a)), await this.saveActorData(o, s);
  }
  /** Удобный метод для делиться геопозицией */
  static async shareLocation(o, t, e, n = "Моя геопозиция") {
    await this.sendMessage(o, t, n, !1, e);
  }
  /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
  static async sendNPCMessage(o, t, e, n, a = "icons/svg/mystery-man.svg", s, i) {
    var g, u;
    const c = this.getActorInstance(o), l = this.getActorInstance(t);
    if (l && l.hasPlayerOwner) {
      (g = ui.notifications) == null || g.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
      return;
    }
    const r = this.getActorData(o);
    let p = r.contacts.find((x) => x.id === t || s && this.normalizePhone(x.phone) === this.normalizePhone(s));
    const f = i ? `📍 [Геопозиция] ${n.trim()}` : n.trim();
    p ? (p.lastMessage = f, i && (p.lastLocation = i), p.unreadCount = (p.unreadCount || 0) + 1) : (p = {
      id: t,
      name: e,
      phone: s || this.generateFormattedPhone(),
      avatar: a,
      isNPC: !0,
      lastMessage: f,
      lastLocation: i,
      unreadCount: 1
    }, r.contacts.push(p)), r.messages[p.id] || (r.messages[p.id] = []);
    const w = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    r.messages[p.id].push({
      id: `msg-${Date.now()}`,
      senderId: t,
      senderName: e,
      text: n.trim(),
      timestamp: w,
      isIncoming: !0,
      location: i
    }), await this.saveActorData(o, r), (u = ui.notifications) == null || u.info(`📱 [SMS] Сообщение отправлено для ${(c == null ? void 0 : c.name) || o}`);
  }
  /** Добавить новый контакт вручную */
  static async addContact(o, t, e = "icons/svg/mystery-man.svg", n, a = !1, s) {
    var r, p, f;
    if (!o) {
      (r = ui.notifications) == null || r.warn("Не удалось определить владельца телефона!");
      return;
    }
    const i = this.getActorData(o);
    if (i.contacts.find((b) => b.name.toLowerCase() === t.trim().toLowerCase())) {
      (p = ui.notifications) == null || p.warn("Контакт с таким именем уже существует!");
      return;
    }
    const l = n && n.trim() ? n.trim() : this.generateFormattedPhone();
    i.contacts.push({
      id: `contact-${Date.now()}`,
      name: t.trim(),
      avatar: e.trim() || "icons/svg/mystery-man.svg",
      phone: l,
      isNPC: a,
      note: s ? s.trim() : "",
      lastMessage: ""
    }), await this.saveActorData(o, i), (f = ui.notifications) == null || f.info(`📇 Контакт "${t}" сохранён!`);
  }
  /** Удалить контакт и переписку */
  static async removeContact(o, t) {
    var s;
    const e = this.getActorData(o), n = e.contacts.find((i) => i.id === t), a = n ? n.name : "Контакт";
    e.contacts = e.contacts.filter((i) => i.id !== t), e.messages && e.messages[t] && delete e.messages[t], await this.saveActorData(o, e), (s = ui.notifications) == null || s.info(`🗑️ Контакт "${a}" удалён.`);
  }
  /** Собирает список всех уникальных NPC из всех доступных актеров мира */
  static getGlobalNPCList() {
    var t;
    const o = (t = game.users) == null ? void 0 : t.find((e) => e.isGM);
    return (o == null ? void 0 : o.getFlag(this.MODULE_ID, "globalNPCs")) || [];
  }
  /** Зарегистрировать нового NPC в базе Мастера */
  static async registerNPC(o, t, e) {
    var s;
    const n = (s = game.users) == null ? void 0 : s.find((i) => i.isGM);
    if (!n)
      return;
    const a = this.getGlobalNPCList();
    a.push({
      id: `npc-${Date.now()}`,
      name: o,
      avatar: t,
      phone: e || this.generateFormattedPhone(),
      isNPC: !0
    }), await n.setFlag(this.MODULE_ID, "globalNPCs", a);
  }
}
y(d, "MODULE_ID", "phone-module"), y(d, "FLAG_KEY", "phoneData"), /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
y(d, "GM_ADMIN_FLAG_KEY", "gmAdminPhoneData");
Hooks.once("ready", () => {
  game.socket.on(`module.${d.MODULE_ID}`, async (m) => {
    var o;
    if ((o = game.user) != null && o.isGM && m.type === "UPDATE_PHONE_DATA") {
      const { targetActorId: t, data: e } = m.payload, n = d.getActorInstance(t);
      n && await n.setFlag(d.MODULE_ID, d.FLAG_KEY, e);
    }
  });
});
class M extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    y(this, "currentContactId", null);
    y(this, "npcInboxContext", null);
    y(this, "currentScreen", "home");
  }
  async _renderHTML(t, e) {
    const n = h.getCurrentOwner(), a = document.createElement("div");
    if (a.className = "phone-wrapper", a.style.setProperty("--phone-font", h.getFont()), !n)
      return a.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `, a;
    const s = await this._computeCurrentScreenContent(n);
    return a.innerHTML = `
            <div class="phone-status-bar">
                <span class="phone-time">${this._getCurrentTime()}</span>
                <div class="phone-icons">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full"></i>
                </div>
            </div>

            <div class="phone-screen" id="phone-screen">
                ${s}
            </div>

            <div class="phone-nav-bar">
                <button class="phone-home-btn" id="phone-home-btn" title="Home"></button>
            </div>
        `, this._attachEventListeners(a), a;
  }
  _onRender(t, e) {
    this.currentContactId && this._scrollToBottom();
  }
  _replaceHTML(t, e, n) {
    e.replaceChildren(t);
  }
  _getCurrentTime() {
    const t = /* @__PURE__ */ new Date(), e = String(t.getHours()).padStart(2, "0"), n = String(t.getMinutes()).padStart(2, "0");
    return `${e}:${n}`;
  }
  _updateScreen(t) {
    const e = document.getElementById("phone-screen");
    e && (e.innerHTML = t);
  }
  /** Строит HTML для того экрана, который сейчас должен быть открыт (чат, инбокс НПС, список и т.д.) */
  async _computeCurrentScreenContent(t) {
    if (this.currentContactId) {
      const e = d.getActorData(t.actorId), n = e.contacts.find((a) => a.id === this.currentContactId);
      return n ? (n.unreadCount && (n.unreadCount = 0, await d.saveActorData(t.actorId, e)), this._getChatConversationHTML(t, n)) : this._getHomeScreenHTML(t);
    }
    if (this.npcInboxContext)
      return this._getNpcInboxThreadHTML(this.npcInboxContext.playerActorId, this.npcInboxContext.npcId);
    switch (this.currentScreen) {
      case "messenger":
        return this._getMessengerListHTML(t);
      case "contacts":
        return this._getContactsListHTML(t);
      case "settings":
        return this._getSettingsHTML(t);
      case "gm-compose":
        return this._getGmComposeHTML(t);
      case "npc-inbox":
        return this._getNpcInboxListHTML();
      default:
        return this._getHomeScreenHTML(t);
    }
  }
  /**
   * Лёгкое обновление уже открытого окна телефона — напрямую переписывает содержимое
   * экрана, минуя стандартный цикл рендера Foundry (render()). Используется при получении
   * сообщения по сокету: обычный render(false) не всегда надёжно обновляет уже открытое
   * окно "на лету", а прямая перерисовка (как и при обычной навигации по приложению)
   * работает стабильно.
   */
  async refreshCurrentScreen() {
    const t = h.getCurrentOwner();
    if (!t)
      return;
    const e = await this._computeCurrentScreenContent(t);
    this._updateScreen(e), (this.currentContactId || this.npcInboxContext) && this._scrollToBottom();
  }
  _scrollToBottom() {
    const t = document.getElementById("messages-container");
    t && (t.scrollTop = t.scrollHeight);
  }
  _getHomeScreenHTML(t) {
    var i, c;
    const n = d.getActorData(t.actorId).contacts.reduce((l, r) => l + (r.unreadCount || 0), 0), s = ((i = game.user) == null ? void 0 : i.isGM) ? this._collectNpcThreads().filter((l) => l.needsReply).length : 0;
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
                            ${n ? `<span class="unread-badge" style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px;">${n}</span>` : ""}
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

                    ${(c = game.user) != null && c.isGM ? `
                    <button class="phone-app-icon" data-app="gm-compose">
                        <div class="icon-bg" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
                            <i class="fa-solid fa-mask"></i>
                        </div>
                        <span>От НПС</span>
                    </button>
                    <button class="phone-app-icon" data-app="npc-inbox" style="position: relative;">
                        <div class="icon-bg" style="background: linear-gradient(135deg, #10b981, #059669);">
                            <i class="fa-solid fa-inbox"></i>
                            ${s ? `<span class="unread-badge" style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px;">${s}</span>` : ""}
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
    const e = d.getGlobalNPCList(), n = h.getPlayerActors();
    return e.length === 0 ? `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Пока нет ни одного зарегистрированного НПС. Добавьте контакт с галочкой "Это НПС" в Контактах — он появится здесь.</p>
                </div>
            ` : n.length === 0 ? `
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
                    ${e.map((a) => `<option value="${a.id}">${a.name} (${a.phone || "без №"})</option>`).join("")}
                </select>

                <label style="font-size: 11px; color: #aaa;">Кому (игрок):</label>
                <select id="gm-compose-target" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${n.map((a) => `<option value="${a.id}">${a.name}</option>`).join("")}
                </select>

                <label style="font-size: 11px; color: #aaa;">Сообщение:</label>
                <textarea id="gm-compose-text" rows="4" placeholder="Текст сообщения..." style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px; resize: none; font-family: inherit;"></textarea>

                <button id="gm-compose-send-btn" style="background: #2563eb; color: #fff; border: none; border-radius: 8px; padding: 10px; font-size: 13px; cursor: pointer;">
                    <i class="fa-solid fa-paper-plane"></i> Отправить
                </button>
            </div>
        `;
  }
  /** Собирает все переписки "игрок ↔ безактёрный НПС" и отмечает, какие ждут ответа Мастера */
  _collectNpcThreads() {
    const t = h.getPlayerActors(), e = d.getGlobalNPCList(), n = [];
    for (const a of t) {
      const s = d.getActorData(a.id);
      for (const i of e) {
        const c = s.contacts.find((l) => d.normalizePhone(l.phone) === d.normalizePhone(i.phone));
        if (c) {
          const l = s.messages[c.id] || [], r = l[l.length - 1], p = !!r && !r.isIncoming;
          n.push({ playerActorId: a.id, playerName: a.name, npc: i, contact: c, needsReply: p });
        }
      }
    }
    return n;
  }
  /**
   * Экран "Ответы НПС" — собирает переписки всех игроков с безактёрными НПС Мастера.
   * Для этого не нужно никаких особых прав: Мастер и так может прочитать данные
   * любого актёра, поэтому это просто чтение "напрямую", без пересылок и общих флагов.
   */
  _getNpcInboxListHTML() {
    return `
            <div class="npc-inbox-screen">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">Ответы НПС</h3>
                </div>
                <div class="npc-inbox-list">
                    ${this._collectNpcThreads().map((n) => `
            <div class="npc-inbox-item" data-player-id="${n.playerActorId}" data-npc-id="${n.npc.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer; ${n.needsReply ? "border-left: 3px solid #ef4444; background: rgba(239,68,68,0.08);" : ""}">
                <img src="${n.npc.avatar}" alt="${n.npc.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div style="flex: 1; overflow: hidden;">
                    <span style="font-weight: 600; color: #fff; font-size: 13px;">${n.playerName} ↔ ${n.npc.name}</span>
                    <p style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${n.contact.lastMessage || "Нет сообщений"}</p>
                </div>
                ${n.needsReply ? '<span class="unread-badge" style="background: #ef4444; color: #fff; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 9px;">новое</span>' : ""}
            </div>
        `).join("") || '<p style="color: #888; font-size: 12px; padding: 16px;">Пока никто из игроков не писал вашим НПС.</p>'}
                </div>
            </div>
        `;
  }
  /** Конкретная переписка "игрок ↔ НПС", открытая из "Ответы НПС" */
  _getNpcInboxThreadHTML(t, e) {
    const n = d.getGlobalNPCList().find((r) => r.id === e), a = h.getPlayerActors().find((r) => r.id === t), s = d.getActorData(t), i = n ? s.contacts.find((r) => d.normalizePhone(r.phone) === d.normalizePhone(n.phone)) : void 0, l = (i ? s.messages[i.id] || [] : []).map((r) => `
            <div class="message-bubble ${r.isIncoming ? "outgoing" : "incoming"}" style="max-width: 75%; margin: 4px 8px; padding: 6px 10px; border-radius: 12px; font-size: 12px; ${r.isIncoming ? "align-self: flex-end; background: #2563eb; color: #fff;" : "align-self: flex-start; background: #27272a; color: #fff;"}">
                ${r.text}
                <div style="font-size: 9px; opacity: 0.6; margin-top: 2px;">${r.timestamp}</div>
            </div>
        `).join("");
    return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-npc-inbox-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">${(a == null ? void 0 : a.name) || "?"} ↔ ${(n == null ? void 0 : n.name) || "?"}</h3>
                </div>
                <div class="messages-container" id="messages-container" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 8px 0;">
                    ${l}
                </div>
                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px;">
                    <input type="text" id="npc-inbox-input" placeholder="Ответить как ${(n == null ? void 0 : n.name) || "НПС"}..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="npc-inbox-send-btn" style="background: #2563eb; border: none; color: #fff; border-radius: 50%; width: 32px; height: 32px;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  async _handleNpcInboxSend(t, e) {
    const n = d.getGlobalNPCList().find((i) => i.id === e), a = document.getElementById("npc-inbox-input");
    if (!n || !a || !a.value.trim())
      return;
    const s = a.value.trim();
    a.value = "", await d.sendNPCMessage(t, n.id, n.name, s, n.avatar, n.phone), game.socket.emit(`module.${d.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: t, senderName: n.name, text: s }
    }), this._updateScreen(this._getNpcInboxThreadHTML(t, e));
  }
  _getSettingsHTML(t) {
    var l;
    const e = (l = game.user) == null ? void 0 : l.isGM, n = e ? h.getPlayerActors() : [], a = h.getGMSelectedActorId(), s = h.getFont(), i = h.getAvailableFonts(), c = e ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px;">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${n.map((r) => `<option value="${r.id}" ${r.id === a ? "selected" : ""}>${r.name}</option>`).join("")}
                </select>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Привязка "актёра-прокладки" (данные телефона хранятся не на боевом листе,
                    а на отдельном пустом актёре — удобно, если не хотите выдавать игрокам
                    права на чужие листы персонажей):
                </div>
                <select id="proxy-link-character-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Выберите персонажа --</option>
                    ${n.map((r) => `<option value="${r.id}">${r.name}</option>`).join("")}
                </select>
                <select id="proxy-link-proxy-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Без прокладки (использовать сам лист) --</option>
                    ${h.getAllActors().map((r) => `<option value="${r.id}">${r.name}</option>`).join("")}
                </select>
                <button id="save-proxy-link-btn" style="width: 100%; background: #1e3a8a; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-link"></i> Сохранить привязку
                </button>

                <button id="reset-all-phone-data-btn" style="width: 100%; margin-top: 10px; background: #7f1d1d; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-trash"></i> Очистить все данные телефонов
                </button>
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
                        ${i.map((r) => `<option value="${r.font}" ${r.font === s ? "selected" : ""}>${r.name}</option>`).join("")}
                    </select>
                </div>

                ${c}
            </div>
        `;
  }
  _getMessengerListHTML(t) {
    const n = d.getActorData(t.actorId).contacts.map((a) => `
            <div class="chat-item" data-contact-id="${a.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <img class="chat-avatar" src="${a.avatar}" alt="${a.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div class="chat-info" style="flex: 1; overflow: hidden;">
                    <div class="chat-header">
                        <span class="chat-name" style="font-weight: 600; color: #fff; font-size: 13px;">${a.name}</span>
                    </div>
                    <p class="chat-last-msg" style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${a.lastMessage || "Нет сообщений"}</p>
                </div>
                ${a.unreadCount ? `<span class="unread-badge" style="background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 5px;">${a.unreadCount}</span>` : ""}
            </div>
        `).join("");
    return `
            <div class="messenger-app">
                <div class="app-header" style="padding: 10px 15px;">
                    <h2 style="margin: 0;">Чаты</h2>
                </div>
                <div class="chat-list" style="padding: 10px;">
                    ${n.length > 0 ? n : '<p style="color:#777; text-align:center; padding: 20px;">Нет активных диалогов</p>'}
                </div>
            </div>
        `;
  }
  _getContactsListHTML(t) {
    var s;
    const n = d.getActorData(t.actorId).contacts || [], a = `
            <div style="display: flex; gap: 6px;">
                <button id="open-import-contact-btn" class="add-btn" title="Импорт со сцены" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-users"></i></button>
                <button id="open-add-contact-btn" class="add-btn" title="Добавить контакт" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-plus"></i></button>
            </div>
        `;
    if ((s = game.user) != null && s.isGM) {
      const i = n.filter((l) => !l.isNPC), c = n.filter((l) => l.isNPC);
      return `
                <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                    <h2 style="margin: 0;">Контакты</h2>
                    ${a}
                </div>
                
                <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                    <div class="contacts-group-title" style="font-size: 10px; color: #888; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-user"></i> Игроки
                    </div>
                    ${i.map((l) => this._renderContactItem(l)).join("")}

                    <div class="contacts-divider" style="height: 1px; background: rgba(255, 255, 255, 0.12); margin: 12px 8px;"></div>

                    <div class="contacts-group-title" style="font-size: 10px; color: #ffcc00; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> NPC / Организации
                    </div>
                    ${c.map((l) => this._renderContactItem(l)).join("")}
                </div>
            `;
    }
    return `
            <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                <h2 style="margin: 0;">Контакты</h2>
                ${a}
            </div>
            <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                ${n.map((i) => this._renderContactItem(i)).join("")}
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
    var e;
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

                    ${((e = game.user) == null ? void 0 : e.isGM) ? `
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
  _getChatConversationHTML(t, e) {
    var l, r;
    const a = d.getActorData(t.actorId).messages[e.id] || [];
    let s = "";
    const i = ((l = game.user) == null ? void 0 : l.isGM) && h.isCurrentOwnerFromDeliberateSelection();
    if ((r = game.user) != null && r.isGM && i) {
      const p = d.getGlobalNPCList();
      s = `
                <div class="gm-sender-bar" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #111; border-top: 1px solid rgba(255,255,255,0.1);">
                    <label style="font-size: 10px; color: #ffcc00; white-space: nowrap; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> Отправить от:
                    </label>
                    <select id="gm-sender-select" style="flex: 1; background: #222; color: #fff; border: 1px solid #444; font-size: 11px; border-radius: 4px; padding: 3px 6px;">
                        <option value="owner">${t.name} (Владелец)</option>
                        ${p.map((f) => `<option value="${f.id}">${f.name} (${f.phone || "без №"})</option>`).join("")}
                    </select>
                </div>
            `;
    }
    const c = a.map((p) => `
            <div class="message-bubble ${p.isIncoming ? "incoming" : "outgoing"}" style="align-self: ${p.isIncoming ? "flex-start" : "flex-end"}; max-width: 75%; background: ${p.isIncoming ? "#27272a" : "#2563eb"}; color: #fff; padding: 8px 12px; border-radius: 12px; font-size: 12px; margin-bottom: 6px;">
                <p class="message-text" style="margin: 0;">${p.text}</p>
                <span class="message-time" style="font-size: 9px; color: rgba(255,255,255,0.6); text-align: right; display: block; margin-top: 4px;">${p.timestamp}</span>
            </div>
        `).join("");
    return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-chats-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <img src="${e.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                    <h3 style="margin: 0; font-size: 14px;">${e.name}</h3>
                </div>
                
                <div class="messages-container" id="messages-container" style="flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column;">
                    ${c}
                </div>

                ${s}

                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px; background: #18181b; border-top: 1px solid rgba(255,255,255,0.05);">
                    <input type="text" id="chat-message-input" placeholder="Сообщение..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="send-msg-btn" style="background: #2563eb; color: #fff; border: none; border-radius: 50%; width: 32px; height: 32px; cursor: pointer;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  _getImportContactHTML(t) {
    const n = h.getSceneActors(t.actorId).map((a) => `
            <div class="import-actor-item" data-actor-id="${a.id}" data-actor-name="${a.name}" data-actor-avatar="${a.avatar}" data-actor-phone="${a.phone}" style="display: flex; align-items: center; justify-content: space-between; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <img src="${a.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                    <span style="font-size: 13px; color: #fff;">${a.name}</span>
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
                    ${n.length > 0 ? n : '<p style="color:#777; text-align:center; padding: 20px;">На сцене нет других персонажей</p>'}
                </div>
            </div>
        `;
  }
  _attachEventListeners(t) {
    var e;
    (e = t.querySelector("#phone-home-btn")) == null || e.addEventListener("click", () => {
      this.currentContactId = null, this.npcInboxContext = null, this.currentScreen = "home";
      const n = h.getCurrentOwner();
      n && this._updateScreen(this._getHomeScreenHTML(n));
    }), t.addEventListener("click", async (n) => {
      var b, w;
      const a = n.target, s = h.getCurrentOwner();
      if (!s)
        return;
      const i = a.closest(".phone-app-icon");
      if (i) {
        const g = i.dataset.app;
        this.currentContactId = null, this.npcInboxContext = null, g === "messenger" ? (this.currentScreen = "messenger", this._updateScreen(this._getMessengerListHTML(s))) : g === "contacts" ? (this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(s))) : g === "settings" ? (this.currentScreen = "settings", this._updateScreen(this._getSettingsHTML(s))) : g === "gm-compose" ? (this.currentScreen = "gm-compose", this._updateScreen(this._getGmComposeHTML(s))) : g === "npc-inbox" && (this.currentScreen = "npc-inbox", this._updateScreen(this._getNpcInboxListHTML()));
        return;
      }
      if (a.closest("#back-to-home-btn")) {
        this.npcInboxContext = null, this.currentContactId = null, this.currentScreen = "home", this._updateScreen(this._getHomeScreenHTML(s));
        return;
      }
      if (a.closest("#back-to-npc-inbox-btn")) {
        this.npcInboxContext = null, this.currentScreen = "npc-inbox", this._updateScreen(this._getNpcInboxListHTML());
        return;
      }
      const c = a.closest(".npc-inbox-item");
      if (c) {
        const g = c.dataset.playerId, u = c.dataset.npcId;
        g && u && (this.npcInboxContext = { playerActorId: g, npcId: u }, this._updateScreen(this._getNpcInboxThreadHTML(g, u)));
        return;
      }
      if (a.closest("#npc-inbox-send-btn") && this.npcInboxContext) {
        await this._handleNpcInboxSend(this.npcInboxContext.playerActorId, this.npcInboxContext.npcId);
        return;
      }
      if (a.closest("#gm-compose-send-btn")) {
        await this._handleGmComposeSend(s);
        return;
      }
      if (a.closest("#open-import-contact-btn")) {
        this.currentScreen = "contacts", this._updateScreen(this._getImportContactHTML(s));
        return;
      }
      const l = a.closest(".import-actor-item");
      if (l && (a.closest(".add-imported-btn") || a.classList.contains("import-actor-item"))) {
        const g = l.dataset.actorName, u = l.dataset.actorAvatar, x = l.dataset.actorPhone;
        g && u && (await d.addContact(s.actorId, g, u, x), this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(s)));
        return;
      }
      if (a.closest("#open-add-contact-btn")) {
        this.currentScreen = "contacts", this._updateScreen(this._getAddContactFormHTML());
        return;
      }
      if (a.closest("#back-to-contacts-btn")) {
        this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(s));
        return;
      }
      if (a.closest("#save-contact-btn")) {
        await this._handleAddContactSave(s);
        return;
      }
      if (a.closest("#save-proxy-link-btn")) {
        const g = document.getElementById("proxy-link-character-select"), u = document.getElementById("proxy-link-proxy-select");
        g != null && g.value ? (await h.setPhoneProxyActorId(g.value, (u == null ? void 0 : u.value) || null), (b = ui.notifications) == null || b.info(u != null && u.value ? "Привязка сохранена — телефон этого персонажа теперь хранится на прокладке." : "Привязка снята — телефон снова хранится на самом персонаже.")) : (w = ui.notifications) == null || w.warn("Выберите персонажа для привязки!");
        return;
      }
      if (a.closest("#reset-all-phone-data-btn")) {
        if (await Dialog.confirm({
          title: "Очистка данных телефона",
          content: "<p>Это удалит ВСЕ номера телефонов, контакты и переписку у всех актёров, а также весь список НПС и вашу личную адресную книгу. Действие необратимо. Продолжить?</p>",
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        })) {
          await this._handleResetAllData();
          const u = h.getCurrentOwner();
          u && this._updateScreen(this._getSettingsHTML(u));
        }
        return;
      }
      const r = a.closest(".start-chat-btn");
      if (r) {
        const g = r.dataset.contactId;
        if (g) {
          this.currentContactId = g, this.currentScreen = "messenger";
          const u = d.getActorData(s.actorId), x = u.contacts.find((v) => v.id === g);
          x && (x.unreadCount && (x.unreadCount = 0, await d.saveActorData(s.actorId, u)), this._updateScreen(this._getChatConversationHTML(s, x)), this._scrollToBottom());
        }
        return;
      }
      const p = a.closest(".chat-item");
      if (p) {
        const g = p.dataset.contactId;
        if (g) {
          this.currentContactId = g, this.currentScreen = "messenger";
          const u = d.getActorData(s.actorId), x = u.contacts.find((v) => v.id === g);
          x && (x.unreadCount && (x.unreadCount = 0, await d.saveActorData(s.actorId, u)), this._updateScreen(this._getChatConversationHTML(s, x)), this._scrollToBottom());
        }
        return;
      }
      if (a.closest("#back-to-chats-btn")) {
        this.currentContactId = null, this.currentScreen = "messenger", this._updateScreen(this._getMessengerListHTML(s));
        return;
      }
      if (a.closest("#send-msg-btn")) {
        await this._handleSendMessage();
        return;
      }
      const f = a.closest(".delete-contact-btn");
      if (f) {
        n.stopPropagation();
        const g = f.dataset.contactId, u = f.dataset.contactName || "контакт";
        g && await Dialog.confirm({
          title: "Удаление контакта",
          content: `<p>Вы уверены, что хотите удалить <b>${u}</b> из записной книжки?</p>`,
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        }) && (await d.removeContact(s.actorId, g), this._updateScreen(this._getContactsListHTML(s)));
        return;
      }
    }), t.addEventListener("keydown", async (n) => {
      n.key === "Enter" && n.target.id === "chat-message-input" && await this._handleSendMessage();
    }), t.addEventListener("change", (n) => {
      const a = n.target;
      if (a.id === "phone-font-select") {
        const s = a.value;
        h.setFont(s);
        return;
      }
      if (a.id === "gm-switch-actor-select") {
        const s = a;
        h.setGMSelectedActor(s.value || null);
        const i = h.getCurrentOwner();
        i && this._updateScreen(this._getSettingsHTML(i));
      }
    });
  }
  async _handleResetAllData() {
    var s, i, c, l;
    let t = 0;
    const e = ((s = game.actors) == null ? void 0 : s.contents) || [];
    for (const r of e)
      typeof r.getFlag == "function" && (r.getFlag("phone-module", "phoneData") || r.getFlag("phone-module", "phoneNumber")) && (await r.unsetFlag("phone-module", "phoneData"), await r.unsetFlag("phone-module", "phoneNumber"), t++);
    const n = ((i = game.scenes) == null ? void 0 : i.contents) || [];
    for (const r of n) {
      const p = ((c = r.tokens) == null ? void 0 : c.contents) || [];
      for (const f of p) {
        const b = f.actor;
        b && typeof b.getFlag == "function" && (b.getFlag("phone-module", "phoneData") || b.getFlag("phone-module", "phoneNumber")) && (await b.unsetFlag("phone-module", "phoneData"), await b.unsetFlag("phone-module", "phoneNumber"), t++);
      }
    }
    const a = game.user;
    a && (await a.unsetFlag("phone-module", "globalNPCs"), await a.unsetFlag("phone-module", "gmAdminPhoneData")), (l = ui.notifications) == null || l.info(`Готово! Очищено актёров: ${t}. Список НПС и адресная книга ГМа сброшены.`);
  }
  async _handleGmComposeSend(t) {
    var l, r;
    const e = document.getElementById("gm-compose-npc"), n = document.getElementById("gm-compose-target"), a = document.getElementById("gm-compose-text");
    if (!e || !n || !a || !a.value.trim()) {
      (l = ui.notifications) == null || l.warn("Заполните сообщение перед отправкой!");
      return;
    }
    const s = d.getGlobalNPCList().find((p) => p.id === e.value), i = n.value, c = a.value.trim();
    !s || !i || (await d.sendNPCMessage(i, s.id, s.name, c, s.avatar, s.phone), game.socket.emit(`module.${d.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: i, senderName: s.name, text: c }
    }), (r = ui.notifications) == null || r.info(`📱 Сообщение от "${s.name}" отправлено!`), a.value = "");
  }
  async _handleAddContactSave(t) {
    var g, u, x;
    const e = document.getElementById("new-contact-name"), n = document.getElementById("new-contact-phone"), a = document.getElementById("new-contact-avatar"), s = document.getElementById("new-contact-note"), i = document.getElementById("new-contact-is-npc");
    if (!e || !e.value.trim()) {
      (g = ui.notifications) == null || g.warn("Введите имя контакта!");
      return;
    }
    const c = e.value.trim();
    let l = n == null ? void 0 : n.value.trim();
    const r = (a == null ? void 0 : a.value.trim()) || "icons/svg/mystery-man.svg", p = s == null ? void 0 : s.value.trim(), f = i ? i.checked : !1;
    if (d.getActorData(t.actorId).contacts.find((v) => v.name.toLowerCase() === c.toLowerCase())) {
      (u = ui.notifications) == null || u.info(`Контакт "${c}" уже есть в списке!`), this._updateScreen(this._getContactsListHTML(t));
      return;
    }
    f && !l && (l = h.generateFormattedPhone()), await d.addContact(t.actorId, c, r, l, f, p), (x = game.user) != null && x.isGM && f && (d.getGlobalNPCList().find((I) => I.name.toLowerCase() === c.toLowerCase()) || await d.registerNPC(c, r, l)), this._updateScreen(this._getContactsListHTML(t));
  }
  async _handleSendMessage() {
    var l, r, p;
    const t = h.getCurrentOwner();
    if (!this.currentContactId || !t)
      return;
    const e = document.getElementById("chat-message-input");
    if (!e || !e.value.trim())
      return;
    const n = e.value.trim();
    e.value = "";
    const s = d.getActorData(t.actorId).contacts.find((f) => f.id === this.currentContactId);
    if (!s)
      return;
    const i = document.getElementById("gm-sender-select"), c = i ? i.value : "owner";
    if ((l = game.user) != null && l.isGM && c !== "owner") {
      const f = d.getGlobalNPCList().find((b) => b.id === c);
      if (!f)
        return;
      await d.sendNPCMessage(t.actorId, f.id, f.name, n, f.avatar, f.phone), game.socket.emit(`module.${d.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: t.actorId, senderName: f.name, text: n }
      });
    } else if (await d.sendMessage(t.actorId, s.id, n, !1), s.phone) {
      const f = { phone: t.phone, name: t.name, avatar: t.avatar }, b = await d.deliverMessage(f, s.phone, n);
      b.delivered && b.targetId ? game.socket.emit(`module.${d.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: b.targetId, senderName: t.name, text: n }
      }) : b.delivered || (r = ui.notifications) == null || r.warn(`Сообщение отправлено локально, но получатель (${s.phone}) не найден или недоступен. Проверьте, что у вас есть право видеть персонажа получателя (Настроить владение → минимум "Ограниченный").`);
    } else
      (p = ui.notifications) == null || p.warn("У этого контакта не указан номер телефона — сообщение сохранено только у вас.");
    this._updateScreen(this._getChatConversationHTML(t, s)), this._scrollToBottom();
  }
}
y(M, "DEFAULT_OPTIONS", {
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
function C() {
  var t;
  const m = (t = foundry == null ? void 0 : foundry.applications) == null ? void 0 : t.instances;
  if (m) {
    for (const e of m.values())
      if (e instanceof M) return e;
  }
  return Object.values(ui.windows || {}).find((e) => e instanceof M);
}
Hooks.once("init", () => {
  console.log("Phone Module | Initializing Smartphone Module"), game.settings.register(d.MODULE_ID, "fakeHour", {
    name: "Phone: фейковый час",
    scope: "world",
    config: !1,
    type: Number,
    default: null
  }), game.settings.register(d.MODULE_ID, "fakeDate", {
    name: "Phone: фейковая дата",
    scope: "world",
    config: !1,
    type: String,
    default: ""
  }), window.phone = {
    open: (m) => {
      var t;
      m && ((t = game.user) != null && t.isGM) && h.setGMSelectedActor(m);
      const o = C();
      o ? o.render(!0) : new M().render(!0);
    },
    // Публичный метод отправки SMS от НПС для ГМа
    sendSMS: async (m, o, t, e, n, a) => {
      var i, c;
      if (!((i = game.user) != null && i.isGM)) {
        (c = ui.notifications) == null || c.error("Только Мастер может отправлять SMS от НПС!");
        return;
      }
      await d.sendNPCMessage(m, o, t, e, n, void 0, a), game.socket.emit(`module.${d.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: {
          targetActorId: m,
          senderName: t,
          text: e
        }
      });
      const s = C();
      s && s.refreshCurrentScreen();
    }
  }, Hooks.on("getSceneControlButtons", (m) => {
    const o = Array.isArray(m) ? m.find((e) => e.name === "token") : m == null ? void 0 : m.tokens;
    if (!o) return;
    const t = {
      name: "phone-module-open",
      title: "Открыть телефон",
      icon: "fa-solid fa-mobile-screen-button",
      button: !0,
      onClick: () => window.phone.open(),
      onChange: () => window.phone.open()
    };
    Array.isArray(o.tools) ? o.tools.push(t) : o.tools && (o.tools["phone-module-open"] = t);
  });
});
Hooks.once("ready", () => {
  var o, t;
  if ((o = game.user) != null && o.isGM) {
    const e = ((t = game.actors) == null ? void 0 : t.contents) || [];
    for (const n of e)
      n != null && n.hasPlayerOwner && typeof n.getFlag == "function" && (n.getFlag(d.MODULE_ID, "phoneNumber") || h.getPhoneNumber(n));
  }
  const m = () => {
    const e = C();
    e && e.refreshCurrentScreen();
  };
  Hooks.on("updateActor", (e, n) => {
    var a;
    ((a = n == null ? void 0 : n.flags) == null ? void 0 : a[d.MODULE_ID]) !== void 0 && m();
  }), Hooks.on("updateUser", (e, n) => {
    var a;
    ((a = n == null ? void 0 : n.flags) == null ? void 0 : a[d.MODULE_ID]) !== void 0 && m();
  }), game.socket.on(`module.${d.MODULE_ID}`, async (e) => {
    var n, a, s;
    if (e.type === "NEW_MESSAGE") {
      const { targetActorId: i, senderName: c } = e.payload, l = h.getCurrentOwner();
      if (l && l.actorId === i) {
        const r = c ? `от ${c}` : "";
        (n = ui.notifications) == null || n.info(`📱 Новое сообщение ${r}!`);
      }
    }
    if (e.type === "NPC_INBOX_NOTIFY" && ((a = game.user) != null && a.isGM)) {
      const { npcName: i, playerName: c, text: l } = e.payload;
      (s = ui.notifications) == null || s.info(`📱 ${c} → ${i}: ${l}`);
    }
  });
});

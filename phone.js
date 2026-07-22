var $ = Object.defineProperty;
var _ = (m, e, t) => e in m ? $(m, e, { enumerable: !0, configurable: !0, writable: !0, value: t }) : m[e] = t;
var b = (m, e, t) => _(m, typeof e != "symbol" ? e + "" : e, t);
class u {
  /** Получить текущий выбранный шрифт */
  static getFont() {
    var e;
    try {
      return ((e = game.user) == null ? void 0 : e.getFlag("phone-module", "globalFont")) || "system-ui, sans-serif";
    } catch {
      return "system-ui, sans-serif";
    }
  }
  /** Установить новый шрифт и сохранить его */
  static async setFont(e) {
    try {
      const t = game.user;
      t && await t.setFlag("phone-module", "globalFont", e);
      const a = document.querySelector(".phone-wrapper");
      a && a.style.setProperty("--phone-font", e);
    } catch (t) {
      console.error("Phone Module | Ошибка при сохранении шрифта:", t);
    }
  }
  /** Установить выбранного ГМом персонажа для просмотра */
  static setGMSelectedActor(e) {
    var a;
    if (!e || e === "gm-admin") {
      this.selectedByGM = null;
      return;
    }
    const t = (a = game.actors) == null ? void 0 : a.get(e);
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
    var e;
    return ((e = this.selectedByGM) == null ? void 0 : e.actorId) || "";
  }
  /** Получить текущего владельца открываемого смартфона */
  static getCurrentOwner() {
    var o, n;
    const e = game.user, t = (e == null ? void 0 : e.isGM) || !1;
    if (t && this.selectedByGM)
      return this.selectedByGM;
    const a = (n = (o = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : o.controlled) == null ? void 0 : n[0];
    if (a && a.actor) {
      const s = a.actor;
      return {
        actorId: s.id,
        name: s.name,
        avatar: s.img || "icons/svg/mystery-man.svg",
        isGM: t,
        phone: this.getPhoneNumber(s)
      };
    }
    if (e != null && e.character) {
      const s = e.character;
      return {
        actorId: s.id,
        name: s.name,
        avatar: s.img || "icons/svg/mystery-man.svg",
        isGM: t,
        phone: this.getPhoneNumber(s)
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
    const e = (CONFIG == null ? void 0 : CONFIG.fontDefinitions) || {}, t = [];
    for (const a of Object.keys(e))
      t.push({
        name: a,
        font: a
      });
    return t.length === 0 && t.push({ name: "System Default", font: "system-ui, sans-serif" }, { name: "Courier New", font: "Courier New, monospace" }), t;
  }
  /** Получить список актеров/токенов с текущей сцены для импорта */
  static getSceneActors(e) {
    var n;
    if (!(canvas == null ? void 0 : canvas.scene))
      return [];
    const a = ((n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.placeables) || [], o = /* @__PURE__ */ new Map();
    for (const s of a) {
      const i = s.actor;
      i && i.id !== e && (o.has(i.id) || o.set(i.id, {
        id: i.id,
        name: i.name,
        avatar: i.img || "icons/svg/mystery-man.svg",
        phone: this.getPhoneNumber(i)
      }));
    }
    return Array.from(o.values());
  }
  /** Генерирует случайный номер по шаблону: +1 (x-x-x) xxxx-xxx */
  static generateFormattedPhone() {
    const e = () => Math.floor(Math.random() * 10);
    return `+1 (${e()}-${e()}-${e()}) ${e()}${e()}${e()}${e()}-${e()}${e()}${e()}`;
  }
  /** Получает или генерирует уникальный номер телефона для актера */
  static getPhoneNumber(e) {
    var a;
    if (!e || e.id === "gm-admin" || typeof e.getFlag != "function")
      return "+1 (0-0-0) 0000-000";
    let t = e.getFlag("phone-module", "phoneNumber");
    return t || (t = this.generateFormattedPhone(), (e.isOwner || (a = game.user) != null && a.isGM) && e.setFlag("phone-module", "phoneNumber", t).catch((n) => {
      console.error(`Phone Module | Не удалось сохранить номер для ${e.name}:`, n);
    })), t;
  }
  /** Поиск Актера в Foundry по его номеру телефона (включая токены на сцене) */
  static findActorByPhone(e) {
    var o, n;
    if (!e)
      return;
    const t = (o = game.actors) == null ? void 0 : o.contents.find((s) => typeof s.getFlag == "function" && s.getFlag("phone-module", "phoneNumber") === e);
    if (t)
      return t;
    const a = ((n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.placeables) || [];
    for (const s of a) {
      const i = s.actor;
      if (i && typeof i.getFlag == "function" && i.getFlag("phone-module", "phoneNumber") === e)
        return i;
    }
  }
}
b(u, "selectedByGM", null);
class p {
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
  static getActorInstance(e) {
    var a;
    if (!e || e === "gm-admin")
      return null;
    let t = (a = game.actors) == null ? void 0 : a.get(e);
    if (!t && (canvas != null && canvas.tokens)) {
      const n = (canvas.tokens.placeables || []).find((s) => {
        var i;
        return ((i = s.actor) == null ? void 0 : i.id) === e || s.id === e;
      });
      n && (t = n.actor);
    }
    return t || null;
  }
  /** Внутренний поиск настоящего Актёра по флагу с номером телефона */
  static findActorByPhoneNumber(e) {
    var o, n;
    const t = (o = game.actors) == null ? void 0 : o.contents.find((s) => typeof s.getFlag == "function" && s.getFlag(this.MODULE_ID, "phoneNumber") === e);
    if (t)
      return t;
    const a = ((n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.placeables) || [];
    for (const s of a) {
      const i = s.actor;
      if (i && typeof i.getFlag == "function" && i.getFlag(this.MODULE_ID, "phoneNumber") === e)
        return i;
    }
  }
  /**
   * Главный "справочник" — кто скрывается за номером телефона.
   * Порядок поиска: сначала зарегистрированные НПС Мастера (у них может не быть Актёра вообще),
   * затем настоящие Актёры (игроки и НПС-документы Foundry).
   */
  static resolveIdentityByPhone(e) {
    if (!e)
      return null;
    const t = this.getGlobalNPCList().find((o) => o.phone === e);
    if (t)
      return { phone: t.phone, name: t.name, avatar: t.avatar, npcId: t.id };
    const a = this.findActorByPhoneNumber(e);
    return a ? { phone: e, name: a.name, avatar: a.img || "icons/svg/mystery-man.svg", actorId: a.id } : null;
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
  static async deliverMessage(e, t, a, o) {
    const n = this.resolveIdentityByPhone(t);
    if (!n)
      return { delivered: !1 };
    if (n.actorId) {
      const s = this.getActorData(n.actorId);
      let i = s.contacts.find((g) => g.phone === e.phone);
      i || (i = {
        id: `contact-${e.phone}`,
        name: e.name,
        phone: e.phone,
        avatar: e.avatar,
        isNPC: !!e.npcId,
        lastMessage: ""
      }, s.contacts.push(i)), s.messages[i.id] || (s.messages[i.id] = []);
      const r = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), d = o ? `📍 [Геопозиция] ${a.trim()}` : a.trim();
      return s.messages[i.id].push({
        id: `msg-${Date.now()}`,
        senderId: e.actorId || e.npcId || e.phone,
        senderName: e.name,
        text: a.trim(),
        timestamp: r,
        isIncoming: !0,
        location: o
      }), i.lastMessage = d, o && (i.lastLocation = o), await this.saveActorData(n.actorId, s), { delivered: !0, targetId: n.actorId };
    }
    if (n.npcId) {
      const s = this.getActorData("gm-admin"), i = `npc-${n.npcId}__${e.phone}`;
      let c = s.contacts.find((l) => l.id === i);
      c || (c = {
        id: i,
        name: `${e.name} → ${n.name}`,
        phone: e.phone,
        avatar: e.avatar,
        isNPC: !1,
        note: `Переписка от лица НПС "${n.name}"`,
        lastMessage: ""
      }, s.contacts.push(c)), s.messages[i] || (s.messages[i] = []);
      const d = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), g = o ? `📍 [Геопозиция] ${a.trim()}` : a.trim();
      return s.messages[i].push({
        id: `msg-${Date.now()}`,
        senderId: e.phone,
        senderName: e.name,
        text: a.trim(),
        timestamp: d,
        isIncoming: !0,
        location: o
      }), c.lastMessage = g, o && (c.lastLocation = o), await this.saveActorData("gm-admin", s), { delivered: !0, targetId: "gm-admin" };
    }
    return { delivered: !1 };
  }
  /** Получить данные смартфона прямо из флагов Актера (или из флага ГМа для режима "gm-admin") */
  static getActorData(e) {
    if (e === "gm-admin") {
      const o = game.user, n = o == null ? void 0 : o.getFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY);
      return n ? foundry.utils.deepClone(n) : this.emptyData;
    }
    const t = this.getActorInstance(e);
    if (!t)
      return this.emptyData;
    const a = t.getFlag(this.MODULE_ID, this.FLAG_KEY);
    return a ? foundry.utils.deepClone(a) : this.defaultData;
  }
  /** Сохранить данные смартфона в флаг Актера (или в флаг ГМа для режима "gm-admin") */
  static async saveActorData(e, t) {
    var o;
    if (e === "gm-admin") {
      const n = game.user;
      if (!n) {
        console.error("Phone Module | Не удалось сохранить данные Панели Мастера: нет активного пользователя");
        return;
      }
      await n.setFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY, t);
      return;
    }
    const a = this.getActorInstance(e);
    if (!a) {
      console.error(`Phone Module | Актер не найден для сохранения ID: ${e}`);
      return;
    }
    if (!a.isOwner && !((o = game.user) != null && o.isGM)) {
      game.socket.emit(`module.${this.MODULE_ID}`, {
        type: "UPDATE_PHONE_DATA",
        payload: { targetActorId: a.id, data: t }
      });
      return;
    }
    await a.setFlag(this.MODULE_ID, this.FLAG_KEY, t);
  }
  /** Отправить сообщение от текущего актера конкретному контакту */
  static async sendMessage(e, t, a, o = !1, n) {
    const s = this.getActorData(e);
    s.messages[t] || (s.messages[t] = []);
    const c = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), r = {
      id: `msg-${Date.now()}`,
      senderId: o ? t : e,
      senderName: o ? "Собеседник" : "Вы",
      text: a.trim(),
      timestamp: c,
      isIncoming: o,
      location: n
    };
    s.messages[t].push(r);
    const d = s.contacts.find((g) => g.id === t);
    d && (d.lastMessage = n ? `📍 [Геопозиция] ${a.trim()}` : a.trim(), n && (d.lastLocation = n)), await this.saveActorData(e, s);
  }
  /** Удобный метод для делиться геопозицией */
  static async shareLocation(e, t, a, o = "Моя геопозиция") {
    await this.sendMessage(e, t, o, !1, a);
  }
  /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
  static async sendNPCMessage(e, t, a, o, n = "icons/svg/mystery-man.svg", s, i) {
    var v, y;
    const c = this.getActorInstance(e), r = this.getActorInstance(t);
    if (r && r.hasPlayerOwner) {
      (v = ui.notifications) == null || v.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
      return;
    }
    const d = this.getActorData(e);
    let g = d.contacts.find((x) => x.id === t || s && x.phone === s);
    const l = i ? `📍 [Геопозиция] ${o.trim()}` : o.trim();
    g ? (g.lastMessage = l, i && (g.lastLocation = i)) : (g = {
      id: t,
      name: a,
      phone: s || `555-${Math.floor(1e3 + Math.random() * 9e3)}`,
      avatar: n,
      isNPC: !0,
      lastMessage: l,
      lastLocation: i
    }, d.contacts.push(g)), d.messages[g.id] || (d.messages[g.id] = []);
    const h = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    d.messages[g.id].push({
      id: `msg-${Date.now()}`,
      senderId: t,
      senderName: a,
      text: o.trim(),
      timestamp: h,
      isIncoming: !0,
      location: i
    }), await this.saveActorData(e, d), (y = ui.notifications) == null || y.info(`📱 [SMS] Сообщение отправлено для ${(c == null ? void 0 : c.name) || e}`);
  }
  /** Добавить новый контакт вручную */
  static async addContact(e, t, a = "icons/svg/mystery-man.svg", o, n = !1, s) {
    var d, g, l;
    if (!e) {
      (d = ui.notifications) == null || d.warn("Не удалось определить владельца телефона!");
      return;
    }
    const i = this.getActorData(e);
    if (i.contacts.find((f) => f.name.toLowerCase() === t.trim().toLowerCase())) {
      (g = ui.notifications) == null || g.warn("Контакт с таким именем уже существует!");
      return;
    }
    const r = o && o.trim() ? o.trim() : `555-${Math.floor(1e3 + Math.random() * 9e3)}`;
    i.contacts.push({
      id: `contact-${Date.now()}`,
      name: t.trim(),
      avatar: a.trim() || "icons/svg/mystery-man.svg",
      phone: r,
      isNPC: n,
      note: s ? s.trim() : "",
      lastMessage: ""
    }), await this.saveActorData(e, i), (l = ui.notifications) == null || l.info(`📇 Контакт "${t}" сохранён!`);
  }
  /** Удалить контакт и переписку */
  static async removeContact(e, t) {
    var s;
    const a = this.getActorData(e), o = a.contacts.find((i) => i.id === t), n = o ? o.name : "Контакт";
    a.contacts = a.contacts.filter((i) => i.id !== t), a.messages && a.messages[t] && delete a.messages[t], await this.saveActorData(e, a), (s = ui.notifications) == null || s.info(`🗑️ Контакт "${n}" удалён.`);
  }
  /** Собирает список всех уникальных NPC из всех доступных актеров мира */
  static getGlobalNPCList() {
    var t;
    const e = (t = game.users) == null ? void 0 : t.find((a) => a.isGM);
    return (e == null ? void 0 : e.getFlag(this.MODULE_ID, "globalNPCs")) || [];
  }
  /** Зарегистрировать нового NPC в базе Мастера */
  static async registerNPC(e, t, a) {
    var s;
    const o = (s = game.users) == null ? void 0 : s.find((i) => i.isGM);
    if (!o)
      return;
    const n = this.getGlobalNPCList();
    n.push({
      id: `npc-${Date.now()}`,
      name: e,
      avatar: t,
      phone: a || `555-${Math.floor(1e3 + Math.random() * 9e3)}`,
      isNPC: !0
    }), await o.setFlag(this.MODULE_ID, "globalNPCs", n);
  }
}
b(p, "MODULE_ID", "phone-module"), b(p, "FLAG_KEY", "phoneData"), /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
b(p, "GM_ADMIN_FLAG_KEY", "gmAdminPhoneData");
Hooks.once("ready", () => {
  game.socket.on(`module.${p.MODULE_ID}`, async (m) => {
    var e;
    if ((e = game.user) != null && e.isGM && m.type === "UPDATE_PHONE_DATA") {
      const { targetActorId: t, data: a } = m.payload, o = p.getActorInstance(t);
      o && await o.setFlag(p.MODULE_ID, p.FLAG_KEY, a);
    }
  });
});
class w extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    b(this, "currentContactId", null);
  }
  async _renderHTML(t, a) {
    const o = u.getCurrentOwner(), n = document.createElement("div");
    return n.className = "phone-wrapper", n.style.setProperty("--phone-font", u.getFont()), o ? (n.innerHTML = `
            <div class="phone-status-bar">
                <span class="phone-time">${this._getCurrentTime()}</span>
                <div class="phone-icons">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full"></i>
                </div>
            </div>

            <div class="phone-screen" id="phone-screen">
                ${this._getHomeScreenHTML(o)}
            </div>

            <div class="phone-nav-bar">
                <button class="phone-home-btn" id="phone-home-btn" title="Home"></button>
            </div>
        `, this._attachEventListeners(n), n) : (n.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `, n);
  }
  _replaceHTML(t, a, o) {
    a.replaceChildren(t);
  }
  _getCurrentTime() {
    const t = /* @__PURE__ */ new Date(), a = String(t.getHours()).padStart(2, "0"), o = String(t.getMinutes()).padStart(2, "0");
    return `${a}:${o}`;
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
    var r;
    const a = (r = game.user) == null ? void 0 : r.isGM, o = a ? u.getPlayerActors() : [], n = u.getGMSelectedActorId(), s = u.getFont(), i = u.getAvailableFonts(), c = a ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px;">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${o.map((d) => `<option value="${d.id}" ${d.id === n ? "selected" : ""}>${d.name}</option>`).join("")}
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
                        ${i.map((d) => `<option value="${d.font}" ${d.font === s ? "selected" : ""}>${d.name}</option>`).join("")}
                    </select>
                </div>

                ${c}
            </div>
        `;
  }
  _getMessengerListHTML(t) {
    const o = p.getActorData(t.actorId).contacts.map((n) => `
            <div class="chat-item" data-contact-id="${n.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <img class="chat-avatar" src="${n.avatar}" alt="${n.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div class="chat-info" style="flex: 1; overflow: hidden;">
                    <div class="chat-header">
                        <span class="chat-name" style="font-weight: 600; color: #fff; font-size: 13px;">${n.name}</span>
                    </div>
                    <p class="chat-last-msg" style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${n.lastMessage || "Нет сообщений"}</p>
                </div>
            </div>
        `).join("");
    return `
            <div class="messenger-app">
                <div class="app-header" style="padding: 10px 15px;">
                    <h2 style="margin: 0;">Чаты</h2>
                </div>
                <div class="chat-list" style="padding: 10px;">
                    ${o.length > 0 ? o : '<p style="color:#777; text-align:center; padding: 20px;">Нет активных диалогов</p>'}
                </div>
            </div>
        `;
  }
  _getContactsListHTML(t) {
    var s;
    const o = p.getActorData(t.actorId).contacts || [], n = `
            <div style="display: flex; gap: 6px;">
                <button id="open-import-contact-btn" class="add-btn" title="Импорт со сцены" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-users"></i></button>
                <button id="open-add-contact-btn" class="add-btn" title="Добавить контакт" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-plus"></i></button>
            </div>
        `;
    if ((s = game.user) != null && s.isGM) {
      const i = o.filter((r) => !r.isNPC), c = o.filter((r) => r.isNPC);
      return `
                <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                    <h2 style="margin: 0;">Контакты</h2>
                    ${n}
                </div>
                
                <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                    <div class="contacts-group-title" style="font-size: 10px; color: #888; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-user"></i> Игроки
                    </div>
                    ${i.map((r) => this._renderContactItem(r)).join("")}

                    <div class="contacts-divider" style="height: 1px; background: rgba(255, 255, 255, 0.12); margin: 12px 8px;"></div>

                    <div class="contacts-group-title" style="font-size: 10px; color: #ffcc00; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> NPC / Организации
                    </div>
                    ${c.map((r) => this._renderContactItem(r)).join("")}
                </div>
            `;
    }
    return `
            <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                <h2 style="margin: 0;">Контакты</h2>
                ${n}
            </div>
            <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                ${o.map((i) => this._renderContactItem(i)).join("")}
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
    const n = p.getActorData(t.actorId).messages[a.id] || [];
    let s = "";
    if ((c = game.user) != null && c.isGM) {
      const r = p.getGlobalNPCList();
      s = `
                <div class="gm-sender-bar" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #111; border-top: 1px solid rgba(255,255,255,0.1);">
                    <label style="font-size: 10px; color: #ffcc00; white-space: nowrap; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> Отправить от:
                    </label>
                    <select id="gm-sender-select" style="flex: 1; background: #222; color: #fff; border: 1px solid #444; font-size: 11px; border-radius: 4px; padding: 3px 6px;">
                        <option value="owner">${t.name} (Владелец)</option>
                        ${r.map((d) => `<option value="${d.id}">${d.name} (${d.phone || "без №"})</option>`).join("")}
                    </select>
                </div>
            `;
    }
    const i = n.map((r) => `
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
                    ${i}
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
    const o = u.getSceneActors(t.actorId).map((n) => `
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
                    ${o.length > 0 ? o : '<p style="color:#777; text-align:center; padding: 20px;">На сцене нет других персонажей</p>'}
                </div>
            </div>
        `;
  }
  _attachEventListeners(t) {
    var a;
    (a = t.querySelector("#phone-home-btn")) == null || a.addEventListener("click", () => {
      this.currentContactId = null;
      const o = u.getCurrentOwner();
      o && this._updateScreen(this._getHomeScreenHTML(o));
    }), t.addEventListener("click", async (o) => {
      const n = o.target, s = u.getCurrentOwner();
      if (!s)
        return;
      const i = n.closest(".phone-app-icon");
      if (i) {
        const l = i.dataset.app;
        l === "messenger" ? this._updateScreen(this._getMessengerListHTML(s)) : l === "contacts" ? this._updateScreen(this._getContactsListHTML(s)) : l === "settings" && this._updateScreen(this._getSettingsHTML(s));
        return;
      }
      if (n.closest("#open-import-contact-btn")) {
        this._updateScreen(this._getImportContactHTML(s));
        return;
      }
      const c = n.closest(".import-actor-item");
      if (c && (n.closest(".add-imported-btn") || n.classList.contains("import-actor-item"))) {
        const l = c.dataset.actorName, f = c.dataset.actorAvatar, h = c.dataset.actorPhone;
        l && f && (await p.addContact(s.actorId, l, f, h), this._updateScreen(this._getContactsListHTML(s)));
        return;
      }
      if (n.closest("#open-add-contact-btn")) {
        this._updateScreen(this._getAddContactFormHTML());
        return;
      }
      if (n.closest("#back-to-contacts-btn")) {
        this._updateScreen(this._getContactsListHTML(s));
        return;
      }
      if (n.closest("#save-contact-btn")) {
        await this._handleAddContactSave(s);
        return;
      }
      const r = n.closest(".start-chat-btn");
      if (r) {
        const l = r.dataset.contactId;
        if (l) {
          this.currentContactId = l;
          const h = p.getActorData(s.actorId).contacts.find((v) => v.id === l);
          h && (this._updateScreen(this._getChatConversationHTML(s, h)), this._scrollToBottom());
        }
        return;
      }
      const d = n.closest(".chat-item");
      if (d) {
        const l = d.dataset.contactId;
        if (l) {
          this.currentContactId = l;
          const h = p.getActorData(s.actorId).contacts.find((v) => v.id === l);
          h && (this._updateScreen(this._getChatConversationHTML(s, h)), this._scrollToBottom());
        }
        return;
      }
      if (n.closest("#back-to-chats-btn")) {
        this.currentContactId = null, this._updateScreen(this._getMessengerListHTML(s));
        return;
      }
      if (n.closest("#send-msg-btn")) {
        await this._handleSendMessage();
        return;
      }
      const g = n.closest(".delete-contact-btn");
      if (g) {
        o.stopPropagation();
        const l = g.dataset.contactId, f = g.dataset.contactName || "контакт";
        l && await Dialog.confirm({
          title: "Удаление контакта",
          content: `<p>Вы уверены, что хотите удалить <b>${f}</b> из записной книжки?</p>`,
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        }) && (await p.removeContact(s.actorId, l), this._updateScreen(this._getContactsListHTML(s)));
        return;
      }
    }), t.addEventListener("keydown", async (o) => {
      o.key === "Enter" && o.target.id === "chat-message-input" && await this._handleSendMessage();
    }), t.addEventListener("change", (o) => {
      const n = o.target;
      if (n.id === "phone-font-select") {
        const s = n.value;
        u.setFont(s);
        return;
      }
      if (n.id === "gm-switch-actor-select") {
        const s = n;
        u.setGMSelectedActor(s.value || null);
        const i = u.getCurrentOwner();
        i && this._updateScreen(this._getSettingsHTML(i));
      }
    });
  }
  async _handleAddContactSave(t) {
    var v, y, x;
    const a = document.getElementById("new-contact-name"), o = document.getElementById("new-contact-phone"), n = document.getElementById("new-contact-avatar"), s = document.getElementById("new-contact-note"), i = document.getElementById("new-contact-is-npc");
    if (!a || !a.value.trim()) {
      (v = ui.notifications) == null || v.warn("Введите имя контакта!");
      return;
    }
    const c = a.value.trim(), r = o == null ? void 0 : o.value.trim(), d = (n == null ? void 0 : n.value.trim()) || "icons/svg/mystery-man.svg", g = s == null ? void 0 : s.value.trim(), l = i ? i.checked : !1;
    if (p.getActorData(t.actorId).contacts.find((M) => M.name.toLowerCase() === c.toLowerCase())) {
      (y = ui.notifications) == null || y.info(`Контакт "${c}" уже есть в списке!`), this._updateScreen(this._getContactsListHTML(t));
      return;
    }
    await p.addContact(t.actorId, c, d, r, l, g), (x = game.user) != null && x.isGM && l && (p.getGlobalNPCList().find((D) => D.name.toLowerCase() === c.toLowerCase()) || await p.registerNPC(c, d, r)), this._updateScreen(this._getContactsListHTML(t));
  }
  async _handleSendMessage() {
    var d, g, l;
    const t = u.getCurrentOwner();
    if (!this.currentContactId || !t)
      return;
    const a = document.getElementById("chat-message-input");
    if (!a || !a.value.trim())
      return;
    const o = a.value.trim();
    a.value = "";
    const s = p.getActorData(t.actorId).contacts.find((f) => f.id === this.currentContactId);
    if (!s)
      return;
    const i = document.getElementById("gm-sender-select"), c = i ? i.value : "owner";
    let r;
    if ((d = game.user) != null && d.isGM && c !== "owner") {
      const f = p.getGlobalNPCList().find((h) => h.id === c);
      if (!f)
        return;
      r = { phone: f.phone, name: f.name, avatar: f.avatar };
    } else
      r = { phone: t.phone, name: t.name, avatar: t.avatar };
    if (await p.sendMessage(t.actorId, s.id, o, !1), s.phone) {
      const f = await p.deliverMessage(r, s.phone, o);
      f.delivered && f.targetId ? game.socket.emit(`module.${p.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: f.targetId, senderName: r.name, text: o }
      }) : f.delivered || (g = ui.notifications) == null || g.warn(`Не удалось найти владельца номера ${s.phone} — сообщение не доставлено.`);
    } else
      (l = ui.notifications) == null || l.warn("У этого контакта не указан номер телефона — сообщение сохранено только у вас.");
    this._updateScreen(this._getChatConversationHTML(t, s)), this._scrollToBottom();
  }
}
b(w, "DEFAULT_OPTIONS", {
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
      const e = Object.values(ui.windows).find((a) => a instanceof w);
      e ? e.render(!0) : new w().render(!0);
    },
    // Публичный метод отправки SMS от НПС для ГМа
    sendSMS: async (m, e, t, a, o, n) => {
      var i, c;
      if (!((i = game.user) != null && i.isGM)) {
        (c = ui.notifications) == null || c.error("Только Мастер может отправлять SMS от НПС!");
        return;
      }
      await p.sendNPCMessage(m, e, t, a, o, void 0, n), game.socket.emit(`module.${p.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: {
          targetActorId: m,
          senderName: t,
          text: a
        }
      });
      const s = Object.values(ui.windows).find((r) => r instanceof w);
      s && s.render(!1);
    }
  };
});
Hooks.once("ready", () => {
  game.socket.on(`module.${p.MODULE_ID}`, async (m) => {
    var e;
    if (m.type === "NEW_MESSAGE") {
      const { targetActorId: t, senderName: a } = m.payload, o = u.getCurrentOwner();
      if (o && o.actorId === t) {
        const n = a ? `от ${a}` : "";
        (e = ui.notifications) == null || e.info(`📱 Новое сообщение ${n}!`);
        const s = Object.values(ui.windows).find((i) => i instanceof w);
        s && s.render(!1);
      }
    }
  });
});

var S = Object.defineProperty;
var L = (u, o, t) => o in u ? S(u, o, { enumerable: !0, configurable: !0, writable: !0, value: t }) : u[o] = t;
var y = (u, o, t) => L(u, typeof o != "symbol" ? o + "" : o, t);
class b {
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
   * Стиль ("скин") телефона — личная настройка каждого пользователя, а не общая для всех.
   * Это специально сделано per-user (как и шрифт), а не глобальной настройкой мира —
   * у разных игроков разные персонажи, кому-то нужен смартфон, кому-то кнопочный телефон,
   * и это не должно быть общим на все столы сразу.
   */
  static getPhoneTheme() {
    var o;
    try {
      return ((o = game.user) == null ? void 0 : o.getFlag("phone-module", "phoneTheme")) || "smartphone";
    } catch {
      return "smartphone";
    }
  }
  static async setPhoneTheme(o) {
    try {
      const t = game.user;
      t && await t.setFlag("phone-module", "phoneTheme", o);
    } catch (t) {
      console.error("Phone Module | Ошибка при сохранении темы:", t);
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
      const r = i.actor;
      if (!r)
        continue;
      const c = this.getPhoneProxyActorId(r), p = (c ? (s = game.actors) == null ? void 0 : s.get(c) : null) || r;
      p.id !== o && (n.has(r.id) || n.set(r.id, {
        id: r.id,
        name: r.name,
        avatar: r.img || "icons/svg/mystery-man.svg",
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
y(b, "selectedByGM", null), // Отдельно храним ID именно РЕАЛЬНОГО актёра, который ГМ выбрал в списке (для сверки
// в выпадающем списке в Настройках — там перечислены реальные персонажи, а не "прокладки")
y(b, "selectedRealActorId", null);
class l {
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
  /**
   * Приводит вручную введённый номер к единому виду "+1 (x-x-x) xxxx-xxx", если это похоже
   * на американский номер (10 цифр, или 11 с кодом страны "1"). Если формат не распознан
   * (например, явно нестандартный/международный номер) — возвращает как есть, без изменений.
   */
  static formatPhoneDisplay(o) {
    let t = this.normalizePhone(o);
    if (t.length === 10 && (t = "1" + t), t.length !== 11)
      return o.trim();
    const e = t[0], n = t[1], a = t[2], s = t[3], i = t.slice(4);
    return `+${e} (${n}-${a}-${s}) ${i.slice(0, 4)}-${i.slice(4)}`;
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
      const r = i.actor;
      if (r && typeof r.getFlag == "function" && this.normalizePhone(r.getFlag(this.MODULE_ID, "phoneNumber")) === t)
        return r;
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
      const c = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), d = n ? `📍 [Геопозиция] ${e.trim()}` : e.trim();
      return s.messages[i.id].push({
        id: `msg-${Date.now()}`,
        senderId: o.actorId || o.npcId || o.phone,
        senderName: o.name,
        text: e.trim(),
        timestamp: c,
        isIncoming: !0,
        location: n
      }), i.lastMessage = d, n && (i.lastLocation = n), i.unreadCount = (i.unreadCount || 0) + 1, await this.saveActorData(a.actorId, s), { delivered: !0, targetId: a.actorId };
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
  /**
   * Отправить сигнал звонка. Пишем ВСЕГДА в свой собственный флаг (ownerActorId — это
   * актёр/режим ТЕКУЩЕГО пользователя), поэтому чужие права на запись никогда не нужны.
   * Другие клиенты реагируют через хук updateActor/updateUser — тот же надёжный механизм,
   * что уже используется для доставки сообщений (в отличие от кастомного сокет-канала,
   * который, как выяснилось, не у всех доходит до других клиентов).
   */
  static async sendCallSignal(o, t) {
    if (o === "gm-admin") {
      const n = game.user;
      n != null && n.isGM && await n.setFlag(this.MODULE_ID, "callSignal", t);
      return;
    }
    const e = this.getActorInstance(o);
    e && await e.setFlag(this.MODULE_ID, "callSignal", t);
  }
  /** Отправить сообщение от текущего актера конкретному контакту */
  static async sendMessage(o, t, e, n = !1, a) {
    const s = this.getActorData(o);
    s.messages[t] || (s.messages[t] = []);
    const r = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), c = {
      id: `msg-${Date.now()}`,
      senderId: n ? t : o,
      senderName: n ? "Собеседник" : "Вы",
      text: e.trim(),
      timestamp: r,
      isIncoming: n,
      location: a
    };
    s.messages[t].push(c);
    const d = s.contacts.find((p) => p.id === t);
    d && (d.lastMessage = a ? `📍 [Геопозиция] ${e.trim()}` : e.trim(), a && (d.lastLocation = a)), await this.saveActorData(o, s);
  }
  /** Удобный метод для делиться геопозицией */
  static async shareLocation(o, t, e, n = "Моя геопозиция") {
    await this.sendMessage(o, t, n, !1, e);
  }
  /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
  static async sendNPCMessage(o, t, e, n, a = "icons/svg/mystery-man.svg", s, i) {
    var v, C;
    const r = this.getActorInstance(o), c = this.getActorInstance(t);
    if (c && c.hasPlayerOwner) {
      (v = ui.notifications) == null || v.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
      return;
    }
    const d = this.getActorData(o);
    let p = d.contacts.find((w) => w.id === t || s && this.normalizePhone(w.phone) === this.normalizePhone(s));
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
    }, d.contacts.push(p)), d.messages[p.id] || (d.messages[p.id] = []);
    const k = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    d.messages[p.id].push({
      id: `msg-${Date.now()}`,
      senderId: t,
      senderName: e,
      text: n.trim(),
      timestamp: k,
      isIncoming: !0,
      location: i
    }), await this.saveActorData(o, d), (C = ui.notifications) == null || C.info(`📱 [SMS] Сообщение отправлено для ${(r == null ? void 0 : r.name) || o}`);
  }
  /** Добавить новый контакт вручную */
  static async addContact(o, t, e = "icons/svg/mystery-man.svg", n, a = !1, s) {
    var d, p, f;
    if (!o) {
      (d = ui.notifications) == null || d.warn("Не удалось определить владельца телефона!");
      return;
    }
    const i = this.getActorData(o);
    if (i.contacts.find((m) => m.name.toLowerCase() === t.trim().toLowerCase())) {
      (p = ui.notifications) == null || p.warn("Контакт с таким именем уже существует!");
      return;
    }
    const c = n && n.trim() ? n.trim() : this.generateFormattedPhone();
    i.contacts.push({
      id: `contact-${Date.now()}`,
      name: t.trim(),
      avatar: e.trim() || "icons/svg/mystery-man.svg",
      phone: c,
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
y(l, "MODULE_ID", "phone-module"), y(l, "FLAG_KEY", "phoneData"), /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
y(l, "GM_ADMIN_FLAG_KEY", "gmAdminPhoneData");
Hooks.once("ready", () => {
  game.socket.on(`module.${l.MODULE_ID}`, async (u) => {
    var o;
    if ((o = game.user) != null && o.isGM && u.type === "UPDATE_PHONE_DATA") {
      const { targetActorId: t, data: e } = u.payload, n = l.getActorInstance(t);
      n && await n.setFlag(l.MODULE_ID, l.FLAG_KEY, e);
    }
  });
});
class D extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    y(this, "currentContactId", null);
    y(this, "npcInboxContext", null);
    y(this, "currentScreen", "home");
    y(this, "activeCall", null);
    y(this, "clockTickHandle", null);
    y(this, "callTimerHandle", null);
  }
  async _renderHTML(t, e) {
    const n = b.getCurrentOwner(), a = document.createElement("div"), s = b.getPhoneTheme();
    if (a.className = `phone-wrapper phone-theme-${s}`, a.style.setProperty("--phone-font", b.getFont()), !n)
      return a.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `, a;
    const i = await this._computeCurrentScreenContent(n);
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
                ${i}
            </div>

            <div class="phone-nav-bar">
                ${s === "buttons" || s === "buttons-black" ? `
                    <div class="flipphone-dpad-row">
                        <button class="flipphone-softkey flipphone-softkey-green" id="flip-green-btn"><i class="fa-solid fa-phone"></i></button>
                        <div class="flipphone-dpad">
                            <div class="flipphone-dpad-btn up"></div>
                            <div class="flipphone-dpad-btn down"></div>
                            <div class="flipphone-dpad-btn left"></div>
                            <div class="flipphone-dpad-btn right"></div>
                            <button class="flipphone-dpad-ok" id="phone-home-btn" title="Home">OK</button>
                        </div>
                        <button class="flipphone-softkey flipphone-softkey-red" id="flip-red-btn"><i class="fa-solid fa-phone-slash"></i></button>
                    </div>
                    <div class="flipphone-keypad">
                        <button class="flipphone-key" data-digit="1">1<span>∞</span></button>
                        <button class="flipphone-key" data-digit="2">2<span>ABC</span></button>
                        <button class="flipphone-key" data-digit="3">3<span>DEF</span></button>
                        <button class="flipphone-key" data-digit="4">4<span>GHI</span></button>
                        <button class="flipphone-key" data-digit="5">5<span>JKL</span></button>
                        <button class="flipphone-key" data-digit="6">6<span>MNO</span></button>
                        <button class="flipphone-key" data-digit="7">7<span>PQRS</span></button>
                        <button class="flipphone-key" data-digit="8">8<span>TUV</span></button>
                        <button class="flipphone-key" data-digit="9">9<span>WXYZ</span></button>
                        <button class="flipphone-key" data-digit="*">*</button>
                        <button class="flipphone-key" data-digit="0">0<span>+</span></button>
                        <button class="flipphone-key" data-digit="#">#</button>
                    </div>
                ` : '<button class="phone-home-btn" id="phone-home-btn" title="Home"></button>'}
            </div>
        `, this._attachEventListeners(a), this._setupDragHandle(a), a;
  }
  /**
   * Foundry обычно даёт перетаскивать окно за стандартный заголовок (.window-header),
   * но он специально скрыт в CSS ради вида корпуса телефона. Поэтому тащим сами —
   * за верхнюю строку статус-бара (где часы и значки сети/batarei), она не участвует
   * в других действиях, так что конфликтов с кликами не будет.
   */
  _setupDragHandle(t) {
    const e = t.querySelector(".phone-status-bar");
    if (!e)
      return;
    e.style.cursor = "grab", e.style.touchAction = "none";
    let n = !1, a = 0, s = 0, i = 0, r = 0;
    const c = (p) => {
      if (!n)
        return;
      const f = p.clientX - a, m = p.clientY - s;
      this.setPosition({ left: i + f, top: r + m });
    }, d = () => {
      n = !1, e.style.cursor = "grab", window.removeEventListener("pointermove", c), window.removeEventListener("pointerup", d);
    };
    e.addEventListener("pointerdown", (p) => {
      n = !0, e.style.cursor = "grabbing", a = p.clientX, s = p.clientY;
      const f = this.position || {};
      i = typeof f.left == "number" ? f.left : 0, r = typeof f.top == "number" ? f.top : 0, window.addEventListener("pointermove", c), window.addEventListener("pointerup", d), p.preventDefault();
    });
  }
  _onRender(t, e) {
    this.currentContactId && this._scrollToBottom(), this.clockTickHandle === null && (this.clockTickHandle = window.setInterval(() => {
      const n = document.querySelector(".phone-status-bar .phone-time");
      n && (n.textContent = this._getCurrentTime());
      const a = document.querySelector(".phone-big-time");
      a && (a.textContent = this._getCurrentTime());
    }, 15e3));
  }
  _replaceHTML(t, e, n) {
    e.replaceChildren(t);
  }
  _getCurrentTime() {
    var s;
    const t = /* @__PURE__ */ new Date(), e = (s = game.settings) == null ? void 0 : s.get("phone-module", "fakeHour"), n = String(typeof e == "number" && e !== null ? e : t.getHours()).padStart(2, "0"), a = String(t.getMinutes()).padStart(2, "0");
    return `${n}:${a}`;
  }
  _getCurrentDate() {
    var e;
    const t = (e = game.settings) == null ? void 0 : e.get("phone-module", "fakeDate");
    return t && t.trim() ? t.trim() : "";
  }
  _updateScreen(t) {
    const e = document.getElementById("phone-screen");
    e && (e.innerHTML = t);
  }
  /** Строит HTML для того экрана, который сейчас должен быть открыт (чат, инбокс НПС, список и т.д.) */
  async _computeCurrentScreenContent(t) {
    if (this.activeCall)
      return this._getCallScreenHTML();
    if (this.currentContactId) {
      const e = l.getActorData(t.actorId), n = e.contacts.find((a) => a.id === this.currentContactId);
      return n ? (n.unreadCount && (n.unreadCount = 0, await l.saveActorData(t.actorId, e)), this._getChatConversationHTML(t, n)) : this._getHomeScreenHTML(t);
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
   * сообщения по сокету/изменении документа: обычный render(false) не всегда надёжно
   * обновляет уже открытое окно "на лету", а прямая перерисовка работает стабильно.
   *
   * sourceActorId / sourceIsGmUser — откуда пришло изменение (передаётся хуками
   * updateActor/updateUser). Если указано — проверяем, действительно ли это относится к
   * тому, что сейчас на экране, и пропускаем обновление, если нет. Без этой проверки любое
   * действие ЛЮБОГО игрока (сообщение совсем другому человеку, смена шрифта и т.п.)
   * перерисовывало экран у ВСЕХ подряд — стирая набранный текст и вызывая "моргание"
   * без всякой связи с собственным экраном.
   */
  async refreshCurrentScreen(t, e) {
    var d, p;
    const n = b.getCurrentOwner();
    if (!n)
      return;
    if (t !== void 0) {
      if (!(t === n.actorId || this.activeCall !== null || ((d = game.user) == null ? void 0 : d.isGM) && (this.currentScreen === "npc-inbox" || this.currentScreen === "gm-compose")))
        return;
    } else if (e !== void 0 && (!e || !((p = game.user) != null && p.isGM)))
      return;
    const a = document.getElementById("chat-message-input") || document.getElementById("npc-inbox-input"), s = (a == null ? void 0 : a.value) || "", i = a === document.activeElement, r = await this._computeCurrentScreenContent(n);
    this._updateScreen(r);
    const c = document.querySelector(".phone-status-bar .phone-time");
    if (c && (c.textContent = this._getCurrentTime()), s) {
      const f = document.getElementById("chat-message-input") || document.getElementById("npc-inbox-input");
      f && (f.value = s, i && f.focus());
    }
    (this.currentContactId || this.npcInboxContext) && this._scrollToBottom();
  }
  _scrollToBottom() {
    const t = document.getElementById("messages-container");
    t && (t.scrollTop = t.scrollHeight);
  }
  _getHomeScreenHTML(t) {
    var r;
    const n = l.getActorData(t.actorId).contacts.reduce((c, d) => c + (d.unreadCount || 0), 0), a = (r = game.user) == null ? void 0 : r.isGM, s = a ? this._collectNpcThreads().filter((c) => c.needsReply).length : 0;
    return b.getPhoneTheme(), `
            <div class="phone-home-screen">
                ${`
            <div class="phone-clock-widget">
                <h1 class="phone-big-time">${this._getCurrentTime()}</h1>
                ${this._getCurrentDate() ? `<p class="phone-date">${this._getCurrentDate()}</p>` : ""}
                ${a ? `<p class="phone-date" style="opacity: 0.6; font-size: 11px;">${t.name}</p>` : ""}
            </div>
        `}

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

                    <!-- Галерея пока закомментирована — назначение не придумано, легко вернуть при необходимости
                    <button class="phone-app-icon" data-app="gallery">
                        <div class="icon-bg gallery-bg">
                            <i class="fa-solid fa-images"></i>
                        </div>
                        <span>Галерея</span>
                    </button>
                    -->

                    <button class="phone-app-icon" data-app="settings">
                        <div class="icon-bg settings-bg">
                            <i class="fa-solid fa-gear"></i>
                        </div>
                        <span>Настройки</span>
                    </button>

                    ${a ? `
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
    const e = l.getGlobalNPCList(), n = b.getPlayerActors();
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
                <button id="gm-compose-call-btn" style="background: #22c55e; color: #fff; border: none; border-radius: 8px; padding: 10px; font-size: 13px; cursor: pointer;">
                    <i class="fa-solid fa-phone"></i> Позвонить
                </button>
            </div>
        `;
  }
  /** Собирает все переписки "игрок ↔ безактёрный НПС" и отмечает, какие ждут ответа Мастера */
  _collectNpcThreads() {
    const t = b.getPlayerActors(), e = l.getGlobalNPCList(), n = [];
    for (const a of t) {
      const s = l.getActorData(a.id);
      for (const i of e) {
        const r = s.contacts.find((c) => l.normalizePhone(c.phone) === l.normalizePhone(i.phone));
        if (r) {
          const c = s.messages[r.id] || [], d = c[c.length - 1], p = !!d && !d.isIncoming;
          n.push({ playerActorId: a.id, playerName: a.name, npc: i, contact: r, needsReply: p });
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
    const n = l.getGlobalNPCList().find((d) => d.id === e), a = b.getPlayerActors().find((d) => d.id === t), s = l.getActorData(t), i = n ? s.contacts.find((d) => l.normalizePhone(d.phone) === l.normalizePhone(n.phone)) : void 0, c = (i ? s.messages[i.id] || [] : []).map((d) => `
            <div class="message-bubble ${d.isIncoming ? "outgoing" : "incoming"}" style="max-width: 75%; margin: 4px 8px; padding: 6px 10px; border-radius: 12px; font-size: 12px; ${d.isIncoming ? "align-self: flex-end; background: #2563eb; color: #fff;" : "align-self: flex-start; background: #27272a; color: #fff;"}">
                ${d.text}
                <div style="font-size: 9px; opacity: 0.6; margin-top: 2px;">${d.timestamp}</div>
            </div>
        `).join("");
    return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-npc-inbox-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">${(a == null ? void 0 : a.name) || "?"} ↔ ${(n == null ? void 0 : n.name) || "?"}</h3>
                </div>
                <div class="messages-container" id="messages-container" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 8px 0;">
                    ${c}
                </div>
                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px;">
                    <input type="text" id="npc-inbox-input" placeholder="Ответить как ${(n == null ? void 0 : n.name) || "НПС"}..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="npc-inbox-send-btn" style="background: #2563eb; border: none; color: #fff; border-radius: 50%; width: 32px; height: 32px;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  async _handleNpcInboxSend(t, e) {
    const n = l.getGlobalNPCList().find((i) => i.id === e), a = document.getElementById("npc-inbox-input");
    if (!n || !a || !a.value.trim())
      return;
    const s = a.value.trim();
    a.value = "", await l.sendNPCMessage(t, n.id, n.name, s, n.avatar, n.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: t, senderName: n.name, text: s }
    }), this._updateScreen(this._getNpcInboxThreadHTML(t, e));
  }
  /** Экран звонка — рендерится вместо чего угодно другого, пока activeCall не пуст */
  async _doAcceptCall(t) {
    this.activeCall && (this.activeCall.status = "connected", this.activeCall.connectedAt = Date.now(), this._startCallTimer(), await l.sendCallSignal(t.actorId, {
      callId: this.activeCall.callId,
      type: "response",
      timestamp: Date.now(),
      accepted: !0
    }), this._updateScreen(this._getCallScreenHTML()));
  }
  async _doDeclineCall(t) {
    this.activeCall && (await l.sendCallSignal(t.actorId, {
      callId: this.activeCall.callId,
      type: "response",
      timestamp: Date.now(),
      accepted: !1
    }), await this._clearActiveCallAndRefresh());
  }
  async _doEndOrCancelCall(t) {
    this.activeCall && (await l.sendCallSignal(t.actorId, {
      callId: this.activeCall.callId,
      type: "end",
      timestamp: Date.now()
    }), await this._clearActiveCallAndRefresh());
  }
  _getCallScreenHTML() {
    const t = this.activeCall;
    return t ? t.status === "connected" ? `
                <div class="call-screen" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center;">
                    <img src="${t.otherAvatar}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; margin-bottom: 16px; border: 2px solid #22c55e;">
                    <h2 style="margin: 0 0 4px 0; color: #fff;">${t.otherName}</h2>
                    <p style="color: #888; font-size: 12px; margin: 0 0 20px 0;">Идёт разговор</p>
                    <div id="call-timer" style="font-size: 20px; color: #22c55e; font-weight: 600; margin-bottom: 30px;">00:00</div>
                    <button id="end-call-btn" style="background: #ef4444; color: #fff; border: none; border-radius: 50%; width: 56px; height: 56px; font-size: 20px; cursor: pointer;">
                        <i class="fa-solid fa-phone-slash"></i>
                    </button>
                </div>
            ` : t.role === "caller" ? `
                <div class="call-screen" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center;">
                    <img src="${t.otherAvatar}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; margin-bottom: 16px; animation: callPulse 1.5s infinite;">
                    <h2 style="margin: 0 0 4px 0; color: #fff;">${t.otherName}</h2>
                    <p style="color: #888; font-size: 12px; margin: 0 0 30px 0;">Идёт вызов...</p>
                    <button id="cancel-call-btn" style="background: #ef4444; color: #fff; border: none; border-radius: 50%; width: 56px; height: 56px; font-size: 20px; cursor: pointer;">
                        <i class="fa-solid fa-phone-slash"></i>
                    </button>
                </div>
            ` : `
            <div class="call-screen" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center;">
                <img src="${t.otherAvatar}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; margin-bottom: 16px; animation: callPulse 1.5s infinite;">
                <h2 style="margin: 0 0 4px 0; color: #fff;">Звонок от ${t.otherName}${t.npcContextName ? ` (${t.npcContextName})` : ""}</h2>
                <p style="color: #888; font-size: 12px; margin: 0 0 30px 0;">Входящий вызов...</p>
                <div style="display: flex; gap: 30px;">
                    <button id="decline-call-btn" style="background: #ef4444; color: #fff; border: none; border-radius: 50%; width: 56px; height: 56px; font-size: 20px; cursor: pointer;">
                        <i class="fa-solid fa-phone-slash"></i>
                    </button>
                    <button id="accept-call-btn" style="background: #22c55e; color: #fff; border: none; border-radius: 50%; width: 56px; height: 56px; font-size: 20px; cursor: pointer;">
                        <i class="fa-solid fa-phone"></i>
                    </button>
                </div>
            </div>
        ` : "";
  }
  _startCallTimer() {
    this._stopCallTimer(), this.callTimerHandle = window.setInterval(() => {
      var e;
      const t = document.getElementById("call-timer");
      if (t && ((e = this.activeCall) != null && e.connectedAt)) {
        const n = Math.floor((Date.now() - this.activeCall.connectedAt) / 1e3), a = String(Math.floor(n / 60)).padStart(2, "0"), s = String(n % 60).padStart(2, "0");
        t.textContent = `${a}:${s}`;
      }
    }, 1e3);
  }
  _stopCallTimer() {
    this.callTimerHandle !== null && (window.clearInterval(this.callTimerHandle), this.callTimerHandle = null);
  }
  async _clearActiveCallAndRefresh() {
    this._stopCallTimer(), this.activeCall = null, this.refreshCurrentScreen();
  }
  /** Инициировать звонок контакту из книжки контактов */
  async _handleInitiateCall(t, e) {
    var i, r;
    if (!t.phone) {
      (i = ui.notifications) == null || i.warn("У этого контакта не указан номер телефона — звонок невозможен.");
      return;
    }
    const n = l.resolveIdentityByPhone(t.phone);
    if (!n) {
      (r = ui.notifications) == null || r.warn(`Не удалось найти владельца номера ${t.phone}.`);
      return;
    }
    const a = `call-${Date.now()}`;
    this.activeCall = {
      callId: a,
      role: "caller",
      otherName: t.name,
      otherAvatar: t.avatar,
      status: "ringing"
    }, this._updateScreen(this._getCallScreenHTML());
    const s = {
      callId: a,
      type: "incoming",
      timestamp: Date.now(),
      callerName: e.name,
      callerAvatar: e.avatar,
      targetActorId: n.actorId || null,
      isNpcTarget: !!n.npcId,
      npcContextName: n.npcId ? n.name : void 0
    };
    console.error("Phone Module | Отправляю сигнал звонка (через флаг):", s), await l.sendCallSignal(e.actorId, s);
  }
  /** Вызывается извне (из phone.ts), когда пришёл сокет-сигнал о звонке нам */
  showIncomingCall(t) {
    this.activeCall = {
      callId: t.callId,
      role: "callee",
      otherName: t.callerName,
      otherAvatar: t.callerAvatar,
      status: "ringing",
      npcContextName: t.npcContextName
    }, this.refreshCurrentScreen();
  }
  /** Вызывается извне — ответ на наш исходящий звонок (принят/отклонён) */
  handleCallResponse(t, e) {
    var n;
    !this.activeCall || this.activeCall.callId !== t || this.activeCall.role !== "caller" || (e ? (this.activeCall.status = "connected", this.activeCall.connectedAt = Date.now(), this._startCallTimer(), this.refreshCurrentScreen()) : ((n = ui.notifications) == null || n.info(`📞 ${this.activeCall.otherName} отклонил(а) звонок.`), this._clearActiveCallAndRefresh()));
  }
  /** Вызывается извне — звонок завершён или отменён с другой стороны */
  handleCallEndedRemotely(t) {
    !this.activeCall || this.activeCall.callId !== t || this._clearActiveCallAndRefresh();
  }
  _onClose(t) {
    this._stopCallTimer(), this.clockTickHandle !== null && (window.clearInterval(this.clockTickHandle), this.clockTickHandle = null);
  }
  _getSettingsHTML(t) {
    var d, p, f;
    const e = (d = game.user) == null ? void 0 : d.isGM, n = e ? b.getPlayerActors() : [], a = b.getGMSelectedActorId(), s = b.getFont(), i = b.getPhoneTheme(), r = b.getAvailableFonts(), c = e ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px;">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${n.map((m) => `<option value="${m.id}" ${m.id === a ? "selected" : ""}>${m.name}</option>`).join("")}
                </select>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Привязка "актёра-прокладки" (данные телефона хранятся не на боевом листе,
                    а на отдельном пустом актёре — удобно, если не хотите выдавать игрокам
                    права на чужие листы персонажей):
                </div>
                <select id="proxy-link-character-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Выберите персонажа --</option>
                    ${n.map((m) => `<option value="${m.id}">${m.name}</option>`).join("")}
                </select>
                <select id="proxy-link-proxy-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Без прокладки (использовать сам лист) --</option>
                    ${b.getAllActors().map((m) => `<option value="${m.id}">${m.name}</option>`).join("")}
                </select>
                <button id="save-proxy-link-btn" style="width: 100%; background: #1e3a8a; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-link"></i> Сохранить привязку
                </button>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Время и дата в сюжете (час выставляете вы, минуты всегда настоящие;
                    дата — произвольный текст, например "13 сентября, вторник"):
                </div>
                <input type="number" id="gm-fake-hour-input" min="0" max="23" placeholder="Час (0-23), пусто = реальное время"
                    value="${((p = game.settings) == null ? void 0 : p.get("phone-module", "fakeHour")) ?? ""}"
                    style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                <input type="text" id="gm-fake-date-input" placeholder="Дата (произвольный текст)"
                    value="${((f = game.settings) == null ? void 0 : f.get("phone-module", "fakeDate")) || ""}"
                    style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                <button id="save-fake-time-btn" style="width: 100%; background: #1e3a8a; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-clock"></i> Сохранить время/дату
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
                        ${r.map((m) => `<option value="${m.font}" ${m.font === s ? "selected" : ""}>${m.name}</option>`).join("")}
                    </select>
                </div>

                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
                    <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Модель телефона</label>
                    <select id="phone-theme-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                        <option value="smartphone" ${i === "smartphone" ? "selected" : ""}>Смартфон</option>
                        <option value="matrix" ${i === "matrix" ? "selected" : ""}>Матрица</option>
                        <option value="buttons" ${i === "buttons" ? "selected" : ""}>Кнопочный телефон (серебристый)</option>
                        <option value="buttons-black" ${i === "buttons-black" ? "selected" : ""}>Кнопочный телефон (чёрный)</option>
                    </select>
                    <p style="font-size: 10px; color: #888; margin: 6px 4px 2px;">Это личная настройка — у каждого игрока может быть свой стиль, не влияет на остальных.</p>
                </div>

                ${c}
            </div>
        `;
  }
  _getMessengerListHTML(t) {
    const n = l.getActorData(t.actorId).contacts.map((a) => `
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
    const n = l.getActorData(t.actorId).contacts || [], a = `
            <div style="display: flex; gap: 6px;">
                <button id="open-import-contact-btn" class="add-btn" title="Импорт со сцены" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-users"></i></button>
                <button id="open-add-contact-btn" class="add-btn" title="Добавить контакт" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-plus"></i></button>
            </div>
        `;
    if ((s = game.user) != null && s.isGM) {
      const i = n.filter((c) => !c.isNPC), r = n.filter((c) => c.isNPC);
      return `
                <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                    <h2 style="margin: 0;">Контакты</h2>
                    ${a}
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
                    ${r.map((c) => this._renderContactItem(c)).join("")}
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
                    <button class="call-contact-btn" data-contact-id="${t.id}" style="background: none; border: none; color: #22c55e; cursor: pointer;"><i class="fa-solid fa-phone"></i></button>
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
                        <input type="text" id="new-contact-phone" class="phone-number-field" placeholder="Необязательно (например: 555-0199)" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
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
    var c, d;
    const a = l.getActorData(t.actorId).messages[e.id] || [];
    let s = "";
    const i = ((c = game.user) == null ? void 0 : c.isGM) && b.isCurrentOwnerFromDeliberateSelection();
    if ((d = game.user) != null && d.isGM && i) {
      const p = l.getGlobalNPCList();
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
    const r = a.map((p) => `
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
                    ${r}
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
    const n = b.getSceneActors(t.actorId).map((a) => `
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
      const n = b.getCurrentOwner();
      n && this._updateScreen(this._getHomeScreenHTML(n));
    }), t.addEventListener("click", async (n) => {
      var v, C, w, _;
      const a = n.target;
      console.error("Phone Module | Клик по телефону, target:", a, "class:", a == null ? void 0 : a.className);
      const s = b.getCurrentOwner();
      if (!s) {
        console.error("Phone Module | owner не определён — клик проигнорирован");
        return;
      }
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
      const r = a.closest(".npc-inbox-item");
      if (r) {
        const g = r.dataset.playerId, h = r.dataset.npcId;
        g && h && (this.npcInboxContext = { playerActorId: g, npcId: h }, this._updateScreen(this._getNpcInboxThreadHTML(g, h)));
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
      if (a.closest("#gm-compose-call-btn")) {
        await this._handleGmComposeCall(s);
        return;
      }
      if (a.closest("#open-import-contact-btn")) {
        this.currentScreen = "contacts", this._updateScreen(this._getImportContactHTML(s));
        return;
      }
      const c = a.closest(".import-actor-item");
      if (c && (a.closest(".add-imported-btn") || a.classList.contains("import-actor-item"))) {
        const g = c.dataset.actorName, h = c.dataset.actorAvatar, x = c.dataset.actorPhone;
        g && h && (await l.addContact(s.actorId, g, h, x), this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(s)));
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
        const g = document.getElementById("proxy-link-character-select"), h = document.getElementById("proxy-link-proxy-select");
        g != null && g.value ? (await b.setPhoneProxyActorId(g.value, (h == null ? void 0 : h.value) || null), (v = ui.notifications) == null || v.info(h != null && h.value ? "Привязка сохранена — телефон этого персонажа теперь хранится на прокладке." : "Привязка снята — телефон снова хранится на самом персонаже.")) : (C = ui.notifications) == null || C.warn("Выберите персонажа для привязки!");
        return;
      }
      if (a.closest("#save-fake-time-btn")) {
        const g = document.getElementById("gm-fake-hour-input"), h = document.getElementById("gm-fake-date-input"), x = g == null ? void 0 : g.value.trim(), I = x ? Math.max(0, Math.min(23, parseInt(x, 10))) : null;
        await game.settings.set("phone-module", "fakeHour", I), await game.settings.set("phone-module", "fakeDate", (h == null ? void 0 : h.value.trim()) || ""), (w = ui.notifications) == null || w.info("Время и дата сохранены."), this._updateScreen(this._getSettingsHTML(s));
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
          const h = b.getCurrentOwner();
          h && this._updateScreen(this._getSettingsHTML(h));
        }
        return;
      }
      const d = a.closest(".call-contact-btn");
      if (d) {
        console.error("Phone Module | Клик по кнопке звонка обнаружен, contactId:", d.dataset.contactId);
        const g = d.dataset.contactId;
        if (g) {
          const x = l.getActorData(s.actorId).contacts.find((I) => I.id === g);
          console.error("Phone Module | Найден контакт для звонка:", x), x && await this._handleInitiateCall(x, s);
        }
        return;
      }
      if (a.closest("#cancel-call-btn")) {
        await this._doEndOrCancelCall(s);
        return;
      }
      if (a.closest("#accept-call-btn")) {
        await this._doAcceptCall(s);
        return;
      }
      if (a.closest("#decline-call-btn")) {
        await this._doDeclineCall(s);
        return;
      }
      if (a.closest("#end-call-btn")) {
        await this._doEndOrCancelCall(s);
        return;
      }
      if (a.closest("#flip-green-btn")) {
        ((_ = this.activeCall) == null ? void 0 : _.role) === "callee" && this.activeCall.status === "ringing" && await this._doAcceptCall(s);
        return;
      }
      if (a.closest("#flip-red-btn")) {
        this.activeCall ? this.activeCall.status === "connected" ? await this._doEndOrCancelCall(s) : this.activeCall.role === "callee" ? await this._doDeclineCall(s) : await this._doEndOrCancelCall(s) : (this.currentContactId = null, this.npcInboxContext = null, this.currentScreen = "home", this._updateScreen(this._getHomeScreenHTML(s)));
        return;
      }
      const p = a.closest(".flipphone-key");
      if (p) {
        const g = p.dataset.digit, h = document.activeElement;
        if (g && h && h.classList.contains("phone-number-field")) {
          const x = h;
          x.value += g, x.focus();
        }
        return;
      }
      const f = a.closest(".start-chat-btn");
      if (f) {
        const g = f.dataset.contactId;
        if (g) {
          this.currentContactId = g, this.currentScreen = "messenger";
          const h = l.getActorData(s.actorId), x = h.contacts.find((I) => I.id === g);
          x && (x.unreadCount && (x.unreadCount = 0, await l.saveActorData(s.actorId, h)), this._updateScreen(this._getChatConversationHTML(s, x)), this._scrollToBottom());
        }
        return;
      }
      const m = a.closest(".chat-item");
      if (m) {
        const g = m.dataset.contactId;
        if (g) {
          this.currentContactId = g, this.currentScreen = "messenger";
          const h = l.getActorData(s.actorId), x = h.contacts.find((I) => I.id === g);
          x && (x.unreadCount && (x.unreadCount = 0, await l.saveActorData(s.actorId, h)), this._updateScreen(this._getChatConversationHTML(s, x)), this._scrollToBottom());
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
      const k = a.closest(".delete-contact-btn");
      if (k) {
        n.stopPropagation();
        const g = k.dataset.contactId, h = k.dataset.contactName || "контакт";
        g && await Dialog.confirm({
          title: "Удаление контакта",
          content: `<p>Вы уверены, что хотите удалить <b>${h}</b> из записной книжки?</p>`,
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        }) && (await l.removeContact(s.actorId, g), this._updateScreen(this._getContactsListHTML(s)));
        return;
      }
    }), t.addEventListener("keydown", async (n) => {
      n.key === "Enter" && n.target.id === "chat-message-input" && await this._handleSendMessage();
    }), t.addEventListener("change", (n) => {
      const a = n.target;
      if (a.id === "phone-font-select") {
        const s = a.value;
        b.setFont(s);
        return;
      }
      if (a.id === "phone-theme-select") {
        const s = a.value;
        b.setPhoneTheme(s), this.render(!0);
        return;
      }
      if (a.id === "gm-switch-actor-select") {
        const s = a;
        b.setGMSelectedActor(s.value || null);
        const i = b.getCurrentOwner();
        i && this._updateScreen(this._getSettingsHTML(i));
      }
    });
  }
  async _handleResetAllData() {
    var s, i, r, c;
    let t = 0;
    const e = ((s = game.actors) == null ? void 0 : s.contents) || [];
    for (const d of e)
      typeof d.getFlag == "function" && (d.getFlag("phone-module", "phoneData") || d.getFlag("phone-module", "phoneNumber")) && (await d.unsetFlag("phone-module", "phoneData"), await d.unsetFlag("phone-module", "phoneNumber"), t++);
    const n = ((i = game.scenes) == null ? void 0 : i.contents) || [];
    for (const d of n) {
      const p = ((r = d.tokens) == null ? void 0 : r.contents) || [];
      for (const f of p) {
        const m = f.actor;
        m && typeof m.getFlag == "function" && (m.getFlag("phone-module", "phoneData") || m.getFlag("phone-module", "phoneNumber")) && (await m.unsetFlag("phone-module", "phoneData"), await m.unsetFlag("phone-module", "phoneNumber"), t++);
      }
    }
    const a = game.user;
    a && (await a.unsetFlag("phone-module", "globalNPCs"), await a.unsetFlag("phone-module", "gmAdminPhoneData")), (c = ui.notifications) == null || c.info(`Готово! Очищено актёров: ${t}. Список НПС и адресная книга ГМа сброшены.`);
  }
  async _handleGmComposeCall(t) {
    var c, d;
    const e = document.getElementById("gm-compose-npc"), n = document.getElementById("gm-compose-target");
    if (!e || !n || !n.value) {
      (c = ui.notifications) == null || c.warn("Выберите НПС и игрока перед звонком!");
      return;
    }
    const a = l.getGlobalNPCList().find((p) => p.id === e.value), s = n.value;
    if (!a || !s)
      return;
    const i = (d = game.actors) == null ? void 0 : d.get(s), r = `call-${Date.now()}`;
    this.activeCall = {
      callId: r,
      role: "caller",
      otherName: (i == null ? void 0 : i.name) || "Игрок",
      otherAvatar: (i == null ? void 0 : i.img) || "icons/svg/mystery-man.svg",
      status: "ringing"
    }, this._updateScreen(this._getCallScreenHTML()), await l.sendCallSignal(t.actorId, {
      callId: r,
      type: "incoming",
      timestamp: Date.now(),
      callerName: a.name,
      callerAvatar: a.avatar,
      targetActorId: s,
      isNpcTarget: !1
    });
  }
  async _handleGmComposeSend(t) {
    var c, d;
    const e = document.getElementById("gm-compose-npc"), n = document.getElementById("gm-compose-target"), a = document.getElementById("gm-compose-text");
    if (!e || !n || !a || !a.value.trim()) {
      (c = ui.notifications) == null || c.warn("Заполните сообщение перед отправкой!");
      return;
    }
    const s = l.getGlobalNPCList().find((p) => p.id === e.value), i = n.value, r = a.value.trim();
    !s || !i || (await l.sendNPCMessage(i, s.id, s.name, r, s.avatar, s.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: i, senderName: s.name, text: r }
    }), (d = ui.notifications) == null || d.info(`📱 Сообщение от "${s.name}" отправлено!`), a.value = "");
  }
  async _handleAddContactSave(t) {
    var v, C, w;
    const e = document.getElementById("new-contact-name"), n = document.getElementById("new-contact-phone"), a = document.getElementById("new-contact-avatar"), s = document.getElementById("new-contact-note"), i = document.getElementById("new-contact-is-npc");
    if (!e || !e.value.trim()) {
      (v = ui.notifications) == null || v.warn("Введите имя контакта!");
      return;
    }
    const r = e.value.trim();
    let c = n == null ? void 0 : n.value.trim();
    c && (c = l.formatPhoneDisplay(c));
    const d = (a == null ? void 0 : a.value.trim()) || "icons/svg/mystery-man.svg", p = s == null ? void 0 : s.value.trim(), f = i ? i.checked : !1;
    if (l.getActorData(t.actorId).contacts.find((_) => _.name.toLowerCase() === r.toLowerCase())) {
      (C = ui.notifications) == null || C.info(`Контакт "${r}" уже есть в списке!`), this._updateScreen(this._getContactsListHTML(t));
      return;
    }
    f && !c && (c = b.generateFormattedPhone()), await l.addContact(t.actorId, r, d, c, f, p), (w = game.user) != null && w.isGM && f && (l.getGlobalNPCList().find((h) => h.name.toLowerCase() === r.toLowerCase()) || await l.registerNPC(r, d, c)), this._updateScreen(this._getContactsListHTML(t));
  }
  async _handleSendMessage() {
    var c, d, p;
    const t = b.getCurrentOwner();
    if (!this.currentContactId || !t)
      return;
    const e = document.getElementById("chat-message-input");
    if (!e || !e.value.trim())
      return;
    const n = e.value.trim();
    e.value = "";
    const s = l.getActorData(t.actorId).contacts.find((f) => f.id === this.currentContactId);
    if (!s)
      return;
    const i = document.getElementById("gm-sender-select"), r = i ? i.value : "owner";
    if ((c = game.user) != null && c.isGM && r !== "owner") {
      const f = l.getGlobalNPCList().find((m) => m.id === r);
      if (!f)
        return;
      await l.sendNPCMessage(t.actorId, f.id, f.name, n, f.avatar, f.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: t.actorId, senderName: f.name, text: n }
      });
    } else if (await l.sendMessage(t.actorId, s.id, n, !1), s.phone) {
      const f = { phone: t.phone, name: t.name, avatar: t.avatar }, m = await l.deliverMessage(f, s.phone, n);
      m.delivered && m.targetId ? game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: m.targetId, senderName: t.name, text: n }
      }) : m.delivered || (d = ui.notifications) == null || d.warn(`Сообщение отправлено локально, но получатель (${s.phone}) не найден или недоступен. Проверьте, что у вас есть право видеть персонажа получателя (Настроить владение → минимум "Ограниченный").`);
    } else
      (p = ui.notifications) == null || p.warn("У этого контакта не указан номер телефона — сообщение сохранено только у вас.");
    this._updateScreen(this._getChatConversationHTML(t, s)), this._scrollToBottom();
  }
}
y(D, "DEFAULT_OPTIONS", {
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
function M() {
  var a;
  const u = b.getCurrentOwner();
  if (!u) return;
  let t = l.getActorData(u.actorId).contacts.reduce((s, i) => s + (i.unreadCount || 0), 0);
  if ((a = game.user) != null && a.isGM) {
    const s = b.getPlayerActors(), i = l.getGlobalNPCList();
    for (const r of s) {
      const c = l.getActorData(r.id);
      for (const d of i) {
        const p = c.contacts.find((f) => l.normalizePhone(f.phone) === l.normalizePhone(d.phone));
        if (p) {
          const f = c.messages[p.id] || [], m = f[f.length - 1];
          m && !m.isIncoming && t++;
        }
      }
    }
  }
  const e = document.querySelector('[data-tool="phone-module-open"]');
  if (!e) return;
  e.style.position = "relative";
  let n = e.querySelector(".phone-module-toolbar-badge");
  t > 0 ? (n || (n = document.createElement("span"), n.className = "phone-module-toolbar-badge", n.style.cssText = "position:absolute; top:2px; right:2px; background:#ef4444; color:#fff; font-size:9px; font-weight:700; min-width:14px; height:14px; border-radius:7px; display:flex; align-items:center; justify-content:center; padding:0 3px; pointer-events:none; line-height:1;", e.appendChild(n)), n.textContent = t > 9 ? "9+" : String(t)) : n && n.remove();
}
function $() {
  var t;
  const u = (t = foundry == null ? void 0 : foundry.applications) == null ? void 0 : t.instances;
  if (u) {
    for (const e of u.values())
      if (e instanceof D) return e;
  }
  return Object.values(ui.windows || {}).find((e) => e instanceof D);
}
async function A(u) {
  var n, a;
  if (!u || !u.callId || !u.type) return;
  const o = b.getCurrentOwner(), t = (n = game.user) == null ? void 0 : n.isGM;
  if (u.type === "incoming") {
    if (!(u.targetActorId && (o == null ? void 0 : o.actorId) === u.targetActorId || u.isNpcTarget && t)) return;
    let i = $();
    if (!i) {
      i = new D(), i.render(!0);
      const r = Date.now();
      for (; !document.getElementById("phone-screen") && Date.now() - r < 3e3; )
        await new Promise((c) => setTimeout(c, 50));
    }
    i.showIncomingCall({
      callId: u.callId,
      callerName: u.callerName,
      callerAvatar: u.callerAvatar,
      npcContextName: u.isNpcTarget && u.npcContextName ? `для ${u.npcContextName}` : void 0
    }), (a = i.bringToFront) == null || a.call(i);
    return;
  }
  const e = $();
  e && (u.type === "response" ? e.handleCallResponse(u.callId, !!u.accepted) : u.type === "end" && e.handleCallEndedRemotely(u.callId));
}
Hooks.once("init", () => {
  console.log("Phone Module | Initializing Smartphone Module"), game.settings.register(l.MODULE_ID, "fakeHour", {
    name: "Phone: фейковый час",
    scope: "world",
    config: !1,
    type: Number,
    default: null
  }), game.settings.register(l.MODULE_ID, "fakeDate", {
    name: "Phone: фейковая дата",
    scope: "world",
    config: !1,
    type: String,
    default: ""
  }), window.phone = {
    open: (u) => {
      var t;
      u && ((t = game.user) != null && t.isGM) && b.setGMSelectedActor(u);
      const o = $();
      o ? o.render(!0) : new D().render(!0);
    },
    // Публичный метод отправки SMS от НПС для ГМа
    sendSMS: async (u, o, t, e, n, a) => {
      var i, r;
      if (!((i = game.user) != null && i.isGM)) {
        (r = ui.notifications) == null || r.error("Только Мастер может отправлять SMS от НПС!");
        return;
      }
      await l.sendNPCMessage(u, o, t, e, n, void 0, a), game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: {
          targetActorId: u,
          senderName: t,
          text: e
        }
      });
      const s = $();
      s && s.refreshCurrentScreen();
    }
  }, Hooks.on("getSceneControlButtons", (u) => {
    const o = Array.isArray(u) ? u.find((e) => e.name === "token") : u == null ? void 0 : u.tokens;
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
      n != null && n.hasPlayerOwner && typeof n.getFlag == "function" && (n.getFlag(l.MODULE_ID, "phoneNumber") || b.getPhoneNumber(n));
  }
  M(), Hooks.on("renderSceneControls", () => {
    M();
  });
  const u = (e, n) => {
    const a = $();
    a && a.refreshCurrentScreen(e, n), M();
  };
  Hooks.on("updateActor", (e, n) => {
    var a, s, i;
    ((s = (a = n == null ? void 0 : n.flags) == null ? void 0 : a[l.MODULE_ID]) == null ? void 0 : s.callSignal) !== void 0 && A(e.getFlag(l.MODULE_ID, "callSignal")), ((i = n == null ? void 0 : n.flags) == null ? void 0 : i[l.MODULE_ID]) !== void 0 && u(e.id, !1);
  }), Hooks.on("updateUser", (e, n) => {
    var a, s, i;
    ((s = (a = n == null ? void 0 : n.flags) == null ? void 0 : a[l.MODULE_ID]) == null ? void 0 : s.callSignal) !== void 0 && e.isGM && A(e.getFlag(l.MODULE_ID, "callSignal")), ((i = n == null ? void 0 : n.flags) == null ? void 0 : i[l.MODULE_ID]) !== void 0 && u(void 0, !!e.isGM);
  }), Hooks.on("updateSetting", (e) => {
    ((e == null ? void 0 : e.key) === `${l.MODULE_ID}.fakeHour` || (e == null ? void 0 : e.key) === `${l.MODULE_ID}.fakeDate`) && u();
  }), game.socket.on(`module.${l.MODULE_ID}`, async (e) => {
    var n, a, s;
    if (console.error("Phone Module | Получено сокет-сообщение:", e == null ? void 0 : e.type, e), e.type === "NEW_MESSAGE") {
      const { targetActorId: i, senderName: r } = e.payload, c = b.getCurrentOwner();
      if (c && c.actorId === i) {
        const d = r ? `от ${r}` : "";
        (n = ui.notifications) == null || n.info(`📱 Новое сообщение ${d}!`), M();
      }
    }
    if (e.type === "NPC_INBOX_NOTIFY" && ((a = game.user) != null && a.isGM)) {
      const { npcName: i, playerName: r, text: c } = e.payload;
      (s = ui.notifications) == null || s.info(`📱 ${r} → ${i}: ${c}`), M();
    }
  });
});

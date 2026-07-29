var H = Object.defineProperty;
var F = (g, i, t) => i in g ? H(g, i, { enumerable: !0, configurable: !0, writable: !0, value: t }) : g[i] = t;
var w = (g, i, t) => F(g, typeof i != "symbol" ? i + "" : i, t);
class b {
  /** Получить текущий выбранный шрифт */
  static getFont() {
    var i;
    try {
      return ((i = game.user) == null ? void 0 : i.getFlag("phone-module", "globalFont")) || "system-ui, sans-serif";
    } catch {
      return "system-ui, sans-serif";
    }
  }
  /** Установить новый шрифт и сохранить его */
  static async setFont(i) {
    try {
      const t = game.user;
      t && await t.setFlag("phone-module", "globalFont", i);
      const e = document.querySelector(".phone-wrapper");
      e && e.style.setProperty("--phone-font", i);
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
    var i;
    try {
      return ((i = game.user) == null ? void 0 : i.getFlag("phone-module", "phoneTheme")) || "smartphone";
    } catch {
      return "smartphone";
    }
  }
  static async setPhoneTheme(i) {
    try {
      const t = game.user;
      t && await t.setFlag("phone-module", "phoneTheme", i);
    } catch (t) {
      console.error("Phone Module | Ошибка при сохранении темы:", t);
    }
  }
  /**
   * Узнать, привязан ли к этому актёру отдельный актёр-"прокладка", на котором физически
   * хранится номер телефона и переписка (вместо боевого листа персонажа).
   */
  static getPhoneProxyActorId(i) {
    return !i || typeof i.getFlag != "function" ? null : i.getFlag("phone-module", "phoneProxyActorId") || null;
  }
  /** Привязать (или отвязать, если proxyActorId === null) актёра-прокладку к реальному персонажу */
  static async setPhoneProxyActorId(i, t) {
    var n;
    const e = (n = game.actors) == null ? void 0 : n.get(i);
    e && (t ? await e.setFlag("phone-module", "phoneProxyActorId", t) : await e.unsetFlag("phone-module", "phoneProxyActorId"));
  }
  /**
   * Строит "личность владельца телефона" по реальному актёру. Если у актёра есть
   * привязанная "прокладка" — все данные телефона (номер, контакты, переписка) читаются
   * и пишутся именно на неё, а не на боевой лист. Имя и портрет при этом берутся с
   * настоящего персонажа — в интерфейсе телефона игрок по-прежнему видит себя как обычно.
   */
  static resolveOwnerFromActor(i, t) {
    var s;
    const e = this.getPhoneProxyActorId(i), a = (e ? (s = game.actors) == null ? void 0 : s.get(e) : null) || i;
    return {
      actorId: a.id,
      name: i.name,
      avatar: i.img || "icons/svg/mystery-man.svg",
      isGM: t,
      phone: this.getPhoneNumber(a)
    };
  }
  /** Установить выбранного ГМом персонажа для просмотра */
  static setGMSelectedActor(i) {
    var e;
    if (!i || i === "gm-admin") {
      this.selectedByGM = null, this.selectedRealActorId = null;
      return;
    }
    const t = (e = game.actors) == null ? void 0 : e.get(i);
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
    const i = game.user, t = (i == null ? void 0 : i.isGM) || !1;
    if (t && this.selectedByGM)
      return this.selectedByGM;
    const e = (a = (n = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : n.controlled) == null ? void 0 : a[0];
    return e && e.actor ? this.resolveOwnerFromActor(e.actor, t) : i != null && i.character ? this.resolveOwnerFromActor(i.character, t) : t ? {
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
    const i = (CONFIG == null ? void 0 : CONFIG.fontDefinitions) || {}, t = [];
    for (const e of Object.keys(i))
      t.push({
        name: e,
        font: e
      });
    return t.length === 0 && t.push({ name: "System Default", font: "system-ui, sans-serif" }, { name: "Courier New", font: "Courier New, monospace" }), t;
  }
  /** Получить список актеров/токенов с текущей сцены для импорта */
  static getSceneActors(i) {
    var a, s;
    if (!(canvas == null ? void 0 : canvas.scene))
      return [];
    const e = ((a = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : a.placeables) || [], n = /* @__PURE__ */ new Map();
    for (const o of e) {
      const r = o.actor;
      if (!r)
        continue;
      const c = this.getPhoneProxyActorId(r), d = (c ? (s = game.actors) == null ? void 0 : s.get(c) : null) || r;
      d.id !== i && (n.has(r.id) || n.set(r.id, {
        id: r.id,
        name: r.name,
        avatar: r.img || "icons/svg/mystery-man.svg",
        phone: this.getPhoneNumber(d)
      }));
    }
    return Array.from(n.values());
  }
  /** Генерирует случайный номер по шаблону: +1 (x-x-x) xxxx-xxx */
  static generateFormattedPhone() {
    const i = () => Math.floor(Math.random() * 10);
    return `+1 (${i()}-${i()}-${i()}) ${i()}${i()}${i()}${i()}-${i()}${i()}${i()}`;
  }
  /** Получает или генерирует уникальный номер телефона для актера */
  static getPhoneNumber(i) {
    var e;
    if (!i || i.id === "gm-admin" || typeof i.getFlag != "function")
      return "+1 (0-0-0) 0000-000";
    let t = i.getFlag("phone-module", "phoneNumber");
    return t || (t = this.generateFormattedPhone(), (i.isOwner || (e = game.user) != null && e.isGM) && i.setFlag("phone-module", "phoneNumber", t).catch((a) => {
      console.error(`Phone Module | Не удалось сохранить номер для ${i.name}:`, a);
    })), t;
  }
}
w(b, "selectedByGM", null), // Отдельно храним ID именно РЕАЛЬНОГО актёра, который ГМ выбрал в списке (для сверки
// в выпадающем списке в Настройках — там перечислены реальные персонажи, а не "прокладки")
w(b, "selectedRealActorId", null);
class l {
  /** Генерирует номер в том же формате, что и у настоящих актёров: +1 (x-x-x) xxxx-xxx */
  static generateFormattedPhone() {
    const i = () => Math.floor(Math.random() * 10);
    return `+1 (${i()}-${i()}-${i()}) ${i()}${i()}${i()}${i()}-${i()}${i()}${i()}`;
  }
  /**
   * Приводит номер телефона к "голым цифрам" для сравнения — так "+1 (2-3-4) 5678-901"
   * и "12345678901" считаются одним и тем же номером. Без этого игрок, введший номер
   * вручную не в том формате, что был показан, просто не найдётся при доставке.
   */
  static normalizePhone(i) {
    return (i || "").replace(/\D/g, "");
  }
  /**
   * Приводит вручную введённый номер к единому виду "+1 (x-x-x) xxxx-xxx", если это похоже
   * на американский номер (10 цифр, или 11 с кодом страны "1"). Если формат не распознан
   * (например, явно нестандартный/международный номер) — возвращает как есть, без изменений.
   */
  static formatPhoneDisplay(i) {
    let t = this.normalizePhone(i);
    if (t.length === 10 && (t = "1" + t), t.length !== 11)
      return i.trim();
    const e = t[0], n = t[1], a = t[2], s = t[3], o = t.slice(4);
    return `+${e} (${n}-${a}-${s}) ${o.slice(0, 4)}-${o.slice(4)}`;
  }
  /** Данные по умолчанию для новых актеров */
  static get defaultData() {
    return { contacts: [], messages: {} };
  }
  /** Пустые данные для нового "виртуального" телефона (например, gm-admin без сохранений) */
  static get emptyData() {
    return { contacts: [], messages: {} };
  }
  /** Универсальный поиск Актера (работает с вкладкой Actors и токенами на сцене) */
  static getActorInstance(i) {
    var e;
    if (!i || i === "gm-admin")
      return null;
    let t = (e = game.actors) == null ? void 0 : e.get(i);
    if (!t && (canvas != null && canvas.tokens)) {
      const a = (canvas.tokens.placeables || []).find((s) => {
        var o;
        return ((o = s.actor) == null ? void 0 : o.id) === i || s.id === i;
      });
      a && (t = a.actor);
    }
    return t || null;
  }
  /** Внутренний поиск настоящего Актёра по флагу с номером телефона */
  static findActorByPhoneNumber(i) {
    var a, s;
    const t = this.normalizePhone(i), e = (a = game.actors) == null ? void 0 : a.contents.find((o) => typeof o.getFlag == "function" && this.normalizePhone(o.getFlag(this.MODULE_ID, "phoneNumber")) === t);
    if (e)
      return e;
    const n = ((s = canvas == null ? void 0 : canvas.tokens) == null ? void 0 : s.placeables) || [];
    for (const o of n) {
      const r = o.actor;
      if (r && typeof r.getFlag == "function" && this.normalizePhone(r.getFlag(this.MODULE_ID, "phoneNumber")) === t)
        return r;
    }
  }
  /**
   * Главный "справочник" — кто скрывается за номером телефона.
   * Порядок поиска: сначала зарегистрированные НПС Мастера (у них может не быть Актёра вообще),
   * затем настоящие Актёры (игроки и НПС-документы Foundry).
   */
  static resolveIdentityByPhone(i) {
    if (!i)
      return null;
    const t = this.normalizePhone(i), e = this.getGlobalNPCList().find((a) => this.normalizePhone(a.phone) === t);
    if (e)
      return { phone: e.phone, name: e.name, avatar: e.avatar, npcId: e.id };
    const n = this.findActorByPhoneNumber(i);
    return n ? { phone: i, name: n.name, avatar: n.img || "icons/svg/mystery-man.svg", actorId: n.id } : null;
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
  static async deliverMessage(i, t, e, n) {
    const a = this.resolveIdentityByPhone(t);
    if (!a)
      return { delivered: !1 };
    if (a.actorId) {
      const s = this.getActorData(a.actorId);
      let o = s.contacts.find((p) => this.normalizePhone(p.phone) === this.normalizePhone(i.phone));
      o || (o = {
        id: `contact-${i.phone}`,
        name: i.name,
        phone: i.phone,
        avatar: i.avatar,
        isNPC: !!i.npcId,
        lastMessage: ""
      }, s.contacts.push(o)), s.messages[o.id] || (s.messages[o.id] = []);
      const c = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      return s.messages[o.id].push({
        id: n || `msg-${Date.now()}`,
        senderId: i.actorId || i.npcId || i.phone,
        senderName: i.name,
        text: e.trim(),
        timestamp: c,
        isIncoming: !0
      }), o.lastMessage = e.trim(), o.unreadCount = (o.unreadCount || 0) + 1, await this.saveActorData(a.actorId, s), { delivered: !0, targetId: a.actorId };
    }
    return a.npcId ? (game.socket.emit(`module.${this.MODULE_ID}`, {
      type: "NPC_INBOX_NOTIFY",
      payload: { npcName: a.name, playerName: i.name, text: e }
    }), { delivered: !0 }) : { delivered: !1 };
  }
  /** Получить данные смартфона прямо из флагов Актера (или из флага ГМа для режима "gm-admin") */
  static getActorData(i) {
    var n;
    if (i === "gm-admin") {
      const a = (n = game.users) == null ? void 0 : n.find((o) => o.isGM), s = a == null ? void 0 : a.getFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY);
      return s ? foundry.utils.deepClone(s) : this.emptyData;
    }
    const t = this.getActorInstance(i);
    if (!t)
      return this.emptyData;
    const e = t.getFlag(this.MODULE_ID, this.FLAG_KEY);
    return e ? foundry.utils.deepClone(e) : this.defaultData;
  }
  /** Сохранить данные смартфона в флаг Актера (или в флаг ГМа для режима "gm-admin") */
  static async saveActorData(i, t) {
    var n;
    if (i === "gm-admin") {
      const a = game.user;
      a != null && a.isGM && await a.setFlag(this.MODULE_ID, this.GM_ADMIN_FLAG_KEY, t);
      return;
    }
    const e = this.getActorInstance(i);
    if (!e) {
      console.error(`Phone Module | Актер не найден для сохранения ID: ${i}`);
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
  static async sendCallSignal(i, t) {
    if (i === "gm-admin") {
      const n = game.user;
      n != null && n.isGM && await n.setFlag(this.MODULE_ID, "callSignal", t);
      return;
    }
    const e = this.getActorInstance(i);
    e && await e.setFlag(this.MODULE_ID, "callSignal", t);
  }
  /**
   * Записать произвольное событие звонка в переписку (пропущенный, отклонённый,
   * итог завершённого разговора и т.д.) — общая основа для всех подобных записей.
   * Найдёт существующий контакт по номеру, а если такого ещё нет — создаст, чтобы
   * запись не потерялась.
   */
  static async logCallEvent(i, t, e, n, a, s = !0) {
    if (!n)
      return;
    const o = this.getActorData(i);
    let r = o.contacts.find((d) => this.normalizePhone(d.phone) === this.normalizePhone(n));
    r || (r = {
      id: `contact-${n}`,
      name: t,
      phone: n,
      avatar: e,
      isNPC: !1,
      lastMessage: ""
    }, o.contacts.push(r)), o.messages[r.id] || (o.messages[r.id] = []);
    const p = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    o.messages[r.id].push({
      id: `msg-${Date.now()}`,
      senderId: s ? r.id : i,
      senderName: s ? t : "Вы",
      text: a,
      timestamp: p,
      isIncoming: s
    }), r.lastMessage = a, r.unreadCount = (r.unreadCount || 0) + 1, await this.saveActorData(i, o);
  }
  /**
   * Записать пропущенный звонок в переписку — вызывается на стороне того, кто не принял
   * звонок (отклонил сам, или его отменили/закончили, пока он ещё висел как "звонит").
   */
  static async logMissedCall(i, t, e, n) {
    await this.logCallEvent(i, t, e, n, "📞 Пропущенный звонок", !0);
  }
  /** Отправить сообщение от текущего актера конкретному контакту */
  static async sendMessage(i, t, e, n = !1, a) {
    const s = this.getActorData(i);
    s.messages[t] || (s.messages[t] = []);
    const r = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), c = a || `msg-${Date.now()}`, p = {
      id: c,
      senderId: n ? t : i,
      senderName: n ? "Собеседник" : "Вы",
      text: e.trim(),
      timestamp: r,
      isIncoming: n
    };
    s.messages[t].push(p);
    const d = s.contacts.find((f) => f.id === t);
    return d && (d.lastMessage = e.trim()), await this.saveActorData(i, s), c;
  }
  /** Отправить сообщение от GM (NPC) конкретному игроку/актеру */
  static async sendNPCMessage(i, t, e, n, a = "icons/svg/mystery-man.svg", s) {
    var h, y;
    const o = this.getActorInstance(i), r = this.getActorInstance(t);
    if (r && r.hasPlayerOwner) {
      (h = ui.notifications) == null || h.warn("Нельзя отправлять сообщения от лица персонажей других игроков!");
      return;
    }
    const c = this.getActorData(i);
    let p = c.contacts.find((I) => I.id === t || s && this.normalizePhone(I.phone) === this.normalizePhone(s));
    p ? (p.lastMessage = n.trim(), p.unreadCount = (p.unreadCount || 0) + 1) : (p = {
      id: t,
      name: e,
      phone: s || this.generateFormattedPhone(),
      avatar: a,
      isNPC: !0,
      lastMessage: n.trim(),
      unreadCount: 1
    }, c.contacts.push(p)), c.messages[p.id] || (c.messages[p.id] = []);
    const f = (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    c.messages[p.id].push({
      id: `msg-${Date.now()}`,
      senderId: t,
      senderName: e,
      text: n.trim(),
      timestamp: f,
      isIncoming: !0
    }), await this.saveActorData(i, c), (y = ui.notifications) == null || y.info(`📱 [SMS] Сообщение отправлено для ${(o == null ? void 0 : o.name) || i}`);
  }
  /** Добавить новый контакт вручную */
  static async addContact(i, t, e = "icons/svg/mystery-man.svg", n, a = !1, s) {
    var p, d, f;
    if (!i) {
      (p = ui.notifications) == null || p.warn("Не удалось определить владельца телефона!");
      return;
    }
    const o = this.getActorData(i);
    if (o.contacts.find((h) => h.name.toLowerCase() === t.trim().toLowerCase())) {
      (d = ui.notifications) == null || d.warn("Контакт с таким именем уже существует!");
      return;
    }
    const c = n && n.trim() ? n.trim() : this.generateFormattedPhone();
    o.contacts.push({
      id: `contact-${Date.now()}`,
      name: t.trim(),
      avatar: e.trim() || "icons/svg/mystery-man.svg",
      phone: c,
      isNPC: a,
      note: s ? s.trim() : "",
      lastMessage: ""
    }), await this.saveActorData(i, o), (f = ui.notifications) == null || f.info(`📇 Контакт "${t}" сохранён!`);
  }
  /** Удалить контакт и переписку */
  /** Изменить имя и/или аватар уже существующего контакта */
  static async updateContact(i, t, e) {
    const n = this.getActorData(i), a = n.contacts.find((s) => s.id === t);
    a && (e.name && e.name.trim() && (a.name = e.name.trim()), e.avatar && e.avatar.trim() && (a.avatar = e.avatar.trim()), await this.saveActorData(i, n));
  }
  static async removeContact(i, t) {
    var s;
    const e = this.getActorData(i), n = e.contacts.find((o) => o.id === t), a = n ? n.name : "Контакт";
    e.contacts = e.contacts.filter((o) => o.id !== t), e.messages && e.messages[t] && delete e.messages[t], await this.saveActorData(i, e), (s = ui.notifications) == null || s.info(`🗑️ Контакт "${a}" удалён.`);
  }
  /**
   * Редактирует текст СВОЕГО уже отправленного сообщения. Правит свою копию и, если
   * получится найти собеседника по номеру телефона, помечает ЕГО копию тем же текстом
   * и меткой "отредактировано" — это возможно благодаря общему ID сообщения, который
   * теперь генерируется один раз и используется и для своей копии, и для доставленной.
   */
  static async editMessage(i, t, e, n) {
    var c;
    const a = this.getActorData(i), s = a.messages[t];
    if (!s)
      return;
    const o = s.find((p) => p.id === e);
    if (!o || o.isIncoming)
      return;
    o.text = n.trim(), o.edited = !0;
    const r = a.contacts.find((p) => p.id === t);
    r && ((c = s[s.length - 1]) == null ? void 0 : c.id) === e && (r.lastMessage = o.text), await this.saveActorData(i, a), r != null && r.phone && await this.propagateMessageMark(r.phone, e, { text: o.text, edited: !0 });
  }
  /**
   * Удаляет СВОЁ отправленное сообщение — не убирает его из списка целиком, а прячет
   * текст и показывает плашку "Сообщение удалено" (и себе, и собеседнику, если получится
   * найти его копию по общему ID) — так у обеих сторон остаётся понятный след произошедшего.
   */
  static async deleteMessage(i, t, e) {
    var r;
    const n = this.getActorData(i), a = n.messages[t];
    if (!a)
      return;
    const s = a.find((c) => c.id === e);
    if (!s || s.isIncoming)
      return;
    s.deleted = !0, s.text = "";
    const o = n.contacts.find((c) => c.id === t);
    o && ((r = a[a.length - 1]) == null ? void 0 : r.id) === e && (o.lastMessage = "Сообщение удалено"), await this.saveActorData(i, n), o != null && o.phone && await this.propagateMessageMark(o.phone, e, { deleted: !0, text: "" });
  }
  /**
   * Находит копию сообщения (по общему ID) в данных собеседника и переносит туда те же
   * изменения. Если собеседник — безактёрный НПС (нет отдельного Актёра) или сообщение
   * там почему-то не нашлось (например, было отправлено ещё до этого обновления, без
   * общего ID) — просто тихо ничего не делает, править нечего.
   */
  static async propagateMessageMark(i, t, e) {
    var s;
    const n = this.resolveIdentityByPhone(i);
    if (!(n != null && n.actorId))
      return;
    const a = this.getActorData(n.actorId);
    for (const o in a.messages) {
      const r = a.messages[o].find((c) => c.id === t);
      if (r) {
        e.text !== void 0 && (r.text = e.text), e.edited !== void 0 && (r.edited = e.edited), e.deleted !== void 0 && (r.deleted = e.deleted);
        const c = a.contacts.find((d) => d.id === o), p = a.messages[o];
        c && ((s = p[p.length - 1]) == null ? void 0 : s.id) === t && (c.lastMessage = e.deleted ? "Сообщение удалено" : e.text ?? c.lastMessage), await this.saveActorData(n.actorId, a);
        return;
      }
    }
  }
  /** Собирает список всех уникальных NPC из всех доступных актеров мира */
  /**
   * Отметки "прочитано" для экрана "Ответы НПС" — личное состояние Мастера (какой
   * последний ID сообщения он видел в каждой переписке), хранится на его пользователе.
   * Это отдельная вещь от того, ответил ли Мастер — можно прочитать и пока не отвечать,
   * badge при этом всё равно должен погаснуть, как и с обычными непрочитанными.
   */
  static getNpcInboxSeenMap() {
    var i;
    try {
      return ((i = game.user) == null ? void 0 : i.getFlag(this.MODULE_ID, "npcInboxSeen")) || {};
    } catch {
      return {};
    }
  }
  static async markNpcInboxSeen(i, t) {
    const e = game.user;
    if (!e)
      return;
    const n = this.getNpcInboxSeenMap();
    n[i] !== t && (n[i] = t, await e.setFlag(this.MODULE_ID, "npcInboxSeen", n));
  }
  static getGlobalNPCList() {
    var t;
    const i = (t = game.users) == null ? void 0 : t.find((e) => e.isGM);
    return (i == null ? void 0 : i.getFlag(this.MODULE_ID, "globalNPCs")) || [];
  }
  /** Зарегистрировать нового NPC в базе Мастера */
  static async registerNPC(i, t, e) {
    var s;
    const n = (s = game.users) == null ? void 0 : s.find((o) => o.isGM);
    if (!n)
      return;
    const a = this.getGlobalNPCList();
    a.push({
      id: `npc-${Date.now()}`,
      name: i,
      avatar: t,
      phone: e || this.generateFormattedPhone(),
      isNPC: !0
    }), await n.setFlag(this.MODULE_ID, "globalNPCs", a);
  }
}
w(l, "MODULE_ID", "phone-module"), w(l, "FLAG_KEY", "phoneData"), /** Ключ флага для отдельного, не привязанного к актёру хранилища ГМа (режим "gm-admin") */
w(l, "GM_ADMIN_FLAG_KEY", "gmAdminPhoneData");
Hooks.once("ready", () => {
  game.socket.on(`module.${l.MODULE_ID}`, async (g) => {
    var i;
    if ((i = game.user) != null && i.isGM && g.type === "UPDATE_PHONE_DATA") {
      const { targetActorId: t, data: e } = g.payload, n = l.getActorInstance(t);
      n && await n.setFlag(l.MODULE_ID, l.FLAG_KEY, e);
    }
  });
});
class $ extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    w(this, "currentContactId", null);
    w(this, "npcInboxContext", null);
    w(this, "editContactContext", null);
    w(this, "currentScreen", "home");
    w(this, "activeCall", null);
    w(this, "clockTickHandle", null);
    w(this, "callTimerHandle", null);
  }
  async _renderHTML(t, e) {
    const n = b.getCurrentOwner(), a = document.createElement("div"), s = b.getPhoneTheme();
    if (a.className = `phone-wrapper phone-theme-${s}`, a.style.setProperty("--phone-font", b.getFont()), !n)
      return a.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `, a;
    const o = await this._computeCurrentScreenContent(n);
    return a.innerHTML = `
            <div class="phone-status-bar">
                <span class="phone-time">${this._getCurrentTime()}</span>
                <div class="phone-icons">
                    <i class="fa-solid fa-signal"></i>
                    <i class="fa-solid fa-wifi"></i>
                    <i class="fa-solid fa-battery-full"></i>
                    <i class="fa-solid fa-xmark phone-close-btn" id="phone-close-btn" title="Закрыть"></i>
                </div>
            </div>

            <div class="phone-screen" id="phone-screen">
                ${o}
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
                        <button class="flipphone-key" data-digit="1"><span class="flipphone-key-digit">1</span><span class="flipphone-key-sub">∞</span></button>
                        <button class="flipphone-key" data-digit="2"><span class="flipphone-key-digit">2</span><span class="flipphone-key-sub">ABC</span></button>
                        <button class="flipphone-key" data-digit="3"><span class="flipphone-key-digit">3</span><span class="flipphone-key-sub">DEF</span></button>
                        <button class="flipphone-key" data-digit="4"><span class="flipphone-key-digit">4</span><span class="flipphone-key-sub">GHI</span></button>
                        <button class="flipphone-key" data-digit="5"><span class="flipphone-key-digit">5</span><span class="flipphone-key-sub">JKL</span></button>
                        <button class="flipphone-key" data-digit="6"><span class="flipphone-key-digit">6</span><span class="flipphone-key-sub">MNO</span></button>
                        <button class="flipphone-key" data-digit="7"><span class="flipphone-key-digit">7</span><span class="flipphone-key-sub">PQRS</span></button>
                        <button class="flipphone-key" data-digit="8"><span class="flipphone-key-digit">8</span><span class="flipphone-key-sub">TUV</span></button>
                        <button class="flipphone-key" data-digit="9"><span class="flipphone-key-digit">9</span><span class="flipphone-key-sub">WXYZ</span></button>
                        <button class="flipphone-key" data-digit="*"><span class="flipphone-key-digit">*</span></button>
                        <button class="flipphone-key" data-digit="0"><span class="flipphone-key-digit">0</span><span class="flipphone-key-sub">+</span></button>
                        <button class="flipphone-key" data-digit="#"><span class="flipphone-key-digit">#</span></button>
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
    let n = !1, a = 0, s = 0, o = 0, r = 0;
    const c = (d) => {
      if (!n)
        return;
      const f = d.clientX - a, h = d.clientY - s;
      this.setPosition({ left: o + f, top: r + h });
    }, p = () => {
      n = !1, e.style.cursor = "grab", window.removeEventListener("pointermove", c), window.removeEventListener("pointerup", p);
    };
    e.addEventListener("pointerdown", (d) => {
      var h;
      if ((h = d.target) != null && h.closest("#phone-close-btn"))
        return;
      n = !0, e.style.cursor = "grabbing", a = d.clientX, s = d.clientY;
      const f = this.position || {};
      o = typeof f.left == "number" ? f.left : 0, r = typeof f.top == "number" ? f.top : 0, window.addEventListener("pointermove", c), window.addEventListener("pointerup", p), d.preventDefault();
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
    var p, d;
    const n = b.getCurrentOwner();
    if (!n)
      return;
    if (t !== void 0) {
      if (!(t === n.actorId || this.activeCall !== null || ((p = game.user) == null ? void 0 : p.isGM) && (this.currentScreen === "npc-inbox" || this.currentScreen === "gm-compose")))
        return;
    } else if (e !== void 0 && (!e || !((d = game.user) != null && d.isGM)))
      return;
    const a = document.getElementById("chat-message-input") || document.getElementById("npc-inbox-input"), s = (a == null ? void 0 : a.value) || "", o = a === document.activeElement, r = await this._computeCurrentScreenContent(n);
    this._updateScreen(r);
    const c = document.querySelector(".phone-status-bar .phone-time");
    if (c && (c.textContent = this._getCurrentTime()), s) {
      const f = document.getElementById("chat-message-input") || document.getElementById("npc-inbox-input");
      f && (f.value = s, o && f.focus());
    }
    (this.currentContactId || this.npcInboxContext) && this._scrollToBottom();
  }
  _scrollToBottom() {
    const t = document.getElementById("messages-container");
    t && (t.scrollTop = t.scrollHeight);
  }
  _getHomeScreenHTML(t) {
    var r;
    const n = l.getActorData(t.actorId).contacts.reduce((c, p) => c + (p.unreadCount || 0), 0), a = (r = game.user) == null ? void 0 : r.isGM, s = a ? this._collectNpcThreads().filter((c) => c.unread).length : 0;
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
  _getGmComposeHTML(t, e, n) {
    var p, d;
    const a = l.getGlobalNPCList(), s = b.getPlayerActors();
    if (a.length === 0)
      return `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Пока нет ни одного зарегистрированного НПС. Добавьте контакт с галочкой "Это НПС" в Контактах — он появится здесь.</p>
                </div>
            `;
    if (s.length === 0)
      return `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Не найдено ни одного персонажа игрока (hasPlayerOwner). Проверьте, что персонажи назначены игрокам.</p>
                </div>
            `;
    const o = e || ((p = a[0]) == null ? void 0 : p.id), r = n || ((d = s[0]) == null ? void 0 : d.id);
    let c = '<p style="color: #888; font-size: 11px; margin: 0;">Нет истории переписки с этим игроком от лица этого НПС.</p>';
    if (o && r) {
      const f = a.find((C) => C.id === o), h = l.getActorData(r), y = f ? h.contacts.find((C) => l.normalizePhone(C.phone) === l.normalizePhone(f.phone)) : void 0, I = y ? h.messages[y.id] || [] : [];
      I.length && (c = I.map((C) => `
                    <div style="max-width: 80%; margin: 3px 0; padding: 5px 9px; border-radius: 10px; font-size: 11px; align-self: ${C.isIncoming ? "flex-end" : "flex-start"}; background: ${C.isIncoming ? "#2563eb" : "#3f3f46"}; color: #fff;">
                        ${C.text}
                        <div style="font-size: 8px; opacity: 0.6; margin-top: 2px;">${C.timestamp}</div>
                    </div>
                `).join(""));
    }
    return `
            <div class="gm-compose-screen" style="padding: 16px; display: flex; flex-direction: column; gap: 10px;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px;">
                    <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                </div>

                <label style="font-size: 11px; color: #aaa;">От лица кого:</label>
                <select id="gm-compose-npc" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${a.map((f) => `<option value="${f.id}" ${f.id === o ? "selected" : ""}>${f.name} (${f.phone || "без №"})</option>`).join("")}
                </select>

                <label style="font-size: 11px; color: #aaa;">Кому (игрок):</label>
                <select id="gm-compose-target" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${s.map((f) => `<option value="${f.id}" ${f.id === r ? "selected" : ""}>${f.name}</option>`).join("")}
                </select>

                <label style="font-size: 11px; color: #aaa;">История переписки:</label>
                <div id="gm-compose-history" style="max-height: 140px; overflow-y: auto; display: flex; flex-direction: column; background: #18181b; border: 1px solid #3f3f46; border-radius: 8px; padding: 8px;">
                    ${c}
                </div>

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
    const t = b.getPlayerActors(), e = l.getGlobalNPCList(), n = l.getNpcInboxSeenMap(), a = [];
    for (const s of t) {
      const o = l.getActorData(s.id);
      for (const r of e) {
        const c = o.contacts.find((p) => l.normalizePhone(p.phone) === l.normalizePhone(r.phone));
        if (c) {
          const p = o.messages[c.id] || [], d = p[p.length - 1], f = !!d && !d.isIncoming, h = `${s.id}__${r.id}`, y = !!d && n[h] !== d.id;
          a.push({ playerActorId: s.id, playerName: s.name, npc: r, contact: c, needsReply: f, unread: y, lastMessageId: d == null ? void 0 : d.id });
        }
      }
    }
    return a;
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
                ${n.unread ? '<span class="unread-badge" style="background: #ef4444; color: #fff; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 9px;">новое</span>' : ""}
            </div>
        `).join("") || '<p style="color: #888; font-size: 12px; padding: 16px;">Пока никто из игроков не писал вашим НПС.</p>'}
                </div>
            </div>
        `;
  }
  /** Конкретная переписка "игрок ↔ НПС", открытая из "Ответы НПС" */
  _getNpcInboxThreadHTML(t, e) {
    const n = l.getGlobalNPCList().find((d) => d.id === e), a = b.getPlayerActors().find((d) => d.id === t), s = l.getActorData(t), o = n ? s.contacts.find((d) => l.normalizePhone(d.phone) === l.normalizePhone(n.phone)) : void 0, r = o ? s.messages[o.id] || [] : [], c = r[r.length - 1];
    c && l.markNpcInboxSeen(`${t}__${e}`, c.id);
    const p = r.map((d) => `
            <div class="message-bubble ${d.isIncoming ? "outgoing" : "incoming"}" style="max-width: 75%; margin: 4px 8px; padding: 6px 10px; border-radius: 12px; font-size: 12px; ${d.isIncoming ? "align-self: flex-end; background: #2563eb; color: #fff;" : "align-self: flex-start; background: #27272a; color: #fff;"}">
                ${d.deleted ? '<em style="opacity: 0.6;">Сообщение удалено</em>' : d.text}
                <div style="font-size: 9px; opacity: 0.6; margin-top: 2px;">${d.timestamp}${d.edited && !d.deleted ? " · изменено" : ""}</div>
            </div>
        `).join("");
    return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-npc-inbox-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">${(a == null ? void 0 : a.name) || "?"} ↔ ${(n == null ? void 0 : n.name) || "?"}</h3>
                </div>
                <div class="messages-container" id="messages-container" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 8px 0;">
                    ${p}
                </div>
                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px;">
                    <input type="text" id="npc-inbox-input" placeholder="Ответить как ${(n == null ? void 0 : n.name) || "НПС"}..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="npc-inbox-send-btn" style="background: #2563eb; border: none; color: #fff; border-radius: 50%; width: 32px; height: 32px;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  async _handleNpcInboxSend(t, e) {
    const n = l.getGlobalNPCList().find((o) => o.id === e), a = document.getElementById("npc-inbox-input");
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
  /** Записать пропущенный звонок себе в переписку — вызывается, только когда МЫ и есть
   * та сторона, что не поговорила: либо сами отклонили, либо звонок сорвался, пока мы
   * ещё не ответили. */
  async _logMissedCall(t) {
    var e;
    (e = this.activeCall) != null && e.otherPhone && await l.logMissedCall(t.actorId, this.activeCall.otherName, this.activeCall.otherAvatar, this.activeCall.otherPhone);
  }
  async _doDeclineCall(t) {
    this.activeCall && (await l.sendCallSignal(t.actorId, {
      callId: this.activeCall.callId,
      type: "response",
      timestamp: Date.now(),
      accepted: !1
    }), await this._logMissedCall(t), await this._clearActiveCallAndRefresh());
  }
  async _doEndOrCancelCall(t) {
    if (!this.activeCall)
      return;
    const e = this.activeCall.status === "connected", n = this.activeCall.connectedAt ? Math.floor((Date.now() - this.activeCall.connectedAt) / 1e3) : 0, a = this.activeCall.otherName, s = this.activeCall.otherAvatar, o = this.activeCall.otherPhone;
    if (await l.sendCallSignal(t.actorId, {
      callId: this.activeCall.callId,
      type: "end",
      timestamp: Date.now()
    }), e && o) {
      const r = String(Math.floor(n / 60)).padStart(2, "0"), c = String(n % 60).padStart(2, "0");
      await l.logCallEvent(t.actorId, a, s, o, `📞 Звонок завершён (${r}:${c})`, !1);
    }
    await this._clearActiveCallAndRefresh();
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
    var o, r;
    if (!t.phone) {
      (o = ui.notifications) == null || o.warn("У этого контакта не указан номер телефона — звонок невозможен.");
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
      callerPhone: e.phone,
      targetActorId: n.actorId || null,
      isNpcTarget: !!n.npcId,
      npcContextName: n.npcId ? n.name : void 0
    };
    await l.sendCallSignal(e.actorId, s);
  }
  /** Вызывается извне (из phone.ts), когда пришёл сокет-сигнал о звонке нам */
  showIncomingCall(t) {
    this.activeCall = {
      callId: t.callId,
      role: "callee",
      otherName: t.callerName,
      otherAvatar: t.callerAvatar,
      otherPhone: t.callerPhone,
      status: "ringing",
      npcContextName: t.npcContextName
    }, this.refreshCurrentScreen();
  }
  /** Вызывается извне — ответ на наш исходящий звонок (принят/отклонён) */
  handleCallResponse(t, e) {
    var n;
    if (!(!this.activeCall || this.activeCall.callId !== t || this.activeCall.role !== "caller"))
      if (e)
        this.activeCall.status = "connected", this.activeCall.connectedAt = Date.now(), this._startCallTimer(), this.refreshCurrentScreen();
      else {
        (n = ui.notifications) == null || n.info(`📞 ${this.activeCall.otherName} отклонил(а) звонок.`);
        const a = b.getCurrentOwner();
        a && this.activeCall.otherPhone && l.logCallEvent(a.actorId, this.activeCall.otherName, this.activeCall.otherAvatar, this.activeCall.otherPhone, `📞 ${this.activeCall.otherName} отклонил(а) звонок`, !0), this._clearActiveCallAndRefresh();
      }
  }
  /** Вызывается извне — звонок завершён или сорвался с другой стороны */
  handleCallEndedRemotely(t) {
    if (!this.activeCall || this.activeCall.callId !== t)
      return;
    const e = this.activeCall.status === "connected", n = this.activeCall.status === "ringing" && this.activeCall.role === "callee", a = this.activeCall.connectedAt ? Math.floor((Date.now() - this.activeCall.connectedAt) / 1e3) : 0, s = b.getCurrentOwner();
    if (s && this.activeCall.otherPhone) {
      if (n)
        l.logMissedCall(s.actorId, this.activeCall.otherName, this.activeCall.otherAvatar, this.activeCall.otherPhone);
      else if (e) {
        const o = String(Math.floor(a / 60)).padStart(2, "0"), r = String(a % 60).padStart(2, "0");
        l.logCallEvent(s.actorId, this.activeCall.otherName, this.activeCall.otherAvatar, this.activeCall.otherPhone, `📞 Звонок завершён (${o}:${r})`, !0);
      }
    }
    this._clearActiveCallAndRefresh();
  }
  _onClose(t) {
    this._stopCallTimer(), this.clockTickHandle !== null && (window.clearInterval(this.clockTickHandle), this.clockTickHandle = null);
  }
  _getSettingsHTML(t) {
    var p, d, f;
    const e = (p = game.user) == null ? void 0 : p.isGM, n = e ? b.getPlayerActors() : [], a = b.getGMSelectedActorId(), s = b.getFont(), o = b.getPhoneTheme(), r = b.getAvailableFonts(), c = e ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px;">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${n.map((h) => `<option value="${h.id}" ${h.id === a ? "selected" : ""}>${h.name}</option>`).join("")}
                </select>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Привязка "актёра-прокладки" (данные телефона хранятся не на боевом листе,
                    а на отдельном пустом актёре — удобно, если не хотите выдавать игрокам
                    права на чужие листы персонажей):
                </div>
                <select id="proxy-link-character-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Выберите персонажа --</option>
                    ${n.map((h) => `<option value="${h.id}">${h.name}</option>`).join("")}
                </select>
                <select id="proxy-link-proxy-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Без прокладки (использовать сам лист) --</option>
                    ${b.getAllActors().map((h) => `<option value="${h.id}">${h.name}</option>`).join("")}
                </select>
                <button id="save-proxy-link-btn" style="width: 100%; background: #1e3a8a; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-link"></i> Сохранить привязку
                </button>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Время и дата в сюжете (час выставляете вы, минуты всегда настоящие;
                    дата — произвольный текст, например "13 сентября, вторник"):
                </div>
                <input type="number" id="gm-fake-hour-input" min="0" max="23" placeholder="Час (0-23), пусто = реальное время"
                    value="${((d = game.settings) == null ? void 0 : d.get("phone-module", "fakeHour")) ?? ""}"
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
                        ${r.map((h) => `<option value="${h.font}" ${h.font === s ? "selected" : ""}>${h.name}</option>`).join("")}
                    </select>
                </div>

                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
                    <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Модель телефона</label>
                    <select id="phone-theme-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                        <option value="smartphone" ${o === "smartphone" ? "selected" : ""}>Смартфон</option>
                        <option value="matrix" ${o === "matrix" ? "selected" : ""}>Матрица</option>
                        <option value="buttons" ${o === "buttons" ? "selected" : ""}>Кнопочный телефон (серебристый)</option>
                        <option value="buttons-black" ${o === "buttons-black" ? "selected" : ""}>Кнопочный телефон (чёрный)</option>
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
      const o = n.filter((c) => !c.isNPC), r = n.filter((c) => c.isNPC);
      return `
                <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                    <h2 style="margin: 0;">Контакты</h2>
                    ${a}
                </div>
                
                <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                    <div class="contacts-group-title" style="font-size: 10px; color: #888; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-user"></i> Игроки
                    </div>
                    ${o.map((c) => this._renderContactItem(c)).join("")}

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
                ${n.map((o) => this._renderContactItem(o)).join("")}
            </div>
        `;
  }
  _renderContactItem(t) {
    return `
            <div class="contact-item" data-contact-id="${t.id}" style="display: block; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <div style="display: flex; align-items: center;">
                    <img src="${t.avatar}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                    <div class="contact-info" style="flex: 1; overflow: hidden;">
                        <div class="contact-name" style="font-weight: 600; color: #fff; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${t.name}</div>
                        <div class="contact-phone" style="font-size: 11px; color: #888;">${t.phone || "Без номера"}</div>
                    </div>
                </div>
                <div style="display: flex; justify-content: flex-end; gap: 16px; margin-top: 6px;">
                    <button class="call-contact-btn" data-contact-id="${t.id}" style="background: none; border: none; color: #22c55e; cursor: pointer; padding: 4px;"><i class="fa-solid fa-phone"></i></button>
                    <button class="start-chat-btn" data-contact-id="${t.id}" style="background: none; border: none; color: #2563eb; cursor: pointer; padding: 4px;"><i class="fa-solid fa-comment"></i></button>
                    <button class="edit-contact-btn" data-contact-id="${t.id}" style="background: none; border: none; color: #f59e0b; cursor: pointer; padding: 4px;"><i class="fa-solid fa-pen"></i></button>
                    <button class="delete-contact-btn" data-contact-id="${t.id}" data-contact-name="${t.name}" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 4px;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
  }
  _getEditContactFormHTML(t) {
    return `
            <div class="edit-contact-screen">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-contacts-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0;">Изменить контакт</h3>
                </div>
                <div class="edit-contact-form" style="padding: 15px; display: flex; flex-direction: column; gap: 12px;">
                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-user"></i> Имя / Псевдоним</label>
                        <input type="text" id="edit-contact-name" value="${t.name}" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-image"></i> Путь к аватарке</label>
                        <input type="text" id="edit-contact-avatar" value="${t.avatar}" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <p style="font-size: 10px; color: #888; margin: 0;">Номер телефона нельзя менять здесь — он используется для доставки сообщений и звонков.</p>

                    <button id="save-edit-contact-btn" class="save-btn" style="background: #2563eb; color: #fff; border: none; padding: 8px; border-radius: 6px; cursor: pointer; margin-top: 10px;">
                        <i class="fa-solid fa-check"></i> Сохранить изменения
                    </button>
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
    var c, p;
    const a = l.getActorData(t.actorId).messages[e.id] || [];
    let s = "";
    const o = ((c = game.user) == null ? void 0 : c.isGM) && b.isCurrentOwnerFromDeliberateSelection();
    if ((p = game.user) != null && p.isGM && o) {
      const d = l.getGlobalNPCList();
      s = `
                <div class="gm-sender-bar" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #111; border-top: 1px solid rgba(255,255,255,0.1);">
                    <label style="font-size: 10px; color: #ffcc00; white-space: nowrap; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> Отправить от:
                    </label>
                    <select id="gm-sender-select" style="flex: 1; background: #222; color: #fff; border: 1px solid #444; font-size: 11px; border-radius: 4px; padding: 3px 6px;">
                        <option value="owner">${t.name} (Владелец)</option>
                        ${d.map((f) => `<option value="${f.id}">${f.name} (${f.phone || "без №"})</option>`).join("")}
                    </select>
                </div>
            `;
    }
    const r = a.map((d) => `
            <div class="message-bubble ${d.isIncoming ? "incoming" : "outgoing"}" style="align-self: ${d.isIncoming ? "flex-start" : "flex-end"}; max-width: 75%; background: ${d.isIncoming ? "#27272a" : "#2563eb"}; color: #fff; padding: 8px 12px; border-radius: 12px; font-size: 12px; margin-bottom: 6px; position: relative;">
                <p class="message-text" style="margin: 0; ${d.deleted ? "font-style: italic; opacity: 0.6;" : ""}">${d.deleted ? "Сообщение удалено" : d.text}</p>
                <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin-top: 4px;">
                    ${!d.isIncoming && !d.deleted ? `
                        <i class="fa-solid fa-pen edit-message-btn" data-msg-id="${d.id}" style="font-size: 9px; opacity: 0.6; cursor: pointer;"></i>
                        <i class="fa-solid fa-trash delete-message-btn" data-msg-id="${d.id}" style="font-size: 9px; opacity: 0.6; cursor: pointer;"></i>
                    ` : ""}
                    ${d.edited && !d.deleted ? '<span style="font-size: 9px; color: rgba(255,255,255,0.5); font-style: italic;">изменено</span>' : ""}
                    <span class="message-time" style="font-size: 9px; color: rgba(255,255,255,0.6);">${d.timestamp}</span>
                </div>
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
    var e, n;
    (e = t.querySelector("#phone-home-btn")) == null || e.addEventListener("click", () => {
      this.currentContactId = null, this.npcInboxContext = null, this.currentScreen = "home";
      const a = b.getCurrentOwner();
      a && this._updateScreen(this._getHomeScreenHTML(a));
    }), (n = t.querySelector("#phone-close-btn")) == null || n.addEventListener("click", (a) => {
      a.stopPropagation(), this.close();
    }), t.addEventListener("click", async (a) => {
      var P, A, N, T;
      const s = a.target, o = b.getCurrentOwner();
      if (!o)
        return;
      const r = s.closest(".phone-app-icon");
      if (r) {
        const u = r.dataset.app;
        this.currentContactId = null, this.npcInboxContext = null, u === "messenger" ? (this.currentScreen = "messenger", this._updateScreen(this._getMessengerListHTML(o))) : u === "contacts" ? (this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(o))) : u === "settings" ? (this.currentScreen = "settings", this._updateScreen(this._getSettingsHTML(o))) : u === "gm-compose" ? (this.currentScreen = "gm-compose", this._updateScreen(this._getGmComposeHTML(o))) : u === "npc-inbox" && (this.currentScreen = "npc-inbox", this._updateScreen(this._getNpcInboxListHTML()));
        return;
      }
      if (s.closest("#back-to-home-btn")) {
        this.npcInboxContext = null, this.currentContactId = null, this.currentScreen = "home", this._updateScreen(this._getHomeScreenHTML(o));
        return;
      }
      if (s.closest("#back-to-npc-inbox-btn")) {
        this.npcInboxContext = null, this.currentScreen = "npc-inbox", this._updateScreen(this._getNpcInboxListHTML());
        return;
      }
      const c = s.closest(".npc-inbox-item");
      if (c) {
        const u = c.dataset.playerId, m = c.dataset.npcId;
        u && m && (this.npcInboxContext = { playerActorId: u, npcId: m }, this._updateScreen(this._getNpcInboxThreadHTML(u, m)));
        return;
      }
      if (s.closest("#npc-inbox-send-btn") && this.npcInboxContext) {
        await this._handleNpcInboxSend(this.npcInboxContext.playerActorId, this.npcInboxContext.npcId);
        return;
      }
      if (s.closest("#gm-compose-send-btn")) {
        await this._handleGmComposeSend(o);
        return;
      }
      if (s.closest("#gm-compose-call-btn")) {
        await this._handleGmComposeCall(o);
        return;
      }
      if (s.closest("#open-import-contact-btn")) {
        this.currentScreen = "contacts", this._updateScreen(this._getImportContactHTML(o));
        return;
      }
      const p = s.closest(".import-actor-item");
      if (p && (s.closest(".add-imported-btn") || s.classList.contains("import-actor-item"))) {
        const u = p.dataset.actorName, m = p.dataset.actorAvatar, x = p.dataset.actorPhone;
        u && m && (await l.addContact(o.actorId, u, m, x), this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(o)));
        return;
      }
      if (s.closest("#open-add-contact-btn")) {
        this.currentScreen = "contacts", this._updateScreen(this._getAddContactFormHTML());
        return;
      }
      const d = s.closest(".edit-contact-btn");
      if (d) {
        const u = d.dataset.contactId;
        if (u) {
          const x = l.getActorData(o.actorId).contacts.find((v) => v.id === u);
          x && (this.editContactContext = u, this.currentScreen = "contacts", this._updateScreen(this._getEditContactFormHTML(x)));
        }
        return;
      }
      if (s.closest("#save-edit-contact-btn") && this.editContactContext) {
        const u = document.getElementById("edit-contact-name"), m = document.getElementById("edit-contact-avatar");
        await l.updateContact(o.actorId, this.editContactContext, {
          name: u == null ? void 0 : u.value,
          avatar: m == null ? void 0 : m.value
        }), this.editContactContext = null, this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(o));
        return;
      }
      if (s.closest("#back-to-contacts-btn")) {
        this.editContactContext = null, this.currentScreen = "contacts", this._updateScreen(this._getContactsListHTML(o));
        return;
      }
      if (s.closest("#save-contact-btn")) {
        await this._handleAddContactSave(o);
        return;
      }
      if (s.closest("#save-proxy-link-btn")) {
        const u = document.getElementById("proxy-link-character-select"), m = document.getElementById("proxy-link-proxy-select");
        u != null && u.value ? (await b.setPhoneProxyActorId(u.value, (m == null ? void 0 : m.value) || null), (P = ui.notifications) == null || P.info(m != null && m.value ? "Привязка сохранена — телефон этого персонажа теперь хранится на прокладке." : "Привязка снята — телефон снова хранится на самом персонаже.")) : (A = ui.notifications) == null || A.warn("Выберите персонажа для привязки!");
        return;
      }
      if (s.closest("#save-fake-time-btn")) {
        const u = document.getElementById("gm-fake-hour-input"), m = document.getElementById("gm-fake-date-input"), x = u == null ? void 0 : u.value.trim(), v = x ? Math.max(0, Math.min(23, parseInt(x, 10))) : null;
        await game.settings.set("phone-module", "fakeHour", v), await game.settings.set("phone-module", "fakeDate", (m == null ? void 0 : m.value.trim()) || ""), (N = ui.notifications) == null || N.info("Время и дата сохранены."), this._updateScreen(this._getSettingsHTML(o));
        return;
      }
      if (s.closest("#reset-all-phone-data-btn")) {
        if (await Dialog.confirm({
          title: "Очистка данных телефона",
          content: "<p>Это удалит ВСЕ номера телефонов, контакты и переписку у всех актёров, а также весь список НПС и вашу личную адресную книгу. Действие необратимо. Продолжить?</p>",
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        })) {
          await this._handleResetAllData();
          const m = b.getCurrentOwner();
          m && this._updateScreen(this._getSettingsHTML(m));
        }
        return;
      }
      const f = s.closest(".call-contact-btn");
      if (f) {
        const u = f.dataset.contactId;
        if (u) {
          const x = l.getActorData(o.actorId).contacts.find((v) => v.id === u);
          x && await this._handleInitiateCall(x, o);
        }
        return;
      }
      if (s.closest("#cancel-call-btn")) {
        await this._doEndOrCancelCall(o);
        return;
      }
      if (s.closest("#accept-call-btn")) {
        await this._doAcceptCall(o);
        return;
      }
      if (s.closest("#decline-call-btn")) {
        await this._doDeclineCall(o);
        return;
      }
      if (s.closest("#end-call-btn")) {
        await this._doEndOrCancelCall(o);
        return;
      }
      if (s.closest("#flip-green-btn")) {
        ((T = this.activeCall) == null ? void 0 : T.role) === "callee" && this.activeCall.status === "ringing" && await this._doAcceptCall(o);
        return;
      }
      if (s.closest("#flip-red-btn")) {
        this.activeCall ? this.activeCall.status === "connected" ? await this._doEndOrCancelCall(o) : this.activeCall.role === "callee" ? await this._doDeclineCall(o) : await this._doEndOrCancelCall(o) : (this.currentContactId = null, this.npcInboxContext = null, this.currentScreen = "home", this._updateScreen(this._getHomeScreenHTML(o)));
        return;
      }
      const h = s.closest(".flipphone-key");
      if (h) {
        const u = h.dataset.digit, m = document.activeElement;
        if (u && m && m.classList.contains("phone-number-field")) {
          const x = m;
          x.value += u, x.focus();
        }
        return;
      }
      const y = s.closest(".start-chat-btn");
      if (y) {
        const u = y.dataset.contactId;
        if (u) {
          this.currentContactId = u, this.currentScreen = "messenger";
          const m = l.getActorData(o.actorId), x = m.contacts.find((v) => v.id === u);
          x && (x.unreadCount && (x.unreadCount = 0, await l.saveActorData(o.actorId, m)), this._updateScreen(this._getChatConversationHTML(o, x)), this._scrollToBottom());
        }
        return;
      }
      const I = s.closest(".chat-item");
      if (I) {
        const u = I.dataset.contactId;
        if (u) {
          this.currentContactId = u, this.currentScreen = "messenger";
          const m = l.getActorData(o.actorId), x = m.contacts.find((v) => v.id === u);
          x && (x.unreadCount && (x.unreadCount = 0, await l.saveActorData(o.actorId, m)), this._updateScreen(this._getChatConversationHTML(o, x)), this._scrollToBottom());
        }
        return;
      }
      if (s.closest("#back-to-chats-btn")) {
        this.currentContactId = null, this.currentScreen = "messenger", this._updateScreen(this._getMessengerListHTML(o));
        return;
      }
      if (s.closest("#send-msg-btn")) {
        await this._handleSendMessage();
        return;
      }
      const C = s.closest(".edit-message-btn");
      if (C && this.currentContactId) {
        const u = C.dataset.msgId, m = l.getActorData(o.actorId), v = (m.messages[this.currentContactId] || []).find((k) => k.id === u);
        if (v && u) {
          const k = await Dialog.prompt({
            title: "Изменить сообщение",
            content: `<textarea id="edit-msg-textarea" style="width:100%; min-height:70px;">${v.text}</textarea>`,
            callback: (L) => L.find("#edit-msg-textarea").val(),
            rejectClose: !1
          });
          if (k && k.trim() && k.trim() !== v.text) {
            await l.editMessage(o.actorId, this.currentContactId, u, k);
            const L = m.contacts.find((z) => z.id === this.currentContactId);
            L && this._updateScreen(this._getChatConversationHTML(o, L));
          }
        }
        return;
      }
      const _ = s.closest(".delete-message-btn");
      if (_ && this.currentContactId) {
        const u = _.dataset.msgId;
        if (u && await Dialog.confirm({
          title: "Удалить сообщение",
          content: "<p>Удалить это сообщение из вашей переписки? У собеседника его копия останется без изменений.</p>",
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        })) {
          await l.deleteMessage(o.actorId, this.currentContactId, u);
          const v = l.getActorData(o.actorId).contacts.find((k) => k.id === this.currentContactId);
          v && this._updateScreen(this._getChatConversationHTML(o, v));
        }
        return;
      }
      const M = s.closest(".delete-contact-btn");
      if (M) {
        a.stopPropagation();
        const u = M.dataset.contactId, m = M.dataset.contactName || "контакт";
        u && await Dialog.confirm({
          title: "Удаление контакта",
          content: `<p>Вы уверены, что хотите удалить <b>${m}</b> из записной книжки?</p>`,
          yes: () => !0,
          no: () => !1,
          defaultYes: !1
        }) && (await l.removeContact(o.actorId, u), this._updateScreen(this._getContactsListHTML(o)));
        return;
      }
    }), t.addEventListener("keydown", async (a) => {
      a.key === "Enter" && a.target.id === "chat-message-input" && await this._handleSendMessage();
    }), t.addEventListener("change", (a) => {
      const s = a.target;
      if (s.id === "phone-font-select") {
        const o = s.value;
        b.setFont(o);
        return;
      }
      if (s.id === "phone-theme-select") {
        const o = s.value;
        b.setPhoneTheme(o), this.render(!0);
        return;
      }
      if (s.id === "gm-switch-actor-select") {
        const o = s;
        b.setGMSelectedActor(o.value || null);
        const r = b.getCurrentOwner();
        r && this._updateScreen(this._getSettingsHTML(r));
        return;
      }
      if (s.id === "gm-compose-npc" || s.id === "gm-compose-target") {
        const o = b.getCurrentOwner();
        if (!o)
          return;
        const r = document.getElementById("gm-compose-npc"), c = document.getElementById("gm-compose-target");
        this._updateScreen(this._getGmComposeHTML(o, r == null ? void 0 : r.value, c == null ? void 0 : c.value));
        return;
      }
    });
  }
  async _handleResetAllData() {
    var s, o, r, c;
    let t = 0;
    const e = ((s = game.actors) == null ? void 0 : s.contents) || [];
    for (const p of e)
      typeof p.getFlag == "function" && (p.getFlag("phone-module", "phoneData") || p.getFlag("phone-module", "phoneNumber")) && (await p.unsetFlag("phone-module", "phoneData"), await p.unsetFlag("phone-module", "phoneNumber"), t++);
    const n = ((o = game.scenes) == null ? void 0 : o.contents) || [];
    for (const p of n) {
      const d = ((r = p.tokens) == null ? void 0 : r.contents) || [];
      for (const f of d) {
        const h = f.actor;
        h && typeof h.getFlag == "function" && (h.getFlag("phone-module", "phoneData") || h.getFlag("phone-module", "phoneNumber")) && (await h.unsetFlag("phone-module", "phoneData"), await h.unsetFlag("phone-module", "phoneNumber"), t++);
      }
    }
    const a = game.user;
    a && (await a.unsetFlag("phone-module", "globalNPCs"), await a.unsetFlag("phone-module", "gmAdminPhoneData")), (c = ui.notifications) == null || c.info(`Готово! Очищено актёров: ${t}. Список НПС и адресная книга ГМа сброшены.`);
  }
  async _handleGmComposeCall(t) {
    var c, p;
    const e = document.getElementById("gm-compose-npc"), n = document.getElementById("gm-compose-target");
    if (!e || !n || !n.value) {
      (c = ui.notifications) == null || c.warn("Выберите НПС и игрока перед звонком!");
      return;
    }
    const a = l.getGlobalNPCList().find((d) => d.id === e.value), s = n.value;
    if (!a || !s)
      return;
    const o = (p = game.actors) == null ? void 0 : p.get(s), r = `call-${Date.now()}`;
    this.activeCall = {
      callId: r,
      role: "caller",
      otherName: (o == null ? void 0 : o.name) || "Игрок",
      otherAvatar: (o == null ? void 0 : o.img) || "icons/svg/mystery-man.svg",
      status: "ringing"
    }, this._updateScreen(this._getCallScreenHTML()), await l.sendCallSignal(t.actorId, {
      callId: r,
      type: "incoming",
      timestamp: Date.now(),
      callerName: a.name,
      callerAvatar: a.avatar,
      callerPhone: a.phone,
      targetActorId: s,
      isNpcTarget: !1
    });
  }
  async _handleGmComposeSend(t) {
    var c, p;
    const e = document.getElementById("gm-compose-npc"), n = document.getElementById("gm-compose-target"), a = document.getElementById("gm-compose-text");
    if (!e || !n || !a || !a.value.trim()) {
      (c = ui.notifications) == null || c.warn("Заполните сообщение перед отправкой!");
      return;
    }
    const s = l.getGlobalNPCList().find((d) => d.id === e.value), o = n.value, r = a.value.trim();
    !s || !o || (await l.sendNPCMessage(o, s.id, s.name, r, s.avatar, s.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
      type: "NEW_MESSAGE",
      payload: { targetActorId: o, senderName: s.name, text: r }
    }), (p = ui.notifications) == null || p.info(`📱 Сообщение от "${s.name}" отправлено!`), this._updateScreen(this._getGmComposeHTML(t, e.value, n.value)));
  }
  async _handleAddContactSave(t) {
    var I, C, _;
    const e = document.getElementById("new-contact-name"), n = document.getElementById("new-contact-phone"), a = document.getElementById("new-contact-avatar"), s = document.getElementById("new-contact-note"), o = document.getElementById("new-contact-is-npc");
    if (!e || !e.value.trim()) {
      (I = ui.notifications) == null || I.warn("Введите имя контакта!");
      return;
    }
    const r = e.value.trim();
    let c = n == null ? void 0 : n.value.trim();
    c && (c = l.formatPhoneDisplay(c));
    const p = (a == null ? void 0 : a.value.trim()) || "icons/svg/mystery-man.svg", d = s == null ? void 0 : s.value.trim(), f = o ? o.checked : !1;
    if (l.getActorData(t.actorId).contacts.find((M) => M.name.toLowerCase() === r.toLowerCase())) {
      (C = ui.notifications) == null || C.info(`Контакт "${r}" уже есть в списке!`), this._updateScreen(this._getContactsListHTML(t));
      return;
    }
    f && !c && (c = b.generateFormattedPhone()), await l.addContact(t.actorId, r, p, c, f, d), (_ = game.user) != null && _.isGM && f && (l.getGlobalNPCList().find((A) => A.name.toLowerCase() === r.toLowerCase()) || await l.registerNPC(r, p, c)), this._updateScreen(this._getContactsListHTML(t));
  }
  async _handleSendMessage() {
    var c, p, d;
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
    const o = document.getElementById("gm-sender-select"), r = o ? o.value : "owner";
    if ((c = game.user) != null && c.isGM && r !== "owner") {
      const f = l.getGlobalNPCList().find((h) => h.id === r);
      if (!f)
        return;
      await l.sendNPCMessage(t.actorId, f.id, f.name, n, f.avatar, f.phone), game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: { targetActorId: t.actorId, senderName: f.name, text: n }
      });
    } else {
      const f = await l.sendMessage(t.actorId, s.id, n, !1);
      if (s.phone) {
        const h = { phone: t.phone, name: t.name, avatar: t.avatar }, y = await l.deliverMessage(h, s.phone, n, f);
        y.delivered && y.targetId ? game.socket.emit(`module.${l.MODULE_ID}`, {
          type: "NEW_MESSAGE",
          payload: { targetActorId: y.targetId, senderName: t.name, text: n }
        }) : y.delivered || (p = ui.notifications) == null || p.warn(`Сообщение отправлено локально, но получатель (${s.phone}) не найден или недоступен. Проверьте, что у вас есть право видеть персонажа получателя (Настроить владение → минимум "Ограниченный").`);
      } else
        (d = ui.notifications) == null || d.warn("У этого контакта не указан номер телефона — сообщение сохранено только у вас.");
    }
    this._updateScreen(this._getChatConversationHTML(t, s)), this._scrollToBottom();
  }
}
w($, "DEFAULT_OPTIONS", {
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
function D() {
  var a;
  const g = b.getCurrentOwner();
  if (!g) return;
  let t = l.getActorData(g.actorId).contacts.reduce((s, o) => s + (o.unreadCount || 0), 0);
  if ((a = game.user) != null && a.isGM) {
    const s = b.getPlayerActors(), o = l.getGlobalNPCList(), r = l.getNpcInboxSeenMap();
    for (const c of s) {
      const p = l.getActorData(c.id);
      for (const d of o) {
        const f = p.contacts.find((h) => l.normalizePhone(h.phone) === l.normalizePhone(d.phone));
        if (f) {
          const h = p.messages[f.id] || [], y = h[h.length - 1], I = `${c.id}__${d.id}`;
          y && r[I] !== y.id && t++;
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
function S() {
  var t;
  const g = (t = foundry == null ? void 0 : foundry.applications) == null ? void 0 : t.instances;
  if (g) {
    for (const e of g.values())
      if (e instanceof $) return e;
  }
  return Object.values(ui.windows || {}).find((e) => e instanceof $);
}
async function E(g) {
  var n, a;
  if (!g || !g.callId || !g.type) return;
  const i = b.getCurrentOwner(), t = (n = game.user) == null ? void 0 : n.isGM;
  if (g.type === "incoming") {
    if (!(g.targetActorId && (i == null ? void 0 : i.actorId) === g.targetActorId || g.isNpcTarget && t)) return;
    let o = S();
    if (!o) {
      o = new $(), o.render(!0);
      const r = Date.now();
      for (; !document.getElementById("phone-screen") && Date.now() - r < 3e3; )
        await new Promise((c) => setTimeout(c, 50));
    }
    o.showIncomingCall({
      callId: g.callId,
      callerName: g.callerName,
      callerAvatar: g.callerAvatar,
      callerPhone: g.callerPhone,
      npcContextName: g.isNpcTarget && g.npcContextName ? `для ${g.npcContextName}` : void 0
    }), (a = o.bringToFront) == null || a.call(o);
    return;
  }
  const e = S();
  e && (g.type === "response" ? e.handleCallResponse(g.callId, !!g.accepted) : g.type === "end" && e.handleCallEndedRemotely(g.callId));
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
    open: (g) => {
      var t;
      g && ((t = game.user) != null && t.isGM) && b.setGMSelectedActor(g);
      const i = S();
      i ? i.render(!0) : new $().render(!0);
    },
    // Публичный метод отправки SMS от НПС для ГМа
    sendSMS: async (g, i, t, e, n) => {
      var s, o;
      if (!((s = game.user) != null && s.isGM)) {
        (o = ui.notifications) == null || o.error("Только Мастер может отправлять SMS от НПС!");
        return;
      }
      await l.sendNPCMessage(g, i, t, e, n), game.socket.emit(`module.${l.MODULE_ID}`, {
        type: "NEW_MESSAGE",
        payload: {
          targetActorId: g,
          senderName: t,
          text: e
        }
      });
      const a = S();
      a && a.refreshCurrentScreen();
    }
  }, Hooks.on("getSceneControlButtons", (g) => {
    const i = Array.isArray(g) ? g.find((e) => e.name === "token") : g == null ? void 0 : g.tokens;
    if (!i) return;
    const t = {
      name: "phone-module-open",
      title: "Открыть телефон",
      icon: "fa-solid fa-mobile-screen-button",
      button: !0,
      onClick: () => window.phone.open(),
      onChange: () => window.phone.open()
    };
    Array.isArray(i.tools) ? i.tools.push(t) : i.tools && (i.tools["phone-module-open"] = t);
  });
});
Hooks.once("ready", () => {
  var i, t;
  if ((i = game.user) != null && i.isGM) {
    const e = ((t = game.actors) == null ? void 0 : t.contents) || [];
    for (const n of e)
      n != null && n.hasPlayerOwner && typeof n.getFlag == "function" && (n.getFlag(l.MODULE_ID, "phoneNumber") || b.getPhoneNumber(n));
  }
  D(), Hooks.on("renderSceneControls", () => {
    D();
  });
  const g = (e, n) => {
    const a = S();
    a && a.refreshCurrentScreen(e, n), D();
  };
  Hooks.on("updateActor", (e, n) => {
    var a, s, o;
    ((s = (a = n == null ? void 0 : n.flags) == null ? void 0 : a[l.MODULE_ID]) == null ? void 0 : s.callSignal) !== void 0 && E(e.getFlag(l.MODULE_ID, "callSignal")), ((o = n == null ? void 0 : n.flags) == null ? void 0 : o[l.MODULE_ID]) !== void 0 && g(e.id, !1);
  }), Hooks.on("updateUser", (e, n) => {
    var a, s, o;
    ((s = (a = n == null ? void 0 : n.flags) == null ? void 0 : a[l.MODULE_ID]) == null ? void 0 : s.callSignal) !== void 0 && e.isGM && E(e.getFlag(l.MODULE_ID, "callSignal")), ((o = n == null ? void 0 : n.flags) == null ? void 0 : o[l.MODULE_ID]) !== void 0 && g(void 0, !!e.isGM);
  }), Hooks.on("updateSetting", (e) => {
    ((e == null ? void 0 : e.key) === `${l.MODULE_ID}.fakeHour` || (e == null ? void 0 : e.key) === `${l.MODULE_ID}.fakeDate`) && g();
  }), game.socket.on(`module.${l.MODULE_ID}`, async (e) => {
    var n, a, s;
    if (e.type === "NEW_MESSAGE") {
      const { targetActorId: o, senderName: r } = e.payload, c = b.getCurrentOwner();
      if (c && c.actorId === o) {
        const p = r ? `от ${r}` : "";
        (n = ui.notifications) == null || n.info(`📱 Новое сообщение ${p}!`), D();
      }
    }
    if (e.type === "NPC_INBOX_NOTIFY" && ((a = game.user) != null && a.isGM)) {
      const { npcName: o, playerName: r, text: c } = e.payload;
      (s = ui.notifications) == null || s.info(`📱 ${r} → ${o}: ${c}`), D();
    }
  });
});

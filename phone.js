var m = Object.defineProperty;
var u = (i, a, t) => a in i ? m(i, a, { enumerable: !0, configurable: !0, writable: !0, value: t }) : i[a] = t;
var o = (i, a, t) => u(i, typeof a != "symbol" ? a + "" : a, t);
class c {
  static getContacts() {
    return this.contacts;
  }
  static getContactById(a) {
    return this.contacts.find((t) => t.id === a);
  }
  static sendMessage(a, t) {
    const s = this.getContactById(a);
    if (!s || !t.trim())
      return null;
    const e = {
      id: `msg-${Date.now()}`,
      sender: "Вы",
      text: t.trim(),
      timestamp: (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      isIncoming: !1
    };
    return s.messages.push(e), s.lastMessage = e.text, e;
  }
}
// Временные тестовые данные для проверки интерфейса
o(c, "contacts", [
  {
    id: "contact-1",
    name: "Джек (Тореадор)",
    avatar: "icons/svg/mystery-man.svg",
    lastMessage: "Встретимся возле убежища в 23:00.",
    unreadCount: 1,
    messages: [
      { id: "m1", sender: "Джек", text: "Привет! Всё готов к встрече?", timestamp: "22:15", isIncoming: !0 },
      { id: "m2", sender: "Вы", text: "Да, скоро буду.", timestamp: "22:18", isIncoming: !1 },
      { id: "m3", sender: "Джек", text: "Встретимся возле убежища в 23:00.", timestamp: "22:20", isIncoming: !0 }
    ]
  },
  {
    id: "contact-2",
    name: "Аноним",
    avatar: "icons/svg/skull.svg",
    lastMessage: "У тебя проблемы с Князем.",
    unreadCount: 0,
    messages: [
      { id: "m4", sender: "Аноним", text: "У тебя проблемы с Князем.", timestamp: "19:00", isIncoming: !0 }
    ]
  }
]);
class h extends foundry.applications.api.ApplicationV2 {
  constructor() {
    super(...arguments);
    o(this, "currentContactId", null);
  }
  async _renderHTML(t, s) {
    const e = document.createElement("div");
    return e.className = "phone-wrapper", e.innerHTML = `
        <div class="phone-status-bar">
        <span class="phone-time">${this._getCurrentTime()}</span>
        <div class="phone-icons">
            <i class="fa-solid fa-signal"></i>
            <i class="fa-solid fa-wifi"></i>
            <i class="fa-solid fa-battery-full"></i>
            </div>
        </div>
            
            <div class="phone-screen" id="phone-screen">
                ${this._getHomeScreenHTML()}
            </div>

            <div class="phone-nav-bar">
                <button class="phone-home-btn" id="phone-home-btn" title="Home"></button>
            </div>
        `, this._attachEventListeners(e), e;
  }
  _replaceHTML(t, s, e) {
    s.replaceChildren(t);
  }
  /** Разметка Главного Экран */
  _getHomeScreenHTML() {
    return `
            <div class="phone-home-screen">
                <div class="phone-clock-widget">
                    <h1 class="phone-big-time">${this._getCurrentTime()}</h1>
                    <p class="phone-date">Ночь</p>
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
  /** Разметка списка диалогов */
  _getMessengerListHTML() {
    return `
            <div class="messenger-app">
                <div class="app-header">
                    <h2>Чаты</h2>
                </div>
                <div class="chat-list">
                    ${c.getContacts().map((e) => `
            <div class="chat-item" data-contact-id="${e.id}">
                <img class="chat-avatar" src="${e.avatar}" alt="${e.name}">
                <div class="chat-info">
                    <div class="chat-header">
                        <span class="chat-name">${e.name}</span>
                    </div>
                    <p class="chat-last-msg">${e.lastMessage}</p>
                </div>
            </div>
        `).join("")}
                </div>
            </div>
        `;
  }
  /** Разметка окна переписки */
  _getChatConversationHTML(t) {
    const s = t.messages.map((e) => `
            <div class="message-bubble ${e.isIncoming ? "incoming" : "outgoing"}">
                <p class="message-text">${e.text}</p>
                <span class="message-time">${e.timestamp}</span>
            </div>
        `).join("");
    return `
            <div class="chat-conversation">
                <div class="app-header chat-header-nav">
                    <button id="back-to-chats-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3>${t.name}</h3>
                </div>
                <div class="messages-container" id="messages-container">
                    ${s}
                </div>
                <div class="chat-input-bar">
                    <input type="text" id="chat-message-input" placeholder="Сообщение..." autocomplete="off">
                    <button id="send-msg-btn"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
  }
  _attachEventListeners(t) {
    var s;
    (s = t.querySelector("#phone-home-btn")) == null || s.addEventListener("click", () => {
      this.currentContactId = null, this._updateScreen(this._getHomeScreenHTML());
    }), t.addEventListener("click", (e) => {
      const n = e.target, r = n.closest(".phone-app-icon");
      if (r && r.dataset.app === "messenger") {
        this._updateScreen(this._getMessengerListHTML());
        return;
      }
      const l = n.closest(".chat-item");
      if (l) {
        const d = l.dataset.contactId;
        if (d) {
          this.currentContactId = d;
          const p = c.getContactById(d);
          p && this._updateScreen(this._getChatConversationHTML(p));
        }
        return;
      }
      if (n.closest("#back-to-chats-btn")) {
        this.currentContactId = null, this._updateScreen(this._getMessengerListHTML());
        return;
      }
      n.closest("#send-msg-btn") && this._handleSendMessage();
    }), t.addEventListener("keydown", (e) => {
      e.key === "Enter" && e.target.id === "chat-message-input" && this._handleSendMessage();
    });
  }
  _handleSendMessage() {
    if (!this.currentContactId)
      return;
    const t = document.getElementById("chat-message-input");
    if (!t || !t.value.trim())
      return;
    if (c.sendMessage(this.currentContactId, t.value)) {
      t.value = "";
      const e = c.getContactById(this.currentContactId);
      if (e) {
        this._updateScreen(this._getChatConversationHTML(e));
        const n = document.getElementById("messages-container");
        n && (n.scrollTop = n.scrollHeight);
      }
    }
  }
  _updateScreen(t) {
    const s = document.getElementById("phone-screen");
    s && (s.innerHTML = t);
  }
  _getCurrentTime() {
    return (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
}
o(h, "DEFAULT_OPTIONS", {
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
let g;
Hooks.once("ready", () => {
  console.log("[phone-module] Ready"), g = new h(), window.phone = g;
});

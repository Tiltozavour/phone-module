/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />
import { ChatService } from "../services/ChatService";
export class PhoneApp extends foundry.applications.api.ApplicationV2 {
    currentContactId = null;
    static DEFAULT_OPTIONS = {
        id: "phone-app",
        window: {
            title: "Phone",
            icon: "fa-solid fa-mobile-screen-button",
            resizable: false
        },
        position: {
            width: 360,
            height: 700
        }
    };
    async _renderHTML(context, options) {
        const phoneContainer = document.createElement("div");
        phoneContainer.className = "phone-wrapper";
        phoneContainer.innerHTML = `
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
        `;
        this._attachEventListeners(phoneContainer);
        return phoneContainer;
    }
    _replaceHTML(result, content, options) {
        content.replaceChildren(result);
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
        const contacts = ChatService.getContacts();
        const items = contacts.map(c => `
            <div class="chat-item" data-contact-id="${c.id}">
                <img class="chat-avatar" src="${c.avatar}" alt="${c.name}">
                <div class="chat-info">
                    <div class="chat-header">
                        <span class="chat-name">${c.name}</span>
                    </div>
                    <p class="chat-last-msg">${c.lastMessage}</p>
                </div>
            </div>
        `).join("");
        return `
            <div class="messenger-app">
                <div class="app-header">
                    <h2>Чаты</h2>
                </div>
                <div class="chat-list">
                    ${items}
                </div>
            </div>
        `;
    }
    /** Разметка окна переписки */
    _getChatConversationHTML(contact) {
        const messages = contact.messages.map(m => `
            <div class="message-bubble ${m.isIncoming ? 'incoming' : 'outgoing'}">
                <p class="message-text">${m.text}</p>
                <span class="message-time">${m.timestamp}</span>
            </div>
        `).join("");
        return `
            <div class="chat-conversation">
                <div class="app-header chat-header-nav">
                    <button id="back-to-chats-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3>${contact.name}</h3>
                </div>
                <div class="messages-container" id="messages-container">
                    ${messages}
                </div>
                <div class="chat-input-bar">
                    <input type="text" id="chat-message-input" placeholder="Сообщение..." autocomplete="off">
                    <button id="send-msg-btn"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
    }
    _attachEventListeners(html) {
        // Нажатие на Home
        html.querySelector('#phone-home-btn')?.addEventListener('click', () => {
            this.currentContactId = null;
            this._updateScreen(this._getHomeScreenHTML());
        });
        // Нажатие на иконку приложения
        html.addEventListener('click', (e) => {
            const target = e.target;
            // Клик по иконке Чат
            const appBtn = target.closest('.phone-app-icon');
            if (appBtn && appBtn.dataset.app === 'messenger') {
                this._updateScreen(this._getMessengerListHTML());
                return;
            }
            // Клик по диалогу в списке
            const chatItem = target.closest('.chat-item');
            if (chatItem) {
                const contactId = chatItem.dataset.contactId;
                if (contactId) {
                    this.currentContactId = contactId;
                    const contact = ChatService.getContactById(contactId);
                    if (contact) {
                        this._updateScreen(this._getChatConversationHTML(contact));
                    }
                }
                return;
            }
            // Клик "Назад" в чате
            if (target.closest('#back-to-chats-btn')) {
                this.currentContactId = null;
                this._updateScreen(this._getMessengerListHTML());
                return;
            }
            // Отправка сообщения
            if (target.closest('#send-msg-btn')) {
                this._handleSendMessage();
            }
        });
        // Отправка по Enter
        html.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && e.target.id === 'chat-message-input') {
                this._handleSendMessage();
            }
        });
    }
    _handleSendMessage() {
        if (!this.currentContactId)
            return;
        const input = document.getElementById('chat-message-input');
        if (!input || !input.value.trim())
            return;
        const msg = ChatService.sendMessage(this.currentContactId, input.value);
        if (msg) {
            input.value = "";
            const contact = ChatService.getContactById(this.currentContactId);
            if (contact) {
                this._updateScreen(this._getChatConversationHTML(contact));
                // Автоскролл вниз
                const container = document.getElementById('messages-container');
                if (container)
                    container.scrollTop = container.scrollHeight;
            }
        }
    }
    _updateScreen(htmlContent) {
        const screen = document.getElementById('phone-screen');
        if (screen) {
            screen.innerHTML = htmlContent;
        }
    }
    _getCurrentTime() {
        return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
}

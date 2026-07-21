/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />

import { ActorService, PhoneOwner } from "../services/ActorService";
import { ChatStore, Contact } from "../services/ChatStore";

export class PhoneApp extends foundry.applications.api.ApplicationV2 {
    private currentContactId: string | null = null;

    static override DEFAULT_OPTIONS = {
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

    protected override async _renderHTML(

        context: Record<string, unknown>,
        options: Record<string, unknown>

    ): Promise<HTMLElement> {
        const owner = ActorService.getCurrentOwner();
        const phoneContainer = document.createElement("div");
        phoneContainer.className = "phone-wrapper";
        phoneContainer.style.setProperty('--phone-font', ActorService.getFont());

        if (!owner) {
            phoneContainer.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `;
            return phoneContainer;
        }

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
                ${this._getHomeScreenHTML(owner)}
            </div>

            <div class="phone-nav-bar">
                <button class="phone-home-btn" id="phone-home-btn" title="Home"></button>
            </div>
        `;

        this._attachEventListeners(phoneContainer);
        return phoneContainer;
    }



    protected override _replaceHTML(
        result: HTMLElement,
        content: HTMLElement,
        options: Record<string, unknown>
    ): void {
        content.replaceChildren(result);
    }

    private _getHomeScreenHTML(owner: PhoneOwner): string {

        return `
            <div class="phone-home-screen">
                <div class="phone-clock-widget">
                    <h1 class="phone-big-time">${this._getCurrentTime()}</h1>
                    <p class="phone-date">${owner.name}</p>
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


    private _getSettingsHTML(owner: PhoneOwner): string {
        const isGM = (game as any).user.isGM;
        const playerActors = isGM ? ActorService.getPlayerActors() : [];
        const currentSelectedId = ActorService.getGMSelectedActorId();
        const currentFont = ActorService.getFont();
        const availableFonts = ActorService.getAvailableFonts();

  const gmSettingsBlock = isGM ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${playerActors.map(a => `<option value="${a.id}" ${a.id === currentSelectedId ? 'selected' : ''}>${a.name}</option>`).join('')}
                </select>
            </div>
        ` : '';

        return `
            <div class="settings-app" style="color: #fff;">
                <div class="app-header" style="margin-bottom: 20px;">
                    <h2>Настройки</h2>
                </div>
                <div class="settings-group" style="background: rgb(255,255,255,0.05); padding: 12px; border-radius: 10px; margin: 8px;">
                    <div style="font-size: 11px; color: #aaa;">Текущий владелец устройства:</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 4px; color: #fff;">${owner.name}</div>
                </div>


              <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
              <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Шрифт интерфейса </label>
            
              <select id="phone-font-select" 
                style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                      ${availableFonts.map(f => `<option value="${f.font}" ${f.font === currentFont ? 'selected' : ''}>${f.name}</option>`).join('')}
                </select>
            </div>

                ${gmSettingsBlock}
            </div>
        `;
    }

    private _getMessengerListHTML(owner: PhoneOwner): string {

        const actorData = ChatStore.getActorData(owner.actorId);
        const items = actorData.contacts.map(c => `

            <div class="chat-item" data-contact-id="${c.id}">
                <img class="chat-avatar" src="${c.avatar}" alt="${c.name}">
                <div class="chat-info">
                    <div class="chat-header">
                        <span class="chat-name">${c.name}</span>
                    </div>
                    <p class="chat-last-msg">${c.lastMessage || 'Нет сообщений'}</p>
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



   private _getChatConversationHTML(owner: PhoneOwner, contact: Contact): string {

        const actorData = ChatStore.getActorData(owner.actorId);
        const messages = actorData.messages[contact.id] || [];

        // Проверяем: просматривает ли ГМ чужой телефон

        const isGMViewOnly = (game as any).user.isGM && owner.actorId !== "gm-admin";


        const messagesHTML = messages.map(m => `

            <div class="message-bubble ${m.isIncoming ? 'incoming' : 'outgoing'}">
                <p class="message-text">${m.text}</p>
                <span class="message-time">${m.timestamp}</span>
            </div>
        `).join("");

        const inputBarHTML = isGMViewOnly ? `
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
                    <h3>${contact.name}</h3>
                </div>
                <div class="messages-container" id="messages-container">
                    ${messagesHTML}
                </div>
                ${inputBarHTML}
            </div>
        `;
    }

     private _attachEventListeners(html: HTMLElement): void {

        html.querySelector('#phone-home-btn')?.addEventListener('click', () => {
            this.currentContactId = null;
            const owner = ActorService.getCurrentOwner();
            if (owner) this._updateScreen(this._getHomeScreenHTML(owner));
        });

        // Добавляем async перед параметром (e)

        html.addEventListener('click', async (e) => {

            const target = e.target as HTMLElement;
            const owner = ActorService.getCurrentOwner();
            if (!owner) return;

            const appBtn = target.closest('.phone-app-icon') as HTMLElement;
            if (appBtn) {
                const appType = appBtn.dataset.app;
                if (appType === 'messenger') {
                    this._updateScreen(this._getMessengerListHTML(owner));
                } else if (appType === 'contacts') {
                    this._updateScreen(this._getContactsListHTML(owner));
                } else if (appType === 'settings') {
                    this._updateScreen(this._getSettingsHTML(owner));
                }
                return;
            }

            // Открыть экран импорта со сцены

            if (target.closest('#open-import-contact-btn')) {
                this._updateScreen(this._getImportContactHTML(owner));
                return;
            }

            // Импорт персонажа со сцены
            const importItem = target.closest('.import-actor-item') as HTMLElement;

            if (importItem && (target.closest('.add-imported-btn') || target.classList.contains('import-actor-item'))) {
                const name = importItem.dataset.actorName;
                const avatar = importItem.dataset.actorAvatar;
                if (name && avatar) {
                    await ChatStore.addContact(owner.actorId, name, avatar);
                    this._updateScreen(this._getContactsListHTML(owner));
                }
                return;
            }

            if (target.closest('#open-add-contact-btn')) {
                this._updateScreen(this._getAddContactFormHTML());
                return;
            }

            if (target.closest('#back-to-contacts-btn')) {
                this._updateScreen(this._getContactsListHTML(owner));
                return;
            }

            if (target.closest('#save-contact-btn')) {
                await this._handleAddContactSave(owner);
                return;
            }

            const startChatBtn = target.closest('.start-chat-btn') as HTMLElement;

            if (startChatBtn) {
                const contactId = startChatBtn.dataset.contactId;
                if (contactId) {
                    this.currentContactId = contactId;
                    const actorData = ChatStore.getActorData(owner.actorId);
                    const contact = actorData.contacts.find(c => c.id === contactId);
                    if (contact) {
                        this._updateScreen(this._getChatConversationHTML(owner, contact));
                        this._scrollToBottom();
                    }
                }
                return;
            }

            const chatItem = target.closest('.chat-item') as HTMLElement;

            if (chatItem) {
                const contactId = chatItem.dataset.contactId;
                if (contactId) {
                    this.currentContactId = contactId;
                    const actorData = ChatStore.getActorData(owner.actorId);
                    const contact = actorData.contacts.find(c => c.id === contactId);
                    if (contact) {
                        this._updateScreen(this._getChatConversationHTML(owner, contact));
                        this._scrollToBottom();
                    }
                }
                return;
            }

            if (target.closest('#back-to-chats-btn')) {
                this.currentContactId = null;
                this._updateScreen(this._getMessengerListHTML(owner));
                return;
            }

            if (target.closest('#send-msg-btn')) {
                await this._handleSendMessage();
            }

            // Удаление контакта

            const deleteBtn = target.closest('.delete-contact-btn') as HTMLElement;
            if (deleteBtn) {
                e.stopPropagation(); // Чтобы не срабатывал клик по самому контакту
                const contactId = deleteBtn.dataset.contactId;
                const contactName = deleteBtn.dataset.contactName || "контакт";

                if (contactId) {
                    // Используем стандартное окно подтверждения Foundry
                    const confirm = await Dialog.confirm({
                        title: "Удаление контакта",
                        content: `<p>Вы уверены, что хотите удалить <b>${contactName}</b> из записной книжки?</p>`,
                        yes: () => true,
                        no: () => false,
                        defaultYes: false
                    });

                    if (confirm) {
                        await ChatStore.removeContact(owner.actorId, contactId);
                        this._updateScreen(this._getContactsListHTML(owner));
                    }
                }
                return;
            }
        });

        html.addEventListener('keydown', async (e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).id === 'chat-message-input') {
                await this._handleSendMessage();
            }
        });

        html.addEventListener('change', (e) => {
            const target = e.target as HTMLElement;

            if (target.id === 'phone-font-select') {
                const fontValue = (target as HTMLSelectElement).value;
                ActorService.setFont(fontValue);
                return;
            }

            if (target.id === 'gm-switch-actor-select') {
                const select = target as HTMLSelectElement;
                ActorService.setGMSelectedActor(select.value || null);
                const newOwner = ActorService.getCurrentOwner();

                if (newOwner) {
                    this._updateScreen(this._getSettingsHTML(newOwner));
                }
            }
        });
    }

    private async _handleSendMessage(): Promise<void> {

        const owner = ActorService.getCurrentOwner();
        if (!this.currentContactId || !owner) return;
        const input = document.getElementById('chat-message-input') as HTMLInputElement;
        if (!input || !input.value.trim()) return;
        const text = input.value;
        input.value = "";

        // Отправка сохраняет сообщение именно владельцу открытого в данный момент телефона!

        await ChatStore.sendMessage(owner.actorId, this.currentContactId, text, false);

        const actorData = ChatStore.getActorData(owner.actorId);
        const contact = actorData.contacts.find(c => c.id === this.currentContactId);
        if (contact) {
            this._updateScreen(this._getChatConversationHTML(owner, contact));
            this._scrollToBottom();
        }
    }

    private _scrollToBottom(): void {
        setTimeout(() => {
            const container = document.getElementById('messages-container');
            if (container) container.scrollTop = container.scrollHeight;
        }, 50);
    }

    private _updateScreen(htmlContent: string): void {

        const screen = document.getElementById('phone-screen');
        if (screen) {
            screen.innerHTML = htmlContent;
        }
    }

    private _getCurrentTime(): string {
        return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

   private _getContactsListHTML(owner: PhoneOwner): string {

        const actorData = ChatStore.getActorData(owner.actorId);
        const contacts = actorData.contacts;
        const isGMViewOnly = (game as any).user.isGM && owner.actorId !== "gm-admin";

      const items = contacts.map(c => `
            <div class="contact-item" data-contact-id="${c.id}">
                <img class="contact-avatar" src="${c.avatar}" alt="${c.name}">
                <div class="contact-info">
                    <span class="contact-name">${c.name}</span>
                    <span class="contact-phone" style="display:block; font-size:11px; color:#888;">${c.phone || ''}</span>
                </div>

                <div class="contact-actions" style="display: flex; gap: 6px;">
                    <button class="start-chat-btn" data-contact-id="${c.id}" title="Написать">
                        <i class="fa-solid fa-comment-dots"></i>
                    </button>

                    ${!isGMViewOnly ? `
                        <button class="delete-contact-btn" data-contact-id="${c.id}" data-contact-name="${c.name}" title="Удалить" style="background: rgba(255, 50, 50, 0.2); color: #ff5555; border: none; width: 32px; height: 32px; border-radius: 50%; cursor: pointer;">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    ` : ''}
                </div>
            </div>
        `).join("");



        const actionsHTML = !isGMViewOnly ? `

            <div class="contacts-header-actions">
                <button id="open-import-contact-btn" class="add-contact-header-btn" title="Добавить со сцены">
                    <i class="fa-solid fa-users"></i>
                </button>

                <button id="open-add-contact-btn" class="add-contact-header-btn" title="Новый контакт">
                    <i class="fa-solid fa-user-plus"></i>
                </button>
            </div>
        ` : '';
        return `

            <div class="contacts-app">
                <div class="app-header contacts-header">
                    <h2>Контакты</h2>
                    ${actionsHTML}
                </div>

                <div class="contacts-list">
                    ${items.length > 0 ? items : '<p class="empty-contacts">Записная книжка пуста</p>'}
                </div>
            </div>
        `;
    }

    private _getAddContactFormHTML(): string {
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



   private async _handleAddContactSave(owner: PhoneOwner): Promise<void> {

        const nameInput = document.getElementById('new-contact-name') as HTMLInputElement;
        const phoneInput = document.getElementById('new-contact-phone') as HTMLInputElement;
        const avatarInput = document.getElementById('new-contact-avatar') as HTMLInputElement;
        const noteInput = document.getElementById('new-contact-note') as HTMLTextAreaElement;

        if (!nameInput || !nameInput.value.trim()) {
            ui.notifications?.warn("Введите имя контакта!");
            return;
        }

        const name = nameInput.value.trim();
        const phone = phoneInput?.value.trim();
        const avatar = avatarInput?.value.trim() || "icons/svg/mystery-man.svg";
        const note = noteInput?.value.trim();

        await ChatStore.addContact(owner.actorId, name, avatar, phone, note);

        // Возвращаемся к списку контактов
        this._updateScreen(this._getContactsListHTML(owner));
    }

    private _getImportContactHTML(owner: PhoneOwner): string {

        const sceneActors = ActorService.getSceneActors(owner.actorId);
        const items = sceneActors.map(a => `
            <div class="import-actor-item" data-actor-id="${a.id}" data-actor-name="${a.name}" data-actor-avatar="${a.avatar}">
                <img class="contact-avatar" src="${a.avatar}" alt="${a.name}">
                <div class="contact-info">
                    <span class="contact-name">${a.name}</span>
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
                    ${items.length > 0 ? items : '<p class="empty-contacts">На текущей сцене нет других персонажей</p>'}
                </div>
            </div>
        `;
    }

} 
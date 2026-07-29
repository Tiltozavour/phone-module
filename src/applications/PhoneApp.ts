/// <reference types="@league-of-foundry-developers/foundry-vtt-types" />

import { ActorService, PhoneOwner } from "../services/ActorService";
import { ChatStore, Contact } from "../services/ChatStore";

export class PhoneApp extends foundry.applications.api.ApplicationV2 {
    private currentContactId: string | null = null;
    private npcInboxContext: { playerActorId: string; npcId: string } | null = null;
    private editContactContext: string | null = null;
    private currentScreen: 'home' | 'messenger' | 'contacts' | 'settings' | 'gm-compose' | 'npc-inbox' = 'home';
    private activeCall: {
        callId: string;
        role: 'caller' | 'callee';
        otherName: string;
        otherAvatar: string;
        otherPhone?: string; // нужен, чтобы записать пропущенный звонок в правильный контакт
        status: 'ringing' | 'connected';
        connectedAt?: number;
        npcContextName?: string; // для ГМа: "для НПС Аза" — уточнение, кому звонят
    } | null = null;
    private clockTickHandle: number | null = null;
    private callTimerHandle: number | null = null;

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
        const theme = ActorService.getPhoneTheme();
        phoneContainer.className = `phone-wrapper phone-theme-${theme}`;
        phoneContainer.style.setProperty('--phone-font', ActorService.getFont());

        if (!owner) {
            phoneContainer.innerHTML = `
                <div class="phone-screen" style="display:flex; align-items:center; justify-content:center; text-align:center; padding:20px;">
                    <p style="color:#aaa;">У вас нет привязанного персонажа или выберите токен на карте.</p>
                </div>
            `;
            return phoneContainer;
        }

        const screenContent = await this._computeCurrentScreenContent(owner);

        phoneContainer.innerHTML = `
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
                ${screenContent}
            </div>

            <div class="phone-nav-bar">
                ${(theme === 'buttons' || theme === 'buttons-black') ? `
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
                ` : `<button class="phone-home-btn" id="phone-home-btn" title="Home"></button>`}
            </div>
        `;

        this._attachEventListeners(phoneContainer);
        this._setupDragHandle(phoneContainer);
        return phoneContainer;
    }

    /**
     * Foundry обычно даёт перетаскивать окно за стандартный заголовок (.window-header),
     * но он специально скрыт в CSS ради вида корпуса телефона. Поэтому тащим сами —
     * за верхнюю строку статус-бара (где часы и значки сети/batarei), она не участвует
     * в других действиях, так что конфликтов с кликами не будет.
     */
    private _setupDragHandle(container: HTMLElement): void {
        const handle = container.querySelector('.phone-status-bar') as HTMLElement | null;
        if (!handle) return;

        handle.style.cursor = 'grab';
        (handle.style as any).touchAction = 'none';

        let dragging = false;
        let startX = 0;
        let startY = 0;
        let startLeft = 0;
        let startTop = 0;

        const onPointerMove = (e: PointerEvent) => {
            if (!dragging) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            (this as any).setPosition({ left: startLeft + dx, top: startTop + dy });
        };

        const onPointerUp = () => {
            dragging = false;
            handle.style.cursor = 'grab';
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', onPointerUp);
        };

        handle.addEventListener('pointerdown', (e: PointerEvent) => {
            if ((e.target as HTMLElement)?.closest('#phone-close-btn')) return; // не тащим окно, если жмут на крестик
            dragging = true;
            handle.style.cursor = 'grabbing';
            startX = e.clientX;
            startY = e.clientY;
            const pos = (this as any).position || {};
            startLeft = typeof pos.left === 'number' ? pos.left : 0;
            startTop = typeof pos.top === 'number' ? pos.top : 0;
            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', onPointerUp);
            e.preventDefault();
        });
    }

    protected override _onRender(context: Record<string, unknown>, options: Record<string, unknown>): void {
        // Если после обновления мы всё ещё в открытом чате — прокручиваем его вниз,
        // как при обычной отправке сообщения.
        if (this.currentContactId) {
            this._scrollToBottom();
        }

        // Часы должны идти сами по себе, а не только когда что-то извне вызывает обновление
        if (this.clockTickHandle === null) {
            this.clockTickHandle = window.setInterval(() => {
                const statusTimeEl = document.querySelector('.phone-status-bar .phone-time');
                if (statusTimeEl) statusTimeEl.textContent = this._getCurrentTime();

                const bigTimeEl = document.querySelector('.phone-big-time');
                if (bigTimeEl) bigTimeEl.textContent = this._getCurrentTime();
            }, 15000);
        }
    }

    protected override _replaceHTML(
        result: HTMLElement,
        content: HTMLElement,
        options: Record<string, unknown>
    ): void {
        content.replaceChildren(result);
    }

    private _getCurrentTime(): string {
        const now = new Date();
        const fakeHour = (game as any).settings?.get("phone-module", "fakeHour");
        const hours = String(
            typeof fakeHour === "number" && fakeHour !== null ? fakeHour : now.getHours()
        ).padStart(2, '0');
        const minutes = String(now.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    private _getCurrentDate(): string {
        const fakeDate = (game as any).settings?.get("phone-module", "fakeDate");
        return fakeDate && fakeDate.trim() ? fakeDate.trim() : "";
    }

    private _updateScreen(htmlContent: string): void {
        const screen = document.getElementById("phone-screen");
        if (screen) {
            screen.innerHTML = htmlContent;
        }
    }

    /** Строит HTML для того экрана, который сейчас должен быть открыт (чат, инбокс НПС, список и т.д.) */
    private async _computeCurrentScreenContent(owner: PhoneOwner): Promise<string> {
        if (this.activeCall) {
            return this._getCallScreenHTML();
        }

        if (this.currentContactId) {
            const actorData = ChatStore.getActorData(owner.actorId);
            const contact = actorData.contacts.find(c => c.id === this.currentContactId);
            if (contact) {
                if (contact.unreadCount) {
                    contact.unreadCount = 0;
                    await ChatStore.saveActorData(owner.actorId, actorData);
                }
                return this._getChatConversationHTML(owner, contact);
            }
            return this._getHomeScreenHTML(owner);
        }

        if (this.npcInboxContext) {
            return this._getNpcInboxThreadHTML(this.npcInboxContext.playerActorId, this.npcInboxContext.npcId);
        }

        switch (this.currentScreen) {
            case 'messenger': return this._getMessengerListHTML(owner);
            case 'contacts': return this._getContactsListHTML(owner);
            case 'settings': return this._getSettingsHTML(owner);
            case 'gm-compose': return this._getGmComposeHTML(owner);
            case 'npc-inbox': return this._getNpcInboxListHTML();
            default: return this._getHomeScreenHTML(owner);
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
    public async refreshCurrentScreen(sourceActorId?: string, sourceIsGmUser?: boolean): Promise<void> {
        const owner = ActorService.getCurrentOwner();
        if (!owner) return;

        if (sourceActorId !== undefined) {
            const relevant = sourceActorId === owner.actorId
                || this.activeCall !== null
                || ((game as any).user?.isGM && (this.currentScreen === 'npc-inbox' || this.currentScreen === 'gm-compose'));
            if (!relevant) return;
        } else if (sourceIsGmUser !== undefined) {
            // Флаг какого-то ПОЛЬЗОВАТЕЛЯ (не актёра) — это либо справочник НПС/личные контакты
            // ГМа (если sourceIsGmUser=true), либо чей-то личный (например, шрифт) флаг игрока.
            // Первое касается только экранов самого ГМа, второе не касается вообще никого.
            if (!sourceIsGmUser || !(game as any).user?.isGM) return;
        }

        // Сохраняем то, что человек уже успел напечатать, но ещё не отправил — иначе
        // перерисовка экрана стирала бы набранный текст на середине слова.
        const draftInput = (document.getElementById('chat-message-input') as HTMLInputElement | null)
            || (document.getElementById('npc-inbox-input') as HTMLInputElement | null);
        const draftValue = draftInput?.value || '';
        const hadFocus = draftInput === document.activeElement;

        const content = await this._computeCurrentScreenContent(owner);
        this._updateScreen(content);

        // Часы в самой верхней строке (статус-бар) не входят в #phone-screen и поэтому не
        // обновляются вместе с остальным экраном — синхронизируем их отдельно, иначе они
        // расходятся с часами на главном экране.
        const statusTimeEl = document.querySelector('.phone-status-bar .phone-time');
        if (statusTimeEl) statusTimeEl.textContent = this._getCurrentTime();

        if (draftValue) {
            const newInput = (document.getElementById('chat-message-input') as HTMLInputElement | null)
                || (document.getElementById('npc-inbox-input') as HTMLInputElement | null);
            if (newInput) {
                newInput.value = draftValue;
                if (hadFocus) newInput.focus();
            }
        }

        if (this.currentContactId || this.npcInboxContext) {
            this._scrollToBottom();
        }
    }

    private _scrollToBottom(): void {
        const container = document.getElementById("messages-container");
        if (container) {
            container.scrollTop = container.scrollHeight;
        }
    }

    private _getHomeScreenHTML(owner: PhoneOwner): string {
        const actorData = ChatStore.getActorData(owner.actorId);
        const totalUnread = actorData.contacts.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
        const isGM = (game as any).user?.isGM;
        const pendingNpcReplies = isGM ? this._collectNpcThreads().filter(t => t.unread).length : 0;
        const theme = ActorService.getPhoneTheme();

        const clockBlock = `
            <div class="phone-clock-widget">
                <h1 class="phone-big-time">${this._getCurrentTime()}</h1>
                ${this._getCurrentDate() ? `<p class="phone-date">${this._getCurrentDate()}</p>` : ''}
                ${isGM ? `<p class="phone-date" style="opacity: 0.6; font-size: 11px;">${owner.name}</p>` : ''}
            </div>
        `;

        // Приложения остаются ярлыками (сеткой иконок) во всех темах, включая
        // "Кнопочный телефон" — там теперь отличается только физическое "железо"
        // (D-pad, кнопки, клавиатура), а не раскладка самих приложений.

        return `
            <div class="phone-home-screen">
                ${clockBlock}

                <div class="phone-app-grid">
                    <button class="phone-app-icon" data-app="messenger" style="position: relative;">
                        <div class="icon-bg messenger-bg">
                            <i class="fa-solid fa-comment-dots"></i>
                            ${totalUnread ? `<span class="unread-badge" style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px;">${totalUnread}</span>` : ''}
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

                    ${isGM ? `
                    <button class="phone-app-icon" data-app="gm-compose">
                        <div class="icon-bg" style="background: linear-gradient(135deg, #f59e0b, #d97706);">
                            <i class="fa-solid fa-mask"></i>
                        </div>
                        <span>От НПС</span>
                    </button>
                    <button class="phone-app-icon" data-app="npc-inbox" style="position: relative;">
                        <div class="icon-bg" style="background: linear-gradient(135deg, #10b981, #059669);">
                            <i class="fa-solid fa-inbox"></i>
                            ${pendingNpcReplies ? `<span class="unread-badge" style="position: absolute; top: -4px; right: -4px; background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 4px;">${pendingNpcReplies}</span>` : ''}
                        </div>
                        <span>Ответы НПС</span>
                    </button>
                    ` : ''}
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
    private _getGmComposeHTML(owner: PhoneOwner, npcId?: string, targetActorId?: string): string {
        const globalNPCs = ChatStore.getGlobalNPCList();
        const players = ActorService.getPlayerActors();

        if (globalNPCs.length === 0) {
            return `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Пока нет ни одного зарегистрированного НПС. Добавьте контакт с галочкой "Это НПС" в Контактах — он появится здесь.</p>
                </div>
            `;
        }

        if (players.length === 0) {
            return `
                <div class="gm-compose-screen" style="padding: 16px;">
                    <div class="app-header" style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
                        <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                        <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                    </div>
                    <p style="color: #aaa; font-size: 12px;">Не найдено ни одного персонажа игрока (hasPlayerOwner). Проверьте, что персонажи назначены игрокам.</p>
                </div>
            `;
        }

        const selectedNpcId = npcId || globalNPCs[0]?.id;
        const selectedTargetId = targetActorId || players[0]?.id;

        let historyHTML = '<p style="color: #888; font-size: 11px; margin: 0;">Нет истории переписки с этим игроком от лица этого НПС.</p>';
        if (selectedNpcId && selectedTargetId) {
            const npc = globalNPCs.find((n: any) => n.id === selectedNpcId);
            const data = ChatStore.getActorData(selectedTargetId);
            const contact = npc ? data.contacts.find(c => ChatStore.normalizePhone(c.phone) === ChatStore.normalizePhone(npc.phone)) : undefined;
            const messages = contact ? (data.messages[contact.id] || []) : [];

            if (messages.length) {
                // С точки зрения игрока: isIncoming:false — это ОН написал (показываем слева,
                // как чужую реплику для нас), isIncoming:true — это НПС уже отвечал (справа, наше)
                historyHTML = messages.map(m => `
                    <div style="max-width: 80%; margin: 3px 0; padding: 5px 9px; border-radius: 10px; font-size: 11px; align-self: ${m.isIncoming ? 'flex-end' : 'flex-start'}; background: ${m.isIncoming ? '#2563eb' : '#3f3f46'}; color: #fff;">
                        ${m.text}
                        <div style="font-size: 8px; opacity: 0.6; margin-top: 2px;">${m.timestamp}</div>
                    </div>
                `).join('');
            }
        }

        return `
            <div class="gm-compose-screen" style="padding: 16px; display: flex; flex-direction: column; gap: 10px;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px;">
                    <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">Отправить от НПС</h3>
                </div>

                <label style="font-size: 11px; color: #aaa;">От лица кого:</label>
                <select id="gm-compose-npc" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${globalNPCs.map((npc: any) => `<option value="${npc.id}" ${npc.id === selectedNpcId ? 'selected' : ''}>${npc.name} (${npc.phone || 'без №'})</option>`).join('')}
                </select>

                <label style="font-size: 11px; color: #aaa;">Кому (игрок):</label>
                <select id="gm-compose-target" style="background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 8px; padding: 8px;">
                    ${players.map((p: any) => `<option value="${p.id}" ${p.id === selectedTargetId ? 'selected' : ''}>${p.name}</option>`).join('')}
                </select>

                <label style="font-size: 11px; color: #aaa;">История переписки:</label>
                <div id="gm-compose-history" style="max-height: 140px; overflow-y: auto; display: flex; flex-direction: column; background: #18181b; border: 1px solid #3f3f46; border-radius: 8px; padding: 8px;">
                    ${historyHTML}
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
    private _collectNpcThreads(): Array<{ playerActorId: string; playerName: string; npc: any; contact: Contact; needsReply: boolean; unread: boolean; lastMessageId?: string }> {
        const players = ActorService.getPlayerActors();
        const npcs = ChatStore.getGlobalNPCList();
        const seenMap = ChatStore.getNpcInboxSeenMap();
        const threads: Array<{ playerActorId: string; playerName: string; npc: any; contact: Contact; needsReply: boolean; unread: boolean; lastMessageId?: string }> = [];

        for (const player of players) {
            const data = ChatStore.getActorData(player.id);
            for (const npc of npcs) {
                const contact = data.contacts.find(c => ChatStore.normalizePhone(c.phone) === ChatStore.normalizePhone(npc.phone));
                if (contact) {
                    const messages = data.messages[contact.id] || [];
                    const lastMessage = messages[messages.length - 1];
                    // Последнее сообщение отправил игрок (isIncoming: false в ЕГО данных) —
                    // значит, Мастер ещё не ответил на него. Это про "нужен ответ", а не про
                    // "прочитано" — используется только для рамки в списке, не для счётчика.
                    const needsReply = !!lastMessage && !lastMessage.isIncoming;
                    // А это про реальное прочтение Мастером — именно оно должно гасить значок
                    const threadKey = `${player.id}__${npc.id}`;
                    const unread = !!lastMessage && seenMap[threadKey] !== lastMessage.id;
                    threads.push({ playerActorId: player.id, playerName: player.name, npc, contact, needsReply, unread, lastMessageId: lastMessage?.id });
                }
            }
        }

        return threads;
    }

    /**
     * Экран "Ответы НПС" — собирает переписки всех игроков с безактёрными НПС Мастера.
     * Для этого не нужно никаких особых прав: Мастер и так может прочитать данные
     * любого актёра, поэтому это просто чтение "напрямую", без пересылок и общих флагов.
     */
    private _getNpcInboxListHTML(): string {
        const threads = this._collectNpcThreads();

        const items = threads.map(t => `
            <div class="npc-inbox-item" data-player-id="${t.playerActorId}" data-npc-id="${t.npc.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer; ${t.needsReply ? 'border-left: 3px solid #ef4444; background: rgba(239,68,68,0.08);' : ''}">
                <img src="${t.npc.avatar}" alt="${t.npc.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div style="flex: 1; overflow: hidden;">
                    <span style="font-weight: 600; color: #fff; font-size: 13px;">${t.playerName} ↔ ${t.npc.name}</span>
                    <p style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${t.contact.lastMessage || 'Нет сообщений'}</p>
                </div>
                ${t.unread ? `<span class="unread-badge" style="background: #ef4444; color: #fff; font-size: 9px; font-weight: 700; padding: 2px 6px; border-radius: 9px;">новое</span>` : ''}
            </div>
        `).join('');

        return `
            <div class="npc-inbox-screen">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-home-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">Ответы НПС</h3>
                </div>
                <div class="npc-inbox-list">
                    ${items || '<p style="color: #888; font-size: 12px; padding: 16px;">Пока никто из игроков не писал вашим НПС.</p>'}
                </div>
            </div>
        `;
    }

    /** Конкретная переписка "игрок ↔ НПС", открытая из "Ответы НПС" */
    private _getNpcInboxThreadHTML(playerActorId: string, npcId: string): string {
        const npc = ChatStore.getGlobalNPCList().find((n: any) => n.id === npcId);
        const player = ActorService.getPlayerActors().find(p => p.id === playerActorId);
        const data = ChatStore.getActorData(playerActorId);
        const contact = npc ? data.contacts.find(c => ChatStore.normalizePhone(c.phone) === ChatStore.normalizePhone(npc.phone)) : undefined;
        const messages = contact ? (data.messages[contact.id] || []) : [];

        // Отмечаем эту переписку прочитанной прямо сейчас, раз мы её показываем на экране —
        // именно это должно гасить значок непрочитанного, а не факт отправки ответа
        const lastMessage = messages[messages.length - 1];
        if (lastMessage) {
            ChatStore.markNpcInboxSeen(`${playerActorId}__${npcId}`, lastMessage.id);
        }

        // Смотрим на переписку с точки зрения Мастера: то, что игрок отправил (isIncoming: false
        // в его данных) — это ЧУЖАЯ реплика для нас, показываем слева. То, что НПС когда-то уже
        // ответил (isIncoming: true) — это НАША реплика, показываем справа. То есть стороны
        // визуально зеркалятся относительно того, как их видит сам игрок — это ожидаемо и верно.
        const messagesHTML = messages.map(m => `
            <div class="message-bubble ${m.isIncoming ? 'outgoing' : 'incoming'}" style="max-width: 75%; margin: 4px 8px; padding: 6px 10px; border-radius: 12px; font-size: 12px; ${m.isIncoming ? 'align-self: flex-end; background: #2563eb; color: #fff;' : 'align-self: flex-start; background: #27272a; color: #fff;'}">
                ${m.deleted ? '<em style="opacity: 0.6;">Сообщение удалено</em>' : m.text}
                <div style="font-size: 9px; opacity: 0.6; margin-top: 2px;">${m.timestamp}${m.edited && !m.deleted ? ' · изменено' : ''}</div>
            </div>
        `).join('');

        return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header" style="display: flex; align-items: center; gap: 10px; padding: 10px 12px;">
                    <button id="back-to-npc-inbox-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0; font-size: 14px;">${player?.name || '?'} ↔ ${npc?.name || '?'}</h3>
                </div>
                <div class="messages-container" id="messages-container" style="flex: 1; display: flex; flex-direction: column; overflow-y: auto; padding: 8px 0;">
                    ${messagesHTML}
                </div>
                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px;">
                    <input type="text" id="npc-inbox-input" placeholder="Ответить как ${npc?.name || 'НПС'}..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="npc-inbox-send-btn" style="background: #2563eb; border: none; color: #fff; border-radius: 50%; width: 32px; height: 32px;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
    }

    private async _handleNpcInboxSend(playerActorId: string, npcId: string): Promise<void> {
        const npc = ChatStore.getGlobalNPCList().find((n: any) => n.id === npcId);
        const input = document.getElementById("npc-inbox-input") as HTMLInputElement | null;
        if (!npc || !input || !input.value.trim()) return;

        const text = input.value.trim();
        input.value = "";

        // ГМ всегда может писать напрямую в данные любого актёра — это простая прямая запись,
        // без пересылок и общих флагов, поэтому она не зависит от того, какие права выданы игрокам
        await ChatStore.sendNPCMessage(playerActorId, npc.id, npc.name, text, npc.avatar, npc.phone);

        (game as any).socket.emit(`module.${ChatStore.MODULE_ID}`, {
            type: "NEW_MESSAGE",
            payload: { targetActorId: playerActorId, senderName: npc.name, text }
        });

        this._updateScreen(this._getNpcInboxThreadHTML(playerActorId, npcId));
    }

    /** Экран звонка — рендерится вместо чего угодно другого, пока activeCall не пуст */
    private async _doAcceptCall(owner: PhoneOwner): Promise<void> {
        if (!this.activeCall) return;
        this.activeCall.status = 'connected';
        this.activeCall.connectedAt = Date.now();
        this._startCallTimer();
        await ChatStore.sendCallSignal(owner.actorId, {
            callId: this.activeCall.callId,
            type: 'response',
            timestamp: Date.now(),
            accepted: true
        } as any);
        this._updateScreen(this._getCallScreenHTML());
    }

    /** Записать пропущенный звонок себе в переписку — вызывается, только когда МЫ и есть
     * та сторона, что не поговорила: либо сами отклонили, либо звонок сорвался, пока мы
     * ещё не ответили. */
    private async _logMissedCall(owner: PhoneOwner): Promise<void> {
        if (!this.activeCall?.otherPhone) return;
        await ChatStore.logMissedCall(owner.actorId, this.activeCall.otherName, this.activeCall.otherAvatar, this.activeCall.otherPhone);
    }

    private async _doDeclineCall(owner: PhoneOwner): Promise<void> {
        if (!this.activeCall) return;
        await ChatStore.sendCallSignal(owner.actorId, {
            callId: this.activeCall.callId,
            type: 'response',
            timestamp: Date.now(),
            accepted: false
        } as any);
        await this._logMissedCall(owner);
        await this._clearActiveCallAndRefresh();
    }

    private async _doEndOrCancelCall(owner: PhoneOwner): Promise<void> {
        if (!this.activeCall) return;

        const wasConnected = this.activeCall.status === 'connected';
        const duration = this.activeCall.connectedAt ? Math.floor((Date.now() - this.activeCall.connectedAt) / 1000) : 0;
        const otherName = this.activeCall.otherName;
        const otherAvatar = this.activeCall.otherAvatar;
        const otherPhone = this.activeCall.otherPhone;

        await ChatStore.sendCallSignal(owner.actorId, {
            callId: this.activeCall.callId,
            type: 'end',
            timestamp: Date.now()
        } as any);

        if (wasConnected && otherPhone) {
            const mm = String(Math.floor(duration / 60)).padStart(2, '0');
            const ss = String(duration % 60).padStart(2, '0');
            await ChatStore.logCallEvent(owner.actorId, otherName, otherAvatar, otherPhone, `📞 Звонок завершён (${mm}:${ss})`, false);
        }

        await this._clearActiveCallAndRefresh();
    }

    private _getCallScreenHTML(): string {
        const call = this.activeCall;
        if (!call) return '';

        if (call.status === 'connected') {
            return `
                <div class="call-screen" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center;">
                    <img src="${call.otherAvatar}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; margin-bottom: 16px; border: 2px solid #22c55e;">
                    <h2 style="margin: 0 0 4px 0; color: #fff;">${call.otherName}</h2>
                    <p style="color: #888; font-size: 12px; margin: 0 0 20px 0;">Идёт разговор</p>
                    <div id="call-timer" style="font-size: 20px; color: #22c55e; font-weight: 600; margin-bottom: 30px;">00:00</div>
                    <button id="end-call-btn" style="background: #ef4444; color: #fff; border: none; border-radius: 50%; width: 56px; height: 56px; font-size: 20px; cursor: pointer;">
                        <i class="fa-solid fa-phone-slash"></i>
                    </button>
                </div>
            `;
        }

        // status === 'ringing'
        if (call.role === 'caller') {
            return `
                <div class="call-screen" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center;">
                    <img src="${call.otherAvatar}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; margin-bottom: 16px; animation: callPulse 1.5s infinite;">
                    <h2 style="margin: 0 0 4px 0; color: #fff;">${call.otherName}</h2>
                    <p style="color: #888; font-size: 12px; margin: 0 0 30px 0;">Идёт вызов...</p>
                    <button id="cancel-call-btn" style="background: #ef4444; color: #fff; border: none; border-radius: 50%; width: 56px; height: 56px; font-size: 20px; cursor: pointer;">
                        <i class="fa-solid fa-phone-slash"></i>
                    </button>
                </div>
            `;
        }

        // role === 'callee', ringing — входящий звонок
        return `
            <div class="call-screen" style="display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100%; padding: 20px; text-align: center;">
                <img src="${call.otherAvatar}" style="width: 90px; height: 90px; border-radius: 50%; object-fit: cover; margin-bottom: 16px; animation: callPulse 1.5s infinite;">
                <h2 style="margin: 0 0 4px 0; color: #fff;">Звонок от ${call.otherName}${call.npcContextName ? ` (${call.npcContextName})` : ''}</h2>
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
        `;
    }

    private _startCallTimer(): void {
        this._stopCallTimer();
        this.callTimerHandle = window.setInterval(() => {
            const el = document.getElementById('call-timer');
            if (el && this.activeCall?.connectedAt) {
                const elapsed = Math.floor((Date.now() - this.activeCall.connectedAt) / 1000);
                const mm = String(Math.floor(elapsed / 60)).padStart(2, '0');
                const ss = String(elapsed % 60).padStart(2, '0');
                el.textContent = `${mm}:${ss}`;
            }
        }, 1000);
    }

    private _stopCallTimer(): void {
        if (this.callTimerHandle !== null) {
            window.clearInterval(this.callTimerHandle);
            this.callTimerHandle = null;
        }
    }

    private async _clearActiveCallAndRefresh(): Promise<void> {
        this._stopCallTimer();
        this.activeCall = null;
        this.refreshCurrentScreen();
    }

    /** Инициировать звонок контакту из книжки контактов */
    private async _handleInitiateCall(contact: Contact, owner: PhoneOwner): Promise<void> {
        if (!contact.phone) {
            ui.notifications?.warn("У этого контакта не указан номер телефона — звонок невозможен.");
            return;
        }

        const identity = ChatStore.resolveIdentityByPhone(contact.phone);
        if (!identity) {
            ui.notifications?.warn(`Не удалось найти владельца номера ${contact.phone}.`);
            return;
        }

        const callId = `call-${Date.now()}`;
        this.activeCall = {
            callId,
            role: 'caller',
            otherName: contact.name,
            otherAvatar: contact.avatar,
            status: 'ringing'
        };
        this._updateScreen(this._getCallScreenHTML());

        const callPayload = {
            callId,
            type: 'incoming' as const,
            timestamp: Date.now(),
            callerName: owner.name,
            callerAvatar: owner.avatar,
            callerPhone: owner.phone,
            targetActorId: identity.actorId || null,
            isNpcTarget: !!identity.npcId,
            npcContextName: identity.npcId ? identity.name : undefined
        };

        await ChatStore.sendCallSignal(owner.actorId, callPayload as any);
    }

    /** Вызывается извне (из phone.ts), когда пришёл сокет-сигнал о звонке нам */
    public showIncomingCall(info: { callId: string; callerName: string; callerAvatar: string; callerPhone?: string; npcContextName?: string }): void {
        this.activeCall = {
            callId: info.callId,
            role: 'callee',
            otherName: info.callerName,
            otherAvatar: info.callerAvatar,
            otherPhone: info.callerPhone,
            status: 'ringing',
            npcContextName: info.npcContextName
        };
        this.refreshCurrentScreen();
    }

    /** Вызывается извне — ответ на наш исходящий звонок (принят/отклонён) */
    public handleCallResponse(callId: string, accepted: boolean): void {
        if (!this.activeCall || this.activeCall.callId !== callId || this.activeCall.role !== 'caller') return;

        if (accepted) {
            this.activeCall.status = 'connected';
            this.activeCall.connectedAt = Date.now();
            this._startCallTimer();
            this.refreshCurrentScreen();
        } else {
            ui.notifications?.info(`📞 ${this.activeCall.otherName} отклонил(а) звонок.`);
            const owner = ActorService.getCurrentOwner();
            if (owner && this.activeCall.otherPhone) {
                ChatStore.logCallEvent(
                    owner.actorId, this.activeCall.otherName, this.activeCall.otherAvatar,
                    this.activeCall.otherPhone, `📞 ${this.activeCall.otherName} отклонил(а) звонок`, true
                );
            }
            this._clearActiveCallAndRefresh();
        }
    }

    /** Вызывается извне — звонок завершён или сорвался с другой стороны */
    public handleCallEndedRemotely(callId: string): void {
        if (!this.activeCall || this.activeCall.callId !== callId) return;

        const wasConnected = this.activeCall.status === 'connected';
        const wasRingingAsCallee = this.activeCall.status === 'ringing' && this.activeCall.role === 'callee';
        const duration = this.activeCall.connectedAt ? Math.floor((Date.now() - this.activeCall.connectedAt) / 1000) : 0;
        const owner = ActorService.getCurrentOwner();

        if (owner && this.activeCall.otherPhone) {
            if (wasRingingAsCallee) {
                // Звонивший отменил, пока мы ещё не ответили — это пропущенный звонок у нас
                ChatStore.logMissedCall(owner.actorId, this.activeCall.otherName, this.activeCall.otherAvatar, this.activeCall.otherPhone);
            } else if (wasConnected) {
                const mm = String(Math.floor(duration / 60)).padStart(2, '0');
                const ss = String(duration % 60).padStart(2, '0');
                ChatStore.logCallEvent(
                    owner.actorId, this.activeCall.otherName, this.activeCall.otherAvatar,
                    this.activeCall.otherPhone, `📞 Звонок завершён (${mm}:${ss})`, true
                );
            }
        }

        this._clearActiveCallAndRefresh();
    }

    protected override _onClose(options: Record<string, unknown>): void {
        this._stopCallTimer();
        if (this.clockTickHandle !== null) {
            window.clearInterval(this.clockTickHandle);
            this.clockTickHandle = null;
        }
    }

    private _getSettingsHTML(owner: PhoneOwner): string {
        const isGM = (game as any).user?.isGM;
        const playerActors = isGM ? ActorService.getPlayerActors() : [];
        const currentSelectedId = ActorService.getGMSelectedActorId();
        const currentFont = ActorService.getFont();
        const theme = ActorService.getPhoneTheme();
        const availableFonts = ActorService.getAvailableFonts();

        const gmSettingsBlock = isGM ? `
            <div class="settings-group" style="margin: 8px; background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px;">
                <label style="font-size: 12px; color: #ffcc00; display: block; margin: 8px; font-weight: bold;">
                    <i class="fa-solid fa-crown"></i> Панель Мастера
                </label>
                <div style="font-size: 11px; color: #ccc; margin: 6px;">Просмотр телефона игрока:</div>
                <select id="gm-switch-actor-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px;">
                    <option value="">-- Мой телефон / Выделенный токен --</option>
                    ${playerActors.map(a => `<option value="${a.id}" ${a.id === currentSelectedId ? 'selected' : ''}>${a.name}</option>`).join('')}
                </select>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Привязка "актёра-прокладки" (данные телефона хранятся не на боевом листе,
                    а на отдельном пустом актёре — удобно, если не хотите выдавать игрокам
                    права на чужие листы персонажей):
                </div>
                <select id="proxy-link-character-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Выберите персонажа --</option>
                    ${playerActors.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}
                </select>
                <select id="proxy-link-proxy-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                    <option value="">-- Без прокладки (использовать сам лист) --</option>
                    ${ActorService.getAllActors().map(a => `<option value="${a.id}">${a.name}</option>`).join('')}
                </select>
                <button id="save-proxy-link-btn" style="width: 100%; background: #1e3a8a; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-link"></i> Сохранить привязку
                </button>

                <div style="font-size: 11px; color: #ccc; margin: 12px 6px 6px;">
                    Время и дата в сюжете (час выставляете вы, минуты всегда настоящие;
                    дата — произвольный текст, например "13 сентября, вторник"):
                </div>
                <input type="number" id="gm-fake-hour-input" min="0" max="23" placeholder="Час (0-23), пусто = реальное время"
                    value="${(game as any).settings?.get('phone-module', 'fakeHour') ?? ''}"
                    style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                <input type="text" id="gm-fake-date-input" placeholder="Дата (произвольный текст)"
                    value="${(game as any).settings?.get('phone-module', 'fakeDate') || ''}"
                    style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; padding: 4px; border-radius: 4px; margin-bottom: 4px;">
                <button id="save-fake-time-btn" style="width: 100%; background: #1e3a8a; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-clock"></i> Сохранить время/дату
                </button>

                <button id="reset-all-phone-data-btn" style="width: 100%; margin-top: 10px; background: #7f1d1d; color: #fff; border: none; padding: 6px; border-radius: 6px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-trash"></i> Очистить все данные телефонов
                </button>
            </div>
        ` : '';

        return `
            <div class="settings-app" style="color: #fff;">
                <div class="app-header" style="margin-bottom: 20px;">
                    <h2>Настройки</h2>
                </div>
                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 12px; border-radius: 10px; margin: 8px;">
                    <div style="font-size: 11px; color: #aaa;">Текущий владелец устройства:</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 4px; color: #fff;">${owner.name}</div>
                    <div style="font-size: 11px; color: #aaa; margin-top: 6px;">Ваш номер телефона:</div>
                    <div style="font-size: 14px; font-weight: 600; margin: 4px; color: #4ade80; letter-spacing: 0.5px;">${owner.phone}</div>
                </div>

                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
                    <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Шрифт интерфейса</label>
                    <select id="phone-font-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                        ${availableFonts.map(f => `<option value="${f.font}" ${f.font === currentFont ? 'selected' : ''}>${f.name}</option>`).join('')}
                    </select>
                </div>

                <div class="settings-group" style="background: rgba(255,255,255,0.05); padding: 8px; border-radius: 10px; margin: 8px;">
                    <label style="font-size: 12px; color: #aaa; display: block; margin: 8px;">Модель телефона</label>
                    <select id="phone-theme-select" style="width: 100%; background: #1a1a1a; color: #fff; border: 1px solid #444; border-radius: 6px; padding: 6px; font-size: 11px;">
                        <option value="smartphone" ${theme === 'smartphone' ? 'selected' : ''}>Смартфон</option>
                        <option value="matrix" ${theme === 'matrix' ? 'selected' : ''}>Матрица</option>
                        <option value="buttons" ${theme === 'buttons' ? 'selected' : ''}>Кнопочный телефон (серебристый)</option>
                        <option value="buttons-black" ${theme === 'buttons-black' ? 'selected' : ''}>Кнопочный телефон (чёрный)</option>
                    </select>
                    <p style="font-size: 10px; color: #888; margin: 6px 4px 2px;">Это личная настройка — у каждого игрока может быть свой стиль, не влияет на остальных.</p>
                </div>

                ${gmSettingsBlock}
            </div>
        `;
    }

    private _getMessengerListHTML(owner: PhoneOwner): string {
        const actorData = ChatStore.getActorData(owner.actorId);
        const items = actorData.contacts.map(c => `
            <div class="chat-item" data-contact-id="${c.id}" style="display: flex; align-items: center; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <img class="chat-avatar" src="${c.avatar}" alt="${c.name}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                <div class="chat-info" style="flex: 1; overflow: hidden;">
                    <div class="chat-header">
                        <span class="chat-name" style="font-weight: 600; color: #fff; font-size: 13px;">${c.name}</span>
                    </div>
                    <p class="chat-last-msg" style="font-size: 11px; color: #888; margin: 2px 0 0 0; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${c.lastMessage || 'Нет сообщений'}</p>
                </div>
                ${c.unreadCount ? `<span class="unread-badge" style="background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; min-width: 18px; height: 18px; border-radius: 9px; display: flex; align-items: center; justify-content: center; padding: 0 5px;">${c.unreadCount}</span>` : ''}
            </div>
        `).join("");

        return `
            <div class="messenger-app">
                <div class="app-header" style="padding: 10px 15px;">
                    <h2 style="margin: 0;">Чаты</h2>
                </div>
                <div class="chat-list" style="padding: 10px;">
                    ${items.length > 0 ? items : '<p style="color:#777; text-align:center; padding: 20px;">Нет активных диалогов</p>'}
                </div>
            </div>
        `;
    }

    private _getContactsListHTML(owner: PhoneOwner): string {
        const actorData = ChatStore.getActorData(owner.actorId);
        const contacts = actorData.contacts || [];

        const headerBtns = `
            <div style="display: flex; gap: 6px;">
                <button id="open-import-contact-btn" class="add-btn" title="Импорт со сцены" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-users"></i></button>
                <button id="open-add-contact-btn" class="add-btn" title="Добавить контакт" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 14px;"><i class="fa-solid fa-plus"></i></button>
            </div>
        `;

        if ((game as any).user?.isGM) {
            const playerContacts = contacts.filter(c => !c.isNPC);
            const npcContacts = contacts.filter(c => c.isNPC);

            return `
                <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                    <h2 style="margin: 0;">Контакты</h2>
                    ${headerBtns}
                </div>
                
                <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                    <div class="contacts-group-title" style="font-size: 10px; color: #888; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-user"></i> Игроки
                    </div>
                    ${playerContacts.map(c => this._renderContactItem(c)).join('')}

                    <div class="contacts-divider" style="height: 1px; background: rgba(255, 255, 255, 0.12); margin: 12px 8px;"></div>

                    <div class="contacts-group-title" style="font-size: 10px; color: #ffcc00; text-transform: uppercase; margin: 4px 8px; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> NPC / Организации
                    </div>
                    ${npcContacts.map(c => this._renderContactItem(c)).join('')}
                </div>
            `;
        }

        return `
            <div class="app-header contacts-header" style="display: flex; justify-content: space-between; align-items: center; padding: 10px 15px;">
                <h2 style="margin: 0;">Контакты</h2>
                ${headerBtns}
            </div>
            <div class="contacts-list" style="padding: 10px; overflow-y: auto; flex: 1;">
                ${contacts.map(c => this._renderContactItem(c)).join('')}
            </div>
        `;
    }

    private _renderContactItem(contact: Contact): string {
        return `
            <div class="contact-item" data-contact-id="${contact.id}" style="display: block; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05); cursor: pointer;">
                <div style="display: flex; align-items: center;">
                    <img src="${contact.avatar}" style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; margin-right: 10px;">
                    <div class="contact-info" style="flex: 1; overflow: hidden;">
                        <div class="contact-name" style="font-weight: 600; color: #fff; font-size: 13px; text-overflow: ellipsis; white-space: nowrap; overflow: hidden;">${contact.name}</div>
                        <div class="contact-phone" style="font-size: 11px; color: #888;">${contact.phone || 'Без номера'}</div>
                    </div>
                </div>
                <div style="display: flex; justify-content: flex-end; gap: 16px; margin-top: 6px;">
                    <button class="call-contact-btn" data-contact-id="${contact.id}" style="background: none; border: none; color: #22c55e; cursor: pointer; padding: 4px;"><i class="fa-solid fa-phone"></i></button>
                    <button class="start-chat-btn" data-contact-id="${contact.id}" style="background: none; border: none; color: #2563eb; cursor: pointer; padding: 4px;"><i class="fa-solid fa-comment"></i></button>
                    <button class="edit-contact-btn" data-contact-id="${contact.id}" style="background: none; border: none; color: #f59e0b; cursor: pointer; padding: 4px;"><i class="fa-solid fa-pen"></i></button>
                    <button class="delete-contact-btn" data-contact-id="${contact.id}" data-contact-name="${contact.name}" style="background: none; border: none; color: #ef4444; cursor: pointer; padding: 4px;"><i class="fa-solid fa-trash"></i></button>
                </div>
            </div>
        `;
    }

    private _getEditContactFormHTML(contact: Contact): string {
        return `
            <div class="edit-contact-screen">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-contacts-btn" class="back-btn"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0;">Изменить контакт</h3>
                </div>
                <div class="edit-contact-form" style="padding: 15px; display: flex; flex-direction: column; gap: 12px;">
                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-user"></i> Имя / Псевдоним</label>
                        <input type="text" id="edit-contact-name" value="${contact.name}" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <div class="form-group">
                        <label style="font-size: 11px; color: #aaa;"><i class="fa-solid fa-image"></i> Путь к аватарке</label>
                        <input type="text" id="edit-contact-avatar" value="${contact.avatar}" autocomplete="off" style="width: 100%; background: #222; border: 1px solid #444; color: #fff; padding: 6px; border-radius: 4px;">
                    </div>

                    <p style="font-size: 10px; color: #888; margin: 0;">Номер телефона нельзя менять здесь — он используется для доставки сообщений и звонков.</p>

                    <button id="save-edit-contact-btn" class="save-btn" style="background: #2563eb; color: #fff; border: none; padding: 8px; border-radius: 6px; cursor: pointer; margin-top: 10px;">
                        <i class="fa-solid fa-check"></i> Сохранить изменения
                    </button>
                </div>
            </div>
        `;
    }

    private _getAddContactFormHTML(): string {
        const isGM = (game as any).user?.isGM;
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

                    ${isGM ? `
                    <div class="form-group" style="display: flex; align-items: center; gap: 8px;">
                        <input type="checkbox" id="new-contact-is-npc" style="cursor: pointer;">
                        <label for="new-contact-is-npc" style="font-size: 12px; color: #ffcc00; cursor: pointer;"><i class="fa-solid fa-mask"></i> Это NPC / Организация</label>
                    </div>
                    ` : ''}

                    <button id="save-contact-btn" class="save-btn" style="background: #2563eb; color: #fff; border: none; padding: 8px; border-radius: 6px; cursor: pointer; margin-top: 10px;">
                        <i class="fa-solid fa-check"></i> Сохранить контакт
                    </button>
                </div>
            </div>
        `;
    }

    private _getChatConversationHTML(owner: PhoneOwner, contact: Contact): string {
        const actorData = ChatStore.getActorData(owner.actorId);
        const messages = actorData.messages[contact.id] || [];

        let gmSenderBar = '';
        const isDeliberateAdminView = (game as any).user?.isGM && ActorService.isCurrentOwnerFromDeliberateSelection();
        if ((game as any).user?.isGM && isDeliberateAdminView) {
            const globalNPCs = ChatStore.getGlobalNPCList();
            gmSenderBar = `
                <div class="gm-sender-bar" style="display: flex; align-items: center; gap: 8px; padding: 6px 10px; background: #111; border-top: 1px solid rgba(255,255,255,0.1);">
                    <label style="font-size: 10px; color: #ffcc00; white-space: nowrap; font-weight: bold;">
                        <i class="fa-solid fa-mask"></i> Отправить от:
                    </label>
                    <select id="gm-sender-select" style="flex: 1; background: #222; color: #fff; border: 1px solid #444; font-size: 11px; border-radius: 4px; padding: 3px 6px;">
                        <option value="owner">${owner.name} (Владелец)</option>
                        ${globalNPCs.map((npc: any) => `<option value="${npc.id}">${npc.name} (${npc.phone || 'без №'})</option>`).join('')}
                    </select>
                </div>
            `;
        }

        const messagesHTML = messages.map(m => `
            <div class="message-bubble ${m.isIncoming ? 'incoming' : 'outgoing'}" style="align-self: ${m.isIncoming ? 'flex-start' : 'flex-end'}; max-width: 75%; background: ${m.isIncoming ? '#27272a' : '#2563eb'}; color: #fff; padding: 8px 12px; border-radius: 12px; font-size: 12px; margin-bottom: 6px; position: relative;">
                <p class="message-text" style="margin: 0; ${m.deleted ? 'font-style: italic; opacity: 0.6;' : ''}">${m.deleted ? 'Сообщение удалено' : m.text}</p>
                <div style="display: flex; align-items: center; justify-content: flex-end; gap: 6px; margin-top: 4px;">
                    ${!m.isIncoming && !m.deleted ? `
                        <i class="fa-solid fa-pen edit-message-btn" data-msg-id="${m.id}" style="font-size: 9px; opacity: 0.6; cursor: pointer;"></i>
                        <i class="fa-solid fa-trash delete-message-btn" data-msg-id="${m.id}" style="font-size: 9px; opacity: 0.6; cursor: pointer;"></i>
                    ` : ''}
                    ${m.edited && !m.deleted ? `<span style="font-size: 9px; color: rgba(255,255,255,0.5); font-style: italic;">изменено</span>` : ''}
                    <span class="message-time" style="font-size: 9px; color: rgba(255,255,255,0.6);">${m.timestamp}</span>
                </div>
            </div>
        `).join("");

        return `
            <div class="chat-conversation" style="display: flex; flex-direction: column; height: 100%;">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-chats-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <img src="${contact.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                    <h3 style="margin: 0; font-size: 14px;">${contact.name}</h3>
                </div>
                
                <div class="messages-container" id="messages-container" style="flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column;">
                    ${messagesHTML}
                </div>

                ${gmSenderBar}

                <div class="chat-input-bar" style="display: flex; gap: 8px; padding: 8px; background: #18181b; border-top: 1px solid rgba(255,255,255,0.05);">
                    <input type="text" id="chat-message-input" placeholder="Сообщение..." autocomplete="off" style="flex: 1; background: #27272a; border: 1px solid #3f3f46; color: #fff; border-radius: 18px; padding: 6px 12px; font-size: 12px;">
                    <button id="send-msg-btn" style="background: #2563eb; color: #fff; border: none; border-radius: 50%; width: 32px; height: 32px; cursor: pointer;"><i class="fa-solid fa-paper-plane"></i></button>
                </div>
            </div>
        `;
    }

    private _getImportContactHTML(owner: PhoneOwner): string {
        const sceneActors = ActorService.getSceneActors(owner.actorId);
        const items = sceneActors.map(a => `
            <div class="import-actor-item" data-actor-id="${a.id}" data-actor-name="${a.name}" data-actor-avatar="${a.avatar}" data-actor-phone="${a.phone}" style="display: flex; align-items: center; justify-content: space-between; padding: 8px; border-bottom: 1px solid rgba(255,255,255,0.05);">
                <div style="display: flex; align-items: center; gap: 10px;">
                    <img src="${a.avatar}" style="width: 32px; height: 32px; border-radius: 50%; object-fit: cover;">
                    <span style="font-size: 13px; color: #fff;">${a.name}</span>
                </div>
                <button class="add-imported-btn" style="background: #2563eb; color: #fff; border: none; padding: 4px 8px; border-radius: 4px; cursor: pointer; font-size: 11px;">
                    <i class="fa-solid fa-user-plus"></i> Добавить
                </button>
            </div>
        `).join('');

        return `
            <div class="import-contacts-screen">
                <div class="app-header chat-header-nav" style="display: flex; align-items: center; gap: 10px; padding: 10px 15px;">
                    <button id="back-to-contacts-btn" class="back-btn" style="background: none; border: none; color: #fff; cursor: pointer;"><i class="fa-solid fa-chevron-left"></i></button>
                    <h3 style="margin: 0;">Импорт со сцены</h3>
                </div>
                <div class="import-list" style="padding: 10px; overflow-y: auto;">
                    ${items.length > 0 ? items : '<p style="color:#777; text-align:center; padding: 20px;">На сцене нет других персонажей</p>'}
                </div>
            </div>
        `;
    }

    private _attachEventListeners(html: HTMLElement): void {
        html.querySelector('#phone-home-btn')?.addEventListener('click', () => {
            this.currentContactId = null;
            this.npcInboxContext = null;
            this.currentScreen = 'home';
            const owner = ActorService.getCurrentOwner();
            if (owner) this._updateScreen(this._getHomeScreenHTML(owner));
        });

        html.querySelector('#phone-close-btn')?.addEventListener('click', (e) => {
            e.stopPropagation();
            this.close();
        });

        html.addEventListener('click', async (e) => {
            const target = e.target as HTMLElement;
            const owner = ActorService.getCurrentOwner();
            if (!owner) {
                return;
            }

            const appBtn = target.closest('.phone-app-icon') as HTMLElement;
            if (appBtn) {
                const appType = appBtn.dataset.app;
                this.currentContactId = null;
                this.npcInboxContext = null;
                if (appType === 'messenger') {
                    this.currentScreen = 'messenger';
                    this._updateScreen(this._getMessengerListHTML(owner));
                } else if (appType === 'contacts') {
                    this.currentScreen = 'contacts';
                    this._updateScreen(this._getContactsListHTML(owner));
                } else if (appType === 'settings') {
                    this.currentScreen = 'settings';
                    this._updateScreen(this._getSettingsHTML(owner));
                } else if (appType === 'gm-compose') {
                    this.currentScreen = 'gm-compose';
                    this._updateScreen(this._getGmComposeHTML(owner));
                } else if (appType === 'npc-inbox') {
                    this.currentScreen = 'npc-inbox';
                    this._updateScreen(this._getNpcInboxListHTML());
                }
                return;
            }

            if (target.closest('#back-to-home-btn')) {
                this.npcInboxContext = null;
                this.currentContactId = null;
                this.currentScreen = 'home';
                this._updateScreen(this._getHomeScreenHTML(owner));
                return;
            }

            if (target.closest('#back-to-npc-inbox-btn')) {
                this.npcInboxContext = null;
                this.currentScreen = 'npc-inbox';
                this._updateScreen(this._getNpcInboxListHTML());
                return;
            }

            const npcInboxItem = target.closest('.npc-inbox-item') as HTMLElement;
            if (npcInboxItem) {
                const playerActorId = npcInboxItem.dataset.playerId;
                const npcId = npcInboxItem.dataset.npcId;
                if (playerActorId && npcId) {
                    this.npcInboxContext = { playerActorId, npcId };
                    this._updateScreen(this._getNpcInboxThreadHTML(playerActorId, npcId));
                }
                return;
            }

            if (target.closest('#npc-inbox-send-btn') && this.npcInboxContext) {
                await this._handleNpcInboxSend(this.npcInboxContext.playerActorId, this.npcInboxContext.npcId);
                return;
            }

            if (target.closest('#gm-compose-send-btn')) {
                await this._handleGmComposeSend(owner);
                return;
            }

            if (target.closest('#gm-compose-call-btn')) {
                await this._handleGmComposeCall(owner);
                return;
            }

            if (target.closest('#open-import-contact-btn')) {
                this.currentScreen = 'contacts';
                this._updateScreen(this._getImportContactHTML(owner));
                return;
            }

            const importItem = target.closest('.import-actor-item') as HTMLElement;
            if (importItem && (target.closest('.add-imported-btn') || target.classList.contains('import-actor-item'))) {
                const name = importItem.dataset.actorName;
                const avatar = importItem.dataset.actorAvatar;
                const phone = importItem.dataset.actorPhone;
                if (name && avatar) {
                    // Важно: передаём настоящий номер актёра, а не даём ChatStore сгенерировать случайный —
                    // иначе доставка сообщений этому контакту не будет находить настоящего адресата.
                    await ChatStore.addContact(owner.actorId, name, avatar, phone);
                    this.currentScreen = 'contacts';
                    this._updateScreen(this._getContactsListHTML(owner));
                }
                return;
            }

            if (target.closest('#open-add-contact-btn')) {
                this.currentScreen = 'contacts';
                this._updateScreen(this._getAddContactFormHTML());
                return;
            }

            const editContactBtn = target.closest('.edit-contact-btn') as HTMLElement;
            if (editContactBtn) {
                const contactId = editContactBtn.dataset.contactId;
                if (contactId) {
                    const actorData = ChatStore.getActorData(owner.actorId);
                    const contact = actorData.contacts.find(c => c.id === contactId);
                    if (contact) {
                        this.editContactContext = contactId;
                        this.currentScreen = 'contacts';
                        this._updateScreen(this._getEditContactFormHTML(contact));
                    }
                }
                return;
            }

            if (target.closest('#save-edit-contact-btn') && this.editContactContext) {
                const nameInput = document.getElementById('edit-contact-name') as HTMLInputElement | null;
                const avatarInput = document.getElementById('edit-contact-avatar') as HTMLInputElement | null;

                await ChatStore.updateContact(owner.actorId, this.editContactContext, {
                    name: nameInput?.value,
                    avatar: avatarInput?.value
                });

                this.editContactContext = null;
                this.currentScreen = 'contacts';
                this._updateScreen(this._getContactsListHTML(owner));
                return;
            }

            if (target.closest('#back-to-contacts-btn')) {
                this.editContactContext = null;
                this.currentScreen = 'contacts';
                this._updateScreen(this._getContactsListHTML(owner));
                return;
            }

            if (target.closest('#save-contact-btn')) {
                await this._handleAddContactSave(owner);
                return;
            }

            if (target.closest('#save-proxy-link-btn')) {
                const charSelect = document.getElementById('proxy-link-character-select') as HTMLSelectElement | null;
                const proxySelect = document.getElementById('proxy-link-proxy-select') as HTMLSelectElement | null;

                if (charSelect?.value) {
                    await ActorService.setPhoneProxyActorId(charSelect.value, proxySelect?.value || null);
                    ui.notifications?.info(
                        proxySelect?.value
                            ? "Привязка сохранена — телефон этого персонажа теперь хранится на прокладке."
                            : "Привязка снята — телефон снова хранится на самом персонаже."
                    );
                } else {
                    ui.notifications?.warn("Выберите персонажа для привязки!");
                }
                return;
            }

            if (target.closest('#save-fake-time-btn')) {
                const hourInput = document.getElementById('gm-fake-hour-input') as HTMLInputElement | null;
                const dateInput = document.getElementById('gm-fake-date-input') as HTMLInputElement | null;

                const hourValue = hourInput?.value.trim();
                const hourNum = hourValue ? Math.max(0, Math.min(23, parseInt(hourValue, 10))) : null;

                await (game as any).settings.set('phone-module', 'fakeHour', hourNum);
                await (game as any).settings.set('phone-module', 'fakeDate', dateInput?.value.trim() || '');

                ui.notifications?.info("Время и дата сохранены.");
                this._updateScreen(this._getSettingsHTML(owner));
                return;
            }

            if (target.closest('#reset-all-phone-data-btn')) {
                const confirmed = await (Dialog as any).confirm({
                    title: "Очистка данных телефона",
                    content: "<p>Это удалит ВСЕ номера телефонов, контакты и переписку у всех актёров, " +
                              "а также весь список НПС и вашу личную адресную книгу. Действие необратимо. Продолжить?</p>",
                    yes: () => true,
                    no: () => false,
                    defaultYes: false
                });

                if (confirmed) {
                    await this._handleResetAllData();
                    const refreshedOwner = ActorService.getCurrentOwner();
                    if (refreshedOwner) this._updateScreen(this._getSettingsHTML(refreshedOwner));
                }
                return;
            }

            const callBtn = target.closest('.call-contact-btn') as HTMLElement;
            if (callBtn) {
                const contactId = callBtn.dataset.contactId;
                if (contactId) {
                    const actorData = ChatStore.getActorData(owner.actorId);
                    const contact = actorData.contacts.find(c => c.id === contactId);
                    if (contact) await this._handleInitiateCall(contact, owner);
                }
                return;
            }

            if (target.closest('#cancel-call-btn')) {
                await this._doEndOrCancelCall(owner);
                return;
            }

            if (target.closest('#accept-call-btn')) {
                await this._doAcceptCall(owner);
                return;
            }

            if (target.closest('#decline-call-btn')) {
                await this._doDeclineCall(owner);
                return;
            }

            if (target.closest('#end-call-btn')) {
                await this._doEndOrCancelCall(owner);
                return;
            }

            // Физическая зелёная кнопка (крестовина) — принять звонок, если сейчас именно
            // входящий вызов и ждёт ответа; в остальных случаях ничего не делает
            if (target.closest('#flip-green-btn')) {
                if (this.activeCall?.role === 'callee' && this.activeCall.status === 'ringing') {
                    await this._doAcceptCall(owner);
                }
                return;
            }

            // Физическая красная кнопка — сбросить/отклонить/завершить звонок, если он есть;
            // если звонка нет вообще — работает как обычная кнопка "Домой" (как на настоящих
            // кнопочных телефонах, где красная кнопка возвращает на главный экран)
            if (target.closest('#flip-red-btn')) {
                if (this.activeCall) {
                    if (this.activeCall.status === 'connected') {
                        await this._doEndOrCancelCall(owner);
                    } else if (this.activeCall.role === 'callee') {
                        await this._doDeclineCall(owner);
                    } else {
                        await this._doEndOrCancelCall(owner);
                    }
                } else {
                    this.currentContactId = null;
                    this.npcInboxContext = null;
                    this.currentScreen = 'home';
                    this._updateScreen(this._getHomeScreenHTML(owner));
                }
                return;
            }

            // Цифровая клавиатура кнопочного телефона — рабочая, но только когда в фокусе
            // именно поле для ввода номера (например "Номер телефона" при добавлении контакта).
            // В любом другом месте это просто декорация корпуса, как и договаривались.
            const keypadKey = target.closest('.flipphone-key') as HTMLElement;
            if (keypadKey) {
                const digit = keypadKey.dataset.digit;
                const active = document.activeElement as HTMLElement | null;
                if (digit && active && active.classList.contains('phone-number-field')) {
                    const input = active as HTMLInputElement;
                    input.value += digit;
                    input.focus();
                }
                return;
            }

            const startChatBtn = target.closest('.start-chat-btn') as HTMLElement;
            if (startChatBtn) {
                const contactId = startChatBtn.dataset.contactId;
                if (contactId) {
                    this.currentContactId = contactId;
                    this.currentScreen = 'messenger';
                    const actorData = ChatStore.getActorData(owner.actorId);
                    const contact = actorData.contacts.find(c => c.id === contactId);
                    if (contact) {
                        if (contact.unreadCount) {
                            contact.unreadCount = 0;
                            await ChatStore.saveActorData(owner.actorId, actorData);
                        }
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
                    this.currentScreen = 'messenger';
                    const actorData = ChatStore.getActorData(owner.actorId);
                    const contact = actorData.contacts.find(c => c.id === contactId);
                    if (contact) {
                        if (contact.unreadCount) {
                            contact.unreadCount = 0;
                            await ChatStore.saveActorData(owner.actorId, actorData);
                        }
                        this._updateScreen(this._getChatConversationHTML(owner, contact));
                        this._scrollToBottom();
                    }
                }
                return;
            }

            if (target.closest('#back-to-chats-btn')) {
                this.currentContactId = null;
                this.currentScreen = 'messenger';
                this._updateScreen(this._getMessengerListHTML(owner));
                return;
            }

            if (target.closest('#send-msg-btn')) {
                await this._handleSendMessage();
                return;
            }

            const editMsgBtn = target.closest('.edit-message-btn') as HTMLElement;
            if (editMsgBtn && this.currentContactId) {
                const msgId = editMsgBtn.dataset.msgId;
                const actorData = ChatStore.getActorData(owner.actorId);
                const messages = actorData.messages[this.currentContactId] || [];
                const msg = messages.find(m => m.id === msgId);
                if (msg && msgId) {
                    const newText = await (Dialog as any).prompt({
                        title: "Изменить сообщение",
                        content: `<textarea id="edit-msg-textarea" style="width:100%; min-height:70px;">${msg.text}</textarea>`,
                        callback: (html: any) => html.find('#edit-msg-textarea').val(),
                        rejectClose: false
                    });
                    if (newText && newText.trim() && newText.trim() !== msg.text) {
                        await ChatStore.editMessage(owner.actorId, this.currentContactId, msgId, newText);
                        const contact = actorData.contacts.find(c => c.id === this.currentContactId);
                        if (contact) this._updateScreen(this._getChatConversationHTML(owner, contact));
                    }
                }
                return;
            }

            const deleteMsgBtn = target.closest('.delete-message-btn') as HTMLElement;
            if (deleteMsgBtn && this.currentContactId) {
                const msgId = deleteMsgBtn.dataset.msgId;
                if (msgId) {
                    const confirmed = await (Dialog as any).confirm({
                        title: "Удалить сообщение",
                        content: "<p>Удалить это сообщение из вашей переписки? У собеседника его копия останется без изменений.</p>",
                        yes: () => true,
                        no: () => false,
                        defaultYes: false
                    });
                    if (confirmed) {
                        await ChatStore.deleteMessage(owner.actorId, this.currentContactId, msgId);
                        const actorData = ChatStore.getActorData(owner.actorId);
                        const contact = actorData.contacts.find(c => c.id === this.currentContactId);
                        if (contact) this._updateScreen(this._getChatConversationHTML(owner, contact));
                    }
                }
                return;
            }

            const deleteBtn = target.closest('.delete-contact-btn') as HTMLElement;
            if (deleteBtn) {
                e.stopPropagation();
                const contactId = deleteBtn.dataset.contactId;
                const contactName = deleteBtn.dataset.contactName || "контакт";

                if (contactId) {
                    const confirm = await (Dialog as any).confirm({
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

            if (target.id === 'phone-theme-select') {
                const themeValue = (target as HTMLSelectElement).value;
                ActorService.setPhoneTheme(themeValue);
                // "Кнопочный телефон" меняет саму разметку экранов (меню вместо сетки
                // иконок), а не только цвета — поэтому нужен полный перерендер.
                this.render(true);
                return;
            }

            if (target.id === 'gm-switch-actor-select') {
                const select = target as HTMLSelectElement;
                ActorService.setGMSelectedActor(select.value || null);
                const newOwner = ActorService.getCurrentOwner();

                if (newOwner) {
                    this._updateScreen(this._getSettingsHTML(newOwner));
                }
                return;
            }

            if (target.id === 'gm-compose-npc' || target.id === 'gm-compose-target') {
                const owner = ActorService.getCurrentOwner();
                if (!owner) return;
                const npcSelect = document.getElementById('gm-compose-npc') as HTMLSelectElement | null;
                const targetSelect = document.getElementById('gm-compose-target') as HTMLSelectElement | null;
                this._updateScreen(this._getGmComposeHTML(owner, npcSelect?.value, targetSelect?.value));
                return;
            }
        });
    }

    private async _handleResetAllData(): Promise<void> {
        let count = 0;

        const actors = (game as any).actors?.contents || [];
        for (const actor of actors) {
            if (typeof actor.getFlag !== "function") continue;
            if (actor.getFlag("phone-module", "phoneData") || actor.getFlag("phone-module", "phoneNumber")) {
                await actor.unsetFlag("phone-module", "phoneData");
                await actor.unsetFlag("phone-module", "phoneNumber");
                count++;
            }
        }

        const scenes = (game as any).scenes?.contents || [];
        for (const scene of scenes) {
            const tokens = scene.tokens?.contents || [];
            for (const token of tokens) {
                const tokenActor = token.actor;
                if (tokenActor && typeof tokenActor.getFlag === "function") {
                    if (tokenActor.getFlag("phone-module", "phoneData") || tokenActor.getFlag("phone-module", "phoneNumber")) {
                        await tokenActor.unsetFlag("phone-module", "phoneData");
                        await tokenActor.unsetFlag("phone-module", "phoneNumber");
                        count++;
                    }
                }
            }
        }

        const user = (game as any).user;
        if (user) {
            await user.unsetFlag("phone-module", "globalNPCs");
            await user.unsetFlag("phone-module", "gmAdminPhoneData");
        }

        ui.notifications?.info(`Готово! Очищено актёров: ${count}. Список НПС и адресная книга ГМа сброшены.`);
    }

    private async _handleGmComposeCall(owner: PhoneOwner): Promise<void> {
        const npcSelect = document.getElementById("gm-compose-npc") as HTMLSelectElement | null;
        const targetSelect = document.getElementById("gm-compose-target") as HTMLSelectElement | null;

        if (!npcSelect || !targetSelect || !targetSelect.value) {
            ui.notifications?.warn("Выберите НПС и игрока перед звонком!");
            return;
        }

        const npc = ChatStore.getGlobalNPCList().find((n: any) => n.id === npcSelect.value);
        const targetActorId = targetSelect.value;
        if (!npc || !targetActorId) return;

        const targetActor = (game as any).actors?.get(targetActorId);

        const callId = `call-${Date.now()}`;
        this.activeCall = {
            callId,
            role: 'caller',
            otherName: targetActor?.name || 'Игрок',
            otherAvatar: targetActor?.img || 'icons/svg/mystery-man.svg',
            status: 'ringing'
        };
        this._updateScreen(this._getCallScreenHTML());

        await ChatStore.sendCallSignal(owner.actorId, {
            callId,
            type: 'incoming',
            timestamp: Date.now(),
            callerName: npc.name,
            callerAvatar: npc.avatar,
            callerPhone: npc.phone,
            targetActorId,
            isNpcTarget: false
        } as any);
    }

    private async _handleGmComposeSend(owner: PhoneOwner): Promise<void> {
        const npcSelect = document.getElementById("gm-compose-npc") as HTMLSelectElement | null;
        const targetSelect = document.getElementById("gm-compose-target") as HTMLSelectElement | null;
        const textArea = document.getElementById("gm-compose-text") as HTMLTextAreaElement | null;

        if (!npcSelect || !targetSelect || !textArea || !textArea.value.trim()) {
            ui.notifications?.warn("Заполните сообщение перед отправкой!");
            return;
        }

        const npc = ChatStore.getGlobalNPCList().find((n: any) => n.id === npcSelect.value);
        const targetActorId = targetSelect.value;
        const text = textArea.value.trim();

        if (!npc || !targetActorId) return;

        await ChatStore.sendNPCMessage(targetActorId, npc.id, npc.name, text, npc.avatar, npc.phone);

        (game as any).socket.emit(`module.${ChatStore.MODULE_ID}`, {
            type: "NEW_MESSAGE",
            payload: { targetActorId, senderName: npc.name, text }
        });

        ui.notifications?.info(`📱 Сообщение от "${npc.name}" отправлено!`);
        this._updateScreen(this._getGmComposeHTML(owner, npcSelect.value, targetSelect.value));
    }

    private async _handleAddContactSave(owner: PhoneOwner): Promise<void> {
        const nameInput = document.getElementById('new-contact-name') as HTMLInputElement;
        const phoneInput = document.getElementById('new-contact-phone') as HTMLInputElement;
        const avatarInput = document.getElementById('new-contact-avatar') as HTMLInputElement;
        const noteInput = document.getElementById('new-contact-note') as HTMLTextAreaElement;
        const isNpcCheckbox = document.getElementById('new-contact-is-npc') as HTMLInputElement;

        if (!nameInput || !nameInput.value.trim()) {
            (ui as any).notifications?.warn("Введите имя контакта!");
            return;
        }

        const name = nameInput.value.trim();
        let phone = phoneInput?.value.trim();
        if (phone) phone = ChatStore.formatPhoneDisplay(phone);
        const avatar = avatarInput?.value.trim() || "icons/svg/mystery-man.svg";
        const note = noteInput?.value.trim();
        const isNPC = isNpcCheckbox ? isNpcCheckbox.checked : false;

        const actorData = ChatStore.getActorData(owner.actorId);
        const existingContact = actorData.contacts.find(c => c.name.toLowerCase() === name.toLowerCase());

        if (existingContact) {
            (ui as any).notifications?.info(`Контакт "${name}" уже есть в списке!`);
            this._updateScreen(this._getContactsListHTML(owner));
            return;
        }

        // ВАЖНО: если это НПС и номер не введён вручную — генерируем ОДИН номер здесь
        // и используем именно его и в локальном контакте, и в глобальном справочнике НПС.
        // Раньше addContact и registerNPC каждый генерировал СВОЙ случайный номер по отдельности,
        // из-за чего они не совпадали и доставка сообщений этому НПС не работала.
        if (isNPC && !phone) {
            phone = ActorService.generateFormattedPhone();
        }

        await ChatStore.addContact(owner.actorId, name, avatar, phone, isNPC, note);

        if ((game as any).user?.isGM && isNPC) {
            const globalNPCs = ChatStore.getGlobalNPCList();
            const existingNPC = globalNPCs.find((n: { name: string; }) => n.name.toLowerCase() === name.toLowerCase());
            
            if (!existingNPC) {
                await ChatStore.registerNPC(name, avatar, phone);
            }
        }

        this._updateScreen(this._getContactsListHTML(owner));
    }

    private async _handleSendMessage(): Promise<void> {
        const owner = ActorService.getCurrentOwner();
        if (!this.currentContactId || !owner) return;

        const input = document.getElementById("chat-message-input") as HTMLInputElement | null;
        if (!input || !input.value.trim()) return;

        const text = input.value.trim();
        input.value = "";

        const actorData = ChatStore.getActorData(owner.actorId);
        const contact = actorData.contacts.find(c => c.id === this.currentContactId);
        if (!contact) return;

        // Если ГМ выбрал в баре "отправить от" конкретного НПС — используем его личность вместо владельца телефона
        const senderSelect = document.getElementById("gm-sender-select") as HTMLSelectElement | null;
        const senderMode = senderSelect ? senderSelect.value : "owner";

        if ((game as any).user?.isGM && senderMode !== "owner") {
            const npc = ChatStore.getGlobalNPCList().find((n: any) => n.id === senderMode);
            if (!npc) return;

            // Это всегда значит: ГМ явно смотрит телефон конкретного игрока (через Панель
            // Мастера) и вписывает реплику НПС прямо туда — сообщение адресовано владельцу
            // этого телефона напрямую.
            await ChatStore.sendNPCMessage(owner.actorId, npc.id, npc.name, text, npc.avatar, npc.phone);

            (game as any).socket.emit(`module.${ChatStore.MODULE_ID}`, {
                type: "NEW_MESSAGE",
                payload: { targetActorId: owner.actorId, senderName: npc.name, text }
            });
        } else {
            // Обычная отправка от текущего владельца телефона своему собеседнику
            const messageId = await ChatStore.sendMessage(owner.actorId, contact.id, text, false);

            if (contact.phone) {
                const fromIdentity = { phone: owner.phone, name: owner.name, avatar: owner.avatar };
                const delivery = await ChatStore.deliverMessage(fromIdentity, contact.phone, text, messageId);

                if (delivery.delivered && delivery.targetId) {
                    // Доставлено настоящему актёру (другому игроку) — уведомляем его
                    (game as any).socket.emit(`module.${ChatStore.MODULE_ID}`, {
                        type: "NEW_MESSAGE",
                        payload: { targetActorId: delivery.targetId, senderName: owner.name, text }
                    });
                } else if (!delivery.delivered) {
                    ui.notifications?.warn(
                        `Сообщение отправлено локально, но получатель (${contact.phone}) не найден или недоступен. ` +
                        `Проверьте, что у вас есть право видеть персонажа получателя (Настроить владение → минимум "Ограниченный").`
                    );
                }
                // delivery.delivered === true && !delivery.targetId — это переписка с безактёрным
                // НПС Мастера. Ничего доставлять не нужно: сообщение уже сохранено локально выше,
                // и Мастер увидит его через "Ответы НПС" — уведомление туда уже ушло отдельно.
            } else {
                ui.notifications?.warn("У этого контакта не указан номер телефона — сообщение сохранено только у вас.");
            }
        }

        this._updateScreen(this._getChatConversationHTML(owner, contact));
        this._scrollToBottom();
    }
}
import { ChatStore } from "./ChatStore";

export interface PhoneOwner {
    actorId: string;
    name: string;
    avatar: string;
    isGM: boolean;
    phone: string;
}

export class ActorService {
    private static selectedByGM: PhoneOwner | null = null;
    // Отдельно храним ID именно РЕАЛЬНОГО актёра, который ГМ выбрал в списке (для сверки
    // в выпадающем списке в Настройках — там перечислены реальные персонажи, а не "прокладки")
    private static selectedRealActorId: string | null = null;

    /** Получить текущий выбранный шрифт */
    public static getFont(): string {
        try {
            const font = (game as any).user?.getFlag("phone-module", "globalFont");
            return font || "system-ui, sans-serif";
        } catch (e) {
            return "system-ui, sans-serif";
        }
    }

    /** Установить новый шрифт и сохранить его */
    public static async setFont(fontCss: string): Promise<void> {
        try {
            const user = (game as any).user;
            if (user) {
                await user.setFlag("phone-module", "globalFont", fontCss);
            }

            const phoneEl = document.querySelector('.phone-wrapper') as HTMLElement;
            if (phoneEl) {
                phoneEl.style.setProperty('--phone-font', fontCss);
            }
        } catch (e) {
            console.error("Phone Module | Ошибка при сохранении шрифта:", e);
        }
    }

    /**
     * Стиль ("скин") телефона — личная настройка каждого пользователя, а не общая для всех.
     * Это специально сделано per-user (как и шрифт), а не глобальной настройкой мира —
     * у разных игроков разные персонажи, кому-то нужен смартфон, кому-то кнопочный телефон,
     * и это не должно быть общим на все столы сразу.
     */
    public static getPhoneTheme(): string {
        try {
            const theme = (game as any).user?.getFlag("phone-module", "phoneTheme");
            return theme || "smartphone";
        } catch (e) {
            return "smartphone";
        }
    }

    public static async setPhoneTheme(theme: string): Promise<void> {
        try {
            const user = (game as any).user;
            if (user) {
                await user.setFlag("phone-module", "phoneTheme", theme);
            }
        } catch (e) {
            console.error("Phone Module | Ошибка при сохранении темы:", e);
        }
    }

    /**
     * Узнать, привязан ли к этому актёру отдельный актёр-"прокладка", на котором физически
     * хранится номер телефона и переписка (вместо боевого листа персонажа).
     */
    public static getPhoneProxyActorId(actor: any): string | null {
        if (!actor || typeof actor.getFlag !== "function") return null;
        return actor.getFlag("phone-module", "phoneProxyActorId") || null;
    }

    /** Привязать (или отвязать, если proxyActorId === null) актёра-прокладку к реальному персонажу */
    public static async setPhoneProxyActorId(realActorId: string, proxyActorId: string | null): Promise<void> {
        const actor = (game as any).actors?.get(realActorId);
        if (!actor) return;

        if (proxyActorId) {
            await actor.setFlag("phone-module", "phoneProxyActorId", proxyActorId);
        } else {
            await actor.unsetFlag("phone-module", "phoneProxyActorId");
        }
    }

    /**
     * Строит "личность владельца телефона" по реальному актёру. Если у актёра есть
     * привязанная "прокладка" — все данные телефона (номер, контакты, переписка) читаются
     * и пишутся именно на неё, а не на боевой лист. Имя и портрет при этом берутся с
     * настоящего персонажа — в интерфейсе телефона игрок по-прежнему видит себя как обычно.
     */
    private static resolveOwnerFromActor(actor: any, isGM: boolean): PhoneOwner {
        const proxyId = this.getPhoneProxyActorId(actor);
        const proxyActor = proxyId ? (game as any).actors?.get(proxyId) : null;
        const storageActor = proxyActor || actor;

        return {
            actorId: storageActor.id,
            name: actor.name,
            avatar: actor.img || "icons/svg/mystery-man.svg",
            isGM,
            phone: this.getPhoneNumber(storageActor)
        };
    }

    /** Установить выбранного ГМом персонажа для просмотра */
    public static setGMSelectedActor(actorId: string | null): void {
        if (!actorId || actorId === "gm-admin") {
            this.selectedByGM = null;
            this.selectedRealActorId = null;
            return;
        }

        const actor = (game as any).actors?.get(actorId);
        if (actor) {
            this.selectedRealActorId = actor.id;
            this.selectedByGM = this.resolveOwnerFromActor(actor, true);
        }
    }

    /** Получить ID реального персонажа, выбранного ГМом (для сверки в выпадающем списке) */
    public static getGMSelectedActorId(): string {
        return this.selectedRealActorId || "";
    }

    /** Действительно ли текущий владелец получен через явный выбор ГМа в Панели Мастера */
    public static isCurrentOwnerFromDeliberateSelection(): boolean {
        return !!this.selectedByGM;
    }

    /** Получить текущего владельца открываемого смартфона */
    public static getCurrentOwner(): PhoneOwner | null {
        const user = (game as any).user;
        const isGM = user?.isGM || false;

        // 1. Приоритет №1 для ГМа: Ручной выбор в Настройках
        if (isGM && this.selectedByGM) {
            return this.selectedByGM;
        }

        // 2. Если ручного выбора нет, но выделен токен на карте
        const controlledToken = (canvas as any)?.tokens?.controlled?.[0];
        if (controlledToken && controlledToken.actor) {
            return this.resolveOwnerFromActor(controlledToken.actor, isGM);
        }

        // 3. Назначенный персонаж игрока
        if (user?.character) {
            return this.resolveOwnerFromActor(user.character, isGM);
        }

        // 4. Если это Мастер и ничего не выбрано — возвращаем фейкового владельца
        if (isGM) {
            return {
                actorId: "gm-admin",
                name: "Режим Мастера (GM)",
                avatar: "icons/svg/crown.svg",
                isGM: true,
                phone: "+1 (0-0-0) 0000-000"
            };
        }

        return null;
    }

    /** Список всех персонажей игроков (исключая системных NPC) */
    public static getPlayerActors(): Array<{ id: string; name: string }> {
        const actors = (game as any).actors?.contents || [];
        return actors
            .filter((a: any) => a.hasPlayerOwner && !a.isToken)
            .map((a: any) => ({ id: a.id, name: a.name }));
    }

    /** Список ВСЕХ актёров в мире — используется для выбора актёра-прокладки */
    public static getAllActors(): Array<{ id: string; name: string }> {
        const actors = (game as any).actors?.contents || [];
        return actors.map((a: any) => ({ id: a.id, name: a.name }));
    }

    /** Получить список всех доступных шрифтов из реестра Foundry */
    public static getAvailableFonts(): Array<{ name: string; font: string }> {
        const configFonts = (CONFIG as any)?.fontDefinitions || {};
        const fontList: Array<{ name: string; font: string }> = [];

        for (const fontName of Object.keys(configFonts)) {
            fontList.push({
                name: fontName,
                font: fontName
            });
        }

        if (fontList.length === 0) {
            fontList.push(
                { name: "System Default", font: "system-ui, sans-serif" },
                { name: "Courier New", font: "Courier New, monospace" }
            );
        }

        return fontList;
    }

    /** Получить список актеров/токенов с текущей сцены для импорта */
    public static getSceneActors(currentOwnerId: string): Array<{ id: string; name: string; avatar: string; phone: string }> {
        const scene = (canvas as any)?.scene;
        if (!scene) return [];

        const tokens = (canvas as any)?.tokens?.placeables || [];
        const uniqueActorsMap = new Map<string, { id: string; name: string; avatar: string; phone: string }>();

        for (const token of tokens) {
            const actor = token.actor;
            if (!actor) continue;

            // Если у актёра есть привязанная прокладка — номер телефона нужно брать именно с
            // неё (там он и хранится), а не генерировать/читать с самого актёра — иначе номер
            // не совпадёт с тем, что реально используется для доставки сообщений.
            const proxyId = this.getPhoneProxyActorId(actor);
            const proxyActor = proxyId ? (game as any).actors?.get(proxyId) : null;
            const storageActor = proxyActor || actor;

            // Сравниваем именно с тем актёром, где физически хранятся данные (совпадает с
            // owner.actorId, который тоже уже учитывает прокладку) — иначе при использовании
            // прокладки можно было бы "импортировать самого себя".
            if (storageActor.id === currentOwnerId) continue;

            if (!uniqueActorsMap.has(actor.id)) {
                uniqueActorsMap.set(actor.id, {
                    id: actor.id,
                    name: actor.name,
                    avatar: actor.img || "icons/svg/mystery-man.svg",
                    phone: this.getPhoneNumber(storageActor)
                });
            }
        }

        return Array.from(uniqueActorsMap.values());
    }

    /** Генерирует случайный номер по шаблону: +1 (x-x-x) xxxx-xxx */
    public static generateFormattedPhone(): string {
        const rand = () => Math.floor(Math.random() * 10);
        return `+1 (${rand()}-${rand()}-${rand()}) ${rand()}${rand()}${rand()}${rand()}-${rand()}${rand()}${rand()}`;
    }

    /** Получает или генерирует уникальный номер телефона для актера */
    public static getPhoneNumber(actor: any): string {
        if (!actor) return "+1 (0-0-0) 0000-000";

        // Защита для режимов без реального Актера
        if (actor.id === "gm-admin" || typeof actor.getFlag !== "function") {
            return "+1 (0-0-0) 0000-000";
        }

        let phone = actor.getFlag("phone-module", "phoneNumber") as string;
        
        if (!phone) {
            phone = this.generateFormattedPhone();
            
            // Записываем флаг только если есть права на редактирование Документа
            const canEdit = actor.isOwner || (game as any).user?.isGM;
            if (canEdit) {
                actor.setFlag("phone-module", "phoneNumber", phone).catch((err: any) => {
                    console.error(`Phone Module | Не удалось сохранить номер для ${actor.name}:`, err);
                });
            }
        }
        
        return phone;
    }

    /** Поиск Актера в Foundry по его номеру телефона (включая токены на сцене) */
    public static findActorByPhone(phone: string): any | undefined {
        if (!phone) return undefined;

        // 1. Ищем среди базовых актеров в боковой панели (game.actors)
        const globalActor = (game as any).actors?.contents.find((a: any) => {
            return typeof a.getFlag === "function" && a.getFlag("phone-module", "phoneNumber") === phone;
        });

        if (globalActor) return globalActor;

        // 2. Если не нашли, ищем среди токенов на текущей сцене
        const tokens = (canvas as any)?.tokens?.placeables || [];
        for (const token of tokens) {
            const tokenActor = token.actor;
            if (tokenActor && typeof tokenActor.getFlag === "function") {
                const tokenPhone = tokenActor.getFlag("phone-module", "phoneNumber");
                if (tokenPhone === phone) {
                    return tokenActor;
                }
            }
        }

        return undefined;
    }
}
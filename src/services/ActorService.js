export class ActorService {
    static selectedByGM = null;
    // Отдельно храним ID именно РЕАЛЬНОГО актёра, который ГМ выбрал в списке (для сверки
    // в выпадающем списке в Настройках — там перечислены реальные персонажи, а не "прокладки")
    static selectedRealActorId = null;
    /** Получить текущий выбранный шрифт */
    static getFont() {
        try {
            const font = game.user?.getFlag("phone-module", "globalFont");
            return font || "system-ui, sans-serif";
        }
        catch (e) {
            return "system-ui, sans-serif";
        }
    }
    /** Установить новый шрифт и сохранить его */
    static async setFont(fontCss) {
        try {
            const user = game.user;
            if (user) {
                await user.setFlag("phone-module", "globalFont", fontCss);
            }
            const phoneEl = document.querySelector('.phone-wrapper');
            if (phoneEl) {
                phoneEl.style.setProperty('--phone-font', fontCss);
            }
        }
        catch (e) {
            console.error("Phone Module | Ошибка при сохранении шрифта:", e);
        }
    }
    /**
     * Стиль ("скин") телефона — личная настройка каждого пользователя, а не общая для всех.
     * Это специально сделано per-user (как и шрифт), а не глобальной настройкой мира —
     * у разных игроков разные персонажи, кому-то нужен смартфон, кому-то кнопочный телефон,
     * и это не должно быть общим на все столы сразу.
     */
    static getPhoneTheme() {
        try {
            const theme = game.user?.getFlag("phone-module", "phoneTheme");
            return theme || "smartphone";
        }
        catch (e) {
            return "smartphone";
        }
    }
    static async setPhoneTheme(theme) {
        try {
            const user = game.user;
            if (user) {
                await user.setFlag("phone-module", "phoneTheme", theme);
            }
        }
        catch (e) {
            console.error("Phone Module | Ошибка при сохранении темы:", e);
        }
    }
    /**
     * Узнать, привязан ли к этому актёру отдельный актёр-"прокладка", на котором физически
     * хранится номер телефона и переписка (вместо боевого листа персонажа).
     */
    static getPhoneProxyActorId(actor) {
        if (!actor || typeof actor.getFlag !== "function")
            return null;
        return actor.getFlag("phone-module", "phoneProxyActorId") || null;
    }
    /** Привязать (или отвязать, если proxyActorId === null) актёра-прокладку к реальному персонажу */
    static async setPhoneProxyActorId(realActorId, proxyActorId) {
        const actor = game.actors?.get(realActorId);
        if (!actor)
            return;
        if (proxyActorId) {
            await actor.setFlag("phone-module", "phoneProxyActorId", proxyActorId);
        }
        else {
            await actor.unsetFlag("phone-module", "phoneProxyActorId");
        }
    }
    /**
     * Строит "личность владельца телефона" по реальному актёру. Если у актёра есть
     * привязанная "прокладка" — все данные телефона (номер, контакты, переписка) читаются
     * и пишутся именно на неё, а не на боевой лист. Имя и портрет при этом берутся с
     * настоящего персонажа — в интерфейсе телефона игрок по-прежнему видит себя как обычно.
     */
    static resolveOwnerFromActor(actor, isGM) {
        const proxyId = this.getPhoneProxyActorId(actor);
        const proxyActor = proxyId ? game.actors?.get(proxyId) : null;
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
    static setGMSelectedActor(actorId) {
        if (!actorId || actorId === "gm-admin") {
            this.selectedByGM = null;
            this.selectedRealActorId = null;
            return;
        }
        const actor = game.actors?.get(actorId);
        if (actor) {
            this.selectedRealActorId = actor.id;
            this.selectedByGM = this.resolveOwnerFromActor(actor, true);
        }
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
        const user = game.user;
        const isGM = user?.isGM || false;
        // 1. Приоритет №1 для ГМа: Ручной выбор в Настройках
        if (isGM && this.selectedByGM) {
            return this.selectedByGM;
        }
        // 2. Если ручного выбора нет, но выделен токен на карте
        const controlledToken = canvas?.tokens?.controlled?.[0];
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
    static getPlayerActors() {
        const actors = game.actors?.contents || [];
        return actors
            .filter((a) => a.hasPlayerOwner && !a.isToken)
            .map((a) => ({ id: a.id, name: a.name }));
    }
    /** Список ВСЕХ актёров в мире — используется для выбора актёра-прокладки */
    static getAllActors() {
        const actors = game.actors?.contents || [];
        return actors.map((a) => ({ id: a.id, name: a.name }));
    }
    /** Получить список всех доступных шрифтов из реестра Foundry */
    static getAvailableFonts() {
        const configFonts = CONFIG?.fontDefinitions || {};
        const fontList = [];
        for (const fontName of Object.keys(configFonts)) {
            fontList.push({
                name: fontName,
                font: fontName
            });
        }
        if (fontList.length === 0) {
            fontList.push({ name: "System Default", font: "system-ui, sans-serif" }, { name: "Courier New", font: "Courier New, monospace" });
        }
        return fontList;
    }
    /** Получить список актеров/токенов с текущей сцены для импорта */
    static getSceneActors(currentOwnerId) {
        const scene = canvas?.scene;
        if (!scene)
            return [];
        const tokens = canvas?.tokens?.placeables || [];
        const uniqueActorsMap = new Map();
        for (const token of tokens) {
            const actor = token.actor;
            if (!actor)
                continue;
            // Если у актёра есть привязанная прокладка — номер телефона нужно брать именно с
            // неё (там он и хранится), а не генерировать/читать с самого актёра — иначе номер
            // не совпадёт с тем, что реально используется для доставки сообщений.
            const proxyId = this.getPhoneProxyActorId(actor);
            const proxyActor = proxyId ? game.actors?.get(proxyId) : null;
            const storageActor = proxyActor || actor;
            // Сравниваем именно с тем актёром, где физически хранятся данные (совпадает с
            // owner.actorId, который тоже уже учитывает прокладку) — иначе при использовании
            // прокладки можно было бы "импортировать самого себя".
            if (storageActor.id === currentOwnerId)
                continue;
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
    static generateFormattedPhone() {
        const rand = () => Math.floor(Math.random() * 10);
        return `+1 (${rand()}-${rand()}-${rand()}) ${rand()}${rand()}${rand()}${rand()}-${rand()}${rand()}${rand()}`;
    }
    /** Получает или генерирует уникальный номер телефона для актера */
    static getPhoneNumber(actor) {
        if (!actor)
            return "+1 (0-0-0) 0000-000";
        // Защита для режимов без реального Актера
        if (actor.id === "gm-admin" || typeof actor.getFlag !== "function") {
            return "+1 (0-0-0) 0000-000";
        }
        let phone = actor.getFlag("phone-module", "phoneNumber");
        if (!phone) {
            phone = this.generateFormattedPhone();
            // Записываем флаг только если есть права на редактирование Документа
            const canEdit = actor.isOwner || game.user?.isGM;
            if (canEdit) {
                actor.setFlag("phone-module", "phoneNumber", phone).catch((err) => {
                    console.error(`Phone Module | Не удалось сохранить номер для ${actor.name}:`, err);
                });
            }
        }
        return phone;
    }
    /** Поиск Актера в Foundry по его номеру телефона (включая токены на сцене) */
    static findActorByPhone(phone) {
        if (!phone)
            return undefined;
        // 1. Ищем среди базовых актеров в боковой панели (game.actors)
        const globalActor = game.actors?.contents.find((a) => {
            return typeof a.getFlag === "function" && a.getFlag("phone-module", "phoneNumber") === phone;
        });
        if (globalActor)
            return globalActor;
        // 2. Если не нашли, ищем среди токенов на текущей сцене
        const tokens = canvas?.tokens?.placeables || [];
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

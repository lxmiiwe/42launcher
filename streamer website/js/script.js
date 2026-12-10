// Общий скрипт сайта: авторизация, главная, музыка, мерч и личный кабинет.
// firebase.js и admin.js остаются отдельными файлами.

import { auth, db } from "./firebase.js";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import {
    collection,
    getDocs,
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";


/* =========================================
   1. АВТОРИЗАЦИЯ И МЕНЮ АККАУНТА
   ========================================= */

function initAuthUI() {
    // Короткая функция для поиска элемента по id
    const $ = id => document.getElementById(id);

    const authOpen = $("auth-open");
    const authModal = $("auth-modal");
    const authClose = $("auth-close");
    const form = $("register-form");

    const authTitle = $("auth-title");
    const authSubtitle = $("auth-subtitle");
    const authSubmit = $("auth-submit");
    const authMessage = $("auth-message");

    const switchBtn = $("auth-switch-btn");
    const switchText = $("auth-switch-text");

    const usernameInput = $("register-username");
    const emailInput = $("register-email");
    const passwordInput = $("register-password");

    const avatarMenu = $("avatar-menu");
    const avatarName = $("avatar-name");
    const avatarLoginBtn = $("avatar-login-btn");
    const logoutBtn = $("logout-btn");

    const avatar = avatarMenu?.querySelector(".avatar-placeholder");
    const avatarImage = avatarMenu?.querySelector(".avatar-placeholder img");

    const adminPanelBtn = document.getElementById("admin-panel-btn");

    let authMode = "register";


    // ОКНО АВТОРИЗАЦИИ

    function openModal() {
        authModal?.classList.add("active");
        if (authMessage) authMessage.textContent = "";
        if (authSubmit) authSubmit.disabled = false;
    }

    function closeModal() {
        authModal?.classList.remove("active");
    }

    authOpen?.addEventListener("click", event => {
        event.preventDefault();
        openModal();
    });

    authClose?.addEventListener("click", closeModal);

    // Закрытие по клику на тёмный фон
    authModal?.addEventListener("click", event => {
        if (event.target === authModal) closeModal();
    });

    // Закрытие по клавише Escape
    document.addEventListener("keydown", event => {
        if (event.key === "Escape") closeModal();
    });


    // ПЕРЕКЛЮЧЕНИЕ ВХОДА И РЕГИСТРАЦИИ

    function setAuthMode(mode) {
        authMode = mode;

        if (authMessage) authMessage.textContent = "";

        const login = mode === "login";

        authTitle.textContent = login ? "ВХОД" : "РЕГИСТРАЦИЯ";
        authSubtitle.textContent = login
            ? "Войди в свой аккаунт 42LAUNCHER"
            : "Создай аккаунт 42LAUNCHER";

        authSubmit.textContent = login ? "ВОЙТИ" : "ЗАРЕГИСТРИРОВАТЬСЯ";

        switchText.textContent = login ? "Нет аккаунта?" : "Уже есть аккаунт?";
        switchBtn.textContent = login ? "Зарегистрироваться" : "Войти";

        usernameInput.style.display = login ? "none" : "";
        usernameInput.required = !login;

        passwordInput.autocomplete = login
            ? "current-password"
            : "new-password";
    }

    switchBtn?.addEventListener("click", () => {
        setAuthMode(authMode === "login" ? "register" : "login");
    });


    // ПОНЯТНЫЕ СООБЩЕНИЯ ОБ ОШИБКАХ FIREBASE

    const errorMessages = {
        "auth/email-already-in-use": "Эта почта уже зарегистрирована.",
        "auth/invalid-email": "Некорректный адрес почты.",
        "auth/weak-password": "Пароль должен содержать минимум 6 символов.",
        "auth/network-request-failed": "Проверь подключение к интернету.",
        "auth/operation-not-allowed": "В Firebase не включён вход по email и паролю.",
        "auth/too-many-requests": "Слишком много попыток. Попробуй позже.",
        "auth/invalid-credential": "Неверная почта или пароль.",
        "auth/invalid-login-credentials": "Неверная почта или пароль.",
        "auth/wrong-password": "Неверный пароль.",
        "auth/user-not-found": "Аккаунт не найден."
    };

    // Отправка формы: регистрация или вход
    form?.addEventListener("submit", async event => {
        event.preventDefault();

        const login = authMode === "login";
        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        authSubmit.disabled = true;
        authMessage.textContent = login ? "Входим..." : "Создаём аккаунт...";

        try {
            if (login) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                const result = await createUserWithEmailAndPassword(
                    auth,
                    email,
                    password
                );

                await updateProfile(result.user, {
                    displayName: username
                });

                // Сохраняем профиль в базу
                await setDoc(doc(db, "users", result.user.uid), {
                    username,
                    email,
                    createdAt: serverTimestamp()
                }, { merge: true });
            }

            form.reset();
            closeModal();

        } catch (error) {
            console.error("Ошибка авторизации:", error);

            if (error.code === "auth/email-already-in-use" && !login) {
                setAuthMode("login");
                emailInput.value = email;
                passwordInput.value = "";

                authMessage.textContent =
                    "Эта почта уже зарегистрирована. Войди в аккаунт.";

                passwordInput.focus();
            } else {
                authMessage.textContent =
                    errorMessages[error.code] || "Не удалось выполнить операцию.";
            }

        } finally {
            authSubmit.disabled = false;
        }
    });


    // ПРОВЕРКА АККАУНТА (при загрузке страницы и после входа/выхода)

    onAuthStateChanged(auth, async user => {
        let profile = {};

        if (user) {
            try {
                const snapshot = await getDoc(doc(db, "users", user.uid));
                if (snapshot.exists()) profile = snapshot.data();
            } catch (error) {
                console.error("Ошибка загрузки профиля:", error);
            }
        }

        const loggedIn = !!user;

        if (avatarMenu) {
            avatarMenu.dataset.auth = loggedIn ? "in" : "out";
        }

        if (authOpen) {
            authOpen.style.display = loggedIn ? "none" : "";
        }

        if (avatarName) {
            avatarName.textContent = loggedIn
                ? profile.name || profile.username || user.displayName || user.email || "Аккаунт"
                : "Гость";
        }

        if (avatarImage) {
            avatarImage.src = loggedIn ? profile.pfp || "pics/5.png" : "pics/5.png";
        }

        if (logoutBtn) logoutBtn.hidden = !loggedIn;
        if (avatarLoginBtn) avatarLoginBtn.hidden = loggedIn;


        // Кнопка админ-панели видна только администратору
        const isAdmin = user?.uid === "aZHkVo73HOOuB63VDbI6CkzN9vz2";

        if (adminPanelBtn) {
            adminPanelBtn.hidden = !isAdmin;
        }
    });


    // МЕНЮ АВАТАРА

    function toggleAvatarMenu() {
        if (avatarMenu?.dataset.auth === "in") {
            window.location.href = "account.html";
        } else {
            avatarMenu?.classList.toggle("open");
        }
    }

    avatar?.addEventListener("click", event => {
        event.stopPropagation();
        toggleAvatarMenu();
    });

    avatar?.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            toggleAvatarMenu();
        }
    });

    // Клик мимо меню закрывает его
    document.addEventListener("click", event => {
        if (avatarMenu && !avatarMenu.contains(event.target)) {
            avatarMenu.classList.remove("open");
        }
    });

    avatarLoginBtn?.addEventListener("click", () => {
        avatarMenu?.classList.remove("open");
        openModal();
    });


    // ВЫХОД

    logoutBtn?.addEventListener("click", async () => {
        logoutBtn.disabled = true;
        logoutBtn.textContent = "Выходим...";

        try {
            await signOut(auth);
        } catch (error) {
            console.error("Ошибка выхода:", error);
        } finally {
            logoutBtn.disabled = false;
            logoutBtn.textContent = "Выйти";
            avatarMenu?.classList.remove("open");
        }
    });
}


/* =========================================
   2. ГЛАВНАЯ СТРАНИЦА
   ========================================= */

// Загружает данные и делает одну повторную попытку при ошибке

async function loadData(task) {
    for (let i = 0; i < 2; i++) {
        try {
            return await Promise.race([
                task(),
                new Promise((_, reject) =>
                    setTimeout(() => reject(new Error("Превышено время ожидания")), 10000)
                )
            ]);
        } catch (error) {
            if (i === 1) throw error;
            await new Promise(resolve => setTimeout(resolve, 1200));
        }
    }
}


// НОВОСТИ

async function loadNews() {
    const container = document.getElementById("news-container");
    if (!container) return;

    try {
        const snapshot = await loadData(() => getDocs(collection(db, "news")));
        container.replaceChildren();

        if (snapshot.empty) {
            container.textContent = "Новостей пока нет.";
            return;
        }

        snapshot.forEach(item => {
            const news = item.data();
            const card = document.createElement("article");
            card.className = "news-card";

            // Если у новости есть картинка — показываем её
            if (news.url) {
                const image = document.createElement("img");
                image.className = "news-image";
                image.src = news.url;
                image.alt = news.title || "Новость";
                card.appendChild(image);
            }

            const title = document.createElement("h3");
            title.textContent = news.title || "";

            const text = document.createElement("p");
            text.textContent = news.text || "";

            card.append(title, text);
            container.appendChild(card);
        });

    } catch (error) {
        console.error("Ошибка загрузки новостей:", error);
        container.textContent = "Не удалось загрузить новости.";
    }
}


// КЛИП ДНЯ

async function loadDailyClip() {
    const frame = document.getElementById("daily-clip-frame");
    const title = document.getElementById("daily-clip-title");
    const link = document.getElementById("daily-clip-link");

    if (!frame || !title || !link) return;

    try {
        const snapshot = await loadData(() => getDoc(doc(db, "dailyClip", "current")));

        if (!snapshot.exists()) {
            title.textContent = "Клип пока не добавлен";
            frame.style.display = "none";
            link.style.display = "none";
            return;
        }

        const clip = snapshot.data();
        title.textContent = clip.title || "Клип дня";

        link.style.display = clip.linkUrl ? "" : "none";
        if (clip.linkUrl) link.href = clip.linkUrl;

        // Встраиваем клип с Twitch по его ID
        if (clip.clipId) {
            frame.src = `https://clips.twitch.tv/embed?clip=${encodeURIComponent(clip.clipId)}&parent=${encodeURIComponent(location.hostname || "127.0.0.1")}`;
            frame.style.display = "";
        } else {
            frame.style.display = "none";
        }

    } catch (error) {
        console.error("Ошибка загрузки клипа:", error);
        title.textContent = "Не удалось загрузить клип";
        frame.style.display = "none";
    }
}


// ПОСЛЕДНИЙ РЕЛИЗ

async function loadRelease() {
    const title = document.getElementById("release-title");
    const artist = document.getElementById("release-artist");
    const description = document.getElementById("release-description");
    const cover = document.getElementById("release-cover");
    const link = document.getElementById("release-link");

    if (!title || !artist || !description || !cover || !link) return;

    try {
        const snapshot = await loadData(() => getDoc(doc(db, "releases", "current")));

        if (!snapshot.exists()) {
            title.textContent = "Релиз не добавлен";
            return;
        }

        const release = snapshot.data();

        title.textContent = release.title || "";
        artist.textContent = release.artist || "";
        description.textContent = release.description || "";

        cover.style.display = release.coverUrl ? "" : "none";
        if (release.coverUrl) cover.src = release.coverUrl;

        if (release.listenUrl) {
            link.href = release.listenUrl;
        } else {
            link.removeAttribute("href");
        }

    } catch (error) {
        console.error("Ошибка загрузки релиза:", error);
        title.textContent = "Не удалось загрузить релиз";
    }
}


/* =========================================
   3. СТРАНИЦА МУЗЫКИ
   ========================================= */

// Создаёт HTML-разметку карточки трека

function createTrackCard(track) {
    return `
        <article class="music-track">
            <div class="track-cover">
                ${track.coverUrl ? `<img src="${track.coverUrl}" alt="${track.title || "Обложка трека"}">` : ""}
            </div>

            <div class="track-info">
                <h2>${track.title || "Без названия"}</h2>
                <p>${track.artist || ""}</p>
                <span>${[track.year, track.type].filter(Boolean).join(" · ")}</span>
            </div>

            ${track.listenUrl ? `
                <a class="track-link" href="${track.listenUrl}" target="_blank" rel="noopener noreferrer">
                    Слушать
                </a>
            ` : ""}
        </article>
    `;
}


// Загружает треки из коллекции и рисует их в контейнере

async function loadTracks(collectionName, containerId) {
    const container = document.getElementById(containerId);
    if (!container) return [];

    try {
        const snapshot = await getDocs(collection(db, collectionName));
        const tracks = snapshot.docs.map(item => item.data());

        container.innerHTML = tracks.length
            ? tracks.map(createTrackCard).join("")
            : "Треков пока нет.";

        return tracks;

    } catch (error) {
        console.error(error);
        container.textContent = "Не удалось загрузить треки.";
        return [];
    }
}


// ВСЕ ТРЕКИ И ФИЛЬТР

let allTracks = [];

function renderTracks(genre = "all") {
    const container = document.getElementById("music-tracks");
    if (!container) return;

    const tracks = genre === "all"
        ? allTracks
        : allTracks.filter(track => track.genre === genre);

    container.innerHTML = tracks.length
        ? tracks.map(createTrackCard).join("")
        : "Треков пока нет.";
}

// Создаёт кнопки жанров по данным из базы
function createFilters() {
    const filter = document.getElementById("tracks-filter");
    if (!filter) return;

    const genres = [...new Set(allTracks.map(track => track.genre).filter(Boolean))];

    filter.innerHTML = ["all", ...genres].map(genre => `
        <button class="genre-btn ${genre === "all" ? "active" : ""}"
                data-genre="${genre}">
            ${genre === "all" ? "ВСЕ" : genre}
        </button>
    `).join("");

    filter.addEventListener("click", event => {
        const button = event.target.closest(".genre-btn");
        if (!button) return;

        filter.querySelectorAll(".genre-btn").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderTracks(button.dataset.genre);
    });
}


// ПОПУЛЯРНЫЙ КЛИП

async function loadPopularClip() {
    try {
        const snapshot = await getDoc(doc(db, "popularClip", "current"));

        const image = document.getElementById("popular-clip-image");
        const title = document.getElementById("popular-clip-title");
        const artist = document.getElementById("popular-clip-artist");
        const link = document.getElementById("popular-clip-link");

        if (!image || !title || !artist || !link) return;

        if (!snapshot.exists()) {
            title.textContent = "Клип пока не добавлен";
            artist.textContent = "";
            link.style.display = "none";
            image.style.display = "none";
            return;
        }

        const clip = snapshot.data();

        title.textContent = clip.title || "Популярный клип";
        artist.textContent = clip.artist || "";

        image.src = clip.imageUrl || "";
        image.style.display = clip.imageUrl ? "" : "none";

        link.href = clip.linkUrl || "#";
        link.style.display = clip.linkUrl ? "" : "none";

    } catch (error) {
        console.error("Ошибка загрузки клипа:", error);
    }
}


// ЗАПУСК

async function initMusic() {
    await loadTracks("tracks", "featured-tracks");

    allTracks = await loadTracks("alltracks", "music-tracks");

    createFilters();
    renderTracks();

    loadPopularClip();
}


/* =========================================
   4. СТРАНИЦА МЕРЧА
   ========================================= */

const merchContainer = document.getElementById("merch-products");

async function loadMerch() {
    try {
        const snapshot = await getDocs(collection(db, "merch"));

        merchContainer.innerHTML = "";

        if (snapshot.empty) {
            merchContainer.innerHTML = '<p class="merch-message">Пока товаров нет</p>';
            return;
        }

        snapshot.forEach((doc) => {
            const product = doc.data();

            // Карточка товара
            const card = document.createElement("article");
            card.className = "music-track merch-card";

            // Обложка
            const imageWrapper = document.createElement("div");
            imageWrapper.className = "merch-image-wrapper";

            const image = document.createElement("img");
            image.className = "track-cover";
            image.src = product.imageUrl || "";
            image.alt = product.name || "Товар";

            imageWrapper.appendChild(image);

            // Название и цена
            const info = document.createElement("div");
            info.className = "track-info";

            const name = document.createElement("h2");
            name.textContent = product.name || "Без названия";

            const price = document.createElement("p");
            price.className = "merch-price";
            price.textContent = product.price != null ? `${product.price} ₽` : "";

            info.append(name, price);

            // Ссылка и статус
            const footer = document.createElement("div");
            footer.className = "merch-footer";

            if (product.link) {
                const link = document.createElement("a");
                link.href = product.link;
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.textContent = "LINK";
                link.className = "merch-link";
                footer.appendChild(link);
            }

            const status = document.createElement("span");
            status.textContent = product.sold === "sold out" ? "SOLD OUT" : "AVAILABLE";
            status.className = product.sold === "sold out" ? "merch-status sold" : "merch-status available";

            footer.appendChild(status);

            card.append(imageWrapper, info, footer);
            merchContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Ошибка загрузки мерча:", error);
        merchContainer.innerHTML = '<p class="merch-message">Не удалось загрузить товары</p>';
    }
}


/* =========================================
   5. ЛИЧНЫЙ КАБИНЕТ
   ========================================= */

function initAccount() {
    // ЭЛЕМЕНТЫ СТРАНИЦЫ

    const nameInput = document.getElementById("name");
    const usernameInput = document.getElementById("username");
    const pfpInput = document.getElementById("pfp");
    const bioInput = document.getElementById("bio");

    const saveButton = document.getElementById("save-button");
    const message = document.getElementById("save-message");

    const profileName = document.getElementById("profile-name");
    const profileBio = document.getElementById("profile-bio");

    const profileAvatar = document.getElementById("profile-avatar");
    const headerAvatar = document.getElementById("header-avatar");

    let currentUser = null;
    let isLoading = true;


    // ПРЕДПРОСМОТР ПРОФИЛЯ

    function updatePreview() {
        profileName.textContent = nameInput.value.trim() || "USERNAME";
        profileBio.textContent = bioInput.value.trim() || "Описание профиля";

        const avatar = pfpInput.value.trim() || "pics/5.png";

        profileAvatar.src = avatar;
        headerAvatar.src = avatar;
    }


    // Если картинка не загрузилась — показываем стандартный аватар

    function setAvatarFallback(image) {
        image.addEventListener("error", function() {
            // "/5.png" — это стандартный аватар (pics/5.png)
            if (!image.src.endsWith("/5.png")) {
                image.src = "pics/5.png";
            }
        });
    }

    setAvatarFallback(profileAvatar);
    setAvatarFallback(headerAvatar);


    // ОБНОВЛЕНИЕ ПРЕДПРОСМОТРА ПРИ ВВОДЕ

    nameInput.addEventListener("input", updatePreview);
    pfpInput.addEventListener("input", updatePreview);
    bioInput.addEventListener("input", updatePreview);


    // ЗАГРУЗКА ПРОФИЛЯ

    onAuthStateChanged(auth, async (user) => {
        // Если пользователь не вошёл — отправляем на главную
        if (!user) {
            window.location.href = "index.html";
            return;
        }

        currentUser = user;

        try {
            const userRef = doc(db, "users", user.uid);
            const userSnap = await getDoc(userRef);

            const data = userSnap.exists() ? userSnap.data() : {};

            nameInput.value = data.name || user.displayName || "";
            usernameInput.value = data.username || "";
            pfpInput.value = data.pfp || user.photoURL || "";
            bioInput.value = data.bio || "";

            updatePreview();

            isLoading = false;
            saveButton.disabled = false;

        } catch (error) {
            console.error("Ошибка загрузки профиля:", error);

            message.textContent = "Не удалось загрузить профиль";

            isLoading = false;
            saveButton.disabled = false;
        }
    });


    // СОХРАНЕНИЕ ПРОФИЛЯ

    saveButton.addEventListener("click", async () => {
        if (!currentUser || isLoading) return;

        const name = nameInput.value.trim();
        const username = usernameInput.value.trim().toLowerCase();
        const pfp = pfpInput.value.trim();
        const bio = bioInput.value.trim();

        if (!name || !username) {
            message.textContent = "Заполни имя и юзернейм";
            return;
        }

        if (pfp && !/^https?:\/\/.+/i.test(pfp)) {
            message.textContent = "Укажи корректную ссылку на аватарку";
            return;
        }

        saveButton.disabled = true;
        message.textContent = "Сохраняем...";

        try {
            await setDoc(
                doc(db, "users", currentUser.uid),
                {
                    name,
                    username,
                    pfp,
                    bio
                },
                { merge: true }
            );

            updatePreview();

            message.textContent = "Изменения сохранены!";

        } catch (error) {
            console.error("Ошибка сохранения:", error);
            message.textContent = "Ошибка сохранения профиля";

        } finally {
            saveButton.disabled = false;
        }
    });
}


/* =========================================
   ЗАПУСК: на каждой странице работает только её часть
   ========================================= */

const isAccountPage = !!document.getElementById("save-button");

if (isAccountPage) {
    initAccount();
} else {
    initAuthUI();
}

if (document.getElementById("news-container")) {
    loadNews();
    loadDailyClip();
    loadRelease();
}

if (document.getElementById("music-tracks") || document.getElementById("featured-tracks")) {
    initMusic();
}

if (merchContainer) {
    loadMerch();
}

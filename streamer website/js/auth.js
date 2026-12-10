
import { auth, db } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    updateProfile,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";


export function initAuthUI() {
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

    authModal?.addEventListener("click", event => {
        if (event.target === authModal) closeModal();
    });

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


    // РЕГИСТРАЦИЯ И ВХОД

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


    // ПРОВЕРКА АККАУНТА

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
            avatarImage.src = loggedIn ? profile.pfp || "5.png" : "5.png";
        }

        if (logoutBtn) logoutBtn.hidden = !loggedIn;
        if (avatarLoginBtn) avatarLoginBtn.hidden = loggedIn;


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

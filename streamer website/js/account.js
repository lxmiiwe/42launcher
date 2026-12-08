
import { auth, db } from "./firebase.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";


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

    profileName.textContent =
        nameInput.value.trim() || "USERNAME";

    profileBio.textContent =
        bioInput.value.trim() || "Описание профиля";

    const avatar = pfpInput.value.trim() || "5.png";

    profileAvatar.src = avatar;
    headerAvatar.src = avatar;
}


// ЗАЩИТА ОТ ОШИБКИ ЗАГРУЗКИ АВАТАРА

function setAvatarFallback(image) {

    image.addEventListener("error", function() {

        if (!image.src.endsWith("/5.png")) {
            image.src = "5.png";
        }

    });

}

setAvatarFallback(profileAvatar);
setAvatarFallback(headerAvatar);


// ОБНОВЛЕНИЕ ПРЕДПРОСМОТРА

nameInput.addEventListener("input", updatePreview);
pfpInput.addEventListener("input", updatePreview);
bioInput.addEventListener("input", updatePreview);


// ЗАГРУЗКА ПРОФИЛЯ

onAuthStateChanged(auth, async (user) => {

    if (!user) {
        window.location.href = "index.html";
        return;
    }

    currentUser = user;

    try {

        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        const data = userSnap.exists()
            ? userSnap.data()
            : {};

        nameInput.value =
            data.name || user.displayName || "";

        usernameInput.value =
            data.username || "";

        pfpInput.value =
            data.pfp || user.photoURL || "";

        bioInput.value =
            data.bio || "";

        updatePreview();

        isLoading = false;
        saveButton.disabled = false;

    } catch (error) {

        console.error("Ошибка загрузки профиля:", error);

        message.textContent =
            "Не удалось загрузить профиль";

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

        message.textContent =
            "Заполни имя и юзернейм";

        return;
    }

    if (pfp && !/^https?:\/\/.+/i.test(pfp)) {

        message.textContent =
            "Укажи корректную ссылку на аватарку";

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

        message.textContent =
            "Изменения сохранены!";

    } catch (error) {

        console.error("Ошибка сохранения:", error);

        message.textContent =
            "Ошибка сохранения профиля";

    } finally {

        saveButton.disabled = false;

    }

});

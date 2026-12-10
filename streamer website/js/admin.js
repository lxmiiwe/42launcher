// Админ-панель: управление новостями, треками, мерчем и блоками на сайте

import { auth, db } from "./firebase.js";
import {
    collection,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    getDoc,
    setDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

// UID владельца сайта — только он видит админку
const ADMIN_UID = "aZHkVo73HOOuB63VDbI6CkzN9vz2";

const accessScreen = document.getElementById("access-screen");
const adminLayout = document.getElementById("admin-layout");


// НАСТРОЙКИ РАЗДЕЛОВ

// Коллекции: несколько документов (списки)
const collections = {
    news: {
        fields: ["title", "text", "url"],
        title: "title",
        subtitle: "text",
        formTitle: "новость"
    },

    tracks: {
        fields: ["title", "artist", "coverUrl", "listenUrl", "year", "type", "order"],
        title: "title",
        subtitle: "artist",
        formTitle: "трек"
    },

    merch: {
        fields: ["name", "price", "imageUrl", "link", "sold"],
        title: "name",
        subtitle: "price",
        formTitle: "товар"
    }
};

// Одиночные документы (одна запись на раздел)
const documents = {
    dailyClip: {
        collection: "dailyClip",
        fields: ["title", "clipId", "linkUrl"]
    },

    popularClip: {
        collection: "popularClip",
        fields: ["title", "artist", "imageUrl", "linkUrl"]
    },

    release: {
        collection: "releases",
        fields: ["title", "artist", "description", "coverUrl", "listenUrl"]
    }
};

// Заголовки вкладок
const names = {
    news: "НОВОСТИ",
    tracks: "ТРЕКИ",
    merch: "MERCH",
    dailyClip: "КЛИП ДНЯ",
    popularClip: "ПОПУЛЯРНЫЙ КЛИП",
    release: "ПОСЛЕДНИЙ РЕЛИЗ"
};

// Загруженные записи по id (чтобы редактировать)
const records = {
    news: new Map(),
    tracks: new Map(),
    merch: new Map()
};


// ПЕРЕКЛЮЧЕНИЕ РАЗДЕЛОВ

document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => {
        const tab = button.dataset.tab;

        document.querySelectorAll(".nav-button").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        document.querySelectorAll(".admin-panel").forEach(panel => {
            panel.classList.toggle("active", panel.id === `panel-${tab}`);
        });

        document.getElementById("page-title").textContent = names[tab] || "";
    });
});


// СООБЩЕНИЯ СТАТУСА

function showStatus(id, message, error = false) {
    const element = document.getElementById(id);

    if (!element) return;

    element.textContent = message;
    element.style.color = error ? "#ff9999" : "#aaa";
}


// ПОЛУЧЕНИЕ ДАННЫХ ИЗ ФОРМЫ

function getFormData(form, fields) {
    const data = {};

    fields.forEach(field => {
        const input = form.elements.namedItem(field);
        if (!input) return;

        let value = input.value.trim();

        // Числовые поля превращаем в числа
        if (["year", "order", "price"].includes(field)) {
            value = value === "" ? 0 : Number(value);
        }

        data[field] = value;
    });

    return data;
}


// ЗАПОЛНЕНИЕ ФОРМЫ ДАННЫМИ

function fillForm(form, fields, data) {
    fields.forEach(field => {
        const input = form.elements.namedItem(field);

        if (input) input.value = data[field] ?? "";
    });
}


// СПИСКИ: НОВОСТИ, ТРЕКИ И МЕРЧ

async function loadCollection(section) {
    const settings = collections[section];
    const list = document.getElementById(`${section}-list`);

    if (!list) return;

    list.textContent = "Загрузка...";

    try {
        const snapshot = await getDocs(collection(db, section));

        records[section].clear();

        const items = snapshot.docs.map(item => {
            const data = item.data();
            records[section].set(item.id, data);

            return { id: item.id, ...data };
        });

        // Треки сортируем по полю order
        if (section === "tracks") {
            items.sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0));
        }

        list.replaceChildren();

        if (!items.length) {
            list.textContent = "Пока ничего нет.";
            return;
        }

        items.forEach(item => {
            const row = document.createElement("div");
            row.className = "admin-item";

            const info = document.createElement("div");
            info.className = "admin-item-info";

            const title = document.createElement("strong");
            title.textContent = item[settings.title] || "Без названия";

            const subtitle = document.createElement("span");

            if (section === "merch") {
                subtitle.textContent =
                    `${Number(item.price) || 0} ₽ · ${item.sold || "available"}`;
            } else {
                subtitle.textContent = item[settings.subtitle] || "";
            }

            info.append(title, subtitle);

            const actions = document.createElement("div");
            actions.className = "item-actions";

            const edit = document.createElement("button");
            edit.textContent = "Изменить";
            edit.addEventListener("click", () => editRecord(section, item.id));

            const remove = document.createElement("button");
            remove.textContent = "Удалить";
            remove.className = "delete";
            remove.addEventListener("click", () => removeRecord(section, item.id));

            actions.append(edit, remove);
            row.append(info, actions);
            list.appendChild(row);
        });

    } catch (error) {
        console.error(error);
        list.textContent = "Не удалось загрузить данные.";
    }
}


// РЕДАКТИРОВАНИЕ ЗАПИСИ

function editRecord(section, id) {
    const form = document.getElementById(`${section}-form`);
    const data = records[section].get(id);

    if (!data) return;

    form.elements.namedItem("documentId").value = id;
    fillForm(form, collections[section].fields, data);

    document.getElementById(`${section}-form-title`).textContent =
        `Редактировать ${collections[section].formTitle}`;

    form.querySelector(".primary-button").textContent = "Сохранить изменения";
    form.querySelector(".cancel-edit").hidden = false;

    form.scrollIntoView({ behavior: "smooth", block: "start" });
}


// СБРОС ФОРМЫ

function resetForm(section) {
    const form = document.getElementById(`${section}-form`);

    form.reset();
    form.elements.namedItem("documentId").value = "";

    document.getElementById(`${section}-form-title`).textContent =
        `Добавить ${collections[section].formTitle}`;

    form.querySelector(".primary-button").textContent =
        `Сохранить ${collections[section].formTitle}`;

    form.querySelector(".cancel-edit").hidden = true;

    showStatus(`${section}-status`, "");
}


// СОХРАНЕНИЕ НОВОСТЕЙ, ТРЕКОВ И МЕРЧА

async function saveCollection(section) {
    const form = document.getElementById(`${section}-form`);
    const settings = collections[section];
    const id = form.elements.namedItem("documentId").value;
    const button = form.querySelector(".primary-button");

    const data = getFormData(form, settings.fields);

    button.disabled = true;
    showStatus(`${section}-status`, "Сохраняем...");

    try {
        if (id) {
            await updateDoc(doc(db, section, id), data);
            showStatus(`${section}-status`, "Изменения сохранены.");
        } else {
            await addDoc(collection(db, section), data);
            showStatus(`${section}-status`, "Добавлено успешно.");
        }

        resetForm(section);
        await loadCollection(section);

    } catch (error) {
        console.error(error);
        showStatus(`${section}-status`, "Ошибка сохранения. Проверь права доступа.", true);

    } finally {
        button.disabled = false;
    }
}


// УДАЛЕНИЕ ЗАПИСИ

async function removeRecord(section, id) {
    if (!confirm("Точно удалить эту запись?")) return;

    try {
        await deleteDoc(doc(db, section, id));
        resetForm(section);
        await loadCollection(section);

    } catch (error) {
        console.error(error);
        alert("Не удалось удалить запись.");
    }
}


// СОБЫТИЯ ФОРМ СПИСКОВ

["news", "tracks", "merch"].forEach(section => {
    const form = document.getElementById(`${section}-form`);

    form.addEventListener("submit", event => {
        event.preventDefault();
        saveCollection(section);
    });

    form.querySelector(".cancel-edit").addEventListener("click", () => {
        resetForm(section);
    });
});


// ОДИНОЧНЫЕ ДОКУМЕНТЫ (КЛИП ДНЯ, ПОПУЛЯРНЫЙ КЛИП, РЕЛИЗ)

async function loadSingle(section) {
    const settings = documents[section];
    const form = document.getElementById(`${section}-form`);

    try {
        const snapshot = await getDoc(doc(db, settings.collection, "current"));

        if (snapshot.exists()) {
            fillForm(form, settings.fields, snapshot.data());
        } else {
            form.reset();
        }

    } catch (error) {
        console.error(error);
        showStatus(`${section}-status`, "Не удалось загрузить данные.", true);
    }
}


async function saveSingle(section) {
    const settings = documents[section];
    const form = document.getElementById(`${section}-form`);
    const button = form.querySelector(".primary-button");

    button.disabled = true;
    showStatus(`${section}-status`, "Сохраняем...");

    try {
        const data = getFormData(form, settings.fields);

        await setDoc(doc(db, settings.collection, "current"), data);

        showStatus(`${section}-status`, "Изменения сохранены.");

    } catch (error) {
        console.error(error);
        showStatus(`${section}-status`, "Ошибка сохранения. Проверь права доступа.", true);

    } finally {
        button.disabled = false;
    }
}


// СОБЫТИЯ ОДИНОЧНЫХ ФОРМ

Object.keys(documents).forEach(section => {
    const form = document.getElementById(`${section}-form`);

    form.addEventListener("submit", event => {
        event.preventDefault();
        saveSingle(section);
    });
});


// КНОПКА ВЫХОДА

document.getElementById("logout-button").addEventListener("click", async () => {
    try {
        await signOut(auth);
        window.location.href = "index.html";
    } catch (error) {
        console.error(error);
        alert("Не удалось выйти из аккаунта.");
    }
});


// ПРОВЕРКА ДОСТУПА АДМИНИСТРАТОРА

onAuthStateChanged(auth, async user => {
    if (!user || user.uid !== ADMIN_UID) {
        document.getElementById("access-title").textContent =
            user ? "НЕТ ДОСТУПА" : "НУЖНА АВТОРИЗАЦИЯ";

        document.getElementById("access-message").textContent =
            user
                ? "У этого аккаунта нет прав администратора."
                : "Войди в свой аккаунт, чтобы получить доступ к панели.";

        return;
    }

    accessScreen.hidden = true;
    adminLayout.hidden = false;

    await Promise.all([
        loadCollection("news"),
        loadCollection("tracks"),
        loadCollection("merch"),
        loadSingle("dailyClip"),
        loadSingle("popularClip"),
        loadSingle("release")
    ]);
});

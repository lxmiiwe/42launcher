
import { db } from "./firebase.js";
import { initAuthUI } from "./auth.js";

import {
    collection,
    getDocs,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

initAuthUI();


// ЗАГРУЗКА С ПОВТОРНОЙ ПОПЫТКОЙ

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


// ЗАПУСК

loadNews();
loadDailyClip();
loadRelease();

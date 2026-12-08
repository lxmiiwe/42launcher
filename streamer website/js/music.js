
import { db } from "./firebase.js";
import { initAuthUI } from "./auth.js";

import {
    collection,
    getDocs,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

initAuthUI();


// СОЗДАНИЕ КАРТОЧКИ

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


// ЗАГРУЗКА ТРЕКОВ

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

initMusic();

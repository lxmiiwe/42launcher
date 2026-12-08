
import { db } from "./firebase.js";
import { initAuthUI } from "./auth.js";
import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

initAuthUI();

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

            const card = document.createElement("article");
            card.className = "music-track merch-card";

            const imageWrapper = document.createElement("div");
            imageWrapper.className = "merch-image-wrapper";

            const image = document.createElement("img");
            image.className = "track-cover";
            image.src = product.imageUrl || "";
            image.alt = product.name || "Товар";

            imageWrapper.appendChild(image);

            const info = document.createElement("div");
            info.className = "track-info";

            const name = document.createElement("h2");
            name.textContent = product.name || "Без названия";

            const price = document.createElement("p");
            price.className = "merch-price";
            price.textContent = product.price != null ? `${product.price} ₽` : "";

            info.append(name, price);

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
            status.textContent = product.sold === "sold out"
                ? "SOLD OUT"
                : "AVAILABLE";
            status.className = product.sold === "sold out"
                ? "merch-status sold"
                : "merch-status available";

            footer.appendChild(status);

            card.append(imageWrapper, info, footer);
            merchContainer.appendChild(card);
        });

    } catch (error) {
        console.error("Ошибка загрузки мерча:", error);
        merchContainer.innerHTML = '<p class="merch-message">Не удалось загрузить товары</p>';
    }
}

loadMerch();

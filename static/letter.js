
const letter = document.getElementById("letterToggle");
const scene = document.getElementById("letterScene");

let isOpen = false;
let isAnimating = false;

const wait = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

function stopIdleAnimations() {
    letter.classList.remove("spinning", "wiggling");
}

// Animacija omotnice u kutu
async function animateIdle() {
    while (true) {
        await wait(3000);

        if (isOpen || isAnimating) continue;

        letter.classList.add("spinning");

        await wait(800);

        letter.classList.remove("spinning");

        await wait(2000);

        if (isOpen || isAnimating) continue;

        letter.classList.add("wiggling");

        await wait(800);

        letter.classList.remove("wiggling");
    }
}

// OTVARANJE PISMA
async function openLetter() {
    isAnimating = true;

    stopIdleAnimations();

    // Prvo premještanje u sredinu.
    scene.classList.add("centered");

    await wait(1200);

    // Zatim otvaranje.
    letter.classList.add("open");

    letter.setAttribute("aria-expanded", "true");
    letter.setAttribute(
        "aria-label",
        "Zatvori božićno pismo"
    );

    isOpen = true;

    await wait(1300);

    isAnimating = false;
}

// ZATVARANJE PISMA
async function closeLetter() {
    isAnimating = true;

    // 1. Zatvaranje papira i poklopca.
    letter.classList.remove("open");

    letter.setAttribute("aria-expanded", "false");
    letter.setAttribute(
        "aria-label",
        "Otvori božićno pismo"
    );

    await wait(1300);

    // 2. Smanjivanje omotnice u sredini.
    scene.classList.add("shrinking");

    await wait(950);

    // 3. Vraćanje male omotnice u kut.
    // Klasa shrinking ostaje tijekom putovanja.
    scene.classList.remove("centered");

    await wait(1250);

    // 4. Uklanjamo shrinking tek kad je
    // omotnica već na početnoj poziciji.
    scene.classList.remove("shrinking");

    isOpen = false;
    isAnimating = false;
}

// KLIK NA OMOTNICU
letter.addEventListener("click", async () => {
    if (isAnimating) return;

    if (isOpen) {
        await closeLetter();
    } else {
        await openLetter();
    }
});

// Pokreni animacije u kutu.
if (
    !window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches
) {
    animateIdle();
}

const christmasMusic = document.getElementById("christmasMusic");

christmasMusic.volume = 0.35;

document.getElementById("letterToggle").addEventListener(
    "click",
    () => {
        christmasMusic.play().catch(error => {
            console.error("Greška reprodukcije:", error);
        });
    },
    { once: true }
);

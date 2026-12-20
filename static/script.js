
async function dohvatPoruke() {
    const response = await fetch('./instance/poruka.json');

    if (!response.ok) {
        throw new Error('Ne mogu dohvatiti poruku!');
    }

    return await response.json();
}

async function prikaziPoruku() {
    try {
        const podaci = await dohvatPoruke();

        document.querySelector('.porukaZaCuru').textContent =
            podaci.poruka;

    } catch (error) {
        console.error("Greška pri učitavanju poruke:", error);
    }
}

prikaziPoruku();

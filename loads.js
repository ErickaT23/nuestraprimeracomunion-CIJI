// ===================== LOADS.JS =====================
// 1) Lista de invitados
const guests = [
  { id: "1", name: "Abuelos Tuchan Ortiz", passes: 2 },
  { id: "2", name: "Aby", passes: 1 },
  { id: "3", name: "Tíos Arredondo Tuchán", passes: 2 },
  { id: "4", name: "Padrinos Carmen, Ico y Luca", passes: 3 },
  { id: "5", name: "Familia Cruz Domínguez", passes: 4 },
  { id: "6", name: "Tía Chichi y Lucía", passes: 2 },
  { id: "7", name: "Tía Karina e Hijas", passes: 3 },
  { id: "8", name: "Abuelos Ordóñez Medina", passes: 2 },
  { id: "9", name: "Familia Mansilla Ordóñez", passes: 2 },
  { id: "10", name: "Familia Ordóñez González", passes: 2 },
  { id: "11", name: "Tita y Momo", passes: 2 },
  { id: "12", name: "Familia Núñez López", passes: 4 },
  { id: "13", name: "Fam Cáceres Shleusner", passes: 3 },
  { id: "14", name: "Fam Cáceres Valiente", passes: 3 },
  { id: "15", name: "Fam Titus Cardenas", passes: 4 },
  { id: "16", name: "Fam Schieber Taracena", passes: 5 },
  { id: "17", name: "Fam Vizcaino Solares", passes: 4 },
  { id: "18", name: "Fam García García", passes: 3 },
  { id: "19", name: "Fam Cuevas Vidal", passes: 4 },
  { id: "20", name: "Carla y José Pablo", passes: 2 },
  { id: "21", name: "Dr Arévalo", passes: 1 },
  { id: "22", name: "Jessika y familia", passes: 3 },
  { id: "23", name: "Claudia Marroquín", passes: 2 },
  { id: "24", name: "Stefanie Aguilar", passes: 1 },
  { id: "25", name: "Ahinoa y familia", passes: 5 },
  { id: "26", name: "María Lucía y familia", passes: 4 },
  { id: "27", name: "Isabella y familia", passes: 4 },
  { id: "28", name: "Elena y familia", passes: 4 },
  { id: "29", name: "Annika y familia", passes: 4 },
  { id: "30", name: "Juan Ignacio y familia", passes: 4 },
  { id: "31", name: "Sebastián y familia", passes: 4 },
  { id: "32", name: "Markus y familia", passes: 3 },
  { id: "33", name: "Roland y familia", passes: 3 },
  { id: "34", name: "Alejandro y familia", passes: 3 },
  { id: "35", name: "", passes: 1 },
];

window.LocalGuestSeeds = {
  ...(window.LocalGuestSeeds || {}),
  "primera-comunion-2026": guests.reduce((acc, guest) => {
    acc[String(guest.id)] = {
      id: String(guest.id),
      nombre: guest.name,
      pases: Number(guest.passes || 1),
      activo: true,
    };
    return acc;
  }, {}),
};

window.seedEventGuestsToFirebase = async function seedEventGuestsToFirebase(explicitEventId) {
  const eventId = explicitEventId || window.config?.event?.defaultEventId || "primera-comunion-2026";
  const rsvpDB = window.RSVPDatabase;

  if (!rsvpDB?.migrateLocalGuestsToFirebase) {
    console.warn("RSVPDatabase no está disponible. Revisa que database.js esté cargado.");
    return { ok: false, guests: 0 };
  }

  await rsvpDB.seedEventConfigToFirebase?.(eventId, { force: true });
  const result = await rsvpDB.migrateLocalGuestsToFirebase(eventId, { force: true });
  console.log(`Invitados creados en Firebase: ${result.total || guests.length}`);
  return { ok: true, guests: result.total || guests.length };
};

// Helper: leer parámetros ?id=1
function getQueryParam(key) {
  const params = new URLSearchParams(window.location.search);
  return params.get(key);
}

function applyGuestData(guest) {
  const name = String(guest?.name || guest?.nombre || "Invitado");
  const passes = Math.max(1, Number(guest?.passes ?? guest?.pases ?? 1) || 1);
  const seatsText = `${passes} ${passes === 1 ? "lugar" : "lugares"}`;
  const rsvpSection = document.getElementById("rsvpSection");
  if (rsvpSection) rsvpSection.hidden = String(guest?.id) === "35";

  const nameInput = document.getElementById("rsvp-name");
  if (nameInput) nameInput.value = name;
  const reservedSeats = document.getElementById("reservedSeats");
  if (reservedSeats) reservedSeats.textContent = seatsText;

  const popupName = document.getElementById("rsvp-popup-name");
  if (popupName) popupName.value = name;
  const popupCount = document.getElementById("rsvp-popup-count");
  if (popupCount) {
    const german = document.body.classList.contains("language-german");
    popupCount.innerHTML = Array.from({ length: passes }, (_, index) => {
      const count = index + 1;
      const label = german ? (count === 1 ? "Platz" : "Plätze") : (count === 1 ? "lugar" : "lugares");
      return `<option value="${count}">${count} ${label}</option>`;
    }).join("");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const guestId = getQueryParam("id");

  // Si no hay id, no marcamos error: solo no hay invitado
  if (!guestId) {
    window.currentGuest = null;
    return;
  }

  const guest = guests.find((g) => String(g.id) === String(guestId));

  if (guest) {
    window.currentGuest = guest;

    // Si tienes estos elementos en alguna parte, los llena (opcional)
    const guestNameEl = document.getElementById("guest-name");
    const passesEl = document.getElementById("passes");

    if (guestNameEl) guestNameEl.textContent = guest.name;
    if (passesEl) {
      const p = Number(guest.passes || 1);
      passesEl.textContent = `${p} ${p === 1 ? "pase" : "pases"}`;
    }
    applyGuestData(guest);
    syncGuestFromFirebase(guestId);
  } else {
    window.currentGuest = null;

    const guestNameEl = document.getElementById("guest-name");
    if (guestNameEl) guestNameEl.textContent = "Invitado no encontrado";
    syncGuestFromFirebase(guestId);
  }
});

async function syncGuestFromFirebase(guestId) {
  const eventId = window.config?.event?.defaultEventId || "primera-comunion-2026";
  let lastSignature = "";

  const loadGuest = async () => {
    const database = window.RSVPDatabase;
    if (!database?.getInvitadoById) return false;

    try {
      const guest = await database.getInvitadoById(eventId, guestId);
      if (!guest || guest.activo === false) return true;

      const nextGuest = {
        id: String(guest.id || guestId),
        name: String(guest.nombre || "Invitado"),
        passes: Number(guest.pases || 1),
      };
      const signature = JSON.stringify(nextGuest);
      if (signature === lastSignature) return true;
      lastSignature = signature;
      window.currentGuest = nextGuest;
      applyGuestData(nextGuest);

      const guestNameEl = document.getElementById("guest-name");
      const passesEl = document.getElementById("passes");
      if (guestNameEl) guestNameEl.textContent = nextGuest.name;
      if (passesEl) {
        const p = nextGuest.passes;
        passesEl.textContent = `${p} ${p === 1 ? "pase" : "pases"}`;
      }
      window.dispatchEvent(new CustomEvent("guest:updated"));
      return true;
    } catch (error) {
      console.warn("No se pudo sincronizar el invitado:", error);
      return false;
    }
  };

  let attempts = 0;
  const waitForDatabase = setInterval(async () => {
    attempts += 1;
    if (await loadGuest() || attempts >= 20) clearInterval(waitForDatabase);
  }, 250);

  setInterval(loadGuest, 3000);
}

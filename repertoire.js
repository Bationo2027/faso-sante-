(() => {
  "use strict";

  const mapSection = document.getElementById("map");

  if (!mapSection || mapSection.dataset.directoryLoaded) return;
  mapSection.dataset.directoryLoaded = "true";

  // Présentation du répertoire
  const style = document.createElement("style");
  style.textContent = `
    .directory { margin-top: 18px; }
    .directory-controls {
      display: grid;
      gap: 9px;
      margin: 14px 0;
    }
    .directory-controls input,
    .directory-controls select {
      width: 100%;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: 10px;
      background: white;
      color: var(--ink);
      font: inherit;
    }
    .directory-count {
      color: var(--muted);
      font-size: 12px;
      margin: 10px 0;
    }
    .facility-card {
      background: white;
      border: 1px solid var(--line);
      border-radius: 13px;
      padding: 14px;
      margin-bottom: 11px;
    }
    .facility-card h4 {
      margin: 0 0 7px;
      font-size: 16px;
    }
    .facility-card p {
      margin: 6px 0;
      font-size: 13px;
      line-height: 1.5;
      color: var(--ink);
    }
    .facility-status {
      display: inline-block;
      padding: 5px 9px;
      border-radius: 20px;
      background: #fff4d6;
      color: #765500;
      font-size: 11px;
      margin: 5px 0;
    }
    .facility-status.confirmed {
      background: #e2f3e8;
      color: #075b32;
    }
    .facility-status.unverified {
      background: #fce8e8;
      color: #9b2020;
    }
    .facility-card a {
      color: var(--g);
      overflow-wrap: anywhere;
    }
    .facility-sources {
      font-size: 12px;
      margin-top: 10px;
    }
    .facility-sources a {
      display: block;
      margin-top: 5px;
    }
    .directory-empty {
      padding: 15px;
      background: #fff8dc;
      border-radius: 10px;
      font-size: 13px;
      line-height: 1.5;
    }
    @media(min-width:650px) {
      .directory-controls {
        grid-template-columns: 2fr 1fr 1fr;
      }
    }
  `;
  document.head.appendChild(style);

  const directory = document.createElement("div");
  directory.className = "directory";

  directory.innerHTML = `
    <h3>Répertoire des établissements</h3>
    <p>Recherchez une structure sanitaire à Ouagadougou.</p>

    <div class="directory-controls">
      <input
        id="facility-search"
        type="search"
        placeholder="Nom, quartier ou secteur..."
        aria-label="Rechercher un établissement"
      >

      <select id="facility-type" aria-label="Filtrer par type">
        <option value="">Tous les types</option>
      </select>

      <select id="facility-status" aria-label="Filtrer par validation">
        <option value="">Tous les statuts</option>
        <option value="confirmed">Confirmé</option>
        <option value="partial">Informations partielles</option>
        <option value="to_verify">À vérifier</option>
        <option value="unverified">Non vérifié</option>
      </select>
    </div>

    <div id="facility-count" class="directory-count">
      Chargement du répertoire...
    </div>

    <div id="facility-list" aria-live="polite"></div>

    <div class="note">
      Important : les fiches incomplètes sont signalées.
      Vérifiez les coordonnées auprès de l'établissement
      avant de vous déplacer. Ce répertoire est encore en
      cours de validation.
    </div>
  `;

  mapSection.appendChild(directory);

  const searchInput = directory.querySelector("#facility-search");
  const typeSelect = directory.querySelector("#facility-type");
  const statusSelect = directory.querySelector("#facility-status");
  const list = directory.querySelector("#facility-list");
  const count = directory.querySelector("#facility-count");

  const statusLabels = {
    confirmed: "Information confirmée",
    partial: "Informations partielles",
    to_verify: "À vérifier",
    unverified: "Non vérifié"
  };

  function addText(parent, tag, value) {
    if (value === null || value === undefined || value === "") return;

    const element = document.createElement(tag);
    element.textContent = value;
    parent.appendChild(element);
    return element;
  }

  function addLink(parent, url, label) {
    if (!url) return;

    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;

      const link = document.createElement("a");
      link.href = parsed.href;
      link.textContent = label || parsed.hostname;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      parent.appendChild(link);
    } catch (_) {
      // Une adresse incorrecte n'est pas affichée.
    }
  }

  function createCard(facility) {
    const card = document.createElement("article");
    card.className = "facility-card";

    addText(card, "h4", facility.name);

    const type = [facility.type, facility.city]
      .filter(Boolean)
      .join(" · ");

    addText(card, "p", type);
if (facility.ownership) {
  const ownershipLabels = {
    public: "Établissement public",
    private: "Établissement privé",
    private_nonprofit: "Établissement privé à but non lucratif"
  };

  addText(
    card,
    "p",
    ownershipLabels[facility.ownership] || facility.ownership
  );
}

    const status = document.createElement("span");
    status.className = "facility-status";

    if (facility.verification_status === "confirmed") {
      status.classList.add("confirmed");
    }

    if (facility.verification_status === "unverified") {
      status.classList.add("unverified");
    }

    status.textContent =
      statusLabels[facility.verification_status] || "Statut inconnu";

    card.appendChild(status);

    addText(card, "p", facility.address);

    if (facility.district) {
      addText(card, "p", "District : " + facility.district);
    }

    if (facility.sector) {
      addText(card, "p", "Secteur : " + facility.sector);
    }

    if (facility.phones && facility.phones.length) {
      addText(card, "p", "Téléphone(s) : " + facility.phones.join(" / "));
    }

    if (facility.email) {
      const email = document.createElement("p");
      email.textContent = "Courriel : " + facility.email;
      card.appendChild(email);
    }

    if (facility.website) {
      const website = document.createElement("p");
      website.textContent = "Site : ";
      addLink(website, facility.website, facility.website);
      card.appendChild(website);
    }

    if (facility.services && facility.services.length) {
      addText(card, "p", "Services mentionnés : " +
        facility.services.join(", "));
    }

    if (facility.opening_hours) {
      addText(card, "p", "Horaires : " + facility.opening_hours);
    }
if (facility.last_verified) {
  addText(
    card,
    "p",
    "Dernière vérification : " + facility.last_verified
  );
}

    if (facility.verification_note) {
      addText(card, "p", facility.verification_note);
    }

    if (facility.sources && facility.sources.length) {
      const sources = document.createElement("div");
      sources.className = "facility-sources";
      addText(sources, "strong", "Sources :");

      facility.sources.forEach(source => {
        addLink(sources, source.url, source.title || "Consulter la source");
      });

      card.appendChild(sources);
    }

    return card;
  }

  let facilities = [];
function normalizeText(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .trim()
    .replace(/\s+/g, " ");
}

  function displayFacilities() {
    const query = normalizeText(searchInput.value);
    const selectedType = typeSelect.value;
    const selectedStatus = statusSelect.value;

    const filtered = facilities.filter(facility => {
      const searchable = normalizeText([
  facility.name,
  facility.type,
  facility.city,
  facility.district,
  facility.sector,
  facility.address,
  ...(facility.aliases || [])
].filter(Boolean).join(" "));

      return (
  query.split(" ").every(word => searchable.includes(word)) &&
  (!selectedType || facility.type === selectedType) &&
  (!selectedStatus ||
    facility.verification_status === selectedStatus)
);
    });

    list.replaceChildren();

    count.textContent =
      filtered.length + " établissement(s) trouvé(s) sur " +
      facilities.length + ".";

    if (!filtered.length) {
      const empty = document.createElement("div");
      empty.className = "directory-empty";
      empty.textContent =
        "Aucun établissement ne correspond à votre recherche.";
      list.appendChild(empty);
      return;
    }

    filtered.forEach(facility => {
      list.appendChild(createCard(facility));
    });
  }

  searchInput.addEventListener("input", displayFacilities);
  typeSelect.addEventListener("change", displayFacilities);
  statusSelect.addEventListener("change", displayFacilities);

  // Chargement du fichier JSON
  fetch("./etablissements.json")
    .then(response => {
      if (!response.ok) {
        throw new Error("Impossible de charger le fichier JSON.");
      }
      return response.json();
    })
    .then(data => {
      if (!data || !Array.isArray(data.facilities)) {
        throw new Error("Format du répertoire incorrect.");
      }

      facilities = data.facilities;
window.fasoFacilities = facilities;
window.dispatchEvent(new Event("fasoFacilitiesReady"));

      const types = [...new Set(
        facilities.map(f => f.type).filter(Boolean)
      )].sort();

      types.forEach(type => {
        const option = document.createElement("option");
        option.value = type;
        option.textContent = type;
        typeSelect.appendChild(option);
      });

      displayFacilities();
    })
    .catch(error => {
      console.error("Faso Santé :", error);

      count.textContent = "Le répertoire n'a pas pu être chargé.";

      const message = document.createElement("div");
      message.className = "directory-empty";
      message.textContent =
        "Impossible de charger les établissements. " +
        "Vérifiez que etablissements.json est bien présent " +
        "à côté de index.html et repertoire.js dans GitHub.";

      list.appendChild(message);
    });

})();
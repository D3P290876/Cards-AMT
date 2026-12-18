const PACK_COST = 100;
const PACK_SIZE = 5;
const STORAGE_KEY = "orebound-save-v1";

const rarities = [
  { name: "Common", color: "#a9b5b4", weight: 42, ores: ["Stone", "Coal", "Copper", "Iron", "Silver", "Tungsten", "Sulfur", "Baryte", "Kappa", "Noobite", "Garnet", "Titanium"] },
  { name: "Uncommon", color: "#78d8bd", weight: 29, ores: ["Gold", "Platinum", "Moonstone", "Opal", "Topaz", "Ruby", "Sapphire", "Emerald", "Diamond", "Amethyst", "Frostarium", "Mithril", "Azure", "Frawstbyte", "Uranium"] },
  { name: "Rare", color: "#79a9ff", weight: 17, ores: ["Dragonglass", "Dragonstone", "Painite", "Orichalcum", "Serendibite", "Shadow Metal", "Corium", "Firecrystal", "Solarium", "Soulstone", "Promethium", "Nullstone", "Darkmatter", "Antimatter", "Frightstone", "Mightstone"] },
  { name: "Epic", color: "#d294ff", weight: 8, ores: ["Havium", "Illuminunium", "Constellatium", "Rainbonite", "Twitchite", "Symmetrium", "Unobtainium", "Valhalum", "Yunium", "Redmatter", "Nihilium", "Nightmarium"] },
  { name: "Legendary", color: "#ffc978", weight: 3.5, ores: ["Ambrosia", "Boomite", "Element V", "Newtonium", "Plutonium", "Stellarite", "Sinistyte E", "Sinistyte K", "Sinistyte L", "Sinistyte M", "Sinistyte S"] },
  { name: "Mythic", color: "#ff8cb4", weight: 0.5, ores: ["Alexandrite", "Giftium", "Gingerbreadium", "Peppermintium", "Pumpkinite"] }
];

const allOres = rarities.flatMap((rarity) => rarity.ores.map((name) => ({ name, rarity: rarity.name, color: rarity.color })));
const oreByName = new Map(allOres.map((ore) => [ore.name, ore]));
const emptySave = () => ({ coins: 500, collection: {}, packsOpened: 0 });

function loadSave() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return emptySave();

  const parsed = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || !Number.isFinite(parsed.coins) || !parsed.collection || typeof parsed.collection !== "object") {
    return emptySave();
  }
  return {
    coins: Math.max(0, Math.floor(parsed.coins)),
    collection: parsed.collection,
    packsOpened: Number.isFinite(parsed.packsOpened) ? Math.max(0, Math.floor(parsed.packsOpened)) : 0
  };
}

let save = loadSave();
const coinCount = document.querySelector("#coin-count");
const uniqueCount = document.querySelector("#unique-count");
const totalCount = document.querySelector("#total-count");
const collectionTotal = document.querySelector("#collection-total");
const collectionGrid = document.querySelector("#collection-grid");
const openButton = document.querySelector("#open-pack");
const openMessage = document.querySelector("#open-message");
const revealDialog = document.querySelector("#reveal-dialog");
const revealGrid = document.querySelector("#reveal-grid");
let latestPull = [];

totalCount.textContent = String(allOres.length);

function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
}

function render() {
  const collected = allOres.filter((ore) => Number.isInteger(save.collection[ore.name]) && save.collection[ore.name] > 0);
  const totalCards = Object.values(save.collection).reduce((sum, count) => sum + (Number.isInteger(count) && count > 0 ? count : 0), 0);
  coinCount.textContent = save.coins.toLocaleString();
  uniqueCount.textContent = String(collected.length);
  collectionTotal.textContent = `(${totalCards})`;
  openButton.disabled = save.coins < PACK_COST;
  openMessage.textContent = save.coins < PACK_COST ? "Not enough coins — reset progress to start fresh." : "";

  if (collected.length === 0) {
    collectionGrid.innerHTML = '<div class="empty-collection">Your collection is waiting to be unearthed. Open your first pack to get started.</div>';
    return;
  }

  collectionGrid.innerHTML = collected
    .sort((a, b) => rarities.findIndex((rarity) => rarity.name === b.rarity) - rarities.findIndex((rarity) => rarity.name === a.rarity) || a.name.localeCompare(b.name))
    .map((ore) => `
      <article class="ore-card" style="--rarity-color: ${ore.color}">
        <div class="ore-art"><img src="${imagePath(ore.name)}" alt="${escapeHtml(ore.name)} sprite"></div>
        <div class="ore-name">${escapeHtml(ore.name)}</div>
        <div class="ore-info"><span class="rarity-name">${ore.rarity}</span><span class="ore-quantity">×${save.collection[ore.name]}</span></div>
      </article>
    `)
    .join("");
}

function imagePath(name) {
  return `src/${encodeURIComponent(name)}.png`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function drawOre() {
  const roll = Math.random() * 100;
  let threshold = 0;
  const rarity = rarities.find((item) => {
    threshold += item.weight;
    return roll < threshold;
  }) || rarities[0];
  const name = rarity.ores[Math.floor(Math.random() * rarity.ores.length)];
  return oreByName.get(name);
}

function openPack() {
  if (save.coins < PACK_COST) return;

  const previousCollection = { ...save.collection };
  save.coins -= PACK_COST;
  save.packsOpened += 1;
  latestPull = Array.from({ length: PACK_SIZE }, drawOre);
  latestPull.forEach((ore) => {
    save.collection[ore.name] = (save.collection[ore.name] || 0) + 1;
  });
  persist();
  render();
  renderReveal(previousCollection);
  revealDialog.showModal();
}

function renderReveal(previousCollection) {
  const seenInPull = new Set();
  revealGrid.innerHTML = latestPull.map((ore) => {
    const isNew = !previousCollection[ore.name] && !seenInPull.has(ore.name);
    seenInPull.add(ore.name);
    return `
      <article class="reveal-card" style="--rarity-color: ${ore.color}">
        <img src="${imagePath(ore.name)}" alt="${escapeHtml(ore.name)} sprite">
        <div class="ore-name">${escapeHtml(ore.name)}</div>
        <div class="rarity-name">${ore.rarity}</div>
        ${isNew ? '<span class="new-tag">New discovery</span>' : ""}
      </article>
    `;
  }).join("");
}

openButton.addEventListener("click", openPack);
document.querySelector("#close-reveal").addEventListener("click", () => revealDialog.close());
document.querySelector("#continue-button").addEventListener("click", () => revealDialog.close());
revealDialog.addEventListener("click", (event) => {
  if (event.target === revealDialog) revealDialog.close();
});
document.querySelector("#reset-game").addEventListener("click", () => {
  if (!window.confirm("Reset your coins and collection? This cannot be undone.")) return;
  save = emptySave();
  persist();
  render();
});

render();
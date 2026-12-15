const STORAGE_KEY = "my-songbook-v1";

const SEED_SONGS = [
  { title: "Lemon", artist: "米津玄師" },
  { title: "アイドル", artist: "YOASOBI" },
  { title: "夜に駆ける", artist: "YOASOBI" },
  { title: "Pretender", artist: "Official髭男dism" },
  { title: "Subtitle", artist: "Official髭男dism" },
  { title: "残響散歌", artist: "Aimer" },
  { title: "カタオモイ", artist: "Aimer" },
  { title: "ドライフラワー", artist: "優里" },
  { title: "ベテルギウス", artist: "優里" },
  { title: "怪獣の花唄", artist: "Vaundy" },
  { title: "踊り子", artist: "Vaundy" },
  { title: "The Answer", artist: "なにわ男子" },
  { title: "Make you happy", artist: "NiziU" },
  { title: "なんでもないや", artist: "RADWIMPS" },
  { title: "前前前世", artist: "RADWIMPS" },
  { title: "天体観測", artist: "BUMP OF CHICKEN" },
  { title: "Bling-Bang-Bang-Born", artist: "Creepy Nuts" },
  { title: "残酷な天使のテーゼ", artist: "高橋洋子" },
  { title: "紅蓮華", artist: "LiSA" },
  { title: "炎", artist: "LiSA" },
  { title: "打上花火", artist: "DAOKO × 米津玄師" },
  { title: "恋", artist: "星野源" },
  { title: "アイデア", artist: "星野源" },
  { title: "花になって", artist: "緑黄色社会" },
  { title: "Mela!", artist: "緑黄色社会" },
  { title: "第ゼロ感", artist: "10-FEET" },
  { title: "ライラック", artist: "Mrs. GREEN APPLE" },
  { title: "ダンスホール", artist: "Mrs. GREEN APPLE" },
  { title: "点描の唄", artist: "Mrs. GREEN APPLE" },
  { title: "うっせぇわ", artist: "Ado" },
];

let songs = [];
let filter = "all";
let searchQuery = "";
let editingId = null;

const els = {
  list: document.getElementById("song-list"),
  empty: document.getElementById("empty"),
  stats: document.getElementById("stats"),
  search: document.getElementById("search"),
  addForm: document.getElementById("add-form"),
  titleInput: document.getElementById("title-input"),
  artistInput: document.getElementById("artist-input"),
  filters: document.querySelectorAll(".filter"),
  dialog: document.getElementById("edit-dialog"),
  editForm: document.getElementById("edit-form"),
  editTitle: document.getElementById("edit-title"),
  editArtist: document.getElementById("edit-artist"),
  editNote: document.getElementById("edit-note"),
  editCancel: document.getElementById("edit-cancel"),
  editDelete: document.getElementById("edit-delete"),
  exportBtn: document.getElementById("export-btn"),
  importInput: document.getElementById("import-input"),
  resetBtn: document.getElementById("reset-btn"),
};

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : `s-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function createSeed() {
  return SEED_SONGS.map((song, index) => ({
    id: uid(),
    title: song.title,
    artist: song.artist,
    heard: false,
    singable: false,
    note: "",
    order: index,
  }));
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeed();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return createSeed();
    return parsed.map((song, index) => ({
      id: song.id || uid(),
      title: String(song.title || "無題"),
      artist: String(song.artist || ""),
      heard: Boolean(song.heard),
      singable: Boolean(song.singable),
      note: String(song.note || ""),
      order: typeof song.order === "number" ? song.order : index,
    }));
  } catch {
    return createSeed();
  }
}

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
}

function visibleSongs() {
  const q = searchQuery.trim().toLowerCase();
  return songs
    .slice()
    .sort((a, b) => a.order - b.order)
    .filter((song) => {
      if (filter === "heard" && !song.heard) return false;
      if (filter === "singable" && !song.singable) return false;
      if (filter === "todo" && (song.heard || song.singable)) return false;
      if (!q) return true;
      return (
        song.title.toLowerCase().includes(q) ||
        song.artist.toLowerCase().includes(q) ||
        song.note.toLowerCase().includes(q)
      );
    });
}

function renderStats() {
  const total = songs.length;
  const heard = songs.filter((s) => s.heard).length;
  const singable = songs.filter((s) => s.singable).length;
  els.stats.innerHTML = `
    <span>全 <strong>${total}</strong> 曲</span>
    <span>聞いた <strong>${heard}</strong></span>
    <span>歌える <strong>${singable}</strong></span>
  `;
}

function renderList() {
  const items = visibleSongs();
  els.list.innerHTML = "";
  els.empty.hidden = items.length > 0;

  items.forEach((song, index) => {
    const li = document.createElement("li");
    li.className = `song${song.singable ? " is-singable" : ""}`;
    li.style.animationDelay = `${Math.min(index, 12) * 0.03}s`;
    li.dataset.id = song.id;

    const noteHtml = song.note
      ? `<p class="song-note">${escapeHtml(song.note)}</p>`
      : "";

    li.innerHTML = `
      <div class="song-meta">
        <h2 class="song-title">${escapeHtml(song.title)}</h2>
        <p class="song-artist">${escapeHtml(song.artist || "アーティスト未設定")}</p>
        ${noteHtml}
      </div>
      <div class="song-actions">
        <label class="check heard${song.heard ? " is-on" : ""}">
          <input type="checkbox" data-field="heard" ${song.heard ? "checked" : ""} />
          <span class="mark" aria-hidden="true"></span>
          聞いた
        </label>
        <label class="check singable${song.singable ? " is-on" : ""}">
          <input type="checkbox" data-field="singable" ${song.singable ? "checked" : ""} />
          <span class="mark" aria-hidden="true"></span>
          歌える
        </label>
        <button type="button" class="icon-btn" data-action="edit" aria-label="編集">✎</button>
      </div>
    `;

    els.list.appendChild(li);
  });

  renderStats();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function findSong(id) {
  return songs.find((song) => song.id === id);
}

function openEdit(id) {
  const song = findSong(id);
  if (!song) return;
  editingId = id;
  els.editTitle.value = song.title;
  els.editArtist.value = song.artist;
  els.editNote.value = song.note;
  els.dialog.showModal();
  els.editTitle.focus();
}

els.list.addEventListener("change", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== "checkbox") return;
  const row = input.closest(".song");
  if (!row) return;
  const song = findSong(row.dataset.id);
  if (!song) return;
  const field = input.dataset.field;
  song[field] = input.checked;
  if (field === "singable" && song.singable) song.heard = true;
  save();
  renderList();
});

els.list.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action='edit']");
  if (!button) return;
  const row = button.closest(".song");
  if (!row) return;
  openEdit(row.dataset.id);
});

els.filters.forEach((button) => {
  button.addEventListener("click", () => {
    filter = button.dataset.filter;
    els.filters.forEach((btn) => {
      const active = btn === button;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderList();
  });
});

els.search.addEventListener("input", () => {
  searchQuery = els.search.value;
  renderList();
});

els.addForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = els.titleInput.value.trim();
  const artist = els.artistInput.value.trim();
  if (!title) return;
  const maxOrder = songs.reduce((max, song) => Math.max(max, song.order), -1);
  songs.push({
    id: uid(),
    title,
    artist,
    heard: false,
    singable: false,
    note: "",
    order: maxOrder + 1,
  });
  els.addForm.reset();
  els.titleInput.focus();
  save();
  renderList();
});

els.editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const song = findSong(editingId);
  if (!song) return;
  song.title = els.editTitle.value.trim() || song.title;
  song.artist = els.editArtist.value.trim();
  song.note = els.editNote.value.trim();
  save();
  els.dialog.close();
  editingId = null;
  renderList();
});

els.editCancel.addEventListener("click", () => {
  els.dialog.close();
  editingId = null;
});

els.editDelete.addEventListener("click", () => {
  if (!editingId) return;
  if (!confirm("この曲をリストから削除しますか？")) return;
  songs = songs.filter((song) => song.id !== editingId);
  save();
  els.dialog.close();
  editingId = null;
  renderList();
});

els.exportBtn.addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(songs, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `my-songbook-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

els.importInput.addEventListener("change", async () => {
  const file = els.importInput.files?.[0];
  els.importInput.value = "";
  if (!file) return;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) throw new Error("invalid");
    songs = parsed.map((song, index) => ({
      id: song.id || uid(),
      title: String(song.title || "無題"),
      artist: String(song.artist || ""),
      heard: Boolean(song.heard),
      singable: Boolean(song.singable),
      note: String(song.note || ""),
      order: typeof song.order === "number" ? song.order : index,
    }));
    save();
    renderList();
  } catch {
    alert("読み込みに失敗しました。JSONファイルを確認してください。");
  }
});

els.resetBtn.addEventListener("click", () => {
  if (!confirm("チェック状態も含めて、初期の30曲リストに戻しますか？")) return;
  songs = createSeed();
  save();
  renderList();
});

songs = load();
renderList();

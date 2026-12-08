import { transliterate } from "./phoneticEngine.js";
import { vocabulary, themes, genres, ruleGuide } from "./data.js";

const $ = (selector) => document.querySelector(selector);
const input = $("#phonetic-input");
const output = $("#transliteration-output");
const parseOutput = $("#parse-output");
const badgeOutput = $("#rule-badges");
const toast = $("#toast");
const options = () => ({ aspirated: $("#aspirated-mode").value, medial: $("#medial-mode").value, dialect: $("#dialect-mode").value });
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2200);
}

async function copyText(text, message = "已複製到剪貼簿") {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error("Clipboard API unavailable");
    }
  } catch {
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    document.body.append(helper);
    helper.select();
    const copied = document.execCommand("copy");
    helper.remove();
    if (!copied) { showToast("複製失敗，請手動選取文字"); return; }
  }
  showToast(message);
}

function renderConversion() {
  const value = input.value.trim();
  if (!value) {
    output.textContent = "輸入拼音開始轉換";
    parseOutput.innerHTML = '<span class="muted">聲母＋介音＋元音＋韻尾＋聲調</span>';
    badgeOutput.innerHTML = '<span class="muted">規則標籤將顯示於此</span>';
    return;
  }
  const result = transliterate(value, options());
  output.textContent = result.text;
  parseOutput.replaceChildren();
  result.syllables.forEach((syllable) => {
    if (!syllable) return;
    const chip = document.createElement("span");
    chip.className = "parse-chip";
    chip.innerHTML = `<b>${escapeHTML(syllable.raw)}</b>　聲 ${escapeHTML(syllable.initial || "∅")} · 介 ${escapeHTML(syllable.medial || "∅")} · 元 ${escapeHTML(syllable.nucleus || "∅")} · 尾 ${escapeHTML(syllable.coda || "∅")} · 調 ${escapeHTML(syllable.tone || "未標")}`;
    parseOutput.append(chip);
  });
  badgeOutput.replaceChildren();
  const labels = result.rules.length ? result.rules : ["基本拼寫保留"];
  labels.forEach((label) => {
    const badge = document.createElement("span"); badge.className = "rule-badge"; badge.textContent = label; badgeOutput.append(badge);
  });
}
function escapeHTML(value) { return String(value).replace(/[&<>"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

input.addEventListener("input", renderConversion);
$("#convert-button").addEventListener("click", renderConversion);
["#aspirated-mode", "#medial-mode", "#dialect-mode"].forEach((selector) => $(selector).addEventListener("change", renderConversion));
document.querySelectorAll("[data-example]").forEach((button) => button.addEventListener("click", () => { input.value = button.dataset.example; renderConversion(); input.focus(); }));
$("#copy-transliteration").addEventListener("click", () => copyText(output.textContent, "擬音已複製"));

const categoryNames = { nasal:"成音節鼻音", initial:"聲母防雷", open:"陰聲與撞字", checked:"入聲韻尾", culture:"文化詞彙" };
function renderVocabulary() {
  const query = $("#vocab-search").value.trim().toLocaleLowerCase();
  const category = $("#category-filter").value;
  const items = vocabulary.filter((item) => (category === "all" || item.category === category) && [item.word,item.meaning,item.sixian,item.miaoli,item.phonetic,item.note].join(" ").toLocaleLowerCase().includes(query));
  $("#vocab-count").textContent = `${items.length} 筆詞彙`;
  const list = $("#vocab-list"); list.replaceChildren();
  if (!items.length) { list.innerHTML = '<p class="empty-state">找不到符合條件的詞彙，試試其他關鍵字。</p>'; return; }
  items.forEach((item) => {
    const card = document.createElement("article"); card.className = "vocab-card";
    const top = document.createElement("div"); top.className = "vocab-card-top";
    const title = document.createElement("h3"); title.textContent = item.word;
    const tag = document.createElement("span"); tag.className = "category-tag"; tag.textContent = categoryNames[item.category] || item.category;
    top.append(title,tag);
    const meaning = document.createElement("p"); meaning.className="vocab-meaning"; meaning.textContent=item.meaning;
    const pron = document.createElement("div"); pron.className="vocab-pron"; pron.textContent=`四縣 ${item.sixian}　/　苗栗 ${item.miaoli}`;
    const phon = document.createElement("div"); phon.className="vocab-phonetic"; phon.textContent=item.phonetic;
    const note = document.createElement("p"); note.className="vocab-note"; note.textContent=`${item.languages.join(" · ")}｜${item.note}`;
    const actions=document.createElement("div"); actions.className="vocab-actions";
    const copy=document.createElement("button"); copy.type="button"; copy.className="small-button"; copy.textContent="複製擬音"; copy.addEventListener("click",()=>copyText(item.phonetic,`${item.word} 擬音已複製`));
    const add=document.createElement("button"); add.type="button"; add.className="small-button"; add.textContent="＋加入歌詞草稿"; add.addEventListener("click",()=>appendDraft(`${item.word}（${item.sixian}） ${item.phonetic}`));
    actions.append(copy,add); card.append(top,meaning,pron,phon,note,actions); list.append(card);
  });
}
$("#vocab-search").addEventListener("input",renderVocabulary);
$("#category-filter").addEventListener("change",renderVocabulary);

const themeSelect=$("#theme-select"),genreSelect=$("#genre-select");
themes.forEach((theme)=>themeSelect.add(new Option(theme.label,theme.id)));
genres.forEach((genre)=>genreSelect.add(new Option(genre.label,genre.id)));
function selectedTheme(){return themes.find((item)=>item.id===themeSelect.value)||themes[0];}
function selectedGenre(){return genres.find((item)=>item.id===genreSelect.value)||genres[0];}
function renderSong(randomize=false){
  const theme=randomize?themes[Math.floor(Math.random()*themes.length)]:selectedTheme();
  const genre=randomize?genres[Math.floor(Math.random()*genres.length)]:selectedGenre();
  themeSelect.value=theme.id;genreSelect.value=genre.id;
  $("#song-title").textContent=theme.title;
  $("#style-prompt").textContent=genre.style+`, inspired by ${theme.motif}.`;
  const lyricBox=$("#lyrics-output");lyricBox.replaceChildren();
  [["客語漢字",theme.verse[0]],["客語拼音",theme.verse[1]],["AI 唱腔擬音",safePhonetic(theme.verse[2])],["客語漢字",theme.chorus[0]],["客語拼音",theme.chorus[1]],["AI 唱腔擬音",safePhonetic(theme.chorus[2])]].forEach(([label,text])=>{
    const line=document.createElement("p");line.className="lyric-line"+(label==="AI 唱腔擬音"?" lyric-phonetic":"");const tag=document.createElement("span");tag.textContent=label;line.append(tag,document.createTextNode(text));lyricBox.append(line);
  });
}
function safePhonetic(value){return value.replace(/\bph/g,"пh").replace(/tsh/g,"цh").replace(/\bki(?=[aeou])/g,"ґi");}
$("#generate-song").addEventListener("click",()=>renderSong(true));
themeSelect.addEventListener("change",()=>renderSong());genreSelect.addEventListener("change",()=>renderSong());
function lyricText(){return [...document.querySelectorAll("#lyrics-output .lyric-line")].map((line)=>line.textContent).join("\n");}
$("#copy-prompt").addEventListener("click",()=>copyText($("#style-prompt").textContent,"Style Prompt 已複製"));
$("#copy-lyrics").addEventListener("click",()=>copyText(lyricText(),"三行對照歌詞已複製"));
$("#copy-project").addEventListener("click",()=>copyText(`${$("#song-title").textContent}\n\n${lyricText()}\n\nAI Style Prompt\n${$("#style-prompt").textContent}`,"完整創作企劃已複製"));

ruleGuide.forEach((rule,index)=>{const card=document.createElement("article");card.className="rule-card";card.innerHTML=`<span class="rule-index">0${index+1}</span><h3>${escapeHTML(rule.title)}</h3><p>${escapeHTML(rule.text)}</p><div class="rule-example">${escapeHTML(rule.example)}</div><details><summary>查看設計說明</summary><p>${escapeHTML(rule.detail)}</p></details>`;$("#rules-list").append(card);});

const draft=$("#draft-board");
function updateDraftCount(){ $("#draft-count").textContent=`${[...draft.value].length} 字`; }
function appendDraft(text){draft.value=draft.value.trim()?`${draft.value.trim()}\n${text}`:text;updateDraftCount();showToast("已加入創作草稿");}
draft.addEventListener("input",updateDraftCount);
$("#copy-draft").addEventListener("click",()=>copyText(draft.value,"草稿已複製"));
$("#clear-draft").addEventListener("click",()=>{draft.value="";updateDraftCount();showToast("草稿已清空");});

renderConversion();renderVocabulary();renderSong();updateDraftCount();

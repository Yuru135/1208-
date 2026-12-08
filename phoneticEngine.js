const INITIALS = ["tsh", "ch", "ph", "th", "kh", "ng", "sh", "ts", "p", "b", "m", "f", "v", "t", "d", "n", "l", "k", "g", "h", "s", "z", "j", "c", "w", "y", "r"];
const SPECIAL = {"ngˇ":"응","mˇ":"음","nˇ":"은"};
const TONES = /[ˊˇˋˆˋ˙]/g;
function normaliseTone(value){return value.replace(/[ˊˇˋˆ˙]/g,"");}
function parseSyllable(raw,dialect="sixian"){
  const source=raw.trim().toLowerCase(); if(!source) return null;
  const toneMatch=source.match(/[ˊˇˋˆ˙]/g)||[]; const tone=toneMatch.join(""); const base=normaliseTone(source);
  const initial=INITIALS.find(item=>base.startsWith(item))||""; const rest=base.slice(initial.length);
  const medial=rest.startsWith("i")||rest.startsWith("u")?rest[0]:"";
  const codaMatch=rest.match(/(ng|[mnbdg])$/); const coda=codaMatch?codaMatch[0]:"";
  const nucleus=rest.slice(medial.length,coda? -coda.length:undefined);
  return {raw,base,initial,medial,nucleus,coda,tone,dialect,special:SPECIAL[base+(tone||"")]||null};
}
function convertSyllable(raw,options={}){
  const dialect=options.dialect||"sixian",asp=options.aspirated||"uk",medialMode=options.medial||"accent";
  const parsed=parseSyllable(raw,dialect); if(!parsed)return {text:"",parsed:null,rules:[]};
  if(parsed.special)return {text:parsed.special,parsed,rules:[`韓文成音節鼻音: ${raw}→${parsed.special}`]};
  const exact={"kiong":medialMode==="y"?"ґyáng":"ґyáng","kiang":medialMode==="y"?"ґyáng":"ґiáng","iu":medialMode==="y"?"yeu":"yéu","ieu":medialMode==="y"?"yeu":"iéu","vunˊ":"บún"};
  if(exact[parsed.base+(parsed.tone||"")]){
    const text=exact[parsed.base+(parsed.tone||"")];
    const rules=[];
    if(parsed.base.startsWith("k"))rules.push("聲母防雷: k→ґ");
    if(parsed.base==="kiong"||parsed.base==="kiang"||parsed.base==="ieu")rules.push("i 介音與韻母組合轉寫");
    if(parsed.base==="vun")rules.push("泰文唇音映射: v→บ","越南文帶調母音");
    return {text,parsed,rules};
  }
  let value=parsed.base; const rules=[];
  const isTsh=value.startsWith("tsh"); if(isTsh){value="цh"+value.slice(3);rules.push("聲母防雷: tsh→цh");}
  if(value.startsWith("ph")){value=(asp==="bhh"?"bhh":"пh")+value.slice(2);rules.push(`送氣音防雷: ph→${asp==="bhh"?"bhh":"пh"}`);}
  else if(value.startsWith("p")&&/[aeiou]/.test(value[1]||"")){value=(asp==="bhh"?"bhh":"пh")+value.slice(1);rules.push(`送氣音防雷: p→${asp==="bhh"?"bhh":"пh"}`);}
  if(/^k(?=[iey])/.test(value)){value="ґ"+value.slice(1);rules.push("聲母防雷: k→ґ");}
  value=value.replace(/ki(?=[aeou])/g,"ґi");
  const vowelRules={"sư":"sư","si":"si","sun":"sún","bed":"bed","ud":"búd","od":"sód","ug":"búg","man":"mán","ban":"bán","son":"són","sang":"sáng","mud":"múd"};
  const clean=normaliseTone(value); if(vowelRules[clean]){value=vowelRules[clean];rules.push("越南帶調母音：避免英文撞字");}
  if(medialMode==="y") value=value.replace(/ieu/g,"yeu").replace(/ie/g,"ye").replace(/ia/g,"ya").replace(/ion/g,"yon").replace(/ien/g,"yen").replace(/ian/g,"yan");
  else value=value.replace(/ieu/g,"iéu").replace(/ie/g,"ié").replace(/ia/g,"iá").replace(/ion/g,"yon").replace(/ien/g,"yen").replace(/ian/g,"yan");
  if(/(?:[bdg])$/.test(value)){rules.push(`入聲韻尾保留: -${value.slice(-1)}`);}
  if(dialect==="miaoli"&&/^n/.test(parsed.base)){rules.push("苗栗腔：標記無捲舌聲母");}
  if(/^v/.test(value)){value="บ"+value.slice(1);rules.push("泰文唇音映射: v→บ");}
  return {text:value,parsed,rules};
}
export function transliterate(text,options={}){
  const syllables=text.trim().split(/\s+/).filter(Boolean); const results=syllables.map(s=>convertSyllable(s,options));
  return {text:results.map(r=>r.text).join(" "),syllables:results.map(r=>r.parsed),rules:[...new Set(results.flatMap(r=>r.rules))]};
}
export function convertWord(word,options={}){return transliterate(word,options).text;}
export function explainSyllable(raw,options={}){const item=convertSyllable(raw,options);return {...item.parsed,output:item.text,rules:item.rules};}


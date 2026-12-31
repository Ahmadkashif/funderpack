// Tidies names as people really write them: "LOPEZ, Maria G.", "Bob  Smith jr", "José-Luis Peña".

export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'")

export type NameParts = { first: string; rest: string[]; last: string }

const TITLES = new Set(['mr', 'mrs', 'ms', 'miss', 'dr', 'rev', 'sr', 'jr', 'ii', 'iii', 'iv', 'sra', 'srta', 'don', 'dona'])
const SMALL = new Set(['de', 'la', 'las', 'los', 'del', 'van', 'von', 'der', 'den', 'da', 'dos', 'di', 'el', 'al', 'bin', 'ibn', 'st', 'mc', 'mac', 'y'])

export function parseName(raw: string): NameParts {
  let s = plain(raw).replace(/\(.*?\)|".*?"/g, ' ')
  const comma = s.split(',')
  if (comma.length === 2 && comma[0]!.trim() && comma[1]!.trim() && !TITLES.has(comma[1]!.trim().replace('.', ''))) s = `${comma[1]} ${comma[0]}`
  const words = s.replace(/[^a-z'\- \u00df-\uffff]/g, ' ').replace(/-/g, ' ').replace(/'/g, '').split(/\s+/).filter(w => w && !TITLES.has(w))
  if (!words.length) return { first: '', rest: [], last: '' }
  if (words.length === 1) return { first: words[0]!, rest: [], last: '' }
  let i = words.length - 1
  while (i > 1 && SMALL.has(words[i - 1]!)) i--
  return { first: words[0]!, rest: words.slice(1, i), last: words.slice(i).join('') }
}

/** Show a name in normal capitals, keeping what the person wrote. */
export function tidy(raw: string): string {
  let s = raw.replace(/\s+/g, ' ').trim()
  const c = s.split(',')
  if (c.length === 2 && c[0]!.trim() && c[1]!.trim() && !TITLES.has(plain(c[1]!).trim().replace('.', ''))) s = `${c[1]!.trim()} ${c[0]!.trim()}`
  if (s !== s.toUpperCase() && s !== s.toLowerCase()) return s
  return s.toLowerCase().replace(/(^|[\s\-'’.])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
}

// Everyday short forms in US English and Spanish. Written for this product from common knowledge.
const SHORT = `alexander alex al sandy xander|alexandra alex sandra lexi|alejandro alex ale|abigail abby gail|andrew andy drew|anthony tony ant|antonio tony tono|angela angie|barbara barb babs|benjamin ben benny benji|beatriz bea betty|bernard bernie|cameron cam|catherine katherine kathryn cathy kathy kate katie kat cate kitty|charles charlie chuck chas|charlotte charlie lottie|christina christine chris tina chrissy|christopher chris topher kit|concepcion concha conchita|cynthia cindy|daniel dan danny|daniela dani|david dave davey|deborah debra deb debbie|dolores lola|dominic dom nick|dorothy dot dottie dolly|edward ed eddie ted teddy ned|eduardo ed eddie lalo|eleanor ellie nora nell|elizabeth liz lizzy beth betty eliza lisa libby betsy|enrique kike quique|ernesto neto|eugene gene|evelyn eve evie|frances fran frankie|francis frank|francisco paco pancho frank cisco|franklin frank|frederick fred freddy|gabriel gabe|gabriela gaby gabi|george georgie|gerald jerry gerry|gloria glo|gregory greg|guadalupe lupe lupita|guillermo memo|harold harry hal|helen nell|henry hank harry|herbert herb bert|ignacio nacho|isabel isabella bella izzy chavela|jacob jake|jacqueline jackie|james jim jimmy jamie|janet jan|jason jay|jeffrey jeff|jennifer jen jenny|jerome jerry|jessica jess jessie|jesus chuy|john johnny jack jon|jonathan jon jonny nathan|jose pepe joe|josefina josie pepa|joseph joe joey|josephine jo josie|joshua josh|judith judy|julia julie|kenneth ken kenny|kimberly kim|lawrence laurence larry|leonard leo len lenny|leticia lety|lillian lily|louis louie lou|louise lou|luis lucho|manuel manny manolo|margaret maggie meg peggy marge margie greta|margarita margo rita|maria mary|mario|martha marty|martin marty|mary molly polly|matthew matt matty|maximilian max|melissa mel missy|mercedes meche|michael mike mickey mick mikey|michelle shelly|miguel mike|mildred millie|nancy nan|natalie nat|nathaniel nathan nate|nicholas nick nicky|nicolas nico nick|nicole nikki|olivia liv livvy|pamela pam|patricia pat patty trish tricia|patrick pat paddy|peter pete|philip phil|rachel rae|raymond ray|rebecca becca becky|refugio cuca|regina gina|ricardo rick ricky|richard rich rick ricky dick|robert rob robbie bob bobby bert|roberto beto bob|rodolfo rudy|ronald ron ronnie|rosa rosie rosita|rosario chayo|roxanne roxy|russell russ|samantha sam sammy|samuel sam sammy|sandra sandy|sergio checo|socorro coco|sophia sophie|stephanie steph|stephen steven steve stevie|susan sue susie suzy|susana susy|teresa theresa terry tere tess|theodore ted teddy theo|thomas tom tommy|timothy tim timmy|valerie val|veronica ronnie vero|victor vic|victoria vicky tori|vincent vince vinny|vicente chente|virginia ginny|walter walt wally|william will bill billy willie liam|zachary zach zack`
const FAMILY = new Map<string, number[]>()
SHORT.split('|').forEach((g, i) => g.split(' ').forEach(n => FAMILY.set(n, [...(FAMILY.get(n) ?? []), i])))
export const shortForms = (first: string): string[] => {
  const f = FAMILY.get(plain(first))
  return f ? [...new Set(SHORT.split('|').filter((_, i) => f.includes(i)).flatMap(g => g.split(' ')))] : []
}
const nicknames = (a: string, b: string) => { const x = FAMILY.get(a), y = FAMILY.get(b); return !!x && !!y && x.some(i => y.includes(i)) }

/** Jaro-Winkler likeness, 0 to 1. */
export function alike(a: string, b: string): number {
  if (a === b) return a ? 1 : 0
  if (!a || !b) return 0
  const reach = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1), hitB = new Array<boolean>(b.length).fill(false), ma: string[] = []
  for (let i = 0; i < a.length; i++) for (let j = Math.max(0, i - reach); j <= Math.min(b.length - 1, i + reach); j++) if (!hitB[j] && a[i] === b[j]) { hitB[j] = true; ma.push(a[i]!); break }
  if (!ma.length) return 0
  const mb = [...b].filter((_, j) => hitB[j]), m = ma.length
  const swaps = ma.filter((c, i) => c !== mb[i]).length / 2
  const j = (m / a.length + m / b.length + (m - swaps) / m) / 3
  let p = 0
  while (p < 4 && a[p] && a[p] === b[p]) p++
  return j + p * 0.1 * (1 - j)
}

/** A rough sound code that works for English and Spanish spellings. */
export function sound(s: string): string {
  let x = s.replace(/^(wr)/, 'r').replace(/^(kn|gn|pn)/, 'n').replace(/^x/, 's').replace(/ph/g, 'f').replace(/gh(?=[^aeiou]|$)/g, '').replace(/sch|sh|ch/g, 'x').replace(/th/g, 't')
    .replace(/c(?=[eiy])/g, 's').replace(/ck|c|q/g, 'k').replace(/z/g, 's').replace(/ll/g, 'y').replace(/v/g, 'b').replace(/j|h(?=[aeiou])/g, 'h').replace(/(?<!^)h/g, '').replace(/w/g, 'u').replace(/dg/g, 'g')
  x = x[0] + x.slice(1).replace(/[aeiouy]/g, '')
  return x.replace(/^[aeiouy]/, 'a').replace(/(.)\1+/g, '$1')
}

/** One letter added, dropped, changed or swapped with its neighbour, in a word of 4 letters or more. */
export function oneSlip(a: string, b: string): boolean {
  if (Math.min(a.length, b.length) < 4 && a.length + b.length < 8 || Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1)
}

export type FirstLike = 'same' | 'nickname' | 'initial' | 'close' | 'sounds' | 'middle' | 'different' | 'missing'
export function compareFirst(a: NameParts, b: NameParts): FirstLike {
  if (!a.first || !b.first) return 'missing'
  if (a.first === b.first) return 'same'
  if (a.first.length === 1 || b.first.length === 1) return a.first[0] === b.first[0] ? 'initial' : 'different'
  if (nicknames(a.first, b.first)) return 'nickname'
  if (alike(a.first, b.first) >= 0.88 || oneSlip(a.first, b.first)) return 'close'
  if (sound(a.first) === sound(b.first) && sound(a.first).length > 1) return 'sounds'
  if (a.rest.includes(b.first) || b.rest.includes(a.first)) return 'middle'
  return 'different'
}

export type LastLike = 'same' | 'part' | 'close' | 'sounds' | 'initial' | 'missing' | 'different'
export function compareLast(a: NameParts, b: NameParts): LastLike {
  if (!a.last || !b.last) return 'missing'
  if (a.last === b.last) return 'same'
  if (a.last.length === 1 || b.last.length === 1) return a.last[0] === b.last[0] ? 'initial' : 'different'
  if (a.rest.includes(b.last) || b.rest.includes(a.last)) return 'part' // two family names, one of them left out
  if (alike(a.last, b.last) >= 0.9) return 'close'
  if (sound(a.last) === sound(b.last) && sound(a.last).length > 2) return 'sounds'
  if (alike(a.last, b.last) >= 0.86 || oneSlip(a.last, b.last)) return 'close'
  return 'different'
}

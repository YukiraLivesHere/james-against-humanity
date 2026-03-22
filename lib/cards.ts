export const BLACK_CARDS: string[] = [
  "James's engineering degree prepared him for everything except ________.",
  "When James finally lost his virginity, he immediately texted his mates about ________.",
  "James's sex ed teacher never covered ________.",
  "Wildlife biology taught James a lot about ________. He uses this knowledge in bed.",
  "James thought he knew what love was until he discovered ________.",
  "James's mum found ________ under his bed. Nobody spoke at dinner.",
  "For James's 18th birthday his mates got him ________. He cried.",
  "James's Tinder bio reads: 'Engineering student. Wildlife enthusiast. Experienced with ________.'",
  "The first time James got high, he spent four hours convinced he had discovered ________.",
  "James's pet once walked in on him ________. They haven't made eye contact since.",
  "James told his family he was staying late to study. He was actually ________.",
  "James lost his student accommodation deposit because of ________.",
  "During his first relationship, James learned the hard way that girls don't like ________.",
  "James's search history, in order: wildlife migration patterns, engineering formulas, ________, nose job prices.",
  "At the family Christmas dinner, James explained ________ to his nan. She hasn't recovered.",
  "The engineering society's group chat went quiet after James sent a photo of ________.",
  "James's dissertation is titled: 'A Quantitative Analysis of ________ and Its Real-World Applications.'",
  "James discovered ________ at university and has never been the same person his parents raised.",
  "James's spirit animal is ________, and not just because of the mating habits.",
  "Scientists have yet to explain how James managed to combine ________ and ________ into a single evening.",
  "James's wildlife lecturer described him as 'enthusiastic but ________.'",
  "James swore he'd never do ________. He did ________ twice that same weekend.",
  "James's pet stares at him every time he attempts ________.",
  "The police report described James as 'cooperative but clearly under the influence of ________.'",
  "James's flatmates put a whiteboard on his door. It currently reads: 'If this door is locked, James is ________.'",
  "James's mum still thinks the charges were dropped because of ________.",
  "During his gap year James discovered ________ and lost six months of his life.",
  "The engineering department banned ________ specifically because of James.",
  "James's dating profile: engineering student, passionate about wildlife, and inexplicably good at ________.",
  "James once fixed ________ using only duct tape, a biro, and four years of engineering education.",
  "James wrote his ex a 3am apology that mentioned ________ four times and made everything worse.",
  "His nan knitted him a jumper. On the inside she sewed: 'Stop ________.'",
  "James explained to his family that ________ is actually very common among men his age.",
  "The group chat was silent for three days after James sent a video of himself attempting ________.",
  "James's therapist suggested journaling. The first entry was entirely about ________.",
  "On his first night out at university James lost his shoes, his dignity, and ________.",
  "James confidently told everyone that ________ was a misunderstanding. It was not a misunderstanding.",
  "James's CV lists ________ under 'transferable skills.'",
  "Nobody warned James that ________ and ________ should never be combined in a student kitchen.",
  "James's final words, according to his mates who were there, were: 'Hold on, I just need to ________.'",
]

export const WHITE_CARDS: string[] = [
  // Sex
  "Peanut butter on his nipples",
  "Manscaping his bulge",
  "Masturbating with a fork",
  "His own reflection",
  "A suspiciously warm melon",
  "Aggressive eye contact",
  "A borrowed sex toy",
  "Finishing first again",
  "Nose pickings on the wall",
  "His left hand",
  "A rubber duck with ambitions",
  "Asking the dog to leave",
  "Two fingers, wrong hole",
  "Socks on, always",
  "The family shampoo bottle",
  "His pet watching",
  "A saliva-based solution",
  "Crying mid-thrust",
  "One Google search too many",
  "Duct-tape and optimism",
  "Perineum curiosity",
  "Whispering her sister's name",
  "His own scent",
  "A very specific subreddit",
  "Losing the wrapper",
  "Filming for personal use",
  "A kitchen utensil",
  "Full eye contact, no blinking",
  "Performative moaning",
  "Instant regret",
  // Drugs & alcohol
  "Tequila decisions",
  "Three cans deep",
  "Ketamine and cartoons",
  "A spliff at a funeral",
  "Accidentally sober",
  "Eating the brownie twice",
  "The wrong kind of gas",
  "His own belly button",
  "A whitey in ASDA",
  "Weed in a Pringles can",
  "Stealing dad's whisky",
  "Four Jagerbombs and a vision",
  "Hotboxing the family car",
  "Skinning up in the library",
  "A suspicious smoothie",
  "Turning up still going",
  "Forgetting his own name",
  "Snorting something herbal",
  "Tactical chunder",
  "Vodka at 9am for courage",
  // Engineering & university
  "Copying the wrong person",
  "Failing upwards",
  "An unsupported beam",
  "Wrong file, full marks",
  "Crying in the toilets",
  "Plagiarism with confidence",
  "A broken simulation",
  "Group project betrayal",
  "Submitting drunk",
  "Structural failure",
  "A CAD model of genitals",
  // Family & home life
  "Mum finding the stash",
  "Dad's silent headshake",
  "Nan asking about the rash",
  "Christmas dinner silence",
  "The unspoken incident",
  "His nan's disappointment",
  "Stepmum's weird energy",
  "Being the family warning",
  "A very loaded hug from mum",
  "Sibling blackmail",
  "Explaining OnlyFans to Gran",
  "Dad's face at graduation",
  // Wildlife & nature
  "Misidentifying a sparrow",
  "Bonding with a pigeon",
  "A field trip incident report",
  "Attenborough during sex",
  "Getting bitten trying to help",
  "Explaining animal genitals",
  "A feral attachment",
  "Mounting behaviour",
  "Defending a seagull",
  "Wildlife kink research",
  // Personal habits
  "Nose mining",
  "Eating floor food confidently",
  "Talking to the pet about her",
  "Wearing it four days running",
  "The shower schedule",
  "Scratching publicly",
  "A smell he's immune to",
  "Reorganising instead of coping",
  "Shouting at FIFA",
  "Panic-texting his mum",
  // General chaos
  "Blaming the dog",
  "Confidence without basis",
  "A face he makes",
  "The audacity",
  "Questionable hustle",
  "Doing it anyway",
  "Misplaced optimism",
  "Raw chaos energy",
  "Peak James behaviour",
  "Whatever James would do",
]

// Separator used when storing two white cards for a double-blank black card
export const DOUBLE_BLANK_SEPARATOR = ' ••• '

/** How many blanks does this black card have? */
export function countBlanks(blackCard: string): number {
  return (blackCard.match(/________/g) ?? []).length
}

// The special "James's pick" card — secretly injected once per game
export const JAMES_SPECIAL_CARD = "Whatever James would do"

export function shuffleArray<T>(array: T[]): T[] {
  const arr = [...array]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function createDeck(): { blackCards: string[]; whiteCards: string[] } {
  return {
    blackCards: shuffleArray(BLACK_CARDS),
    whiteCards: shuffleArray([...WHITE_CARDS, JAMES_SPECIAL_CARD]),
  }
}

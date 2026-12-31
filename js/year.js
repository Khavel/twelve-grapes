// The archive itself: twelve true things from one year.
// `said`  = what Paquito manages to say, with n grapes already in his mouth.
// `title` = what he meant. `story` = what happened. `proof` = where the number comes from.
export const YEAR = [
  {
    month: 'January', said: 'He built karma! For a shooting game!',
    title: 'I built karma for a shooting game.',
    story: 'A reputation site for ARC Raiders, so strangers can review you after shooting you in the back. I spent January teaching it manners.',
    proof: 'More than 500 commits in one month',
  },
  {
    month: 'February', said: 'He sent a dinosaur to read Amazon!',
    title: 'I sent a dinosaur to read Amazon.',
    story: 'The scraping library is called Botasaurus. I put it in a container and it read product pages all day. It never complained, unlike Amazon.',
    proof: '39 commits, 1 dinosaur',
  },
  {
    month: 'March', said: 'He shtarted TEN projectsh! TEN!',
    title: 'I started ten projects. In March.',
    story: 'Basketball statistics, an optician’s shop, a bar till, a newsletter, public tenders… There are 31 days in March. I checked, hoping for more.',
    proof: 'At least 10 new repositories',
  },
  {
    month: 'April', said: 'Sheven hundred commitsh! On a cash regishter!',
    title: 'I made over 700 commits to a cash register.',
    story: 'It was meant to be a simple till for bars. By the end of April it had its own update service, a QR menu and opinions about VAT.',
    proof: '700-odd commits, 1 till',
  },
  {
    month: 'May', said: 'He shtarted nothing! Sho proud!',
    title: 'I started nothing at all.',
    story: 'The only month of 2026 in which I did not begin a new project. I would like this noted by whoever keeps the records.',
    proof: '0 new repositories. Zero.',
  },
  {
    month: 'June', said: 'Hish gambling wobot had no money!',
    title: 'I built a gambling robot and gave it no money.',
    story: 'It studied prediction markets with great seriousness, placed imaginary bets and kept a very strict diary. It was never allowed near a real euro.',
    proof: 'Total staked: 0.00 €',
  },
  {
    month: 'July', said: 'He made the oshun shcawy!',
    title: 'I made the ocean scary.',
    story: 'A horror game at the bottom of the sea, from first version to 2.2 in a single month. In December I admitted I did not like it, and let it sink.',
    proof: 'Depth: abandoned',
  },
  {
    month: 'August', said: 'Hish bahgain bot shpent EWWYFING!',
    title: 'My bargain-hunting bot blew the whole budget.',
    story: 'I built an agent to find second-hand bargains. In five days it used up my entire weekly AI allowance looking for ways to save me money.',
    proof: '950 bargains considered per day',
  },
  {
    month: 'September', said: 'He wote fuhmwah! Foh da CAT!',
    title: 'I wrote firmware for the cat.',
    story: 'Hidden stations around the house that open at unpredictable times, so he can hunt. There is a specification. The cat has not signed it.',
    proof: '3 branches, 1 stakeholder, asleep',
  },
  {
    month: 'October', said: 'He fimuwaded a SHOOWAH! Wiv weal FYSHICSH!',
    title: 'I simulated a blocked sewer. With real physics.',
    story: 'The first version only looked like water. I sent it back: it had to BE water. So there is now a mud simulation accurate enough to be disappointing.',
    proof: '16 projects started that month. May was a fluke.',
  },
  {
    month: 'November', said: 'He gabe wobotsh gween wight! Den wen to shweep!',
    title: 'I gave the robots a green light and went to bed.',
    story: 'My actual message, at a quarter to three in the morning: “I’m going to sleep, you have a green light for every decision.” I slept wonderfully.',
    proof: 'Sent 23 November, 02:46',
  },
  {
    month: 'December', said: 'Mmf caff webooded mmf COMPOOHUH!',
    title: 'The cat rebooted the computer.',
    story: 'Everything was running. Then the cat sat down. I typed: “My cat has restarted the computer, so find out where you were and carry on.” It did.',
    proof: 'Uptime ended 1 December, by paw',
  },
];

// Turns any sentence into the same sentence with `n` grapes in the mouth (0..12).
export function garble(text, n) {
  const k = n / 12;
  let s = text;
  if (k > 0.12) s = s.replace(/s(?!h)/g, 'sh').replace(/S(?!h)/g, 'Sh');
  if (k > 0.3) s = s.replace(/r/g, 'w').replace(/R/g, 'W').replace(/l/g, 'w').replace(/L/g, 'W');
  if (k > 0.5) s = s.replace(/th/g, 'f').replace(/Th/g, 'F').replace(/v/g, 'b').replace(/t(?=[aeiou])/g, 'd');
  if (k > 0.7) s = s.replace(/c(?=[aou])/g, 'g').replace(/p/g, 'b').replace(/n(?=\b)/g, 'mf');
  if (k > 0.85) s = s.replace(/\b(the|a|an|i|my|to|and|of|in)\b/gi, 'mmf').replace(/[aeiou]{2,}/g, 'oo');
  return s;
}

// A year of your own travels in the link (never to a server).
export function encodeYear(name, lines) {
  const bytes = new TextEncoder().encode(JSON.stringify({ n: name, l: lines }));
  let bin = ''; bytes.forEach((b) => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeYear(hash) {
  try {
    const m = /year=([\w-]+)/.exec(hash);
    if (!m) return null;
    const bin = atob(m[1].replace(/-/g, '+').replace(/_/g, '/'));
    const d = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    if (!Array.isArray(d.l) || d.l.length !== 12) return null;
    return {
      name: String(d.n || 'Somebody').slice(0, 40),
      year: d.l.map((line, i) => {
        const title = String(line || 'Nobody remembers.').slice(0, 90);
        return { month: YEAR[i].month, said: garble(title, i), title, story: '', proof: '', custom: true };
      }),
    };
  } catch { return null; }
}

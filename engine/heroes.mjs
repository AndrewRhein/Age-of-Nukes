// Model numbers are stable across catalog reordering. Shared by the baker and simulation.
export const heroModels = Object.freeze([190,189,191,192,193,194,195,
  ...Array.from({length:30},(_,i)=>196+i)])

export function dealHeroes(players,seed,rng){
  const random=rng(seed ^ 0x9e3779b9)
  const deck=[...heroModels]
  for(const p of players){
    if(!deck.length)deck.push(...heroModels)
    const i=Math.floor(random()*deck.length)
    p.heroModel=deck.splice(i,1)[0]
  }
}

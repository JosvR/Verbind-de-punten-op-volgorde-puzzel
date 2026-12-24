// Reproduce a puzzle from just its number and difficulty, including old number games.
const Puzzles = (() => {
  function randomFrom(seed) {
    return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  }
  const pick = (items, random) => items[Math.floor(random() * items.length)]
  const distance = (n, a, b) => Math.abs(a % n - b % n) + Math.abs(Math.floor(a / n) - Math.floor(b / n))

  function route(n, random) {
    const cells = Array.from({length: n*n}, (_, i) => Math.floor(i/n)%2 ? i+n-1-2*(i%n) : i)
    // Reversing a tail connected to the tip preserves a single continuous path.
    for (let k=0; k<n*n*10; k++) {
      if (random() < .5) cells.reverse()
      const options = cells.slice(0,-2).filter(v => distance(n, v, cells.at(-1)) === 1)
      if (options.length) {
        const j = cells.indexOf(pick(options,random)) + 1
        cells.push(...cells.splice(j).reverse())
      }
    }
    return cells
  }

  function numbers(level, num) {
    const n = level + 4
    const solution = route(n, randomFrom(num*71237 + n*97))
    const marks = Array.from({length:n+2}, (_,j) => solution[Math.round(j*(n*n-1)/(n+1))])
    return {n, solution, marks}
  }

  function pairs(level, num) {
    const n = level+4, count = n-1, random = randomFrom(num*67043+n*53)
    let solution, best = -Infinity
    // Cut full routes into disjoint pieces. Prefer well-separated endpoints and
    // paths without easy shortcuts (two non-consecutive cells touching).
    for (let trial=0; trial<15; trial++) {
      const cells = route(n,random)
      for (let k=0; k<18; k++) {
        const sizes = Array(count).fill(3)
        for(let i=3*count; i<n*n; i++) sizes[Math.floor(random()*count)]++
        let offset=0, score=0
        const paths=sizes.map(size => {
          const path=cells.slice(offset,offset+=size)
          const gap=distance(n,path[0],path.at(-1))
          score += gap===1 ? -100 : Math.min(gap,5)
          for(let a=0;a<size;a++) for(let b=a+3;b<size;b+=2) {
            if(distance(n,path[a],path[b])===1) score-=2
          }
          return path
        })
        if(score>best) {solution=paths; best=score}
      }
    }
    return {n,solution,ends:solution.map(p=>[p[0],p.at(-1)])}
  }

  function counts(islands,edges,weights) {
    const sums=Object.fromEntries(islands.map(v=>[v,0]))
    edges.forEach(({a,b},i)=>{sums[a]+=weights[i]; sums[b]+=weights[i]})
    return sums
  }

  function connected({islands,edges}, weights) {
    const seen=new Set([islands[0]])
    let before
    do {
      before=seen.size
      edges.forEach(({a,b},i)=>{
        if(weights[i] && (seen.has(a)||seen.has(b))) {seen.add(a);seen.add(b)}
      })
    } while (before!==seen.size)
    return seen.size===islands.length
  }

  function bridges(level,num) {
    const n=5+level, target=[5,8,11,15,20][level]
    const random=randomFrom(num*73943+n*199)
    let result, best=-Infinity
    // Grow a connected tree, reserving every tile underneath a bridge.
    // Include all visible neighbours as choices, even those outside the tree.
    for(let trial=0;trial<24;trial++) {
      const islands=[Math.floor(random()*n*n)], used=new Set(islands), links=new Set()
      while(islands.length<target) {
        const options=[]
        for(const a of islands) for(const step of [1,-1,n,-n]) {
          const tiles=[]
          for(let d=1;d<=4;d++) {
            const b=a+step*d
            if(b<0||b>=n*n||(Math.abs(step)===1&&Math.floor(a/n)!==Math.floor(b/n))||used.has(b)) break
            tiles.push(b)
            if(d>1 && islands.every(v=>distance(n,v,b)>1))
              options.push({a,b,tiles:tiles.slice()})
          }
        }
        if(!options.length) break
        const {a,b,tiles}=pick(options,random)
        islands.push(b)
        tiles.forEach(v=>used.add(v))
        links.add(Math.min(a,b)+'-'+Math.max(a,b))
      }
      const edges=[], solution=[]
      for(const a of islands) for(const step of [1,n]) {
        const tiles=[]
        for(let b=a+step;b<n*n && (step===n||b%n!==0);b+=step) {
          if(islands.includes(b)) {
            const active=links.has(a+'-'+b) || (tiles.every(v=>!used.has(v)) && random()<.32)
            if(active) tiles.forEach(v=>used.add(v))
            edges.push({a,b,tiles})
            solution.push(active ? (random()<.28+level*.045 ? 2 : 1) : 0)
            break
          }
          tiles.push(b)
        }
      }
      edges.forEach(e=>{
        e.cross=edges.flatMap((f,i)=>e!==f && e.tiles.some(v=>f.tiles.includes(v)) ? [i] : [])
      })
      const score=islands.length*10 + edges.length + edges.filter(e=>e.cross.length).length*.4
      if(score>best) {
        best=score
        result={n,islands,edges,solution,goals:counts(islands,edges,solution)}
      }
    }
    return result
  }

  return {numbers,pairs,bridges,distance,counts,connected}
})()
if(typeof module!=='undefined') module.exports=Puzzles

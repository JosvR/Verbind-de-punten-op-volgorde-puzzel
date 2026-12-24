const assert = require('node:assert/strict')
const {numbers,pairs,bridges,distance,connected,counts} = require('./puzzles.js')

function pathsValid(n,paths) {
  const tiles = paths.flat()
  assert.equal(tiles.length,n*n)
  assert.equal(new Set(tiles).size,tiles.length)
  assert(tiles.every(v=>v>=0 && v<n*n))
  for (const p of paths) {
    for(let i=1;i<p.length;i++) assert.equal(distance(n,p[i-1],p[i]),1)
  }
}
for(let level=0;level<5;level++){
  for(let num=1;num<=100;num++){
    const a=numbers(level,num)
    pathsValid(a.n,[a.solution])
    assert.deepEqual(a.marks,a.solution.filter(v=>a.marks.includes(v)))
    const b=pairs(level,num)
    pathsValid(b.n,b.solution)
    assert.equal(b.ends.length,level+3)
    b.solution.forEach((p,i)=>{
      assert.deepEqual(b.ends[i],[p[0],p.at(-1)])
      assert(p.length>=3)
    })
    const c=bridges(level,num)
    assert(connected(c,c.solution))
    assert.deepEqual(counts(c.islands,c.edges,c.solution),c.goals)
    assert(Object.values(c.goals).every(v=>v>=1 && v<=8))
    const occupied=new Set(c.islands)
    c.edges.forEach(({a,b,tiles,cross},i)=>{
      assert(a%c.n===b%c.n || Math.floor(a/c.n)===Math.floor(b/c.n))
      assert.equal(tiles.length,distance(c.n,a,b)-1)
      assert(!tiles.some(v=>c.islands.includes(v)))
      assert([0,1,2].includes(c.solution[i]))
      if(c.solution[i]){
        assert(!cross.some(j=>c.solution[j]))
        tiles.forEach(v=>{assert(!occupied.has(v));occupied.add(v)})
      }
    })
  }
}
console.log('1500 puzzels gecontroleerd')

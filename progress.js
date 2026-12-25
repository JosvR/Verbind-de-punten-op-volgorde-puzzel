const Progress=(()=>{
  const key='punt-v1'
  const generators=[Puzzles.numbers,Puzzles.pairs,Puzzles.bridges]
  const profile=(data,mode)=>mode===0?data:data.extra[mode-1]

  function solved(mode,level,game){
    if(!game?.path)return false
    const puzzle=generators[mode](level,game.num)
    if(mode===0)return game.path.length===puzzle.n**2
    if(mode===1)return puzzle.ends.every((pair,i)=>game.path[i]?.length>1&&pair.includes(game.path[i].at(-1)))
    const totals=Puzzles.counts(puzzle.islands,puzzle.edges,game.path)
    return puzzle.islands.every(v=>totals[v]===puzzle.goals[v])&&Puzzles.connected(puzzle,game.path)
  }

  function load(userId){
    const data={level:0,color:0,sound:false,games:[],extra:[{level:0,games:[]},{level:0,games:[]}]}
    try{Object.assign(data,JSON.parse(localStorage.getItem(userId?key+':'+userId:key)))}catch{}
    for(let mode=0;mode<3;mode++){
      const group=profile(data,mode)
      group.games.forEach((game,level)=>{
        if(game&&game.completed===undefined)game.completed=game.num-1+Number(solved(mode,level,game))
      })
    }
    return data
  }

  function save(data,userId){
    localStorage.setItem(userId?key+':'+userId:key,JSON.stringify(data))
  }

  function rows(data){
    const results=[]
    for(let mode=0;mode<3;mode++){
      profile(data,mode).games.forEach((game,level)=>{
        if(game&&(game.updated||game.completed||game.history?.length||
          (game.path&&(mode===0?game.path.length>1:game.path.some(v=>mode===1?v.length:v))))){
          results.push({mode,level,num:game.num,completed:game.completed??0,
            path:game.path??null,updated:game.updated??0})
        }
      })
    }
    return results
  }

  function merge(data,results){
    let changed=false
    for(const row of results){
      const group=profile(data,row.mode)
      const current=group.games[row.level]
      const completed=Math.max(current?.completed??0,row.completed)
      if(!current||row.num>current.num||
         (row.num===current.num&&row.updated>=(current.updated??0)&&
          (row.updated!==(current.updated??0)||JSON.stringify(row.path)!==JSON.stringify(current.path??null)))){
        group.games[row.level]={num:row.num,completed,path:row.path,history:[],updated:row.updated}
        changed=true
      }else if(completed!==current.completed){
        current.completed=completed
        changed=true
      }
    }
    return changed
  }

  function results(data){
    return generators.map((_,mode)=>Array.from({length:5},(_,level)=>
      profile(data,mode).games[level]?.completed??0))
  }

  return {profile,load,save,rows,merge,results}
})()

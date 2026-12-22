import test from 'node:test'
import assert from 'node:assert/strict'
import {slots,load,save,create} from '../js/save.mjs'
import {Battle} from '../js/combat.mjs'
import {fresh} from '../js/progression.mjs'
function storage(){
 const db=new Map()
 globalThis.localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v)}
 return db
}
test('legacy saves occupy slot one and independent characters never overwrite or leak',()=>{
 const db=storage()
 const p=fresh()
 delete p.turnBased
 p.cooldowns.blade=12.5;p.gold=79;p.lifetime.rebirths='5';p.bag.cells[1].enhancement=4;p.materials.dust=66
 const raw=JSON.stringify({version:9,time:50,player:p})
 db.set('stickman-idle-rpg:player',raw)
 assert.equal(slots()[0].rebirths,'5')
 assert.ok(!create(1,'Oops'))
 assert.ok(create(2,'Rin')&&create(3,'Kai'))
 assert.ok(!create(3,'Again')&&!create(4,'Overflow'))
 assert.equal(db.get('stickman-idle-rpg:player'),raw)
 const q=load(50,{slot:1}).player
 new Battle(q)
 assert.equal(q.cooldowns.blade,5)
 assert.equal(q.bag.cells[1].enhancement,4)
 assert.equal(q.gold,79)
 for(const slot of [2,3]){
 const {player}=load(50,{slot})
 assert.equal(player.materials.dust,0)
 assert.equal(player.gold,0)
 assert.equal(player.lifetime.rebirths,'0')
 }
})
test('mid-action reload preserves damage, eligibility, queue and cooldowns',()=>{
 storage()
 const session={slot:2},p=load(0,session).player
 p.stage=p.highest=49;p.level=6
 const b=session.battle=new Battle(p,undefined,()=>.4)
 b.tick(b.arrival)
 b.hit(1,12)
 b.cast('blade')
 b.tick(2.31)
 b.cast('spin')
 assert.ok(save(p,100,session))
 const data=load(100,{slot:2}),c=new Battle(data.player)
 c.restore(data.encounter)
 assert.deepEqual(c.snapshot(),b.snapshot())
 const hp=c.units[1].life
 c.tick(.7)
 assert.equal(c.units[1].life,hp)
 assert.equal(c.queued.id,'spin')
 assert.equal(c.player.cooldowns.blade,8)
})

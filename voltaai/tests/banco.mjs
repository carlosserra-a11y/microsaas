// Ataques simulados contra as regras do banco, em um Postgres embutido. Uso: npm run test:banco
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
const A="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", B="bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const file=new URL("../supabase/migrations/0001_init.sql", import.meta.url); const db=new PGlite();
// imita o Supabase, inclusive os privilégios amplos que ele pode dar por padrão
await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
create schema auth; create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
grant usage on schema auth, public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
insert into auth.users values('${A}'),('${B}');`);
await db.exec(fs.readFileSync(file,"utf8"));
const as=async(role,uid,sql)=>{ try{ return await db.transaction(async t=>{ await t.query("select set_config('request.jwt.claim.sub',$1,true)",[uid??""]); await t.exec(`set local role ${role}`); const r=await t.query(sql); return {rows:r.rows,n:r.affectedRows};}); }catch(e){ return {err:e.message}; } };
let bad=0; const ok=(name,c,x)=>{ if(!c) bad++; console.log((c?"ok    ":"FALHA ")+name+(c?"":" -> "+JSON.stringify(x))); };
const id=(p,i)=>`${p}0000000-0000-4000-8000-${String(i).padStart(12,"0")}`;
const svc=(u,p)=>as("authenticated",u,`insert into services(id,name,interval_days) values('${id(p,1)}','x',18)`);
const cli=(u,p,from,to,extra="null")=>as("authenticated",u,`insert into clients(id,service_id,name,phone,last_visit,status) select ('${p}0000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'${id(p,1)}','n','5511'||lpad(i::text,9,'0'),'2026-12-01',${extra} from generate_series(${from},${to}) i`);
let r;
r=await svc(A,"a"); ok("dona cria servico",!r.err,r); await svc(B,"b");
r=await cli(A,"a",1,2); ok("dona cria clientes",!r.err,r); await cli(B,"b",1,1);
await as("authenticated",A,`insert into visits(client_id,date,value,recovered) values('${id("a",1)}','2026-12-01',1,false)`);
r=await as("authenticated",A,"select * from clients"); ok("dona le as suas",r.rows?.length===2,r);
for(const t of ["profiles","services","clients","visits","contacts_log","subscriptions"]){
  r=await as("anon",null,`select * from ${t}`); ok(`anonimo sem acesso a ${t}`,!!r.err,r);
  r=await as("authenticated",B,`select * from ${t} where user_id='${A}'`); ok(`B nao le ${t} de A`,r.rows?.length===0,r);
  r=await as("authenticated",B,`truncate ${t} cascade`); ok(`B nao esvazia ${t}`,!!r.err,r);
}
r=await as("authenticated",B,`update clients set name='h' where user_id='${A}'`); ok("B nao altera A",r.n===0||r.err,r);
r=await as("authenticated",B,`delete from clients where user_id='${A}'`); ok("B nao apaga A",r.n===0||r.err,r);
r=await as("authenticated",B,`insert into services(user_id,name,interval_days) values('${A}','x',1)`); ok("B nao cria em nome de A",!!r.err,r);
r=await as("authenticated",B,`update clients set user_id='${A}'`); ok("B nao transfere linha para A",!!r.err,r);
r=await as("authenticated",B,`insert into visits(client_id,date,value,recovered) values('${id("a",1)}','2026-12-01',1,false)`); ok("B nao liga visita a cliente de A nem descobre que existe",/foreign key/.test(r.err??""),r);
r=await as("authenticated",A,`insert into subscriptions(user_id,status) values('${A}','ativa')`); ok("ninguem se da assinatura",!!r.err,r);
r=await as("authenticated",A,`insert into services(name,interval_days) values(repeat('x',1000000),1)`); ok("texto gigante recusado",!!r.err,r);
r=await as("authenticated",A,`update clients set phone='1&text=x' where id='${id("a",1)}'`); ok("telefone invalido recusado",!!r.err,r);
r=await cli(A,"a",3,31); ok("31a cliente em lote recusada",!!r.err,r);
r=await cli(A,"a",3,30); ok("30 clientes permitidas",!r.err,r);
r=await cli(A,"a",31,31); ok("31a cliente recusada",/limite/.test(r.err??""),r);
r=await cli(A,"a",32,32,"'nao_quer'"); ok("inativa nao conta",!r.err,r);
r=await as("authenticated",A,`update clients set status=null where id='${id("a",32)}'`); ok("reativar acima do limite recusado",!!r.err,r);
r=await as("authenticated",A,`update clients set name='novo' where id='${id("a",1)}'`); ok("editar no limite funciona",!r.err&&r.n===1,r);
r=await as("service_role",null,`insert into subscriptions(user_id,status,current_period_end) values('${A}','ativa',current_date-1)`); ok("servidor grava assinatura",!r.err,r);
r=await cli(A,"a",31,31); ok("assinatura vencida nao libera",!!r.err,r);
await as("service_role",null,`update subscriptions set current_period_end=current_date+30`);
r=await cli(A,"a",31,31); ok("assinante passa de 30",!r.err,r);
r=await as("anon",null,"select public.delete_account()"); ok("anonimo nao exclui conta",!!r.err,r);
r=await as("authenticated",null,"select private.delete_account()"); ok("sem identidade nao exclui conta",/sem login/.test(r.err??""),r);
try{ const x=await as("authenticated",A,"select public.delete_account()"); if(x.err) throw Error(x.err);
  const o=await db.query("select id from auth.users"); ok("excluir conta so apaga a propria",o.rows.length===1&&o.rows[0].id===B,o.rows);
  const cb=await db.query(`select count(*) n from clients where user_id='${B}'`); ok("dados de B continuam",Number(cb.rows[0].n)===1,cb.rows); const q=await db.query(`select (select count(*) from clients where user_id='${A}')+(select count(*) from visits where user_id='${A}')+(select count(*) from services where user_id='${A}') as n`); ok("excluir conta apaga tudo",Number(q.rows[0].n)===0,q.rows);}catch(e){ok("excluir conta apaga tudo",false,e.message)}
console.log("falhas:",bad); process.exit(bad ? 1 : 0);

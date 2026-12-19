import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';

export function openNames(dir=process.env.DATA_DIR || './data') {
  mkdirSync(dir,{recursive:true});
  const db = new DatabaseSync(dir+'/nomes.sqlite');
  db.exec('PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS nomes (id TEXT PRIMARY KEY, nome TEXT NOT NULL)');
  const read=db.prepare('SELECT nome FROM nomes WHERE id=?');
  const save=db.prepare('INSERT OR REPLACE INTO nomes(id,nome) VALUES(?,?)');
  const remove=db.prepare('DELETE FROM nomes WHERE id=?');
  return {get:key=>read.get(key)?.nome,set:(key,value)=>save.run(key,value),delete:key=>remove.run(key),close:()=>db.close()};
}

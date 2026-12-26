import {DatabaseSync} from 'node:sqlite'
export function sqlite(path){
 const db=new DatabaseSync(path)
 db.exec('CREATE TABLE IF NOT EXISTS events(id TEXT PRIMARY KEY, body TEXT NOT NULL)')
 return {
  save:e=>db.prepare('INSERT INTO events VALUES (?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body').run(e.id,JSON.stringify(e)),
  get:id=>JSON.parse(db.prepare('SELECT body FROM events WHERE id=?').get(id)?.body||'null'),
  list:()=>db.prepare('SELECT body FROM events ORDER BY rowid DESC').all().map(x=>JSON.parse(x.body)),
  close:()=>db.close()
 }
}

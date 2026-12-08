import sqlite3, pathlib, unittest
SCHEMA=(pathlib.Path(__file__).parent.parent/'web'/'edu-schema.sql').read_text()
class EducationDB(unittest.TestCase):
 def setUp(self):
  self.db=sqlite3.connect(':memory:');self.db.executescript(SCHEMA)
  for login,role in [('a','admin'),('t1','teacher'),('t2','teacher'),('s1','student'),('s2','student')]:self.db.execute('INSERT INTO users(login,name,password,role) VALUES(?,?,?,?)',(login,login,'test hash',role))
  self.db.executemany('INSERT INTO classes(teacher_id,name,code) VALUES(?,?,?)',[(2,'A','ABC'),(3,'B','DEF')]);self.db.executemany('INSERT INTO members VALUES(?,?)',[(1,4),(2,5)])
  self.db.executemany('INSERT INTO assignments(class_id,mission,title,instructions,due,max_points) VALUES(?,?,?,?,?,?)',[(1,1,'A','','2027-01-01',10),(2,39,'B','','2027-01-01',20)])
 def test_scope(self):
  self.assertIsNone(self.db.execute('SELECT * FROM classes WHERE id=? AND teacher_id=?',(2,2)).fetchone())
  self.assertIsNone(self.db.execute('SELECT a.* FROM assignments a JOIN members m ON m.class_id=a.class_id WHERE a.id=? AND m.student_id=?',(2,4)).fetchone())
  self.assertIsNotNone(self.db.execute('SELECT a.* FROM assignments a JOIN members m ON m.class_id=a.class_id WHERE a.id=? AND m.student_id=?',(1,4)).fetchone())
 def test_submission_lock(self):
  sql='INSERT INTO submissions(assignment_id,student_id,project,score) VALUES(?,?,?,?) ON CONFLICT(assignment_id,student_id) DO UPDATE SET project=excluded.project,score=excluded.score,submitted=CURRENT_TIMESTAMP WHERE submissions.reviewed IS NULL'
  self.db.execute(sql,(1,4,'{}',90));self.db.execute(sql,(1,4,'{"revision":2}',100));self.db.execute('UPDATE submissions SET grade=8,reviewed=CURRENT_TIMESTAMP WHERE id=1');self.assertEqual(self.db.execute(sql,(1,4,'{"revision":3}',0)).rowcount,0);self.assertEqual(self.db.execute('SELECT project,grade FROM submissions').fetchone(),('{"revision":2}',8))
 def test_best_progress(self):
  sql='INSERT INTO progress(student_id,mission,best) VALUES(?,?,?) ON CONFLICT(student_id,mission) DO UPDATE SET best=MAX(best,excluded.best),updated=CURRENT_TIMESTAMP'
  for n in (30,100,50):self.db.execute(sql,(4,44,n))
  self.assertEqual(self.db.execute('SELECT best FROM progress').fetchone()[0],100)
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute(sql,(4,45,100))
 def test_foreign_keys_and_role(self):
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute('INSERT INTO members VALUES(99,4)')
  with self.assertRaises(sqlite3.IntegrityError):self.db.execute("INSERT INTO users(login,name,password,role) VALUES('x','x','x','owner')")
if __name__=='__main__':unittest.main()

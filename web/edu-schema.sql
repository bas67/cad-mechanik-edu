PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, login TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','teacher','student')), active INTEGER NOT NULL DEFAULT 1, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS classes(id INTEGER PRIMARY KEY, teacher_id INTEGER NOT NULL REFERENCES users(id), name TEXT NOT NULL, code TEXT UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS members(class_id INTEGER REFERENCES classes(id), student_id INTEGER REFERENCES users(id), PRIMARY KEY(class_id,student_id));
CREATE TABLE IF NOT EXISTS assignments(id INTEGER PRIMARY KEY, class_id INTEGER NOT NULL REFERENCES classes(id), mission INTEGER NOT NULL CHECK(mission BETWEEN 1 AND 44), title TEXT NOT NULL, instructions TEXT NOT NULL, due TEXT NOT NULL, max_points INTEGER NOT NULL CHECK(max_points BETWEEN 1 AND 100), created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS submissions(id INTEGER PRIMARY KEY, assignment_id INTEGER NOT NULL REFERENCES assignments(id), student_id INTEGER NOT NULL REFERENCES users(id), project TEXT NOT NULL, score INTEGER CHECK(score BETWEEN 0 AND 100), grade INTEGER, feedback TEXT NOT NULL DEFAULT '', submitted TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, reviewed TEXT, UNIQUE(assignment_id,student_id));
CREATE TABLE IF NOT EXISTS progress(student_id INTEGER REFERENCES users(id), mission INTEGER CHECK(mission BETWEEN 1 AND 44), best INTEGER NOT NULL CHECK(best BETWEEN 0 AND 100), updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(student_id,mission));
CREATE TABLE IF NOT EXISTS login_attempts(ip TEXT PRIMARY KEY, attempts INTEGER NOT NULL, since INTEGER NOT NULL);

-- CAD Cloud 2.1: additive migration, existing school records unchanged.
CREATE TABLE IF NOT EXISTS cloud_folders(id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL REFERENCES users(id), name TEXT NOT NULL, UNIQUE(owner_id,name), UNIQUE(id,owner_id));
CREATE TABLE IF NOT EXISTS cloud_projects(id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL REFERENCES users(id), folder_id INTEGER, title TEXT NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('2d','3d','electrical')), revision INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(folder_id,owner_id) REFERENCES cloud_folders(id,owner_id));
CREATE TABLE IF NOT EXISTS cloud_versions(project_id INTEGER NOT NULL REFERENCES cloud_projects(id) ON DELETE CASCADE, revision INTEGER NOT NULL CHECK(revision>0), payload TEXT NOT NULL, bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 1000000), checksum TEXT NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, PRIMARY KEY(project_id,revision));
CREATE TABLE IF NOT EXISTS cloud_shares(project_id INTEGER NOT NULL REFERENCES cloud_projects(id) ON DELETE CASCADE, teacher_id INTEGER NOT NULL REFERENCES users(id), PRIMARY KEY(project_id,teacher_id));
CREATE TABLE IF NOT EXISTS cloud_tokens(id INTEGER PRIMARY KEY AUTOINCREMENT, owner_id INTEGER NOT NULL REFERENCES users(id), label TEXT NOT NULL, digest TEXT NOT NULL UNIQUE, auth TEXT NOT NULL, expires INTEGER NOT NULL, created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS cloud_project_owner ON cloud_projects(owner_id);
CREATE INDEX IF NOT EXISTS cloud_share_teacher ON cloud_shares(teacher_id);

-- 2.2: transactional receipts prevent duplicate revisions on retries.
CREATE TABLE IF NOT EXISTS cloud_sync_receipts(owner_id INTEGER NOT NULL REFERENCES users(id), request_id TEXT NOT NULL, fingerprint TEXT NOT NULL, response TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(owner_id,request_id));
CREATE INDEX IF NOT EXISTS cloud_sync_receipts_created ON cloud_sync_receipts(created);

-- 2.4: examinations; additive migration.
CREATE TABLE IF NOT EXISTS exam_definitions(id INTEGER PRIMARY KEY AUTOINCREMENT,class_id INTEGER NOT NULL REFERENCES classes(id),title TEXT NOT NULL,topic TEXT NOT NULL,difficulty TEXT NOT NULL,question_count INTEGER NOT NULL CHECK(question_count BETWEEN 3 AND 12),duration INTEGER NOT NULL CHECK(duration BETWEEN 1 AND 120),pass_percent INTEGER NOT NULL CHECK(pass_percent BETWEEN 1 AND 100),practical TEXT NOT NULL DEFAULT '',active INTEGER NOT NULL DEFAULT 1,created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS exam_attempts(id INTEGER PRIMARY KEY AUTOINCREMENT,exam_id INTEGER NOT NULL REFERENCES exam_definitions(id),student_id INTEGER NOT NULL REFERENCES users(id),started INTEGER NOT NULL,deadline INTEGER NOT NULL,question_set TEXT NOT NULL,answers TEXT,project TEXT,score INTEGER,practical_score INTEGER,percent INTEGER,status TEXT NOT NULL CHECK(status IN ('running','submitted','expired')),finished INTEGER,UNIQUE(exam_id,student_id));
CREATE TABLE IF NOT EXISTS exam_certificates(code TEXT PRIMARY KEY,attempt_id INTEGER NOT NULL UNIQUE REFERENCES exam_attempts(id),issued INTEGER NOT NULL,revoked INTEGER,student_name TEXT NOT NULL,exam_title TEXT NOT NULL,percent INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS exam_class ON exam_definitions(class_id);
CREATE INDEX IF NOT EXISTS exam_student ON exam_attempts(student_id);

-- 2.6: team workspaces, independent of private cloud projects.
CREATE TABLE IF NOT EXISTS team_spaces(id INTEGER PRIMARY KEY AUTOINCREMENT,class_id INTEGER NOT NULL REFERENCES classes(id),name TEXT NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,UNIQUE(class_id,name));
CREATE TABLE IF NOT EXISTS team_members(team_id INTEGER NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id),role TEXT NOT NULL CHECK(role IN ('editor','reviewer')),PRIMARY KEY(team_id,user_id));
CREATE TABLE IF NOT EXISTS team_folders(id INTEGER PRIMARY KEY AUTOINCREMENT,team_id INTEGER NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,name TEXT NOT NULL,UNIQUE(team_id,name),UNIQUE(team_id,id));
CREATE TABLE IF NOT EXISTS team_projects(id INTEGER PRIMARY KEY AUTOINCREMENT,team_id INTEGER NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,folder_id INTEGER,title TEXT NOT NULL,kind TEXT NOT NULL CHECK(kind IN ('2d','3d','electrical')),revision INTEGER NOT NULL DEFAULT 0,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(team_id,folder_id) REFERENCES team_folders(team_id,id));
CREATE TABLE IF NOT EXISTS team_versions(project_id INTEGER NOT NULL REFERENCES team_projects(id) ON DELETE CASCADE,revision INTEGER NOT NULL CHECK(revision>0),author_id INTEGER NOT NULL REFERENCES users(id),payload TEXT NOT NULL,bytes INTEGER NOT NULL CHECK(bytes BETWEEN 1 AND 1000000),checksum TEXT NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(project_id,revision));
CREATE TABLE IF NOT EXISTS team_comments(id INTEGER PRIMARY KEY AUTOINCREMENT,project_id INTEGER NOT NULL,revision INTEGER NOT NULL,author_id INTEGER NOT NULL REFERENCES users(id),body TEXT NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,FOREIGN KEY(project_id,revision) REFERENCES team_versions(project_id,revision));
CREATE TABLE IF NOT EXISTS team_reviews(project_id INTEGER NOT NULL,revision INTEGER NOT NULL,teacher_id INTEGER NOT NULL REFERENCES users(id),decision TEXT NOT NULL CHECK(decision IN ('approved','changes')),body TEXT NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(project_id,revision),FOREIGN KEY(project_id,revision) REFERENCES team_versions(project_id,revision));
CREATE TABLE IF NOT EXISTS team_tasks(id INTEGER PRIMARY KEY AUTOINCREMENT,team_id INTEGER NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,assignee_id INTEGER NOT NULL REFERENCES users(id),title TEXT NOT NULL,due TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'todo' CHECK(status IN ('todo','doing','done')),created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS team_activity(id INTEGER PRIMARY KEY AUTOINCREMENT,team_id INTEGER NOT NULL REFERENCES team_spaces(id) ON DELETE CASCADE,actor_id INTEGER NOT NULL REFERENCES users(id),event TEXT NOT NULL,detail TEXT NOT NULL,created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX IF NOT EXISTS team_members_user ON team_members(user_id);
CREATE INDEX IF NOT EXISTS team_projects_team ON team_projects(team_id);
CREATE INDEX IF NOT EXISTS team_activity_team ON team_activity(team_id,id);
CREATE TABLE IF NOT EXISTS assignment_missions(assignment_id INTEGER PRIMARY KEY REFERENCES assignments(id) ON DELETE CASCADE,mission TEXT NOT NULL CHECK(length(mission) BETWEEN 2 AND 300000));
CREATE TABLE IF NOT EXISTS submission_checks(submission_id INTEGER PRIMARY KEY REFERENCES submissions(id) ON DELETE CASCADE,passed INTEGER NOT NULL,total INTEGER NOT NULL,score INTEGER NOT NULL CHECK(score BETWEEN 0 AND 100),details TEXT NOT NULL,checked TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);

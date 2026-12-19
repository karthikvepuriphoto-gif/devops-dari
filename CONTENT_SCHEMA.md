# Topic file format (data/topics/<id>.json)

Every topic is one JSON file. Every piece of text a learner reads is bilingual:
`{"en": "English text", "te": "తెలుగు text"}`. Call this a **Bi**.

```jsonc
{
  "id": "docker",                 // file name without .json, lowercase, a-z 0-9 -
  "name": "Docker",               // plain string, the tool's real name
  "icon": "🐳",                   // one emoji
  "group": "containers",          // one of: foundations, cloud, code, cicd, containers, iac, monitoring, streaming, artifacts, agile
  "summary": Bi,                  // 1-2 sentences: what it is, in plain words
  "whyJobs": Bi,                  // 2-4 sentences: why companies hire for it, what job posts ask for
  "prereqs": ["linux"],           // ids of topics to learn first (may be empty)
  "lessons": [ Lesson ],          // at least 9: at least 3 per level
  "labs": [ Lab ],                // at least 4: 2 beginner, 1 intermediate, 1 advanced (more welcome)
  "quiz": [ Quiz ],               // at least 18: at least 6 per level
  "interview": [ Interview ],     // at least 18: at least 6 per level
  "cheatsheet": [ Cheat ],        // at least 10 rows (commands, syntax, JQL, shortcuts...)
  "resources": [ Resource ],      // at least 6 real, free (or free-tier) sources, every URL checked
  "credits": [ Credit ]           // open repos/docs you took ideas from (may be empty)
}
```

`level` is always one of `"beginner"`, `"intermediate"`, `"advanced"`.
Any item may also carry `"roles": ["admin","manager","user"]` (used for Jira; optional elsewhere).

### Lesson
```jsonc
{ "id": "docker-b1", "level": "beginner", "minutes": 6,
  "title": Bi,
  "body": Bi }          // the lesson itself, light markdown (see below); 150-450 words in English
```

### Lab (hands-on practice — "do it yourself")
```jsonc
{ "id": "docker-lab1", "level": "beginner", "minutes": 20,
  "title": Bi,
  "goal": Bi,                     // what you will build or prove
  "where": Bi,                    // where to practise for free: own laptop, a free playground (name it), cloud free tier...
  "steps": [ { "text": Bi, "cmd": "docker run hello-world" } ],   // cmd optional; may be multi-line (use \n)
  "check": Bi }                   // how the learner knows it worked
```

### Quiz
Two types.
```jsonc
{ "id": "docker-q1", "level": "beginner", "type": "mcq",
  "q": Bi, "options": [Bi, Bi, Bi, Bi], "answer": 2,   // 0-based index; 3 or 4 options
  "explain": Bi }
{ "id": "docker-q2", "level": "beginner", "type": "cmd",
  "q": Bi,                        // "Type the command that lists running containers"
  "accept": ["docker ps", "docker container ls"],   // every correct form; compared after trimming and collapsing spaces
  "explain": Bi }
```
Use at least 4 `cmd` questions per topic where the tool has a CLI or syntax (Jira: JQL counts).

### Interview
```jsonc
{ "id": "docker-i1", "level": "beginner", "q": Bi, "a": Bi }   // answer = what a good candidate would say, 60-200 words, may use light markdown
```

### Cheat
```jsonc
{ "cmd": "docker ps -a", "desc": Bi }
```

### Resource
```jsonc
{ "title": "Docker docs – Get started", "url": "https://docs.docker.com/get-started/",
  "kind": "docs",                 // docs | course | video | playground | book | repo | cert
  "level": "beginner",
  "lang": "en",                   // language of the resource itself: en or te
  "free": true,
  "note": Bi }                    // one line: why this one, how to use it
```

### Credit
```jsonc
{ "name": "trimstray/test-your-sysadmin-skills", "url": "https://github.com/trimstray/test-your-sysadmin-skills", "license": "MIT", "how": "Question ideas" }
```

## Light markdown allowed in body / a / text
- Blank line = new paragraph
- Lines starting `- ` = bullets, `1. ` = numbered
- `### Heading` = small heading
- ``` fenced code blocks ``` (no language tag needed)
- `inline code`, **bold**
- A line starting `> ` = a tip box

No HTML, no links inside bodies (links go in resources).

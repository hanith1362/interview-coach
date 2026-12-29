# How to help

**Fix a mistake:** open an issue. Say which topic and question, what is wrong, and add a link to the official documentation.

**Change a text yourself**
1. Find the sentence in `content/`.
2. Change it. Use short sentences and simple words.
3. Run `python3 tools/build.py`, `python3 tests/content.py` and `python3 tools/offline.py`.
4. Open a pull request.

**Add a question** to a topic in `content/t1.txt` to `t5.txt`:
```
## Q I|Your question?
s: The short answer.
t: More detail.
e: A real example.
v: What to say in the interview.
f: A likely follow-up? And its answer.
m: A common mistake.
```
Levels: B beginner, I intermediate, A advanced.

**Change a full lesson** in `content/lesson-*.txt`: `# id | Title`, `## Heading`, normal text, `- list`, `1. steps`, `| table |`, `> Step: text > Step: text` for a drawing, `! warning`, and `= ` for the last line to remember. Code that starts with ```` ```sql! ````, ```` ```py! ```` or ```` ```spark! ```` is run by `tools/run_lessons.py`, and the real output is shown.

**Add a short question** in an `add` file: `k: B || Question? || Answer.`

**Add a job role** in `content/roles.json`. `topics` is the reading order.

**Rules**
- No tests, quizzes or scores. This is a reading app.
- No personal data, no real company secrets, no copied text from books or courses.
- Change a title only when needed. Notes of users belong to the title.
